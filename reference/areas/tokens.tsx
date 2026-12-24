import type { CSSProperties, ReactNode } from 'react';
import { area, cell, prose, type PartSpec } from '../lib/area.ts';

/* The design system itself (mistri's tokens.css and what the theme writer puts over it), as elements that wear one token
   each: the grounds, inks, lines, tones, type, corners, lifts and spaces an App's own drawing uses. The order of every
   list is the order of an enum in raktui/tokens.blood. */
const FILLS = ['ground', 'surface', 'raised', 'nav-ground', 'field-fill', 'accent', 'accent-soft', 'primary', 'chosen', 'table-head-ground', 'lightbox-ground'];
const INKS = ['ink', 'ink-muted', 'ink-subtle', 'accent-ink', 'link', 'focus', 'on-accent', 'on-primary', 'nav-ink', 'nav-muted', 'nav-on-current', 'lightbox-ink'];
const LINES = ['line', 'line-strong', 'line-control', 'nav-line'];
const TONES = [['neutral', 'ink-muted'], ['info', 'status-info'], ['good', 'status-good'], ['warning', 'status-warning'], ['critical', 'status-critical'], ['accent', 'accent'], ['ai', 'ai']];
const CHART = [1, 2, 3, 4, 5, 6, 7, 8];
const SIZES = ['2xs', 'xs', 'sm', 'base', 'md', 'lg', 'xl'];
const WEIGHTS = [400, 500, 600];
const CORNERS = ['radius', 'radius-item', 'field-radius', 'radius-card', 'radius-panel', 'radius-pop', 'radius-dialog', 'pill-radius'];
const LIFTS = ['shadow-control', 'm-lift-card', 'shadow-pop', 'shadow-panel', 'shadow-modal'];
const SPACES = ['space-1', 'space-1h', 'space-2', 'space-2h', 'space-3', 'space-3h', 'space-4', 'space-4h', 'space-5', 'space-6', 'space-7', 'space-8', 'field-gap', 'section-seam',
  'control-h-sm', 'control-h', 'form-control-h', 'row-h', 'icon-ui'];
const HEAD = 'var(--heading-font, var(--sans))';
const ROLES: [string, CSSProperties][] = [
  ['label', { fontFamily: 'var(--label-face, var(--sans))', fontSize: 'var(--label-size)', fontWeight: 'var(--type-label-weight, 600)' as never, letterSpacing: 'var(--label-track)', textTransform: 'var(--label-case)' as never, lineHeight: '1.25' }],
  ['section', { fontFamily: `var(--type-section-font, ${HEAD})`, fontSize: 'var(--type-section-size, var(--text-lg))', fontWeight: 'var(--type-section-weight, var(--heading-weight))' as never, letterSpacing: 'var(--type-section-tracking, var(--track-title))', lineHeight: '1.25' }],
  ['heading', { fontFamily: `var(--type-heading-font, ${HEAD})`, fontSize: 'var(--type-heading-size, var(--type-list-title))', fontWeight: 'var(--type-heading-weight, var(--heading-weight))' as never, letterSpacing: 'var(--type-heading-tracking, var(--track-display))', lineHeight: '1.2' }],
  ['title', { fontFamily: `var(--type-title-font, ${HEAD})`, fontSize: 'var(--type-record-title)', fontWeight: 'var(--heading-weight)' as never, letterSpacing: 'var(--type-title-tracking, var(--track-display))', lineHeight: 'var(--type-title-leading, 1.2)' }],
  ['display', { fontFamily: HEAD, fontSize: 'var(--type-display)', fontWeight: 'var(--heading-weight)' as never, letterSpacing: 'var(--track-display)', lineHeight: '1.08' }],
  ['figure', { fontFamily: `var(--type-figure-font, ${HEAD})`, fontSize: 'var(--type-figure-size, var(--type-record-title))', fontWeight: 'var(--type-figure-weight, var(--heading-weight))' as never, letterSpacing: 'var(--type-figure-tracking, var(--track-display))', fontVariantNumeric: 'tabular-nums', lineHeight: '1.1' }],
  ['data', { fontFamily: 'var(--mono)', fontSize: 'var(--text-base)', fontVariantNumeric: 'var(--type-data-numeric, tabular-nums)', lineHeight: '1.5' }],
  ['code', { fontFamily: 'var(--code)', fontSize: 'var(--text-sm)', lineHeight: '1.5' }],
];

const row = (children: ReactNode, gap = 8) => <div style={{ display: 'flex', gap, alignItems: 'center' }}>{children}</div>;
const v = (name: string) => `var(--${name}${name === 'chosen' ? ', var(--accent-soft)' : name === 'table-head-ground' ? ', var(--raised)' : ''})`;
const word = (name: string) => (name.startsWith('on-accent') ? 'accent' : name.startsWith('on-primary') ? 'primary' : name === 'nav-on-current' ? 'nav-current' : name.startsWith('nav') ? 'nav-ground' : name === 'lightbox-ink' ? 'lightbox-ground' : 'surface');

const parts: Record<string, string | PartSpec> = { GROUND: '[data-part=ground]' };
const add = (prefix: string, names: readonly string[]) => { for (const n of names) parts[`${prefix}_${n.replace(/-/g, '_')}`.toUpperCase()] = `[data-part=${prefix}-${n}]`; };
add('fill', FILLS); add('ink', INKS); add('line', LINES);
for (const [t] of TONES) { parts[`TONE_${t}`.toUpperCase()] = `[data-part=tone-${t}]`; parts[`SOFT_${t}`.toUpperCase()] = `[data-part=soft-${t}]`; }
add('chart', CHART.map(String));
for (const s of SIZES) for (const w of WEIGHTS) parts[`TEXT_${s}_${w}`.toUpperCase()] = prose(`[data-part=text-${s}-${w}]`);
for (const [r] of ROLES) parts[`ROLE_${r}`.toUpperCase()] = prose(`[data-part=role-${r}]`);
add('corner', CORNERS); add('lift', LIFTS); add('space', SPACES);

export default area({
  name: 'tokens',
  cells: [
    cell('ground', 40, 24, <div data-part="ground" style={{ width: 40, height: 24, background: 'var(--ground)' }} />),
    cell('fills', 600, 32, row(FILLS.map((n) => <div key={n} data-part={`fill-${n}`} style={{ width: 40, height: 32, background: v(n) }} />))),
    cell('inks', 1000, 32, row(INKS.map((n) => <div key={n} data-part={`ink-${n}`} style={{ font: '500 13px/20px var(--sans)', background: `var(--${word(n)})`, color: v(n), padding: '6px 8px' }}>Ink here</div>))),
    cell('lines', 400, 32, row(LINES.map((n) => <div key={n} data-part={`line-${n}`} style={{ width: 60, height: 32, border: `1px solid ${v(n)}`, background: 'var(--surface)' }} />))),
    cell('tones', 900, 32, row(TONES.map(([t, n]) => (
      <div key={t} style={{ display: 'contents' }}>
        <div data-part={`tone-${t}`} style={{ width: 20, height: 20, background: v(n) }} />
        <div data-part={`soft-${t}`} style={{ font: '500 13px/20px var(--sans)', padding: '5px 8px', color: t === 'accent' ? 'var(--accent-ink)' : v(n), background: t === 'accent' ? 'var(--accent-soft)' : `color-mix(in srgb, ${v(n)} 12%, var(--surface))`, border: `1px solid color-mix(in srgb, ${v(n)} 28%, transparent)` }}>{t}</div>
      </div>
    )))),
    cell('chart', 400, 24, row(CHART.map((n) => <div key={n} data-part={`chart-${n}`} style={{ width: 24, height: 24, background: `var(--chart-${n})` }} />))),
    cell('text', 900, 240, (
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(3, 280px)' }}>
        {SIZES.map((s) => WEIGHTS.map((w) => <div key={`${s}${w}`} data-part={`text-${s}-${w}`} style={{ fontFamily: 'var(--sans)', fontSize: `var(--text-${s})`, fontWeight: w, lineHeight: 1.5, whiteSpace: 'nowrap' }}>Quarterly review 2026</div>))}
      </div>
    )),
    cell('roles', 700, 330, <div style={{ display: 'grid', gap: 10, justifyItems: 'start' }}>{ROLES.map(([r, style]) => <div key={r} data-part={`role-${r}`} style={{ ...style, whiteSpace: 'nowrap', color: 'var(--ink)' }}>Open orders 1,204</div>)}</div>),
    cell('corners', 700, 48, row(CORNERS.map((n) => <div key={n} data-part={`corner-${n}`} style={{ width: 72, height: 48, border: '1px solid var(--line-control)', borderRadius: v(n), background: 'var(--surface)' }} />), 12)),
    cell('lifts', 1200, 200, <div style={{ padding: '24px 32px' }}>{row(LIFTS.map((n) => <div key={n} data-part={`lift-${n}`} style={{ width: 180, height: 120, borderRadius: 'var(--radius-panel)', background: 'var(--surface)', boxShadow: v(n) }} />), 40)}</div>),
    cell('spaces', 700, 48, <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>{SPACES.map((n) => <div key={n} data-part={`space-${n}`} style={{ width: v(n), height: v(n), background: 'var(--accent)', flex: 'none' }} />)}</div>),
  ],
  parts,
});
