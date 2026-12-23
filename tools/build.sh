#!/bin/sh
# Builds the gallery to .artifacts/gallery.
set -eu
cd "$(dirname "$0")/.."
export PATH="$HOME/.blood/bin:$PATH"
[ -n "${BLOOD_CC:-}" ] || { [ "$(uname)" = Linux ] && command -v clang-20 >/dev/null && export BLOOD_CC=clang-20; } || true
mkdir -p .artifacts
# So that nothing measures the last build when this one fails.
rm -f .artifacts/gallery
exec blood build gallery.main -o .artifacts/gallery "$@"
