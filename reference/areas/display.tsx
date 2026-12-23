import type { ReactNode } from 'react';
import { AiBadge } from '@mistriwork/ui/AiBadge.js';
import { Avatar } from '@mistriwork/ui/Avatar.js';
import { Badge, IconRows, PhotoTiles } from '@mistriwork/ui/HeroBlocks.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { Button } from '@mistriwork/ui/Button.js';
import { AvatarGroup, Code, CopyField, DescriptionList, Eyebrow, Figure, Heading, ItemList, ItemRow, Kbd, KpiStrip, MediaCard, Person, StatCard, StatusDot, Text } from '@mistriwork/ui/primitives/display.js';
import { FormattedValue, ImageCropper, JsonView } from '@mistriwork/ui/primitives.js';
import { area, after, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const HEADINGS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'display'] as const;
const SIZES = ['2xs', 'xs', 'sm', 'base', 'md', 'lg'] as const;
const WEIGHTS = ['regular', 'medium', 'semibold', 'bold'] as const;
const AVATARS = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const STATUS = ['online', 'offline', 'busy', 'away'] as const;
const CONTROLS = ['xs', 'sm', 'md', 'lg'] as const;
const PEOPLE = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Edsger Dijkstra', 'Barbara Liskov', 'Ken Thompson', 'Radia Perlman'].map((name) => ({ name }));
const LONG = 'Shipments leave the depot at six each morning, so an order placed before midnight is on its way the same day.';

/** Four flat quarters, which the gallery draws as rectangles. */
const PHOTO = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" shape-rendering="crispEdges"><path fill="#3a7ca5" d="M0 0h160v120H0z"/><path fill="#e0a458" d="M160 0h160v120H160z"/><path fill="#6a994e" d="M0 120h160v120H0z"/><path fill="#bc4749" d="M160 120h160v120H160z"/></svg>')}`;
const parts: Record<string, string | PartSpec> = {};
const row = (children: ReactNode, gap = 12) => <div style={{ display: 'flex', gap, alignItems: 'center' }}>{children}</div>;
const col = (children: ReactNode, gap = 8) => <div style={{ display: 'grid', gap, justifyItems: 'start' }}>{children}</div>;
const up = (s: string) => s.replace(/-/g, '_').toUpperCase();

for (const [i, s] of HEADINGS.entries()) parts[`HEADING_${up(s)}`] = prose(`[data-cell=headings] .nx-heading:nth-child(${i + 1})`);
for (const [i, s] of SIZES.entries()) for (const [w, weight] of ['none', ...WEIGHTS].entries()) for (const m of ['', '-mono', '-tabular'])
  parts[`TEXT_${up(s)}_${up(weight)}${up(m)}`] = prose(`[data-cell=text${m}] > div > div:nth-child(${i + 1}) > :nth-child(${w + 1})`);
for (const [i, h] of ['default', 'secondary', 'muted', 'subtle'].entries()) parts[`INK_${up(h)}`] = `[data-cell=text-inks] > div > .nx-text:nth-child(${i + 1})`;
for (const [i, t] of TONES.entries()) parts[`INK_TONE_${up(t)}`] = `[data-cell=text-inks] > div > .nx-text:nth-child(${i + 5})`;
parts.CODE = '[data-cell=keys] code'; parts.KBD = '[data-cell=keys] kbd'; parts.EYEBROW = '[data-cell=eyebrow] .nx-eyebrow';

parts.HERO = '[data-cell=hero-badge] [data-slot=badge]:nth-child(2)'; parts.HERO_ICON = '[data-cell=hero-badge] [data-slot=badge]:nth-child(2) svg';
for (const [i, t] of TONES.entries()) for (const kind of ['plain', 'pill', 'dot']) parts[`BADGE_${up(t)}_${up(kind)}`] = `[data-cell=badge-${kind}] .nx-badge:nth-child(${i + 1})`;
for (const [i, t] of TONES.entries()) parts[`BADGE_DOT_${up(t)}`] = before(`[data-cell=badge-dot] .nx-badge:nth-child(${i + 1})`);
for (const [i, t] of TONES.entries()) parts[`BADGE_LED_${up(t)}`] = before(`[data-cell=badge-plain] .nx-badge:nth-child(${i + 1})`);
parts.BADGE_ICON = '[data-cell=badge-more] .nx-badge:nth-child(1) svg'; parts.BADGE_WITH_ICON = '[data-cell=badge-more] .nx-badge:nth-child(1)';
for (const [i, t] of TONES.entries()) { parts[`BADGE_CUT_${up(t)}`] = live(`[data-cell=badge-cut] .nx-badge:nth-child(${i + 1}) .nx-badge-remove`); }
for (const [i, t] of TONES.entries()) { parts[`STATUS_${up(t)}`] = `[data-cell=status] .nx-status-dot:nth-child(${i + 1})`; parts[`STATUS_DOT_${up(t)}`] = before(`[data-cell=status] .nx-status-dot:nth-child(${i + 1})`); }
for (const [i, k] of ['pill', 'square', 'xs', 'quiet'].entries()) { parts[`AI_${up(k)}`] = `[data-cell=ai] .nx-ai-badge:nth-child(${i + 1})`; parts[`AI_ICON_${up(k)}`] = `[data-cell=ai] .nx-ai-badge:nth-child(${i + 1}) svg`; }

for (const [k, id] of [['AVATAR', 'avatar'], ['ROUNDED', 'avatar-rounded'], ['PRESENT', 'avatar-status']] as const)
  for (const [i, s] of AVATARS.entries()) parts[`${k}_${up(s)}`] = `[data-cell=${id}] [data-size]:nth-child(${i + 1})`;
for (const [i, s] of AVATARS.entries()) {
  parts[`PRESENCE_${up(s)}`] = `[data-cell=avatar-status] [data-size]:nth-child(${i + 1}) .nx-avatar-status`;
  parts[`GROUPED_${up(s)}`] = `[data-cell=avatar-group-${s}] .nx-avatar-group > :nth-child(2)`; parts[`OVERFLOW_${up(s)}`] = `[data-cell=avatar-group-${s}] .nx-avatar-overflow`;
}
for (const [i, s] of STATUS.entries()) parts[`PRESENCE_${up(s)}`] = `[data-cell=presence] [data-size]:nth-child(${i + 1}) .nx-avatar-status`;
for (const s of CONTROLS) { parts[`PERSON_${up(s)}`] = `[data-cell=person-${s}] .nx-person`; parts[`PERSON_NAME_${up(s)}`] = `[data-cell=person-${s}] .nx-person-name`; parts[`PERSON_SECOND_${up(s)}`] = `[data-cell=person-${s}] .nx-person-secondary`; }
parts.PERSON_COPY = '[data-cell=person-sm] .nx-person-copy'; parts.PERSON_META = '[data-cell=person-meta] .nx-person-meta'; parts.PERSON_META_IN = '[data-cell=person-meta] .nx-person-meta .nx-badge';
for (const n of ['', '-head', '-titles', '-name', '-role', '-status', '-email']) parts[`PERSON_CARD${up(n)}`] = `[data-cell=person-card] .nx-person-card${n}`;
parts.PERSON_LINK = live('[data-cell=person-link] a.nx-person-name');

parts.STAT = '[data-cell=stat-plain] .nx-stat-card'; parts.STAT_TOP = '[data-cell=stat-plain] .nx-stat-top'; parts.STAT_LABEL = prose('[data-cell=stat-plain] .nx-stat-label');
parts.STAT_ICON = '[data-cell=stat-icon] .nx-stat-icon'; parts.STAT_ICON_GLYPH = '[data-cell=stat-icon] .nx-stat-icon svg';
parts.STAT_MIDDLE = '[data-cell=stat-plain] .nx-stat-middle'; parts.STAT_GROUP = '[data-cell=stat-second] .nx-stat-value-group'; parts.STAT_VALUE = '[data-cell=stat-plain] .nx-stat-value'; parts.STAT_SECOND = '[data-cell=stat-second] .nx-stat-secondary';
parts.STAT_PERCENT = '[data-cell=stat-second] .nx-stat-percent'; parts.STAT_TRACK = '[data-cell=stat-second] .nx-stat-progress';
parts.STAT_BOTTOM = '[data-cell=stat-delta] .nx-stat-bottom'; parts.STAT_HINT = '[data-cell=stat-delta] .nx-stat-hint'; parts.STAT_CAPTION = '[data-cell=stat-second] .nx-stat-caption';
parts.STAT_DELTA_DOT = before('[data-cell=stat-delta] .nx-stat-delta'); parts.STAT_DELTA_ICON = '[data-cell=stat-delta] .nx-stat-delta svg';
for (const [i, t] of TONES.entries()) {
  parts[`STAT_DELTA_${up(t)}`] = `[data-cell=deltas] > div > :nth-child(${i + 1}) .nx-stat-delta`; parts[`STAT_PILL_${up(t)}`] = `[data-cell=pills] > div > :nth-child(${i + 1}) .nx-stat-delta-pill`;
  parts[`STAT_PILL_DOT_${up(t)}`] = before(`[data-cell=pills] > div > :nth-child(${i + 1}) .nx-stat-delta-pill`); parts[`STAT_FILL_${up(t)}`] = `[data-cell=meters] > div > :nth-child(${i + 1}) .nx-stat-progress-fill`;
  parts[`KPI_DELTA_${up(t)}`] = `[data-cell=kpi-tones] .nx-kpi-strip > :nth-child(${i + 1}) .nx-stat-delta`;
}
parts.STAT_LINK = live('[data-cell=stat-link] a.nx-stat-card'); parts.STAT_ACT = live('[data-cell=stat-action] [part=stat-action]'); parts.STAT_ACT_OVER = after('[data-cell=stat-action] [part=stat-action]', { states: true, on: '[data-cell=stat-action] [part=stat-action]' });
parts.KPI = '[data-cell=kpi-3] .nx-kpi-strip'; parts.KPI_CELL = '[data-cell=kpi-3] .nx-kpi-strip > :nth-child(1)'; parts.KPI_NEXT = '[data-cell=kpi-3] .nx-kpi-strip > :nth-child(2)';
parts.KPI_LINK = live('[data-cell=kpi-2] .nx-kpi-strip > a:nth-child(1)'); parts.KPI_LINK_NEXT = live('[data-cell=kpi-2] .nx-kpi-strip > a:nth-child(2)');

for (const [k, id] of [['FACTS', 'facts-2'], ['FACTS_WORK', 'facts-work'], ['FACTS_GRID', 'facts-grid'], ['FACTS_GRID_WORK', 'facts-grid-work']] as const) { parts[k] = `[data-cell=${id}] .nx-dl`; parts[`${k}_ITEM`] = `[data-cell=${id}] .nx-dl-item`; parts[`${k}_LAST`] = `[data-cell=${id}] .nx-dl-item:last-child`; }
parts.FACT_TERM = '[data-cell=facts-2] .nx-dl-term'; parts.FACT_ICON = '[data-cell=facts-rich] .nx-dl-icon svg'; parts.FACT_DETAILS = '[data-cell=facts-2] .nx-dl-details'; parts.FACT_VALUE = prose('[data-cell=facts-2] .nx-dl-value');
parts.FACT_TABULAR = '[data-cell=facts-rich] .nx-dl-value[data-tabular]'; parts.FACT_LINK = live('[data-cell=facts-rich] .nx-dl-link'); parts.FACT_NONE = '[data-cell=facts-rich] .null'; parts.FACT_AI = '[data-cell=facts-rich] .nx-ai-badge'; parts.FACT_AI_ICON = '[data-cell=facts-rich] .nx-ai-badge svg';
for (const [i, t] of TONES.entries()) parts[`FACT_TONE_${up(t)}`] = `[data-cell=facts-tones] .nx-dl-item:nth-child(${i + 1}) .nx-dl-value`;

parts.ITEMS = '[data-cell=items] .nx-item-list'; parts.ITEMS_FLUSH = '[data-cell=items-flush] .nx-item-list'; parts.ITEMS_COMPACT = '[data-cell=items-compact] .nx-item-list';
for (const [k, id] of [['ITEM', 'items'], ['ITEM_FLUSH', 'items-flush'], ['ITEM_COMPACT', 'items-compact']] as const) { parts[k] = live(`[data-cell=${id}] .nx-item-row:nth-child(1)`, { within: true }); parts[`${k}_NEXT`] = live(`[data-cell=${id}] .nx-item-row:nth-child(2)`, { within: true }); parts[`${k}_LAST`] = live(`[data-cell=${id}] .nx-item-row:last-child`, { within: true }); }
parts.ITEM_TARGET = live('[data-cell=items] .kit-item-target');
/* Not read: controls the state pictures have to pose as the gallery does. */
for (const [k, sel] of Object.entries({ EMPTY: 'items-empty] button', ACTIONS: 'items-actions] button', COPY_LABEL: 'copy-label] button', COPY_LONG: 'copy-long] button', CROP_CIRCLE: 'cropper-circle] .nx-cropper-selection', CROP_CIRCLE_GRIP: 'cropper-circle] .nx-cropper-handle', CROP_CIRCLE_ZOOM: 'cropper-circle] .nx-cropper-zoom', CROP_CIRCLE_ACT: 'cropper-circle] button', CROP_PAN: 'cropper-pan] .nx-cropper-selection', CROP_PAN_ZOOM: 'cropper-pan] .nx-cropper-zoom', CROP_PAN_ACT: 'cropper-pan] button', FACT_LINK: 'facts-rich] a', FACT_COPY: 'facts-rich] button', JSON: 'json] button' })) parts[`POSE_${k}`] = live(`[data-cell=${sel}`);
for (const id of ['copy-label', 'copy-long']) parts[`POSE_${up(id.slice(5))}_FIELD`] = live(`[data-cell=${id}] .nx-copy-field`, { within: true });
for (const id of ['flush', 'compact', 'loose', 'states']) { parts[`POSE_${up(id)}`] = live(`[data-cell=items-${id}] .kit-item-clickable`, { within: true }); parts[`POSE_${up(id)}_TARGET`] = live(`[data-cell=items-${id}] .kit-item-target`); }
parts.ITEM_SELECTED = '[data-cell=items-states] .nx-item-row:nth-child(2)'; parts.ITEM_HELD = '[data-cell=items-states] .nx-item-row:nth-child(3)'; parts.ITEM_HELD_TITLE = prose('[data-cell=items-states] .nx-item-row:nth-child(3) .nx-item-row-title'); parts.ITEM_HELD_NOTE = prose('[data-cell=items-states] .nx-item-row:nth-child(3) .nx-item-row-description');
parts.ITEM_MAIN = '[data-cell=items] .kit-item-main'; parts.ITEM_COPY = '[data-cell=items] .nx-item-row-copy'; parts.ITEM_TITLE = prose('[data-cell=items] .nx-item-row-title'); parts.ITEM_NOTE = prose('[data-cell=items] .nx-item-row-description');
parts.ITEM_META = '[data-cell=items] .nx-item-row-meta'; parts.ITEM_ACTIONS = '[data-cell=items] .nx-item-row-actions'; parts.ITEM_LEAD_ICON = '[data-cell=items] .nx-item-row-leading svg'; parts.ITEM_LEAD = '[data-cell=items] .nx-item-row-leading';
for (const [i, t] of TONES.entries()) { parts[`ITEM_LEAD_${up(t)}`] = `[data-cell=items-tones] .nx-item-row:nth-child(${i + 1}) .nx-item-row-leading`; parts[`ITEM_MARK_${up(t)}`] = `[data-cell=items-tones] .nx-item-row:nth-child(${i + 1}) .kit-item-mark`; }
parts.RUN = '[data-cell=items-groups] .kit-items-run'; parts.RUN_NEXT = '[data-cell=items-groups] .kit-items-run:nth-child(2)'; parts.RUN_HEAD = '[data-cell=items-groups] .kit-items-head'; parts.RUN_TITLE = '[data-cell=items-groups] .kit-items-head-title'; parts.RUN_COUNT = '[data-cell=items-groups] .kit-items-head-count'; parts.RUN_ROW = '[data-cell=items-groups] .nx-item-row'; parts.RUN_ROW_NEXT = '[data-cell=items-groups] .nx-item-row'; parts.RUN_ROW_LAST = '[data-cell=items-groups] .nx-item-row:nth-child(2)';
parts.ITEMS_EMPTY = '[data-cell=items-empty] .kit-items-empty'; parts.ITEMS_EMPTY_IN = '[data-cell=items-empty] .nx-empty-inline'; parts.ITEMS_EMPTY_TITLE = prose('[data-cell=items-empty] .nx-empty-inline-title'); parts.ITEMS_EMPTY_BODY = prose('[data-cell=items-empty] .nx-empty-inline-body'); parts.ITEMS_EMPTY_ACT = '[data-cell=items-empty] .nx-empty-inline-action';

for (const s of ['md', 'lg', 'xl']) { parts[`FIGURE_${up(s)}`] = `[data-cell=figure-${s}] .nx-figure`; parts[`FIGURE_LINE_${up(s)}`] = `[data-cell=figure-${s}] .nx-figure-line`; parts[`FIGURE_VALUE_${up(s)}`] = `[data-cell=figure-${s}] .nx-figure-value`; parts[`FIGURE_WAS_${up(s)}`] = `[data-cell=figure-${s}] .nx-figure-was`; parts[`FIGURE_NOTE_${up(s)}`] = `[data-cell=figure-${s}] .nx-figure-note`; }
parts.MEDIA = '[data-cell=media] .nx-media-card'; parts.MEDIA_LINK = live('[data-cell=media-link] .nx-media-card');
for (const n of ['frame', 'placeholder', 'badge', 'body', 'eyebrow', 'title', 'subtitle', 'foot', 'values', 'value', 'was', 'note', 'meta']) parts[`MEDIA_${up(n)}`] = /title|subtitle/.test(n) ? prose(`[data-cell=media] .nx-media-card-${n}`) : `[data-cell=media] .nx-media-card-${n}`;
parts.COPY = live('[data-cell=copy] .nx-copy-field', { within: true }); parts.COPY_VALUE = '[data-cell=copy] .nx-copy-field-value'; parts.COPY_PLAIN = '[data-cell=copy-label] .nx-copy-field-value'; parts.COPY_GROUP = '[data-cell=copy-label] .nx-copy-field-group'; parts.COPY_LABEL = '[data-cell=copy-label] .nx-copy-field-label';
parts.COPY_BUTTON = live('[data-cell=copy] button'); parts.COPY_ICON = '[data-cell=copy] button svg';
parts.VALUE = '[data-cell=values] .nx-fv[data-format=text]'; parts.VALUE_TABULAR = '[data-cell=values] .nx-fv[data-format=number]'; parts.VALUE_ID = '[data-cell=values] .nx-fv-id'; parts.VALUE_ID_TEXT = '[data-cell=values] .nx-fv-id .nx-fv-text'; parts.VALUE_EMPTY = '[data-cell=values] .nx-fv-empty';
parts.COPY_MINI = live('[data-cell=values] .nx-copy-btn'); parts.COPY_MINI_ICON = '[data-cell=values] .nx-copy-btn svg';
parts.JSON = '[data-cell=json] .nx-json-view'; parts.JSON_LINE = '[data-cell=json] .nx-json-line'; parts.JSON_KIDS = '[data-cell=json] .nx-json-children'; parts.JSON_INDENT = '[data-cell=json] .nx-json-leaf-indent'; parts.JSON_TOGGLE = live('[data-cell=json] .nx-json-toggle'); parts.JSON_TOGGLE_ICON = '[data-cell=json] .nx-json-toggle svg'; parts.JSON_SUMMARY = live('[data-cell=json] .nx-json-summary');
for (const n of ['key', 'str', 'num', 'bool', 'null', 'punct']) parts[`JSON_${up(n)}`] = `[data-cell=json] .nx-json-${n}`;
parts.CROPPER = '[data-cell=cropper-empty] .nx-image-cropper'; parts.CROPPER_VIEW = '[data-cell=cropper-empty] .nx-cropper-viewport';
parts.CROP_BOX = live('[data-cell=cropper-box] .nx-cropper-selection'); parts.CROP_GRIP = '[data-cell=cropper-box] .nx-cropper-handle'; parts.CROP_MARK = after('[data-cell=cropper-box] .nx-cropper-handle', { states: true, on: '[data-cell=cropper-box] .nx-cropper-handle' });
parts.CROP_VEIL = '[data-cell=cropper-empty] [part=veil]'; parts.CROP_BAR = '[data-cell=cropper-box] .nx-cropper-controls'; parts.CROP_ZOOM_GROUP = '[data-cell=cropper-box] .nx-cropper-zoom-group'; parts.CROP_ZOOM_ICON = '[data-cell=cropper-box] .nx-cropper-zoom-icon'; parts.CROP_ZOOM = live('[data-cell=cropper-box] .nx-cropper-zoom');
parts.CROP_ACTS = '[data-cell=cropper-box] .nx-cropper-actions'; parts.CROP_BUTTON = live('[data-cell=cropper-box] .nx-cropper-actions button'); parts.CROP_BUTTON_ICON = '[data-cell=cropper-box] .nx-cropper-actions svg'; parts.CROP_BUTTON_HELD = '[data-cell=cropper-held] .nx-cropper-actions button';
parts.ICON_ROWS = '[data-cell=icon-rows] [data-slot=icon-rows]'; parts.ICON_ROW = '[data-cell=icon-rows] li'; parts.ICON_ROW_ICON = '[data-cell=icon-rows] [data-slot=icon-rows-icon]'; parts.ICON_ROW_GLYPH = '[data-cell=icon-rows] svg'; parts.ICON_ROW_TEXT = prose('[data-cell=icon-rows] li > span:nth-child(2)');
for (const n of [2, 3, 4]) { parts[`TILES_${n}`] = `[data-cell=tiles-${n}] [data-slot=photo-tiles]`; for (let i = 1; i <= n; i++) parts[`TILE_${n}_${i}`] = `[data-cell=tiles-${n}] figure:nth-child(${i})`; parts[`TILE_BLANK_${n}`] = `[data-cell=tiles-${n}] [data-slot=photo-tile-placeholder]`; }

const facts = [{ label: 'Customer', value: 'Northwind Traders' }, { label: 'Terms', value: 'Net 30' }, { label: 'Owner', value: 'Ada Lovelace' }, { label: 'Region', value: 'Pacific Northwest' }, { label: 'Opened', value: 'Mar 4, 2026' }, { label: 'Channel', value: 'Wholesale' }];
const itemRows = (more = {}) => [
  <ItemRow key="a" leading={<Icon name="tray" size={16} />} title="Inbound shipment" description="Dock 4, due at 14:00" meta="12 lines" onClick={() => {}} {...more} />,
  <ItemRow key="b" title="Cycle count" description="Aisles 9 to 12" onClick={() => {}} {...more} />,
  <ItemRow key="c" title="Return to vendor" meta="Tomorrow" onClick={() => {}} {...more} />,
];
const json = { id: 'ord_1042', total: 128.5, paid: true, note: null, tags: ['rush', 'gift'], ship: { city: 'Oslo', lines: { a: 1, b: 2 } }, empty: [] };

export default area({
  name: 'display',
  cells: [
    cell('headings', 700, 330, col(HEADINGS.map((s) => <Heading key={s} size={s} level={3}>Orders awaiting review</Heading>), 10)),
    ...['', '-mono', '-tabular'].map((m) => cell(`text${m}`, 1100, 200, col(SIZES.map((s) => row([undefined, ...WEIGHTS].map((w, i) => <Text key={i} size={s} weight={w} mono={m === '-mono'} tabular={m === '-tabular'}>Order 1,042 shipped</Text>))), 8))),
    cell('text-inks', 1200, 28, row([...(['default', 'secondary', 'muted', 'subtle'] as const).map((h) => <Text key={h} hierarchy={h}>Net 30 days</Text>), ...TONES.map((t) => <Text key={`t${t}`} tone={t}>Net 30 days</Text>)])),
    cell('prose', 320, 100, <Text hierarchy="muted">{LONG}</Text>),
    cell('truncate', 200, 28, <Text truncate>{LONG}</Text>),
    cell('keys', 400, 28, row([<Code key="c">orders.status</Code>, <Kbd key="k">K</Kbd>, <Kbd key="m" shortcut="mod+shift+p" />, <Kbd key="e">Esc</Kbd>])),
    cell('eyebrow', 300, 24, <Eyebrow>New this week</Eyebrow>),
    cell('hero-badge', 500, 60, row([<Badge key="a">Open to every team</Badge>, <Badge key="b" icon={<Icon name="sparkle" size={14} />}>With an icon</Badge>])),
    cell('badge-plain', 700, 28, row(TONES.map((t) => <Badge key={t} tone={t}>{t}</Badge>))),
    cell('badge-pill', 700, 28, row(TONES.map((t) => <Badge key={t} tone={t} pill>{t}</Badge>))),
    cell('badge-dot', 700, 28, row(TONES.map((t) => <Badge key={t} tone={t} dot>{t}</Badge>))),
    cell('badge-more', 400, 28, row([<Badge key="i" tone="info" icon={<Icon name="clock" size={12} />}>Scheduled</Badge>, <Badge key="p" tone="good" pill dot>Live</Badge>])),
    cell('badge-cut', 700, 28, row(TONES.map((t) => <Badge key={t} tone={t} onRemove={() => {}}>{t}</Badge>))),
    cell('status', 700, 28, row(TONES.map((t) => <StatusDot key={t} tone={t}>{t}</StatusDot>))),
    cell('ai', 400, 28, row([<AiBadge key="a" />, <AiBadge key="b" pill={false} label="Drafted" />, <AiBadge key="c" size="xs" pill={false} />, <AiBadge key="d" quiet />])),
    cell('avatar', 400, 60, row(AVATARS.map((s) => <Avatar key={s} size={s} name="Ada Lovelace" />))),
    cell('avatar-rounded', 400, 60, row(AVATARS.map((s) => <Avatar key={s} size={s} shape="rounded" name="Ada Lovelace" />))),
    cell('avatar-status', 400, 60, row(AVATARS.map((s) => <Avatar key={s} size={s} status="online" name="Ada Lovelace" />))),
    cell('presence', 300, 40, row(STATUS.map((s) => <Avatar key={s} size="md" status={s} name="Grace Hopper" />))),
    ...AVATARS.map((s) => cell(`avatar-group-${s}`, 300, s === 'xl' ? 62 : 50, row(<AvatarGroup size={s} items={PEOPLE} max={4} />))),
    ...CONTROLS.map((s) => cell(`person-${s}`, 300, 48, <Person size={s} name="Ada Lovelace" secondary="Head of operations" />)),
    cell('person-meta', 400, 40, <Person name="Grace Hopper" email="grace@example.com" status="online" meta={<Badge tone="good">Owner</Badge>} />),
    cell('person-card', 300, 140, <div className="nx-person-card"><div className="nx-person-card-head"><Avatar name="Grace Hopper" status="away" size="lg" /><div className="nx-person-card-titles"><div className="nx-person-card-name">Grace Hopper</div><div className="nx-person-card-role">Rear admiral</div><StatusDot tone="warning" className="nx-person-card-status">Away</StatusDot></div></div><div className="nx-person-card-email"><span>grace@example.com</span></div></div>),
    cell('person-link', 300, 40, <Person name="Alan Turing" secondary="Research" href="/people/alan" />),
    cell('stat-plain', 280, 130, <StatCard label="Open orders" value="1,204" />),
    cell('stat-icon', 280, 130, <StatCard label="Open orders" value="1,204" icon={<Icon name="tray" size={16} />} />),
    cell('stat-delta', 280, 160, <StatCard label="Revenue" value="$48.2k" delta={{ value: '+12.4%', against: 'vs last month' }} />),
    cell('stat-pill', 280, 130, <StatCard label="Revenue" value="$48.2k" delta="+12.4%" />),
    cell('stat-second', 280, 170, <StatCard label="Storage" value="$31" secondaryValue="/ $50" percent={62} caption="Renews on Jan 4" />),
    cell('stat-first', 280, 130, <StatCard valueFirst label="Open orders" value="1,204" />),
    cell('stat-link', 280, 130, <StatCard label="Overdue" value="17" href="/overdue" />),
    cell('stat-action', 280, 130, <StatCard label="Overdue" value="17" onActivate={() => {}} />),
    cell('deltas', 1200, 160, row(TONES.map((t, i) => <div key={t} style={{ width: 180 }}><StatCard label="Rate" value="42" delta={{ value: 3, tone: t, direction: i % 3 === 0 ? 'flat' : i % 3 === 1 ? 'up' : 'down' }} hint="today" /></div>))),
    cell('pills', 1200, 130, row(TONES.map((t) => <div key={t} style={{ width: 180 }}><StatCard label="Rate" value="42" delta="+3" deltaTone={t} /></div>))),
    cell('meters', 1200, 140, row(TONES.map((t) => <div key={t} style={{ width: 180 }}><StatCard label="Rate" value="42" percent={40} deltaTone={t} /></div>))),
    cell('kpi-3', 900, 200, <KpiStrip columns={3}><StatCard label="Open orders" value="1,204" /><StatCard label="Revenue" value="$48.2k" delta="+12.4%" /><StatCard label="Overdue" value="17" caption="Since Monday" /></KpiStrip>),
    cell('kpi-2', 700, 320, <KpiStrip columns={2}><StatCard label="Open orders" value="1,204" href="/orders" /><StatCard label="Revenue" value="$48.2k" href="/revenue" /><StatCard label="Overdue" value="17" /><StatCard label="Late" value="3" /></KpiStrip>),
    cell('kpi-4', 1200, 180, <KpiStrip columns={4}><StatCard label="Open orders" value="1,204" /><StatCard label="Revenue" value="$48.2k" /><StatCard label="Overdue" value="17" /><StatCard label="Late" value="3" /></KpiStrip>),
    cell('kpi-narrow', 440, 480, <KpiStrip columns={2}><StatCard label="Billed in August" value="£71.0K" delta="+24.6%" /><StatCard label="On time" value="92%" delta="+3.1%" /></KpiStrip>),
    cell('kpi-half', 700, 320, <KpiStrip columns={4}><StatCard label="Open orders" value="1,204" /><StatCard label="Revenue" value="$48.2k" /><StatCard label="Overdue" value="17" /><StatCard label="Late" value="3" /></KpiStrip>),
    cell('stat-narrow', 130, 160, <StatCard label="Billed" value="£71.0K" delta="+24.6%" />),
    cell('kpi-tones', 900, 340, <KpiStrip columns={3}>{TONES.map((t) => <StatCard key={t} label="Rate" value="42" delta="+3" deltaTone={t} />)}</KpiStrip>),
    cell('facts-2', 640, 210, <DescriptionList items={facts} />),
    cell('facts-1', 320, 210, <DescriptionList columns={1} items={facts.slice(0, 3)} />),
    cell('facts-3', 800, 140, <DescriptionList columns={3} items={facts} />),
    cell('facts-work', 640, 200, <DescriptionList density="workstation" items={facts} />),
    cell('facts-grid', 640, 220, <DescriptionList variant="grid" items={facts} />),
    cell('facts-grid-work', 640, 200, <DescriptionList variant="grid" density="workstation" items={facts} />),
    cell('facts-rich', 640, 210, <DescriptionList items={[{ label: 'Total', value: '1,284.50', tabular: true, icon: <Icon name="tag" size={13} /> }, { label: 'Site', value: 'northwind.example', href: '/site' }, { label: 'Summary', value: 'Repeat buyer', ai: true }, { label: 'Notes', value: '' }, { label: 'Key', value: 'cus_8812', copyable: true }, { label: 'State', value: 'Active', badge: <Badge tone="good">Verified</Badge> }]} />),
    cell('facts-tones', 640, 210, <DescriptionList items={TONES.map((t) => ({ label: t, value: 'Balance', tone: t }))} />),
    cell('items', 480, 190, <ItemList>{itemRows()}</ItemList>),
    cell('items-flush', 480, 190, <ItemList flush>{itemRows()}</ItemList>),
    cell('items-compact', 480, 170, <ItemList compact>{itemRows()}</ItemList>),
    cell('items-loose', 480, 190, <ItemList divided={false}>{itemRows()}</ItemList>),
    cell('items-states', 480, 190, <ItemList><ItemRow title="At rest" description="A row nobody can press" /><ItemRow title="Selected" description="The one that is open" selected onClick={() => {}} /><ItemRow title="Held" description="Not now" disabled onClick={() => {}} /></ItemList>),
    cell('items-tones', 480, 270, <ItemList>{TONES.map((t) => <ItemRow key={t} tone={t} title={`A ${t} one`} />)}</ItemList>),
    cell('items-actions', 480, 70, <ItemList><ItemRow title="Purchase order 88" description="Awaiting approval" meta="$420.00" action={<Button size="sm">Approve</Button>} /></ItemList>),
    cell('items-groups', 480, 280, <ItemList groups={[{ title: 'Today', count: 2, items: [<ItemRow key="a" title="Inbound shipment" />, <ItemRow key="b" title="Cycle count" />] }, { title: 'Tomorrow', items: <ItemRow title="Return to vendor" /> }]} />),
    cell('items-empty', 480, 130, <ItemList empty={{ title: 'Nothing waiting', body: 'New work shows up here.', action: <Button size="sm">Refresh</Button> }} />),
    ...(['md', 'lg', 'xl'] as const).map((s) => cell(`figure-${s}`, 400, 90, <Figure size={s} value="$1,284" was="$1,420" note="$107 a month" />)),
    cell('media', 300, 400, <MediaCard title="Harbour view loft" eyebrow="Two bedrooms" subtitle="Quiet street, close to the ferry" badge="New" value="$2,400" was="$2,600" note="a month" meta="Oslo" />),
    cell('media-link', 300, 330, <MediaCard href="/a" title="Harbour view loft" aspect="16/9" value="$2,400" />),
    cell('copy', 360, 44, <CopyField value="https://example.com/invite/8f2k1" />),
    cell('copy-label', 360, 70, <CopyField label="Invite link" monospace={false} value="https://example.com/invite/8f2k1" />),
    cell('copy-long', 240, 44, <CopyField value="https://example.com/invite/8f2k1-8f2k1-8f2k1" />),
    cell('values', 1000, 32, row([<FormattedValue key="t" value="Plain words" />, <FormattedValue key="n" format="number" value={1284567} locale="en-US" />, <FormattedValue key="c" format="currency" value={1284.5} locale="en-US" />, <FormattedValue key="p" format="percent" value={0.1234} locale="en-US" />, <FormattedValue key="b" format="bytes" value={5242880} />, <FormattedValue key="i" format="id" value="9007199254740993" copyable />, <FormattedValue key="d" format="date" value="2026-03-01" locale="en-US" />, <FormattedValue key="e" value={null} />])),
    cell('json', 480, 330, <JsonView data={json} />),
    /* The blurred shadow carries the veil's own ink and alpha: a solid one is flattened onto its ground. */
    cell('cropper-empty', 420, 330, <><ImageCropper src="" /><i part="veil" style={{ position: 'absolute', clipPath: 'inset(50%)', boxShadow: '0 0 1px var(--scrim)' }} /></>),
    cell('cropper-box', 460, 360, <ImageCropper src={PHOTO} defaultCrop={{ x: 60, y: 40, width: 160, height: 120 }} />),
    cell('cropper-circle', 460, 360, <ImageCropper src={PHOTO} shape="circle" aspectRatio={1} />),
    cell('cropper-pan', 460, 360, <ImageCropper src={PHOTO} mode="pan" />),
    cell('cropper-held', 460, 360, <ImageCropper src={PHOTO} disabled />),
    cell('cropper-bare', 460, 320, <ImageCropper src={PHOTO} showControls={false} />),
    cell('icon-rows', 320, 140, <IconRows rows={[{ icon: <Icon name="tray" size={18} />, text: 'Ships the same day' }, { icon: <Icon name="clock" size={18} />, text: 'Returns for thirty days' }, { icon: <Icon name="tag" size={18} />, text: 'Prices held all year' }]} />),
    ...[2, 3, 4].map((n) => cell(`tiles-${n}`, 320, 240, <PhotoTiles tiles={Array.from({ length: n }, () => ({ src: '', alt: 'A photo' }))} />)),
  ],
  parts,
});
