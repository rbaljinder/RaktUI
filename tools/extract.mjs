#!/usr/bin/env node
/* Reads what each part of an area computes to in a browser wearing each look, and writes the tables the Blood widgets
   draw from.

     node tools/extract.mjs button            every look, palette and mode of one area
     node tools/extract.mjs button --look workshop,lumen    only those looks (the others' tables stay as they are)
     node tools/extract.mjs --theme ../app/theme.ts         the looks that file defines, in every area, and their fonts
     node tools/extract.mjs --roots --look lumen            what its numbers hang on (tools/roots.mjs), not the numbers

   Writes assets/themes/<look>-<mode>/<area>.txt and raktui/parts/<area>.blood. The format is read by raktui/core/table.blood. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { args, browser, forced, forcedOn, RAKT, LOOKS, MODES, open, PALETTES, serve, STATES, themeFile } from './lib.mjs';
import { withBlood } from './blood.mjs';
import { AREAS } from './areas.mjs';
import { KNOBS, measure, tokens, valued, written } from './roots.mjs';

const { flags, rest } = args();
let looks = flags.look ? flags.look.split(',') : LOOKS;
/* The palettes each look of --theme has. A look of mistri's has all of PALETTES. */
const palettes = {};
/* The families whose files the theme brings, by the name CSS gives them. */
const brought = {};

/* Runs in the page: every part's computed style, colours flattened onto what is behind them. */
function read(parts) {
  const canvas = (window.__c ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true }));
  const memo = (window.__m ??= new Map());
  const parse = (css) => {
    let c = memo.get(css);
    if (c) return c;
    let m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(css);
    if (m) c = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    else if ((m = /^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)$/.exec(css)))
      c = [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]].map((v, i) => (i < 3 ? Math.min(255, Math.max(0, v)) : v));
    else {
      /* oklab() and the rest: the canvas knows them; the alpha is written last. */
      const alpha = /\/ ([\d.]+)\)$/.exec(css);
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = css.replace(/ \/ [\d.]+\)$/, ')');
      canvas.fillRect(0, 0, 1, 1);
      const d = canvas.getImageData(0, 0, 1, 1).data;
      c = [d[0], d[1], d[2], alpha ? +alpha[1] : 1];
    }
    memo.set(css, c);
    return c;
  };
  const over = (b, f) => [0, 1, 2].map((i) => b[i] * (1 - f[3]) + f[i] * f[3]).concat(1);
  const mix = (b, f, o) => [0, 1, 2].map((i) => b[i] * (1 - o) + f[i] * o).concat(1);
  /* An element's own fill, with the tint a flat gradient lays over it: how a row colours the cells that stay in place. */
  const fill = (s) => {
    const flat = /^linear-gradient\((.+), \1\)$/.exec(s.backgroundImage.replace(/, none$/, ''));
    const own = parse(s.backgroundColor);
    if (!flat) return own;
    const tint = parse(flat[1]);
    return own[3] === 0 ? tint : over(own, tint);
  };
  /* Asked again for every colour of every part, of ancestors most of them share. */
  const kept = (f) => { const all = new Map(); return (el) => { let v = all.get(el); if (v === undefined) all.set(el, (v = f(el))); return v; }; };
  /* What is seen through an element: its ancestors' fills, one over the other. */
  const behind = kept((el) => {
    if (!el || el === document) return [255, 255, 255, 1];
    const s = getComputedStyle(el);
    const under = behind(el.parentElement);
    const own = over(under, fill(s));
    const o = +s.opacity;
    return o < 1 ? mix(under, own, o) : own;
  });
  const raw = kept((n) => (n ? over(raw(n.parentElement), fill(getComputedStyle(n))) : [255, 255, 255, 1]));
  const faded = kept((n) => {
    if (!n) return [];
    const o = +getComputedStyle(n).opacity;
    return o < 1 ? [[n.parentElement, o], ...faded(n.parentElement)] : faded(n.parentElement);
  });
  /* A colour painted by el (over its own fill, for ink), as it ends up on screen. */
  const seen = (el, pseudo, color, onFill) => {
    const c = parse(color);
    if (c[3] === 0) return null;
    const s = getComputedStyle(el, pseudo || undefined);
    const parent = pseudo ? el : el.parentElement;
    /* Inside faded groups: compose as painted, then fade each group onto what is behind it. */
    const fades = [...(+s.opacity < 1 ? [[parent, +s.opacity]] : []), ...faded(parent)];
    let under = raw(parent);
    if (onFill) under = over(under, parse(s.backgroundColor));
    let out = over(under, c);
    for (const [p, o] of fades) out = mix(behind(p), out, o);
    return out;
  };
  const px = (v) => (v === 'auto' || v === 'none' || v === 'normal' || v === '' ? 0 : parseFloat(v) || 0);
  const hex = (c) => (c ? (window.__exact ? c.slice(0, 3).join(',') : c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')) : '-');
  /* A solid shadow is flattened like any colour: onto what is behind the element, or onto its own fill for an inset one.
     A blurred one keeps its colour, and its alpha as far as the element and what it stands in let it through: an element
     that waits for the pointer at opacity 0 has none. */
  const strength = (el, pseudo) => {
    let o = pseudo ? +getComputedStyle(el, pseudo).opacity : 1;
    for (let n = el; n; n = n.parentElement) o *= +getComputedStyle(n).opacity;
    return o;
  };
  const shadows = (el, pseudo, text) => {
    if (!text || text === 'none') return [];
    const through = strength(el, pseudo);
    if (through === 0) return [];
    return text.split(/,(?![^(]*\))/).map((one) => {
      const color = /(rgba?\([^)]*\)|color\([^)]*\)|okl\w+\([^)]*\))/.exec(one)[0];
      const n = one.replace(color, '').replace('inset', '').trim().split(/\s+/).map(px);
      let c = parse(color);
      const inset = /inset/.test(one);
      if (!n[2] && c[3] > 0) c = seen(el, pseudo, color, inset);
      return { c: hex(c), a: n[2] ? c[3] * through : c[3], n, inset };
    }).filter((s) => s.a > 0 && (s.n[0] || s.n[1] || s.n[2] || s.n[3]));
  };
  /* Drawn away from where the layout put it: a raised key, a pressed one. */
  const shift = (s) => {
    let x = 0, y = 0;
    if (s.position === 'relative') { x = px(s.left) || -px(s.right); y = px(s.top) || -px(s.bottom); }
    if (s.translate !== 'none') { const t = s.translate.split(' ').map(px); x += t[0]; y += t[1] ?? 0; }
    const m = /^matrix\(([^)]*)\)$/.exec(s.transform);
    if (m) { const k = m[1].split(',').map(Number); x += k[4]; y += k[5]; }
    return [x, y];
  };
  /* The border box of a pseudo-element, which has no rectangle to ask for. */
  const own = (s) => {
    const add = (...sides) => (s.boxSizing === 'border-box' ? 0 : sides.reduce((sum, k) => sum + px(s[`padding${k}`]) + px(s[`border${k}Width`]), 0));
    return { w: px(s.width) + add('Left', 'Right'), h: px(s.height) + add('Top', 'Bottom') };
  };
  const out = {};
  for (const [name, spec] of Object.entries(parts)) {
    const el = document.querySelector(spec.sel);
    if (!el) { out[name] = null; continue; }
    const s = getComputedStyle(el, spec.pseudo || undefined);
    const r = el.getBoundingClientRect();
    /* SVG paints with fill and stroke: a drawing's text gives its colour and, as padding, how far its baseline is below its
       box; a shape its fill, and its stroke as a border, whose dash and space are the gap. */
    const drawn = !!el.ownerSVGElement && !spec.pseudo;
    const words = drawn && el.localName === 'text';
    const paint = (css) => (/^(none|url)/.test(css) ? 'rgba(0, 0, 0, 0)' : css);
    const zoomless = drawn || (el.offsetWidth && !spec.pseudo) ? { w: r.width, h: r.height } : own(s);
    const at = spec.pseudo
      ? { x: px(s.left), y: px(s.top) }
      : (() => { const p = el.parentElement?.getBoundingClientRect() ?? r; return { x: r.left - p.left, y: r.top - p.top }; })();
    const gradient = /^linear-gradient\((.*)\)$/.exec(s.backgroundImage);
    let grad = null;
    if (gradient) {
      const stops = [...gradient[1].matchAll(/(rgba?\([^)]*\)|color\([^)]*\)|okl\w+\([^)]*\))/g)].map((m) => hex(seen(el, spec.pseudo, m[0], true) ?? seen(el, spec.pseudo, s.backgroundColor, false)));
      const deg = /^(-?[\d.]+)deg/.exec(gradient[1]);
      if (stops.length >= 2) grad = { from: stops[0], to: stops.at(-1), horizontal: /^to right/.test(gradient[1]) || (deg && deg[1] === '90') ? 1 : 0 };
    }
    const shadow = shadows(el, spec.pseudo, s.boxShadow);
    /* CSS cuts a shadow out from under its box, so a box with no fill of its own shows the ground there. */
    const cut = shadow.some((o) => !o.inset) && parse(s.backgroundColor)[3] === 0;
    const absent = s.display === 'none' || (drawn && s.opacity === '0') || s.visibility === 'hidden' || (spec.pseudo && (s.content === 'none' || s.content === 'normal'));
    const ink = words ? paint(s.fill) : s.webkitTextFillColor && s.webkitTextFillColor !== s.color ? s.webkitTextFillColor : s.color;
    out[name] = {
      absent,
      box: [zoomless.w, zoomless.h, at.x, at.y],
      pad: words ? [el.y.baseVal[0].value - el.getBBox().y, 0, 0, 0] : [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(px),
      edge: drawn ? Array(4).fill(words || s.stroke === 'none' ? 0 : px(s.strokeWidth)) : ['Top', 'Right', 'Bottom', 'Left'].map((k) => (/none|hidden/.test(s[`border${k}Style`]) ? 0 : px(s[`border${k}Width`]))),
      dashed: /dashed|dotted/.test(s.borderTopStyle),
      radius: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((v) =>
        /%/.test(v) ? (parseFloat(v) / 100) * Math.min(zoomless.w, zoomless.h) : px(v)),
      gap: drawn && s.strokeDasharray !== 'none' ? s.strokeDasharray.split(',').map(px).concat(0).slice(0, 2) : [px(s.columnGap), px(s.rowGap)],
      margin: [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].map(px),
      bg: hex(cut ? raw(spec.pseudo ? el : el.parentElement) : seen(el, spec.pseudo, drawn && !words ? paint(s.fill) : s.backgroundColor, false)),
      fg: hex(seen(el, spec.pseudo, ink, true)),
      ec: ['Top', 'Right', 'Bottom', 'Left'].map((k) => hex(seen(el, spec.pseudo, drawn ? paint(s.stroke) : s[`border${k}Color`], true))),
      shadow,
      shift: shift(s),
      outline: /none/.test(s.outlineStyle) || px(s.outlineWidth) === 0 ? null : { w: px(s.outlineWidth), off: px(s.outlineOffset), c: hex(seen(el, spec.pseudo, s.outlineColor, false)) },
      grad,
      size: px(s.fontSize),
      lead: s.lineHeight === 'normal' ? 0 : px(s.lineHeight),
      track: s.letterSpacing === 'normal' ? 0 : px(s.letterSpacing),
      family: s.fontFamily,
      weight: +s.fontWeight,
      italic: s.fontStyle === 'italic',
      numeric: s.fontVariantNumeric,
      features: s.fontFeatureSettings,
      caps: s.textTransform,
      align: s.textAlign,
      line: s.textDecorationLine,
      prose: !!spec.prose,
      ...(window.__exact ? { behind: hex(raw(spec.pseudo ? el : el.parentElement)) } : {}),
    };
  }
  return out;
}

const FAMILY = [
  [/^"?Barlow Semi Condensed/, 'barlowsc'], [/^"?Barlow/, 'barlow'], [/^"?Inter\b/, 'inter'], [/^"?Manrope/, 'manrope'], [/^"?Newsreader/, 'newsreader'],
  [/^"?Onest/, 'onest'], [/^"?Gabarito/, 'gabarito'], [/^"?Geist Mono/, 'geistmono'], [/^["']?IBM Plex Mono/, 'plexmono'],
  [/^"?Helvetica/, 'sys.helvetica'], [/^(ui-monospace|monospace|"?SF Mono|Menlo)(?!.*JetBrains)/, 'sys.menlo'], [/^(ui-monospace|monospace|"?SF Mono|Menlo)/, 'sys.mono'], [/./, 'sys.sans'],
];
/* A face the generator cuts (tools/fonts.py): family, weight, features, tracking in thousandths of an em, and for
   prose the line height in thousandths. */
function face(p) {
  const family = brought[/^["']?([^"',]+)/.exec(p.family)[1]] ?? FAMILY.find(([re]) => re.test(p.family))[1];
  const on = new Set();
  if (/tabular-nums/.test(p.numeric)) on.add('tnum');
  if (/lining-nums/.test(p.numeric)) on.add('lnum');
  if (/slashed-zero/.test(p.numeric)) on.add('zero');
  for (const m of p.features.matchAll(/"(\w{4})"(?: (\w+))?/g)) if (m[2] !== '0' && m[2] !== 'off') on.add(m[1]);
  const em = p.size ? Math.round((p.track / p.size) * 1000) : 0;
  const lead = p.prose && p.lead ? Math.round((p.lead / p.size) * 1000) : 0;
  return [family, Math.round(p.weight), [...on].sort().join('+') || '-', em, lead, p.italic ? 'i' : '-'].join('/');
}

const q = (v) => Math.round(v * 64);
function table(byPalette, line = (l) => l) {
  const colors = [], colorAt = new Map(), faces = [], lines = [];
  const color = (values) => {
    if (values.every((v) => v === '-')) return -1;
    const text = values.every((v) => v === values[0]) ? values[0] : line(values.join(' '));
    if (!colorAt.has(text)) { colorAt.set(text, colors.length); colors.push(text); }
    return colorAt.get(text);
  };
  const first = byPalette[0];
  Object.keys(first.rest).forEach((name, index) => {
    let restLine;
    ['rest', ...STATES].forEach((state, stateIndex) => {
      const all = byPalette.map((p) => p[state]?.[name]);
      const p = all[0];
      if (!p) { if (state === 'rest') lines.push(`p ${index} 0 0`); return; }
      const c = (get) => color(all.map((one) => (one && get(one)) || '-'));
      const f = face(p);
      if (!faces.includes(f)) faces.push(f);
      const flags = (p.absent ? 1 : 0) | (p.caps === 'uppercase' ? 2 : 0) | (/underline/.test(p.line) ? 4 : 0) | (/line-through/.test(p.line) ? 8 : 0)
        | (p.align === 'center' ? 16 : /right|end/.test(p.align) ? 32 : 0) | (p.dashed ? 64 : 0);
      const body = [
        ...p.box.map(q), ...p.pad.map(q), ...p.edge.map(q), ...p.radius.map((r) => q(Math.min(r, 9999))), ...p.gap.map(q), ...p.margin.map(q), ...p.shift.map(q),
        c((o) => o.bg), c((o) => o.fg), ...[0, 1, 2, 3].map((i) => c((o) => o.ec[i])),
        faces.indexOf(f), q(p.size), q(p.lead || 0), q(p.track), flags,
        ...(p.outline ? [q(p.outline.w), q(p.outline.off), c((o) => o.outline?.c)] : [0, 0, -1]),
        ...(p.grad ? [c((o) => o.grad?.from), c((o) => o.grad?.to), p.grad.horizontal] : [-1, -1, 0]),
        p.shadow.length,
        ...p.shadow.flatMap((s, i) => [c((o) => o.shadow[i]?.c ?? s.c), Math.round(s.a * 1000), ...[0, 1, 2, 3].map((k) => q(s.n[k] ?? 0)), s.inset ? 1 : 0]),
      ].join(' ');
      if (state === 'rest') { restLine = body; lines.push(`p ${index} 0 1 ${body}`); }
      else if (body !== restLine) lines.push(`p ${index} ${stateIndex} 1 ${body}`);
    });
  });
  return [`a ${Object.keys(first.rest).length}`, ...colors.map((c) => `c ${c}`), ...faces.map((f) => `f ${f}`), ...lines].join('\n') + '\n';
}

const server = await serve();
const b = await browser();
if (themeFile) {
  const page = await b.newPage();
  await open(page, server.origin, 'button');
  const { themes, fonts } = await page.evaluate(() => window.rakt.own());
  Object.assign(palettes, Object.fromEntries(themes));
  await page.close();
  looks = flags.look ? looks : Object.keys(palettes);
  const files = {};
  for (const [family, weights] of Object.entries(fonts)) {
    brought[family] = `own.${family.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    files[brought[family]] = Object.fromEntries(Object.entries(weights).map(([w, path]) => [w, resolve(dirname(themeFile), path)]));
  }
  if (Object.keys(files).length) writeFileSync(`${RAKT}/assets/fonts/own.json`, JSON.stringify(files, null, 1) + '\n');
}
for (const areaName of rest.length ? rest : themeFile || flags.roots ? AREAS : []) {
  const ix = AREAS.indexOf(areaName);
  if (ix < 0) throw new Error(`${areaName} is not in tools/areas.mjs`);
  let names;
  const work = [...looks];
  const roots = {};
  const run = async () => {
    const page = await b.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
    const cdp = await page.context().newCDPSession(page);
    /* The sheet of plain cells, then each solo cell: a part is read from whichever page holds it. */
    await open(page, server.origin, areaName, { look: work[0] });
    const { parts, cells } = await page.evaluate(() => ({ parts: window.rakt.parts, cells: window.rakt.cells }));
    const specs = Object.fromEntries(Object.entries(parts).map(([n, p]) => [n, typeof p === 'string' ? { sel: p } : p]));
    names ??= Object.keys(specs);
    mkdirSync(`${RAKT}/assets/cells`, { recursive: true });
    if (!flags.roots) writeFileSync(`${RAKT}/assets/cells/${areaName}.txt`, cells.map((c) => `${c.id} ${c.w} ${c.h} ${c.solo ? 1 : 0}\n`).join(''));
    const solos = cells.filter((c) => c.solo);
    const pages = [];
    const claimed = new Set();
    for (const cell of [null, ...solos]) {
      if (!cell && cells.length === solos.length) continue;
      const pg = cell ? await b.newPage({ viewport: { width: cell.w, height: cell.h }, deviceScaleFactor: 2 }) : page;
      const session = cell ? await pg.context().newCDPSession(pg) : cdp;
      if (cell) await open(pg, server.origin, areaName, { cell: cell.id, look: work[0] });
      const here = await pg.evaluate((s) => Object.entries(s).filter(([, p]) => document.querySelector(p.sel)).map(([n]) => n), specs);
      const mine = Object.fromEntries(here.filter((n) => !claimed.has(n)).map((n) => [n, specs[n]]));
      Object.keys(mine).forEach((n) => claimed.add(n));
      if (!Object.keys(mine).length) { if (cell) await pg.close(); continue; }
      pages.push({ pg, session, mine });
    }
    const missing = names.filter((n) => !claimed.has(n));
    if (missing.length && work.length === looks.length) console.error(`${areaName}: no element for ${missing.join(', ')}`);
    for (let look; (look = work.shift()); ) {
      const wears = palettes[look] ?? PALETTES;
      const got = Object.fromEntries(MODES.map((m) => [m, wears.map(() => ({ rest: Object.fromEntries(names.map((n) => [n, null])) }))]));
      for (const { pg, session, mine } of pages) {
        await session.send('DOM.enable');
        await session.send('CSS.enable');
        const { root } = await session.send('DOM.getDocument');
        const liveOnes = Object.fromEntries(Object.entries(mine).filter(([, p]) => p.states));
        const nodes = [];
        if (flags.roots) await pg.evaluate(() => { window.__exact = true; window.__m = undefined; });
        for (const [selector, within] of forcedOn(liveOnes)) {
          const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
          for (const nodeId of nodeIds) nodes.push([nodeId, within]);
        }
        for (const state of ['rest', ...STATES]) {
          if (state !== 'rest' && !nodes.length) break;
          for (const [nodeId, within] of nodes) await session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: forced(state, within) });
          if (flags.roots) {
            for (const mode of MODES) {
              await pg.evaluate(([l, m]) => window.rakt.dress(l, null, m), [look, mode]);
              const found = await measure(pg, read, state === 'rest' ? mine : liveOnes, KNOBS, await pg.evaluate(tokens, KNOBS), state === 'rest' && mode === 'light' ? undefined : roots[look].light.rest);
              Object.assign((((roots[look] ??= {})[mode] ??= {})[state] ??= {}), found);
            }
            continue;
          }
          for (const mode of MODES)
            for (const [i, palette] of wears.entries()) {
              await pg.evaluate(([l, p, m]) => window.rakt.dress(l, p, m), [look, palette, mode]);
              const r = await pg.evaluate(read, state === 'rest' ? mine : liveOnes);
              Object.assign((got[mode][i][state] ??= {}), r);
            }
        }
        for (const [nodeId] of nodes) await session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
      }
      for (const mode of flags.roots ? MODES : []) {
        const dir = `${RAKT}/assets/roots/${look}-${mode}`;
        mkdirSync(dir, { recursive: true });
        writeFileSync(`${dir}/${areaName}.txt`, written(names, ['rest', ...STATES].map((s) => roots[look][mode][s])));
        const values = [];
        for (const palette of wears) {
          await pages[0].pg.evaluate(([l, p, m]) => window.rakt.dress(l, p, m), [look, palette, mode]);
          values.push(await pages[0].pg.evaluate(tokens, KNOBS));
        }
        writeFileSync(`${dir}/given.txt`, valued(KNOBS, values));
      }
      for (const mode of flags.roots ? [] : MODES) {
        const dir = `${RAKT}/assets/themes/${look}-${mode}`;
        mkdirSync(dir, { recursive: true });
        writeFileSync(`${dir}/${areaName}.txt`, table(got[mode], palettes[look] ? undefined : withBlood));
        if (palettes[look]) writeFileSync(`${dir}/palettes.txt`, wears.join('\n') + '\n');
      }
      console.log(`${areaName} ${look}`);
    }
    for (const { pg } of pages) if (pg !== page) await pg.close();
    await page.close();
  };
  await Promise.all(Array.from({ length: Math.min(+(flags.jobs ?? 3), looks.length) }, run));
  if (themeFile || flags.roots) continue;
  mkdirSync(`${RAKT}/raktui/parts`, { recursive: true });
  writeFileSync(`${RAKT}/raktui/parts/${areaName === 'workspace' ? 'workspace_views' : areaName}.blood`, [
    `/// The parts of \`${areaName}\` the theme tables carry, by index. Written by tools/extract.mjs from`,
    `/// reference/areas/${areaName}.tsx; do not edit.`,
    `namespace raktui.parts.${areaName}`, '',
    ...names.map((n, i) => `pub const ${n}: raktui.PartId = raktui.PartId { area: ${ix}, ix: ${i} }`), '',
  ].join('\n'));
}
await b.close();
await server.close();
if (themeFile) execFileSync('python3', [`${RAKT}/tools/fonts.py`, '--only-add'], { stdio: 'inherit' });
process.exit(0);
