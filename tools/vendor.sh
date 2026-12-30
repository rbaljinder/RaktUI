#!/bin/sh
# Copies Blood's UI toolkit into pkg/, without its tests and the packages RaktUI does not use, and applies RaktUI's patch.
#
# Blood compiles the C of a package it fetches with inline assembly turned off, and the toolkit's Linux host names its
# system libraries with inline assembly, so on Linux it only builds as a member of the workspace. Vendored, it builds the
# same way everywhere and pins the version the renders were compared with.
#
#     tools/vendor.sh /path/to/blood        a checkout of github.com/anomalyco/blood at the tag in workspace.blood
#     tools/vendor.sh /path/to/blood --save after editing pkg/: writes RaktUI's changes to tools/toolkit.patch
set -eu
blood=$1
root=$(cd "$(dirname "$0")/.." && pwd)
here=$root
if [ "${2:-}" = --save ]; then here=$(mktemp -d); fi
rm -rf "$here/pkg"
(cd "$blood" && tar cf - --exclude='*_tests.blood' --exclude=pkg/ui/examples --exclude=pkg/ui/desktop --exclude=pkg/ui/terminal --exclude=pkg/ui/android --exclude=pkg/ui/inbox --exclude=pkg/ui/app --exclude=pkg/abi/export_tests --exclude=pkg/ui/web/js/window_render_test.js pkg/ui pkg/abi) | (cd "$here" && tar xf -)
cp "$blood/LICENSE" "$here/pkg/LICENSE"
(cd "$blood" && git describe --tags --always) > "$here/pkg/VERSION"
# Its tests stay behind, and so do the manifest lines that name them and the package only they use.
find "$here/pkg" -name package.blood | while read -r f; do
    sed -i.bak -e '/test_deps: \[Dep { name: "verify" }\]/d' -e '/Batch { name: "tests"/d' -e 's/, exclude: \["[^]]*_tests\.blood"\]//' -e 's/Dep { name: "\(color\|gpu\|motion\)" }/Dep { name: "\1", source: .Blood }/g' "$f"
    rm "$f.bak"
done
# What RaktUI changes in it, and why: pkg/PATCHES.md, which lives in the patch too.
if [ "$here" = "$root" ]; then
    patch -d "$root" -p1 --no-backup-if-mismatch < "$root/tools/toolkit.patch"
else
    (cd "$here" && ln -s "$root/pkg" new && mv pkg old && diff -ruN old new/ | sed -e 's#^--- old/#--- a/pkg/#' -e 's#^+++ new//*#+++ b/pkg/#' -e '/^diff -ruN/d' | sed -E 's/^((---|\+\+\+) [^\t]*)\t.*/\1/') > "$root/tools/toolkit.patch" || true
    rm -rf "$here"
fi
