# Memo Daftar · دفتر الحفظ

[![CI on main](https://github.com/hazemelraffiee/memo-daftar/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hazemelraffiee/memo-daftar/actions/workflows/ci.yml)

**A notebook for the person listening to Quran recitation.** The plan is simple. Choose a passage on your
phone and hand it to your listener. They’ll tap the words where you stumble. After each round, you’ll see
your mistakes, recurring weak spots and progress, with hints for similar ayat.

<div dir="rtl" align="right">
<p><strong>دفتر الحفظ تطبيق قيد التطوير لجلسات تسميع القرآن الكريم.</strong>
سيختار الحافظ المقطع ويُناول هاتفه للمُسمِّع ليسجّل الأخطاء عند الكلمات نفسها. وبعد التسميع سيراجع الحافظ أخطاءه ومواضع الضعف المتكرّرة ويتابع تقدّمه، مع تنبيهات للآيات المتشابهة.</p>
<p><strong>نسخة تجريبية للمطوّرين · لم تُنشر بعد.</strong>
يمكن حاليًا تجربة التنقّل والإعدادات بالعربية والإنجليزية والمظهرين الفاتح والداكن. لم تتوفر جلسات التسميع بعد، ولا توجد نسخة عامة للتنزيل أو على متجر Google Play.</p>
<p>نبدأ بأندرويد ثم نخطط لدعم آيفون. ستكون النسخة النهائية مجانية، برواية حفص عن عاصم فقط، وتعمل دون اتصال بالإنترنت أو حسابات أو إعلانات أو تتبّع. يستمع إليك شخص، ولا يتعرّف التطبيق على الصوت. سيبقى سجلّك على هاتفك مع إمكانية النسخ الاحتياطي يدويًا أو عبر نظام التشغيل.</p>
</div>

**Developer preview · no public APK or Play listing.** You can try navigation, language switching
(Arabic RTL and English) and light/dark themes. Round screens are placeholders. The developer rendering
demo uses synthetic text. It is not Quran text.

Android first (API 24+), iOS later. The free production app will work offline with a human listener,
Hafs ‘an ‘Asim only, no speech recognition, accounts, ads or tracking. History will stay on the reciter’s
device with optional manual and OS backups. Development builds connect to Metro.

[Roadmap · خارطة الطريق](docs/ROADMAP.md) · [Product plan · خطة التطبيق](docs/PLAN.md) · [Privacy · الخصوصية](PRIVACY.md)

## Run from source · التشغيل من المصدر

For developers using an x86_64 Android emulator. See [setup and troubleshooting](CONTRIBUTING.md#android)
for Node 22, JDK 17, Android SDK tools and other ABIs. From a clone with one emulator running, use Bash.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm gate
pnpm build:apk debug x86_64
version=$(node -p "require('./package.json').version")
adb install -r "artifacts/memo-daftar-debug-$version-x86_64.apk"
adb reverse tcp:8081 tcp:8081
pnpm start
```

Open the installed Memo Daftar development client and enter `http://127.0.0.1:8081`.
The debug APK is for local development only.

## Help · المساعدة

- [Report an accuracy issue · الإبلاغ عن خطأ في النص أو البيانات](https://github.com/hazemelraffiee/memo-daftar/issues/new?template=1-quran-data.yml)
  — [accuracy review · منهج المراجعة](docs/QURAN-REVIEW.md). لا تنسخ النص ولا ترفق صورًا له.
- [Report a bug · الإبلاغ عن خلل](https://github.com/hazemelraffiee/memo-daftar/issues/new?template=2-bug.yml) ·
  [Suggest a feature · اقتراح ميزة](https://github.com/hazemelraffiee/memo-daftar/issues/new?template=3-feature.yml) ·
  [Contribute or translate · المساهمة أو الترجمة](CONTRIBUTING.md)
- [Report a vulnerability privately · الإبلاغ الخاص عن ثغرة](SECURITY.md) ·
  [Code of conduct · قواعد السلوك](CODE_OF_CONDUCT.md) · [Privacy · الخصوصية](PRIVACY.md)
  Keep personal data and security details private. لا تنشر البيانات الشخصية أو تفاصيل الثغرات علنًا.

## Credits and licenses · المصادر والتراخيص

**Code · الشفرة** — [MIT](LICENSE). Third-party fonts and data retain their own terms.

**Bundled fonts · الخطوط المرفقة**

- KFGQPC HAFS Uthmanic Script v2.2, © King Fahd Glorious Quran Printing Complex,
  [unmodified font and license](assets/fonts/kfgqpc/LICENSE.txt).
- [IBM Plex Sans Arabic](https://github.com/IBM/plex) for the UI, [SIL OFL 1.1](assets/fonts/ibm-plex-sans-arabic/OFL.txt).

**Planned sources, pending review · مصادر قيد المراجعة** — No Quran database ships in this preview.

- Quran text candidate under the plan — KFGQPC Hafs, King Fahd Glorious Quran Printing Complex.
  [Tanzil](https://tanzil.net) is a proposed cross-check only.
- Mutashabihat data: [Quranpedia.net](https://quranpedia.net), dump version 2026-12-12.

See [source records and checksums](docs/DATA-SOURCES.md) and [current approval status](docs/DECISIONS.md#p1-decisions-and-evidence).
