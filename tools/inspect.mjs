#!/usr/bin/env node
/* Prints what a browser makes of a reference cell: its element tree with boxes, and every computed style that draws.

     node tools/inspect.mjs button sizes                       in workshop, light
     node tools/inspect.mjs button sizes --look lumen --mode dark --palette ink
     node tools/inspect.mjs button sizes --state hover --on "button:nth-child(2)"
     node tools/inspect.mjs button sizes --shot /tmp/x.png     also a picture of the cell at 2x */
import { args, browser, open, serve } from './lib.mjs';

const { flags, rest: [area, cell] } = args();
const server = await serve();
const b = await browser();
const page = await b.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
await open(page, server.origin, area, { look: flags.look, mode: flags.mode, palette: flags.palette });
let solo = false;
if (cell) {
  const meta = await page.evaluate((id) => window.rakt.cells.find((c) => c.id === id), cell);
  if (!meta) throw new Error(`no cell ${cell}`);
  if (meta.solo) {
    solo = true;
    await page.setViewportSize({ width: meta.w, height: meta.h });
    await open(page, server.origin, area, { cell, look: flags.look, mode: flags.mode, palette: flags.palette });
  }
}
const root = solo ? 'body' : cell ? `[data-cell="${cell}"]` : '.rakt-page';
if (flags.state) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const doc = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: `${root} ${flags.on ?? 'button'}` });
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: { hover: ['hover'], press: ['hover', 'active'], focus: ['focus', 'focus-visible'] }[flags.state] });
}
console.log(await page.evaluate((root) => {
  const base = document.querySelector(root).getBoundingClientRect();
  const n = (v) => +v.toFixed(2);
  const DEFAULTS = { position: 'static', opacity: '1', transform: 'none', boxShadow: 'none', backgroundImage: 'none', textTransform: 'none', letterSpacing: 'normal',
    fontStyle: 'normal', textDecorationLine: 'none', overflow: 'visible', zIndex: 'auto', flexGrow: '0', whiteSpace: 'normal', textOverflow: 'clip', filter: 'none',
    backdropFilter: 'none', gridTemplateColumns: 'none', clipPath: 'none', maskImage: 'none', textAlign: 'start', fontVariantNumeric: 'normal', fontFeatureSettings: 'normal', flexWrap: 'nowrap', visibility: 'visible' };
  const out = [];
  const style = (el, pseudo, parent) => {
    const s = getComputedStyle(el, pseudo), p = parent && getComputedStyle(parent), o = [];
    o.push(s.display + (s.display.includes('flex') ? `(${s.flexDirection === 'row' ? '' : s.flexDirection + ' '}${s.alignItems} ${s.justifyContent})` : ''));
    const sides = (k, u = '') => { const v = ['Top', 'Right', 'Bottom', 'Left'].map((x) => s[k + x + u]); return v.every((x) => x === v[0]) ? v[0] : v.join(' '); };
    if (sides('padding') !== '0px') o.push(`pad ${sides('padding')}`);
    if (sides('margin') !== '0px') o.push(`margin ${sides('margin')}`);
    if (s.columnGap !== 'normal' && s.columnGap !== '0px') o.push(`gap ${s.rowGap === s.columnGap ? s.columnGap : s.rowGap + '/' + s.columnGap}`);
    if (!/^rgba\(0, 0, 0, 0\)$/.test(s.backgroundColor)) o.push(`bg ${s.backgroundColor}`);
    if (sides('border', 'Width') !== '0px' && sides('border', 'Style') !== 'none') o.push(`border ${sides('border', 'Width')} ${sides('border', 'Style')} ${sides('border', 'Color')}`);
    if (s.borderTopLeftRadius !== '0px') o.push(`radius ${s.borderRadius}`);
    if (s.outlineStyle !== 'none' && s.outlineWidth !== '0px') o.push(`outline ${s.outlineWidth} off ${s.outlineOffset} ${s.outlineColor}`);
    for (const k of ['color', 'fontSize', 'fontWeight', 'lineHeight', 'fontFamily']) if (!p || p[k] !== s[k]) o.push(`${k} ${k === 'fontFamily' ? s[k].split(',')[0] : s[k]}`);
    for (const [k, d] of Object.entries(DEFAULTS)) if (s[k] !== d && !(p && p[k] === s[k] && /^(text|letter|font|white|visib)/.test(k))) o.push(`${k} ${s[k].slice(0, 200)}`);
    return o.join('; ');
  };
  const walk = (el, depth, parent) => {
    const r = el.getBoundingClientRect(), pad = '  '.repeat(depth);
    const attrs = [...el.attributes].filter((a) => !/^(class|style|id|d|viewBox|xmlns)$/.test(a.name)).map((a) => `${a.name}${a.value ? `=${a.value.slice(0, 40)}` : ''}`).join(' ');
    out.push(`${pad}<${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${attrs ? ' ' + attrs : ''}> [${n(r.x - base.x)} ${n(r.y - base.y)} ${n(r.width)}x${n(r.height)}] ${style(el, undefined, parent)}`);
    for (const ps of ['::before', '::after']) { const c = getComputedStyle(el, ps); if (c.content !== 'none' && c.content !== 'normal') out.push(`${pad}  ${ps} ${c.content} [${c.width}x${c.height} at ${c.left} ${c.top}] ${style(el, ps, el)}`); }
    for (const c of el.childNodes) {
      if (c.nodeType === 3 && c.textContent.trim()) {
        const g = document.createRange(); g.selectNodeContents(c); const t = g.getBoundingClientRect();
        out.push(`${pad}  "${c.textContent.trim().slice(0, 80)}" [${n(t.x - base.x)} ${n(t.y - base.y)} ${n(t.width)}x${n(t.height)}]${g.getClientRects().length > 1 ? ` ${g.getClientRects().length} lines` : ''}`);
      } else if (c.nodeType === 1 && !/^(path|script|style)$/i.test(c.tagName)) walk(c, depth + 1, el);
    }
  };
  walk(document.querySelector(root), 0, null);
  return out.join('\n');
}, root));
if (flags.shot) await (solo ? page : page.locator(root)).screenshot({ path: flags.shot });
await b.close(); await server.close(); process.exit(0);
