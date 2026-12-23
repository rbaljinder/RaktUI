#!/usr/bin/env python3
"""Puts the official SQLite for WebAssembly into DIR/sqlite: web/records/files.py DIR

It comes from npm as published, one version, checked by its hash, with its licence beside it (Apache 2.0; SQLite itself is in
the public domain). A page fetches it only when SQLite is chosen.
"""

import base64
import hashlib
import io
import pathlib
import sys
import tarfile
import urllib.request

VERSION = "3.55.0-build1"
SHA512 = "2ajHNbyUy2uYQRSRJzHOV/AofeV2Cf0EuXg/3oCvlvJa7QXurx2BEn5YiDsCpnUcilXbtc178Tf5um1ZpYZ5BA=="
WANTED = ("index.mjs", "sqlite3-bundler-friendly-", "sqlite3.wasm", "sqlite3-opfs-async-proxy.js", "sqlite3-worker1", "LICENSE.md")


def main():
    out = pathlib.Path(sys.argv[1]) / "sqlite"
    mark = out / "VERSION"
    if mark.exists() and mark.read_text() == VERSION:
        return
    url = f"https://registry.npmjs.org/@sqlite.org/sqlite-wasm/-/sqlite-wasm-{VERSION}.tgz"
    got = urllib.request.urlopen(url).read()
    if base64.b64encode(hashlib.sha512(got).digest()).decode() != SHA512:
        raise SystemExit(f"{url} is not what it was")
    out.mkdir(parents=True, exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(got)) as tar:
        for file in tar:
            name = pathlib.PurePosixPath(file.name)
            if str(name.parent) == "package/dist" and name.name.startswith(WANTED):
                (out / name.name).write_bytes(tar.extractfile(file).read())
    mark.write_text(VERSION)


if __name__ == "__main__":
    main()
