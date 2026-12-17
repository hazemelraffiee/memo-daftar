package io.github.hazemelraffiee.memodaftar;

import android.app.backup.BackupAgentHelper;
import android.app.backup.FullBackupDataOutput;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteException;

import java.io.File;
import java.io.IOException;

// Android runs full backup in restricted mode, without the React Native application.
// Keep backupInForeground disabled so there is no writer between checkpoint and copy.
public final class DaftarBackupAgent extends BackupAgentHelper {
    @Override
    public void onFullBackup(FullBackupDataOutput output) throws IOException {
        File database = new File(getFilesDir(), "SQLite/user.db");
        if (database.isFile()) {
            checkpoint(database);
        }
        super.onFullBackup(output);
    }

    private static void checkpoint(File database) throws IOException {
        // Never create a missing database, add android_metadata or use Android's
        // default corruption handler (which can delete the user's database).
        int flags = SQLiteDatabase.OPEN_READWRITE | SQLiteDatabase.NO_LOCALIZED_COLLATORS
                | SQLiteDatabase.ENABLE_WRITE_AHEAD_LOGGING;
        try (SQLiteDatabase db = SQLiteDatabase.openDatabase(database.getPath(), null, flags,
                ignored -> { throw new SQLiteException("Cannot checkpoint damaged user database"); });
             Cursor result = db.rawQuery("PRAGMA wal_checkpoint(TRUNCATE)", null)) {
            // Success reports zero busy, zero frames left and zero frames copied after truncate.
            if (!result.moveToFirst() || result.getInt(0) != 0
                    || result.getInt(1) != 0 || result.getInt(2) != 0) {
                throw new IOException("Incomplete user database checkpoint");
            }
        }
    }
}
