#!/usr/bin/env python3
"""Writes docs/components.json: every component as data, for editors, generators and coding agents. The signatures are the compiler's.

    python3 tools/components.py            after a change to what a component takes
    python3 tools/components.py --check    says whether the file is still right

One line for each component, type and method, so that a diff of the file is a diff of what an app can call:
    components  name, call, about, params (name, type, `mut` or `move`, default), and gives where it returns something
    types       what those take and tell, by name: a struct's fields (name, type, default, about) or an enum's cases (name, takes, about),
                `copy` where the type is, and `does`, what an app can call on it
    functions   what else an app calls by its own name: dates, numbers, files, pictures; as a component, without the view
    traits      what an app, a look or a record says of itself, as it is written
    icons       the names in `raktui.icons`
    looks       the names `raktui.Theme.load` knows"""
import json, pathlib, re, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'docs/components.json'
OPEN, SHUT = '([{', ')]}'


def blood(*words):
    got = subprocess.run(['blood', '--json', *words], cwd=root, capture_output=True, text=True)
    if got.returncode:
        sys.exit(got.stdout + got.stderr)
    return json.loads(got.stdout)


def split(s, by=',\n'):
    """`s` at each of `by` that is in no bracket, string or remark."""
    parts, at, deep, bar, i = [], 0, 0, False, 0
    while i < len(s):
        c = s[i]
        if c == '"':
            i += 1
            while s[i] != '"':
                i += 2 if s[i] == '\\' else 1
        elif s.startswith('//', i):
            i = s.find('\n', i) if '\n' in s[i:] else len(s)
            continue
        elif c in OPEN or (c == '<'):
            deep += 1
        elif c in SHUT or (c == '>' and s[i - 1] not in '-='):
            deep -= 1
        elif c == '|':
            bar = not bar
        elif c in by and not deep and not bar:
            parts.append(s[at:i])
            at = i + 1
        i += 1
    return [p.strip() for p in parts + [s[at:]] if p.strip()]


def full(kind, own):
    """A type as an app writes it."""
    return re.sub(r'(?<![\w.])([A-Z]\w*)', lambda m: f'raktui.{m[1]}' if f'raktui.{m[1]}' in own else m[1], kind)


def named(words, own):
    """`name: Type = default`, in parts."""
    how, _, rest = words.partition(':')
    first = split(rest, '=')
    mark = how.split()
    one = {'name': mark[-1], 'type': full(first[0], own)}
    if mark[0] in ('mut', 'move') and len(mark) > 1:
        one['how'] = mark[0]
    if len(first) > 1:
        one['default'] = full(rest.split('=', 1)[1].strip(), own)
    return one


def signature(sig, own):
    """What is taken and what is given back."""
    at = sig.index('(')
    deep = 0
    for end in range(at, len(sig)):
        deep += (sig[end] in OPEN) - (sig[end] in SHUT)
        if not deep:
            break
    gives = re.match(r'\s*->\s*(.+?)(?:\s+(?:needs|fails|from)\b.*)?$', sig[end + 1:])
    return [named(p, own) for p in split(sig[at + 1:end])], full(gives[1], own) if gives else None


def described(text, own):
    """A struct's fields or an enum's cases."""
    head, _, rest = text.partition('{')
    kind = 'enum' if re.search(r'^pub enum', head, re.M) else 'struct'
    members, about = [], []
    for part in split(rest[:rest.rindex('}')]):
        lines = part.split('\n')
        about += [l.strip()[3:].strip() for l in lines if l.strip().startswith('///')]
        words = '\n'.join(l for l in lines if not l.strip().startswith('//')).strip()
        if not words:
            continue
        if kind == 'struct':
            if words.startswith('pub '):
                members.append({**named(words[4:], own), **({'about': ' '.join(about)} if about else {})})
        else:
            m = re.match(r'(\w+)\s*(?:([({])(.*)[)}])?', words, re.S)
            one = {'name': m[1]}
            if m[2] == '{':
                one['takes'] = [named(p, own) for p in split(m[3])]
            elif m[2]:
                one['takes'] = [{'type': full(p, own)} for p in split(m[3])]
            members.append({**one, **({'about': ' '.join(about)} if about else {})})
        about = []
    return {'kind': kind, **({'copy': True} if re.search(r'@derive\([^)]*\bCopy\b', head) else {}), 'fields' if kind == 'struct' else 'cases': members}


def book():
    mine = [d for d in blood('map', 'raktui', '--sig', '--docs', '--limit', '100000')['sigs'] if d['sig'].startswith('pub ') and d['name'].startswith('raktui.')]
    own = {d['name'] for d in mine if d['kind'] in ('struct', 'enum')}
    components, does, functions = [], {}, []
    for d in mine:
        if d['kind'] != 'fn':
            continue
        name = d['name'].removeprefix('raktui.')
        params, gives = signature(d['sig'], own)
        one = {'name': name, 'call': d['name'], 'about': ' '.join(d.get('doc', '').split()), 'params': params, **({'gives': gives} if gives else {})}
        if '.' in name:
            does.setdefault('raktui.' + name.rsplit('.', 1)[0], []).append(one)
        elif params and params[0].get('how') == 'mut' and params[0]['type'].startswith('ui.View<'):
            components.append(one)
        else:
            functions.append(one)
    traits = [{'name': d['name'], 'about': ' '.join(d.get('doc', '').split())} for d in mine if d['kind'] == 'trait']
    if traits:
        got = blood('show', *[t['name'] for t in traits])
        text = {d['name']: d['text'] for d in (got['items'] if 'items' in got else [got])}
        for t in traits:
            t['text'] = '\n'.join(l if l.strip().startswith('//') else full(l, own) for l in text[t['name']][text[t['name']].index('pub trait'):].strip().split('\n'))
    # The types any of these takes or tells, and whatever those are made of or can do.
    wanted, seen = re.findall(r'raktui\.[A-Z]\w*', json.dumps([components, functions, traits])), {}
    text = {d['name']: d for d in mine}
    while wanted:
        new = sorted({t for t in wanted if t in own and t not in seen})
        if not new:
            break
        got = blood('show', *new)
        for d in got['items'] if 'items' in got else [got]:
            seen[d['name']] = described(d['text'], own)
        # What a look is made of is for looks, not for an app: docs/theming.md.
        if 'raktui.Theme' in seen:
            seen['raktui.Theme'].pop('fields', None)
        wanted = [t for n in new for t in re.findall(r'raktui\.[A-Z]\w*', json.dumps([seen[n], does.get(n, [])]))]
    types = [{'name': n, 'about': ' '.join(text[n].get('doc', '').split()), **seen[n], **({'does': sorted(does[n], key=lambda x: x['name'])} if n in does else {})} for n in sorted(seen)]
    icons = re.findall(r'^pub const (\w+): str', (root / 'raktui/core/icon_names.blood').read_text(), re.M)
    looks = re.findall(r'"(\w+)"', re.search(r'^pub const LOOKS.*', (root / 'raktui/core/theme.blood').read_text(), re.M)[0])
    line = lambda x: json.dumps(x, ensure_ascii=False)
    rows = lambda xs: '[\n' + ',\n'.join(map(line, xs)) + '\n]'
    return '{\n"components": %s,\n"types": %s,\n"functions": %s,\n"traits": %s,\n"icons": %s,\n"looks": %s\n}\n' % (rows(sorted(components, key=lambda c: c['name'])), rows(types), rows(sorted(functions, key=lambda c: c['name'])), rows(sorted(traits, key=lambda c: c['name'])), line(icons), line(looks))


if __name__ == '__main__':
    now = book()
    if '--check' in sys.argv:
        if not out.exists() or out.read_text() != now:
            sys.exit('docs/components.json is not what the components are now: python3 tools/components.py')
        print('docs/components.json is right')
    else:
        out.write_text(now)
        got = json.loads(now)
        print(f"{len(got['components'])} components, {len(got['types'])} types, {len(got['icons'])} icons, {len(now) // 1024} KB")
