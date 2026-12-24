#!/usr/bin/env python3
"""Checks that every look has a measurement for every part the widgets name: `tools/extract.mjs` was run for all looks since
the parts last changed. A look left behind draws one part with another's sizes. `tools/names.py` has the parts' names."""
import pathlib, re, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
behind = []
for parts in sorted((root / 'raktui/parts').glob('*.blood')):
    named = [int(n) for n in re.findall(r'PartId \{ area: \d+, ix: (\d+) \}', parts.read_text())]
    if not named: continue
    area = re.search(r'parts of `(\w+)`', parts.read_text())[1]
    for look in sorted((root / 'assets/themes').iterdir()):
        table = look / f'{area}.txt'
        measured = int(table.open().readline().split()[1]) if table.exists() else 0
        if measured != max(named) + 1: behind.append(f'{area} in {look.name}: {measured} of {max(named) + 1} parts')
print('\n'.join(behind) or 'every look is measured')
named = subprocess.run([sys.executable, str(root / 'tools/names.py'), '--check']).returncode
sys.exit(1 if behind or named else 0)
