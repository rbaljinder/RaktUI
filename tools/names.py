#!/usr/bin/env python3
"""Writes raktui/parts/names.blood, the parts by the names a look calls them by, from the other files there. `--check` only says whether it is
as it would be written."""
import pathlib, re, sys

folder = pathlib.Path(__file__).resolve().parent.parent / 'raktui/parts'
areas = re.findall(r'"(\w+)"', (folder / 'areas.blood').read_text().split('= [')[1])
lines = []
for i, area in enumerate(areas):
    file = folder / f'{area}.blood'
    at = {}
    if file.exists():
        for name, of, ix in re.findall(r'pub const (\w+): raktui\.PartId = raktui\.PartId \{ area: (\d+), ix: (\d+) \}', file.read_text()):
            assert int(of) == i, (area, name)
            at.setdefault(int(ix), name)
    # A series has one name: the parts after its first are left empty.
    lines.append('    "' + ' '.join(at.get(n, '-') for n in range(max(at, default=-1) + 1)) + '",')
said = '''/// The names of the parts, in the order of their numbers, for `raktui.matches` to say which are off. Written by tools/names.py.
namespace raktui.parts

const NAMES: [str; %d] = [
%s
]
''' % (len(areas), '\n'.join(lines))
said += '''
/// What a look calls `id`: `button.FACE_PRIMARY_MD`, or the name of its series and how far into it the part is.
pub fn name_of(id: raktui.PartId) -> str {
    let area = id.area.to_u64()
    if area >= NAMES.len() { return "" }
    let all = NAMES[area].split(" ")
    let at = id.ix.to_u64()
    if at >= all.len() { return "" }
    let first = at
    while first > 0 && all[first] == "-" { first -= 1 }
    if first == at { "${AREAS[area]}.${all[at]}" } else { "${AREAS[area]}.${all[first]}.plus(${at - first})" }
}
'''
file = folder / 'names.blood'
if '--check' in sys.argv:
    if not file.exists() or file.read_text() != said: sys.exit('raktui/parts/names.blood is behind: run python3 tools/names.py')
    print('every part has its name')
else:
    file.write_text(said)
    print(f'{sum(len(l.split()) for l in lines)} names, {len(said) // 1024} KB')
