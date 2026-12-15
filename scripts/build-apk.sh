#!/usr/bin/env bash
# Builds an Android APK locally (Continuous Native Generation: android/ is regenerated).
#
#   scripts/build-apk.sh [debug|release] [abis]
#     debug   (default) dev-client build; loads JS from Metro (`pnpm start`)
#     release JS bundled, signed with the debug keystore: for on-device checks and timing,
#             NOT for the Play Store (see docs/RELEASE.md)
#     abis    default x86_64 (the emulator); "all" = armeabi-v7a,arm64-v8a,x86,x86_64
#
# This server has ~7.6 GB RAM and 4 cores: run it through cw-job, one build at a time:
#   cw-job run --token cpu=x --mem 4G --label "memo-daftar: apk" -- pnpm build:apk debug
set -euo pipefail
cd "$(dirname "$0")/.."

VARIANT="${1:-debug}"
ABIS="${2:-x86_64}"
[[ "$ABIS" == all ]] && ABIS="armeabi-v7a,arm64-v8a,x86,x86_64"
case "$VARIANT" in
  debug) TASK=assembleDebug ;;
  release) TASK=assembleRelease ;;
  *) echo "usage: $0 [debug|release] [abis]" >&2; exit 2 ;;
esac

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export NODE_ENV="$([[ $VARIANT == release ]] && echo production || echo development)"

CI=1 npx expo prebuild --platform android --clean --no-install
echo "sdk.dir=$ANDROID_HOME" > android/local.properties

# Bounded memory: Gradle 2 GB heap, Kotlin daemon 1 GB, 2 workers, no lingering daemons.
cd android
./gradlew "$TASK" \
  --no-daemon --max-workers=2 \
  -Dorg.gradle.jvmargs="-Xmx2g -XX:MaxMetaspaceSize=768m -XX:+HeapDumpOnOutOfMemoryError" \
  -Pkotlin.daemon.jvmargs="-Xmx1g" \
  -Pkotlin.compiler.execution.strategy=in-process \
  -PreactNativeArchitectures="$ABIS"
cd ..

mkdir -p artifacts
SRC="android/app/build/outputs/apk/$VARIANT/app-$VARIANT.apk"
DEST="artifacts/memo-daftar-$VARIANT-$(node -p "require('./package.json').version")-${ABIS//,/-}.apk"
cp "$SRC" "$DEST"
ls -la "$DEST"
sha256sum "$DEST"
