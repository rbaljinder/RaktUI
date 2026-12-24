/* What each number of a look's tables hangs on: the look's tokens are moved one at a time, and what moves with each is written
   down, by how much. With this a look written in Blood (raktui/core/look.blood) is worked out without a browser.

     node tools/extract.mjs --roots --look lumen        every area
     node tools/extract.mjs --roots --look lumen menus  one

   Writes assets/roots/<look>-<mode>/<area>.txt and given.txt, the values of the tokens, beside them. */

/* The tokens in the order raktui/core/look.blood has them, each with the custom properties that carry it. */
const COLORS = {
  ground: [], surface: [], raised: [], field: ['field-fill'], ink: [], muted: ['ink-muted'], subtle: ['ink-subtle'], line: [], line_strong: [], line_control: [],
  accent: [], on_accent: [], accent_ink: [], accent_soft: [], primary: [], on_primary: [], link: [], focus: [],
  good: ['status-good', 'm-good'], warning: ['status-warning', 'status-warn', 'm-warning'], critical: ['status-critical', 'status-bad', 'm-critical'], info: ['status-info', 'm-info'], ai: [],
  nav_ground: [], nav_ink: [], nav_muted: [], nav_line: [], nav_accent: [], rule: ['rules-section', 'rules-head', 'm-rule-section'],
  chart_1: [], chart_2: [], chart_3: [], chart_4: [], chart_5: [], chart_6: [], chart_7: [], chart_8: [],
};
const SIZES = {
  radius: ['radius', 'm-radius', 'ui-radius'], radius_item: [], radius_field: ['field-radius', 'm-radius-field'], radius_pill: ['pill-radius', 'm-radius-pill'],
  radius_card: ['radius-card', 'radius-lg'], radius_panel: [], radius_pop: [], radius_dialog: [],
  edge: ['control-border-w'], rule_w: ['rules-weight', 'm-rule-weight'], ring: ['focus-width', 'focus-width-true'], ring_off: ['focus-offset'],
  space_1: ['space-1', 'm-space-1'], space_1h: ['space-1h', 'm-space-1h'], space_2: ['space-2', 'm-space-2'], space_2h: ['space-2h', 'm-space-2h'], space_3: ['space-3', 'm-space-3'],
  space_3h: ['space-3h', 'm-space-3h'], space_4: ['space-4', 'm-space-4'], space_4h: ['space-4h', 'm-space-4h'], space_5: ['space-5', 'm-space-5'], space_6: ['space-6', 'm-space-6'],
  space_7: ['space-7', 'm-space-7'], space_8: ['space-8', 'm-space-8'], unit: ['ui-spacing', 'm-unit'],
  control: ['control-h'], control_small: ['control-h-sm'], control_form: ['form-control-h'], row: ['row-h', 'sk-row-h'], icon: ['icon-ui'], seam: ['section-seam'], field_gap: [], inset: ['room-inset'],
  text_10: ['text-2xs'], text_11: ['text-xs', 'm-size-2xs'], text_12: ['text-sm', 'm-size-xs'], text_13: ['text-base', 'm-size-sm', 'type-ui', 'm-text', 'ui-font-size'],
  text_14: ['text-md', 'm-size-md'], text_15: ['m-size-lg'], text_16: ['text-lg', 'm-size-xl'], text_18: ['m-size-2xl'], text_20: ['text-xl', 'm-size-3xl', 'type-list-title'],
  text_label: ['label-size', 'nx-stat-label-size'], text_section: ['type-section-size'], text_heading: ['type-heading-size'], text_title: ['type-record-title'],
  text_figure: ['type-figure-size', 'nx-figure-size'], text_display: ['type-display'],
  lead_small: ['m-lead-xs'], lead: ['m-lead-sm', 'm-lead-md', 'm-leading', 'ui-line-height'], lead_large: ['m-lead-lg', 'm-lead-xl', 'm-lead-2xl'],
};
/* Thousandths of an em, and a weight: read the same way. */
const PLAIN = {
  track: ['track-title', 'm-track-title', 'type-section-tracking', 'type-heading-tracking'], track_title: ['track-display', 'type-title-tracking', 'type-figure-tracking', 'nx-figure-track'], track_label: ['label-track'], track_caps: [],
  weight_heading: ['heading-weight', 'm-heading-weight', 'type-heading-weight', 'type-section-weight', 'type-figure-weight', 'nx-figure-weight'],
};
const FACES = { ui: ['sans', 'm-sans', 'ui-font-sans'], data: ['mono'], heading: ['heading-font', 'm-font-heading'], code: ['code', 'm-mono', 'ui-font-mono'], figures: ['figures-face', 'figures'], label: ['label-face', 'nx-stat-label-face'] };
const LIFTS = { lift_control: ['shadow-control', 'm-shadow-control'], lift_card: ['shadow-card', 'm-lift-card', 'nx-card-lift'], lift_pop: ['shadow-pop', 'm-shadow-pop', 'ui-shadow'], lift_panel: ['shadow-panel'], lift_modal: ['shadow-modal'] };
const vars = (table) => Object.entries(table).map(([name, list]) => [name, (list.length ? list : [name.replaceAll('_', '-')]).map((v) => `--${v}`)]);
export const KNOBS = [
  ...vars(COLORS).map(([name, on]) => ({ name, on, kind: 'color' })), ...vars(SIZES).map(([name, on]) => ({ name, on, kind: 'size' })),
  ...vars(PLAIN).map(([name, on]) => ({ name, on, kind: name.startsWith('track') ? 'em' : 'plain' })),
];

/* In the page: what a token comes to now, as a colour, points, thousandths of an em or a number. */
export function tokens(knobs) {
  const probe = document.createElement('i');
  document.body.append(probe);
  const out = knobs.map(({ on, kind }) => {
    const [css] = on;
    if (kind === 'color') { probe.style.color = `var(${css})`; return getComputedStyle(probe).color; }
    probe.style.fontSize = '1000px';
    probe.style.width = kind === 'plain' ? '0' : `var(${css})`;
    probe.style.position = 'absolute';
    if (kind === 'plain') return +getComputedStyle(document.body).getPropertyValue(css) || 0;
    if (kind === 'em') { probe.style.letterSpacing = `var(${css})`; const l = getComputedStyle(probe).letterSpacing; return l === 'normal' ? 0 : parseFloat(l); }
    return parseFloat(getComputedStyle(probe).width) || 0;
  });
  probe.remove();
  return out;
}
/* In the page: writes tokens over the look's, on both elements a sheet derives others from. */
export function put(list) {
  for (const [css, value] of list) for (const el of [document.documentElement, document.body])
    value === null ? el.style.removeProperty(css) : el.style.setProperty(css, value, 'important');
}
const worn = (kind, v) => (kind === 'color' ? v : kind === 'size' ? `${v}px` : kind === 'em' ? `${v / 1000}em` : String(v));
const rgb = (css) => css.match(/[\d.]+/g).slice(0, 3).map(Number);
/* A colour with one of its channels at whichever end is further. */
function pushed(v, channel) {
  const c = rgb(v), was = c[channel];
  c[channel] = was > 127 ? 0 : 255;
  return { css: `rgb(${c.join(', ')})`, by: c[channel] - was };
}
/* A length moved by a little. */
function moved({ kind, name }, v) {
  const by = name === 'radius_pill' ? 10 - v : kind === 'plain' ? 100 : kind === 'em' ? 20 : 1;
  return { css: worn(kind, v + by), by };
}

/* A part as a list of numbers and one of colours, by the places raktui/core/look.blood gives them. */
function flat(p) {
  const em = p.size ? (p.track / p.size) * 1000 : 0;
  const nums = [...p.box, ...p.pad, ...p.edge, ...p.radius.map((r) => Math.min(r, 9999)), ...p.gap, ...p.margin, ...p.shift, p.size, p.lead, em, p.outline?.w ?? 0, p.outline?.off ?? 0, p.weight];
  const colors = [p.bg, p.fg, ...p.ec, p.outline?.c, p.grad?.from, p.grad?.to, p.behind, ...p.shadow.map((s) => s.c)];
  return { nums, colors };
}
/* The place of a ring's width; how far it stands off is the next. */
const RING = 27;
const TEXT = /^(text|lead|track|weight)/;
const snap = (c) => { const near = Math.round(c * 16) / 16; return Math.abs(c - near) < 0.012 ? near : c; };

/** Every token's hold on every part. `read` reads the page's parts, as extract.mjs does. Lengths and faces hold in every
    state and mode, so they are taken from `like`, the parts at rest, once those are measured; colours are moved three
    at a time, each in a channel of its own. */
export async function measure(pg, read, parts, knobs, values, like) {
  const pins = knobs.flatMap((k, i) => k.on.map((css) => [css, worn(k.kind, values[i])]));
  await pg.evaluate(put, pins);
  const rest = await pg.evaluate(read, parts);
  const found = Object.fromEntries(Object.entries(rest).map(([n, p]) => [n, p && { base: flat(p), face: like?.[n]?.face ?? -1, lifts: [], roots: like?.[n]?.roots.filter(([at]) => at < 64) ?? [] }]));
  const each = async (list, seen) => {
    await pg.evaluate(put, list);
    const now = await pg.evaluate(read, parts);
    for (const [n, f] of Object.entries(found)) if (f && now[n]) seen(f, now[n], n);
    const back = new Map(pins);
    await pg.evaluate(put, list.map(([css]) => [css, back.get(css) ?? null]));
  };
  const colors = knobs.map((k, i) => [k, i]).filter(([k]) => k.kind === 'color');
  for (let first = 0; first < colors.length; first += 3) {
    const three = colors.slice(first, first + 3).map(([k, i], channel) => ({ on: k.on, i, channel, ...pushed(values[i], channel) }));
    await each(three.flatMap((m) => m.on.map((css) => [css, m.css])), (f, now) => flat(now).colors.forEach((v, at) => {
      const was = f.base.colors[at];
      if (!v || !was || v === '-' || was === '-' || v === was) return;
      const a = v.split(',').map(Number), b = was.split(',').map(Number);
      for (const m of three) {
        const c = snap((a[m.channel] - b[m.channel]) / m.by);
        if (Math.abs(c) >= 0.012) f.roots.push([64 + at, m.i, c]);
      }
    }));
  }
  if (!like) {
    for (const [i, k] of knobs.entries()) {
      if (k.kind === 'color') continue;
      const to = moved(k, values[i]);
      await each(k.on.map((css) => [css, to.css]), (f, now) => flat(now).nums.forEach((v, at) => {
        const c = snap((v - f.base.nums[at]) / to.by);
        if (Math.abs(c) < 0.02 || !Number.isFinite(c) || (TEXT.test(k.name) && [0, 2].includes(at))) return;
        f.roots.push([at, i, c]);
      }));
    }
    await each(vars(FACES).flatMap(([, on], i) => on.map((css) => [css, `RaktFace${i}`])), (f, now) => { f.face = +(/RaktFace(\d)/.exec(now.family)?.[1] ?? -1); });
  }
  /* A ring is there in the focus state alone, so its lengths are measured in that one. */
  if (like && Object.values(found).some((f) => f?.base.nums[RING])) {
    for (const [i, k] of knobs.entries()) {
      if (k.name !== 'ring' && k.name !== 'ring_off') continue;
      const to = moved(k, values[i]);
      await each(k.on.map((css) => [css, to.css]), (f, now) => [RING, RING + 1].forEach((at) => {
        const c = snap((flat(now).nums[at] - f.base.nums[at]) / to.by);
        if (f.base.nums[RING] && Math.abs(c) >= 0.02 && !f.roots.some(([place, on]) => place === at && on === i)) f.roots.push([at, i, c]);
      }));
    }
  }
  /* Lifts are swapped for shadows nothing else has, all at once. */
  const lifts = vars(LIFTS);
  await each(lifts.flatMap(([, on], i) => on.map((css) => [css, `0 0 ${3 + i}px 77px rgb(1, 2, ${3 + i})`])), (f, now, n) => {
    const at = now.shadow.findIndex((s) => s.n[3] === 77);
    if (at >= 0) f.lifts.push([now.shadow[at].n[2] - 3, at, rest[n].shadow.length - now.shadow.length + 1]);
  });
  await pg.evaluate(put, pins.map(([css]) => [css, null]));
  return found;
}

/** The file of an area: `r` lines are sets of roots, each a place, a token and thousandths; `p` lines the parts that have them. */
export function written(names, states) {
  const sets = [], at = new Map(), lines = [];
  names.forEach((name, ix) => states.forEach((found, state) => {
    const f = found?.[name];
    if (!f) return;
    const text = f.roots.map(([place, k, c]) => `${place} ${k} ${Math.round(c * 1000)}`).join(' ');
    if (!at.has(text)) { at.set(text, sets.length); sets.push(text); }
    const hex = f.base.colors[9].split(',').map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('');
    lines.push(`p ${ix} ${state} ${at.get(text)} ${f.face} ${hex} ${f.lifts.length}${f.lifts.map((l) => ` ${l.join(' ')}`).join('')}`);
  }));
  return [`n ${names.length} ${sum(names)}`, ...sets.map((s) => `r ${s}`.trimEnd()), ...lines].join('\n') + '\n';
}
/** A sum of the parts' names in their order: looks/vein_tests.blood compares it, since a part counted anew takes its neighbour's roots. */
const sum = (names) => [...names.join(' ')].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 0);

/** The tokens' own values, one to a line, in each palette. */
export function valued(knobs, byPalette) {
  const hex = (v) => rgb(v).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
  return knobs.map((k, i) => {
    const all = byPalette.map((values) => (k.kind === 'color' ? hex(values[i]) : String(Math.round(values[i] * (k.kind === 'size' ? 64 : 1)))));
    return `${k.name} ${all.every((v) => v === all[0]) ? all[0] : all.join(' ')}`;
  }).join('\n') + '\n';
}
