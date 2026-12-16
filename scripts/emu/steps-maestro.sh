# shellcheck shell=bash
# Sourced by session.sh on a disposable phone AVD. The flow clears app data.
export PATH="$HOME/.maestro/bin:$ANDROID_HOME/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
maestro test --device "${EMU_SERIAL:-emulator-5554}" --test-output-dir "$SHOTS/maestro" .maestro/
