"""Compare the stopped app, local transport tar and pre-launch restore. Synthetic AVD only."""
import json
import sqlite3
import sys
import tarfile
from pathlib import Path

root = Path(sys.argv[1])
package = sys.argv[2]
version = json.loads(Path("scripts/data/synthetic.json").read_text())["version"]


def rows(db):
    assert db.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
    assert not db.execute("PRAGMA foreign_key_check").fetchall()
    return {name: db.execute(f'SELECT * FROM "{name}" ORDER BY rowid').fetchall()
            for name, in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}


# Immutable reads deliberately ignore the adjacent WAL.
main = root / "user.db"
assert (root / "user.db-wal").stat().st_size > 32
with sqlite3.connect(f"file:{main}?immutable=1", uri=True) as db:
    assert not db.execute("SELECT name FROM sqlite_master WHERE name='mark'").fetchall() or \
        not db.execute("SELECT * FROM mark").fetchall(), "mark already checkpointed"

with sqlite3.connect(f"file:{main}?mode=ro", uri=True) as db:
    expected = rows(db)
    profile, = db.execute("SELECT id FROM profile WHERE name='Mira'").fetchone()
    rid, = db.execute("SELECT id FROM round WHERE profile_id=? AND status='active' "
                      "AND quran_data_version=?", (profile, version)).fetchone()
    assert db.execute("SELECT round_id, type, start_word, end_word FROM mark").fetchall() == [
        (rid, "forgot", 14, 14)]
    settings = dict(expected["setting"])
    assert settings["current_profile_id"] == profile and settings["theme"] == "dark"
    assert settings["language"] == "ar" and settings["round_weak_" + rid] == "false"
    print("WAL-only mark confirmed, source row counts", {k: len(v) for k, v in expected.items()})

prefix = f"apps/{package}/"
with tarfile.open(root / "local.tar") as archive:
    names = archive.getnames()
    print("Transport entries", names)
    payload = prefix + "f/SQLite/user.db"
    assert [n for n in names if n not in (prefix + "_manifest", prefix + "_meta")] == [payload]
    assert archive.extractfile(payload).read() == (root / "restored.db").read_bytes()
with sqlite3.connect(f"file:{root}/restored.db?immutable=1", uri=True) as db:
    assert rows(db) == expected
print("Standalone restore matches the transport bytes and all WAL-visible source rows")
