import { useEffect, useRef, type ReactNode } from 'react';
import { Badge, Button, StatusDot } from '@mistriwork/ui/primitives.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import 'mistri/packages/mistri/src/client/components/sdk/behaviors.css';
import { CardGridView, DataTable, FilterBar, RecordQuickView, type CardGridItem, type DataTableColumn, type DataTableProps, type FilterFacet } from '@mistriwork/ui/views.js';
import { after, area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

/* The sheet that comes with the behaviours a view is built on. */
import 'mistri/packages/mistri/src/client/components/sdk/behaviors.css';

const none = () => {};
interface Order { id: string; code: string; title: string; owner: string; stage: 'Open' | 'In review' | 'Done'; priority: string; value: number; due: string }
const ORDERS: Order[] = [
  { id: 'wo-1', code: 'WO-101', title: 'Replace rooftop valve', owner: 'Amina', stage: 'Open', priority: 'High', value: 1840, due: '12 May' },
  { id: 'wo-2', code: 'WO-102', title: 'Calibrate lobby sensor', owner: 'Devon', stage: 'In review', priority: 'Normal', value: 420, due: '14 May' },
  { id: 'wo-3', code: 'WO-103', title: 'Inspect backup battery', owner: 'Priya', stage: 'Done', priority: 'Low', value: 96, due: '18 May' },
  { id: 'wo-4', code: 'WO-104', title: 'Repaint the loading bay floor and mark the lanes', owner: 'Tomas', stage: 'Open', priority: 'Normal', value: 12750, due: '2 June' },
];
const LONG = Array.from({ length: 40 }, (_, i) => ({ ...ORDERS[i % 4]!, id: `l-${i}`, code: `WO-${101 + i}` }));
const TONE = { Open: 'info', 'In review': 'warning', Done: 'good' } as const;
const money = (n: number) => `£${n.toLocaleString('en-GB')}`;
const code: DataTableColumn<Order> = { id: 'code', header: 'Code', sortable: true, mono: true };
const title: DataTableColumn<Order> = { id: 'title', header: 'Title', sortable: true };
const owner: DataTableColumn<Order> = { id: 'owner', header: 'Owner', sortable: true };
const stage: DataTableColumn<Order> = { id: 'stage', header: 'Status', sortable: true, cell: (r) => <StatusDot tone={TONE[r.stage]}>{r.stage}</StatusDot> };
const priority: DataTableColumn<Order> = { id: 'priority', header: 'Priority', hideable: false, align: 'center', cell: (r) => <Badge tone={r.priority === 'High' ? 'critical' : 'neutral'}>{r.priority}</Badge> };
const value: DataTableColumn<Order> = { id: 'value', header: 'Value', align: 'right', sortable: true, cell: (r) => money(r.value) };
const due: DataTableColumn<Order> = { id: 'due', header: 'Due' };
const COLUMNS = [code, title, owner, stage, priority, value];
const PLAIN = [{ ...title, sortable: false, hideable: false }, { ...owner, sortable: false, hideable: false }, { ...due, hideable: false }];
const acts = () => [{ id: 'open', label: 'Open record', onSelect: none }];
const ALL = Object.fromEntries(COLUMNS.map((c) => [c.id, { code: 110, title: 260, owner: 130, stage: 140, priority: 120, value: 150 }[c.id]!]));

const Orders = (props: Partial<DataTableProps<Order>>) => <DataTable ariaLabel="Work orders" data={ORDERS} columns={COLUMNS} getRowId={(r) => r.id} columnConfigurable={false} {...props} />;

/* Does something to a cell once it stands: scrolls it, opens a cell for editing. */
const Then = ({ act, children }: { act: (node: HTMLElement) => void; children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const id = setTimeout(() => ref.current && act(ref.current), 60); return () => clearTimeout(id); }, []);
  return <div ref={ref}>{children}</div>;
};

/* A filter bar's facets. */
const FACETS: FilterFacet[] = [
  { id: 'stage', label: 'Status', icon: <Icon name="flag" size={13} />, options: [
    { value: 'open', label: 'Open', count: 12, tone: 'info' }, { value: 'review', label: 'In review', count: 4, tone: 'warning' }, { value: 'done', label: 'Done', count: 31, tone: 'good' },
  ] },
  { id: 'owner', label: 'Owner', icon: <Icon name="user" size={13} />, options: ['Amina', 'Devon', 'Priya', 'Tomas'].map((n, i) => ({ value: n, label: n, count: 3 + i, icon: <Icon name="user" size={13} /> })) },
  { id: 'due', label: 'Due', options: [{ value: 'week', label: 'This week' }, { value: 'month', label: 'This month' }] },
];
const tap = (sel: string) => (n: HTMLElement) => (n.querySelector(sel) as HTMLElement | null)?.click();
/* Types into a field React holds. */
const type = (field: HTMLInputElement | null, text: string) => {
  if (!field) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, text);
  field.dispatchEvent(new Event('input', { bubbles: true }));
};
/* Presses one thing, then another inside the panel it opened. */
const Pick = ({ first, then, children }: { first: string; then?: string; children: ReactNode }) => (
  <Then act={(n) => { tap(first)(n); if (then) setTimeout(() => (document.querySelector(then) as HTMLElement | null)?.click(), 80); setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 200); }}>{children}</Then>
);

const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const DENSITY = ['compact', 'comfortable', 'spacious'] as const;
const parts: Record<string, PartSpec> = {};
const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const put = (name: string, spec: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = typeof spec === 'string' ? { sel: spec } : spec; };
const main = 'table-comfortable';
const row = (id: string, n: number) => at(id, `.nx-table-body > tr:nth-child(${n})`);

put('wrap', at('plain', '.nx-data-table-wrap'));
put('surface', at('plain', '.nx-data-table-surface'));
put('table', at('plain', '.nx-table'));
put('head', at(main, '.nx-table-head'));
for (const d of DENSITY) put(`th-${d}`, at(`table-${d}`, '.nx-table-th[data-align=left]'));
for (const d of DENSITY) put(`th-check-${d}`, at(`table-${d}`, '.nx-table-th-check'));
for (const d of DENSITY) put(`th-acts-${d}`, at(`table-${d}`, '.nx-table-th-actions'));
for (const d of DENSITY) put(`td-${d}`, at(`table-${d}`, '.nx-table-row:nth-child(2) .nx-table-cell[data-label=Title]'));
for (const d of DENSITY) put(`td-mono-${d}`, at(`table-${d}`, '.nx-table-row:nth-child(2) .nx-table-cell-mono'));
for (const d of DENSITY) put(`td-check-${d}`, at(`table-${d}`, '.nx-table-row:nth-child(2) .nx-table-cell-check'));
for (const d of DENSITY) put(`td-acts-${d}`, at(`table-${d}`, '.nx-table-row:nth-child(2) .nx-table-cell-actions'));
for (const d of DENSITY) put(`tr-${d}`, at(`table-${d}`, '.nx-table-row:nth-child(2)'));
put('check', at(main, '.nx-table-cell-check .nx-table-checkbox'));
put('check-head', at(main, '.nx-table-th-check .nx-table-checkbox'));
/* The box to tick, by its mark, then ticked and held. */
for (const [n, sel] of [['tick-off', `${row(main, 1)} .nx-table-checkbox`], ['tick-on', `${row(main, 2)} .nx-table-checkbox`], ['tick-some', at(main, '.nx-table-th-check .nx-table-checkbox')],
  ['tick-held', `.nx-table-columns-item:last-child .nx-table-checkbox`]] as const) { put(n, live(sel)); }
put('grip-glyph', before(`${`.nx-table-columns-popover`} [data-slot=sortable-handle]`));
put('tick-mark', `${row(main, 2)} .nx-table-checkbox svg`);
put('tick-in', `${row(main, 2)} .nx-table-checkbox-ind`);
put('tick-mark-held', '.nx-table-columns-item:last-child .nx-table-checkbox svg');
/* A status in a cell wears its tone more quietly than one on a page in some looks. */
for (const [i, t] of TONES.entries()) { put(`status-${t}`, at('tones', `tr:nth-child(${i + 1}) .nx-status-dot`)); put(`status-dot-${t}`, before(at('tones', `tr:nth-child(${i + 1}) .nx-status-dot`))); }
/* A ground that lets the row's through: a badge's on a plain row and a picked one, a status's on a picked one. */
for (const [i, t] of TONES.entries()) {
  put(`mark-${t}`, at('tones', `tr:nth-child(${i + 1}) .nx-badge`));
  put(`mark-on-${t}`, at('tones-on', `tr:nth-child(${i + 1}) .nx-badge`));
  put(`status-on-${t}`, at('tones-on', `tr:nth-child(${i + 1}) .nx-status-dot`));
}
put('turn-glyph', at('footer', '.nx-table-pagination svg'));
put('bulk-glyph', at('bulk', '.nx-table-bulk-clear svg'));
put('columns-glyph', at('toolbar', '.nx-table-columns-btn svg'));
/* Where a label stands in the line it is in, which its own box decides. */
for (const [n, r, c] of [['status', 1, 'Status'], ['high', 1, 'Priority'], ['badge', 2, 'Priority']] as const) {
  put(`in-${n}`, `${row(main, r)} [data-label=${c}] .nx-table-cell-inner > *`);
  put(`in-${n}-line`, `${row(main, r)} [data-label=${c}] .nx-table-cell-inner`);
}
put('th-line', at(main, '.nx-table-th-content'));
put('sort', live(at(main, '.nx-table-th[data-align=left] .nx-table-sort-btn:not([data-sorted])')));
put('sort-on', live(at(main, '.nx-table-sort-btn[data-sorted]')));
put('sort-glyph', live(at(main, '.nx-table-th[data-align=left] .nx-table-sort-btn:not([data-sorted]) .nx-table-sort-icon'), { on: at(main, '.nx-table-th[data-align=left] .nx-table-sort-btn:not([data-sorted])') }));
put('sort-glyph-on', live(at(main, '[data-sorted] .nx-table-sort-icon'), { on: at(main, '.nx-table-sort-btn[data-sorted]') }));
put('th-menu', live(at(main, '.nx-table-th-menu-btn'), { on: `${at(main, '.nx-table-th:nth-child(2)')}` }));
put('th-menu-own', live(at(main, '.nx-table-th-menu-btn'), { on: `${at(main, '.nx-table-th:nth-child(2)')}, ${at(main, '.nx-table-th:nth-child(2) .nx-table-th-menu-btn')}` }));
put('th-menu-glyph', at(main, '.nx-table-th-menu-btn svg'));
put('handle', at(main, '[data-slot=widths-handle]'));
put('handle-line', after(at(main, '[data-slot=widths-handle]'), { states: true, on: at(main, '.nx-table-th:nth-child(2)') }));
put('handle-held', after(at(main, '[data-slot=widths-handle]'), { states: true }));
/* A row's ground and its rule: odd, even and picked, and the same for the cells that stay in reach. */
put('row-odd', live(row(main, 1)));
put('row-even', live(row(main, 4)));
put('row-picked', live(row(main, 2)));
put('stay-odd', live(`${row(main, 1)} .nx-table-cell-actions`, { on: row(main, 1) }));
put('stay-even', live(`${row(main, 4)} .nx-table-cell-actions`, { on: row(main, 4) }));
put('stay-picked', live(`${row(main, 2)} .nx-table-cell-actions`, { on: row(main, 2) }));
put('row-menu', live(`${row(main, 1)} .nx-table-row-menu-btn`));
put('row-menu-on', live(`${row(main, 2)} .nx-table-row-menu-btn`));
put('card-menu', live(`${row('cards', 1)} .nx-table-row-menu-btn`));
put('card-menu-on', live(`${row('cards', 2)} .nx-table-row-menu-btn`));
put('row-menu-glyph', `${row(main, 1)} .nx-table-row-menu-btn svg`);
put('th-left', at('pinned', '.nx-table-th[data-pinned=left]'));
put('th-right', at('pinned', '.nx-table-th[data-pinned=right]'));
put('td-left', at('pinned', '.nx-table-cell[data-pinned=left]'));
put('td-right', at('pinned', '.nx-table-cell[data-pinned=right]'));
put('th-expand', at('expanded', '.nx-table-th-expand'));
put('td-expand', at('expanded', '.nx-table-cell-expand'));
put('expand', live(at('expanded', '.nx-table-expand-btn')));
put('expand-glyph', at('expanded', 'tr:nth-child(3) .nx-table-expand-caret'));
put('extra', at('expanded', '.nx-table-expanded-row'));
put('extra-cell', at('expanded', '.nx-table-expanded-cell'));
put('group-row', at('grouped', '.nx-table-group-row'));
put('group-cell', at('grouped', '.nx-table-group-cell'));
put('group', live(at('grouped', '.nx-table-group-btn')));
put('group-count', at('grouped', '.nx-table-group-btn .nx-badge'));
put('bulk-badge', at('bulk', '.nx-table-bulk-count .nx-badge'));
put('edit-in', at('editing', 'td:has(input) > *'));
put('edit-td', at('editing', 'td:has(input)'));
put('group-title', at('grouped', '.nx-table-group-title'));
put('group-glyph', at('grouped', '.nx-table-group-btn .nx-table-group-caret'));
put('none', at('empty', '.nx-table-empty-cell'));
put('bone', at('loading', '.nx-table-cell .nx-skeleton'));
put('total-row', at('footer', 'tfoot tr'));
put('total', at('footer', 'tfoot [data-label=Title] strong'));
put('total-mono', at('footer', 'tfoot [data-label=Code] strong'));
put('foot', at('footer', '.nx-table-footer'));
put('foot-said', at('footer', '.nx-table-footer-meta'));
put('foot-count', at('footer', '.nx-table-footer-meta strong'));
put('foot-pages', at('footer', '.nx-table-pagination'));
put('foot-page', at('footer', '.nx-table-page-indicator'));
put('foot-narrow', at('cards-open', '.nx-table-footer'));
put('turn-narrow', at('cards-open', '.nx-table-footer [data-slot=button]'));
put('bulk', at('bulk', '.nx-table-bulk-bar'));
put('bulk-said', at('bulk', '.nx-table-bulk-count'));
put('bulk-acts', at('bulk', '.nx-table-bulk-actions'));
put('bulk-clear', live(at('bulk', '.nx-table-bulk-clear')));
put('tools', at('toolbar', '.nx-table-toolbar'));
put('columns', live(at('toolbar', '.nx-table-columns-btn')));
put('columns-open', at('columns', '.nx-table-columns-btn'));
/* The panel that shows, hides and moves columns. */
const panel = '.nx-table-columns-popover';
put('columns-panel', panel);
put('columns-head', `${panel} .nx-table-columns-header`);
put('columns-hint', `${panel} .nx-table-columns-hint`);
put('columns-list', `${panel} .nx-table-columns-list`);
put('columns-item', live(`${panel} .nx-table-columns-item`));
put('columns-label', `${panel} .nx-table-columns-label`);
put('columns-grip', live(`${panel} [data-slot=sortable-handle]`));
/* A cell being edited. */
put('edit', live(at('edit', 'tr:nth-child(1) [data-slot=editable-value]')));
put('edit-field', at('editing', '[data-slot=editable-input]'));
/* Records as cards, where the table is narrow. */
put('card-odd', live(row('cards', 1)));
put('card-even', live(row('cards', 4)));
put('card-picked', live(row('cards', 2)));
put('card-last', at('cards', '.nx-table-body > tr:last-child'));
put('card-check', at('cards', '.nx-table-cell-check'));
put('card-first', at('cards', '.nx-table-cell[data-primary]'));
put('card-field', at('cards', '.nx-table-cell[data-label=Title]'));
put('card-words', prose(at('cards', '.nx-table-cell[data-label=Title] .nx-table-cell-inner')));
put('card-head', at('cards-open', '.nx-table-cell[data-primary]'));
put('card-head-words', prose(at('cards-open', '.nx-table-cell[data-primary] .nx-table-cell-inner')));
put('card-first-words', prose(at('cards', '.nx-table-cell[data-primary] .nx-table-cell-inner')));
put('card-group-label', { sel: at('cards-grid', '.nx-table-cell[data-label=Owner]'), pseudo: '::before' });
put('card-acts', at('cards', '.nx-table-cell-actions'));
put('card-label', { sel: at('cards', '.nx-table-cell[data-label=Owner]'), pseudo: '::before' });
put('card-expand', live(at('cards-open', '.nx-table-expand-btn')));
put('card-tools', at('cards', '.nx-table-toolbar'));
put('card-group-cell', at('cards-grid', '.nx-table-row:nth-child(1) .nx-table-cell[data-label=Owner]'));
put('card-group-row', at('cards-grid', '.nx-table-row'));

/* The filter bar. */
put('filters', at('filters', '.nx-filter-bar'));
put('filters-left', at('filters', '.nx-filter-bar-left'));
put('filters-right', at('filters', '.nx-filter-bar-right'));
put('find', { sel: at('filters', '.nx-filter-search'), states: true, within: true });
put('find-glyph', at('filters', '.nx-filter-search-icon'));
put('find-field', at('filters-set', '.nx-filter-search-input'));
put('find-ghost', { sel: at('filters', '.nx-filter-search-input'), pseudo: '::placeholder' as never });
put('find-clear', live(at('filters-set', '.nx-filter-search-clear')));
put('chip', at('filters-set', '.nx-filter-chip'));
put('chip-key', at('filters-set', '.nx-filter-chip-key'));
put('chip-glyph', at('filters-set', '.nx-filter-chip-icon'));
put('chip-op', at('filters-set', '.nx-filter-chip-op'));
put('chip-value', live(at('filters-set', '.nx-filter-chip-val')));
put('chip-cut', live(at('filters-set', '.nx-filter-chip-remove')));
put('add', live(at('filters', '.nx-filter-add-btn')));
put('add-open', at('filter-pick', '.nx-filter-add-btn'));
put('add-glyph', at('filters', '.nx-filter-add-btn svg'));
const pick = '.nx-filter-popover';
put('pick', pick);
put('pick-head', `${pick} .nx-filter-picker-head`);
put('pick-glyph', `${pick} .nx-filter-picker-search-icon`);
put('pick-field', `${pick} .nx-filter-picker-input`);
put('pick-ghost', { sel: `${pick} .nx-filter-picker-input`, pseudo: '::placeholder' as never });
put('pick-back', live('.nx-filter-picker-back'));
put('pick-list', `${pick} .nx-filter-picker-list`);
put('pick-option', live(`${pick} .nx-filter-picker-option`));
put('pick-box', '.nx-filter-picker-option:not([data-checked]) .nx-filter-check-box');
put('pick-box-on', '.nx-filter-check-box[data-checked]');
put('pick-icon', `${pick} .nx-filter-opt-icon`);
put('pick-label', `${pick} .nx-filter-opt-label`);
put('pick-count', `${pick} .nx-filter-opt-count`);
/* The dot before a choice: its own box, and the mark in it. */
for (const [i, t] of TONES.entries()) {
  const dot = `${pick} [aria-label=Tones] .nx-filter-picker-option:nth-child(${i + 1}) .nx-status-dot`;
  put(`pick-dot-${t}`, dot);
  put(`pick-led-${t}`, before(dot));
}
/* The first cell of a row, where it is not the app's own. */
put('td-first', at('plain', '.nx-table-row .nx-table-cell:first-child'));
put('filters-reset', live(at('filters-set', '.nx-filter-reset-btn')));
put('pick-badge', '.nx-filter-popover .nx-badge');
put('pick-mark', `.nx-filter-popover .nx-filter-check-box[data-checked] svg`);
put('pick-back-glyph', '.nx-filter-picker-back svg');
put('pick-clear-glyph', '.nx-filter-picker-clear svg');
put('find-clear-glyph', at('filters-set', '.nx-filter-search-clear svg'));
put('chip-cut-glyph', at('filters-set', '.nx-filter-chip-remove svg'));
put('pick-none', '.nx-filter-picker-empty');
put('pick-foot', '.nx-filter-picker-foot');
put('pick-said', '.nx-filter-picker-summary');
put('pick-reset', live('.nx-filter-picker-reset'));


/* Records as cards in a grid. */
const gc = (n: string) => at('grid', `.nx-card-grid-${n}`);
put('gc', at('grid', '.nx-card-grid-view'));
put('gc-header', gc('header'));
put('gc-tools', at('grid-plain', '.nx-card-grid-toolbar'));
put('gc-list', at('grid', '.nx-card-grid'));
put('gc-card', live(at('grid', '.nx-card-grid-card:nth-child(1)')));
put('gc-card-picked', live(at('grid', '.nx-card-grid-card:nth-child(2)')));
for (const n of ['top', 'top-end', 'code', 'heading', 'metrics', 'metric', 'metric-label', 'metric-value', 'tags', 'footer', 'meta']) put(`gc-${n}`, gc(n));
for (const n of ['title', 'subtitle', 'description']) put(`gc-${n}`, prose(gc(n)));
put('gc-line', gc('description'));
put('gc-cover', at('grid-plain', '.nx-card-grid-cover'));
put('gc-menu', live(at('grid', '.nx-card-grid-overflow button'), { on: '.nx-card-grid-overflow button' }));
put('gc-menu-glyph', at('grid', '.nx-card-grid-overflow button svg'));

/* A record over the page. */
const rq = (n: string) => `.nx-record-quick-view .nx-rqv-${n}`;
put('rq', '.nx-record-quick-view');
for (const n of ['shell', 'header', 'heading', 'title-row', 'title', 'controls', 'stepper', 'position', 'lenses', 'body', 'section', 'section-title', 'section-body', 'footer']) put(`rq-${n}`, rq(n));
put('rq-summary', prose(rq('summary')));
put('rq-subtitle', rq('subtitle'));
put('rq-lens', live(rq('lens-tab:nth-child(2)')));
put('rq-lens-on', live(rq('lens-tab:nth-child(1)')));
put('rq-lens-count', `${rq('lens-tab:nth-child(2)')} .nx-counted-label`);
put('rq-lens-badge', `${rq('lens-tab:nth-child(2)')} .nx-counted-label-badge`);
put('rq-step', `${rq('stepper')} button`);
put('rq-step-glyph', `${rq('stepper')} svg`);

const CARDS: CardGridItem[] = [
  { id: 'a', code: 'WO-101', title: 'Replace rooftop valve', subtitle: 'North yard · Plumbing', description: 'The valve over bay four weeps when the pumps start. Shut off the main riser before the housing comes off, and keep the old seal for the supplier.', status: { label: 'Open', tone: 'info' },
    metrics: [{ label: 'Value', value: '£1,840' }, { label: 'Date', value: '12 May' }], tags: ['Roof', { label: 'Urgent', tone: 'critical' }], assignee: { name: 'Amina Yusuf' }, meta: '2h ago' },
  { id: 'b', code: 'WO-102', title: 'Calibrate lobby sensor', subtitle: 'Main lobby · Electrical', status: { label: 'In review', tone: 'warning' },
    metrics: [{ label: 'Value', value: '£420' }, { label: 'Date', value: '14 May' }, { label: 'Hours', value: '3.5' }], assignee: { name: 'Devon Park', role: 'Technician' } },
  { id: 'c', code: 'WO-103', title: 'Repaint the loading bay floor and mark the lanes for the new trucks', status: { label: 'Done', tone: 'good', variant: 'badge' }, meta: '18 May' },
];
const cardActs = () => [{ label: 'Edit', onSelect: none }];
const quick = {
  open: true, onOpenChange: none, title: 'Replace rooftop valve', subtitle: 'WO-101 · North yard', badge: { label: 'Open', tone: 'info' }, onPrev: none, onNext: none, canNext: true, positionLabel: '1 of 4',
  lenses: [{ id: 'work', label: 'Work' }, { id: 'cost', label: 'Cost', count: 3 }, { id: 'log', label: 'Log' }],
  summary: 'The valve over bay four weeps when the pumps start.',
  sections: [{ id: 'steps', title: 'Steps', content: 'Shut off the main riser, take the housing off and keep the old seal.' }, { id: 'who', title: 'Assigned to', content: 'Amina Yusuf' }],
  footer: <><Button size="sm" variant="ghost">Later</Button><Button size="sm">Mark done</Button></>,
} as const;

/* An open layer takes the focus and a browser rings it; the specimen is the view at rest. */
function Quick() {
  useEffect(() => {
    const timer = setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 120);
    return () => clearTimeout(timer);
  }, []);
  return <RecordQuickView {...quick} />;
}

const Tones = (props: object) => (
  <DataTable ariaLabel="Tones" data={TONES.map((t) => ({ id: t, t }))} getRowId={(r) => r.id} columnConfigurable={false} mobileLayout="scroll" columns={[
    { id: 'status', header: 'Status', hideable: false, cell: (r) => <StatusDot tone={r.t}>{r.t}</StatusDot> },
    { id: 'badge', header: 'Badge', hideable: false, cell: (r) => <Badge tone={r.t}>{r.t}</Badge> },
  ]} {...props} />
);

const selectable = { selectable: true, selectedIds: ['wo-2'], rowActions: acts, onRowClick: none, selectionBar: 'none' } as const;
const bar = { facets: FACETS, searchPlaceholder: 'Search orders…' };

export default area({
  name: 'tables',
  cells: [
    cell('plain', 680, 230, <Orders columns={PLAIN} />),
    ...DENSITY.map((d) => cell(`table-${d}`, 960, 290, <Orders density={d} {...selectable} sort={{ columnId: 'title', direction: 'asc' }} manualSort />)),
    cell('tones', 560, 300, <Tones />),
    cell('tones-on', 560, 300, <Tones selectable selectedIds={[...TONES]} selectionBar="none" />),
    cell('one-row', 760, 100, <Orders data={ORDERS.slice(0, 1)} columns={[title, owner, value]} {...selectable} selectedIds={[]} />),
    cell('one-picked', 760, 100, <Orders data={ORDERS.slice(1, 2)} columns={[title, owner, value]} {...selectable} />),
    cell('pinned', 700, 230, <Orders columns={[{ ...code, pinned: 'left' }, title, owner, stage, priority, { ...value, pinned: 'right' }]} columnWidths={ALL} selectable rowActions={acts} />),
    cell('pinned-along', 700, 230, (
      <Then act={(n) => { n.querySelector('.nx-table-scroll')!.scrollLeft = 120; }}>
        <Orders columns={[{ ...code, pinned: 'left' }, title, owner, stage, priority, { ...value, pinned: 'right' }]} columnWidths={ALL} selectable rowActions={acts} />
      </Then>
    )),
    cell('expanded', 860, 300, <Orders renderExpandedRow={() => <div>Shut off the main riser first.</div>} expandedKeys={new Set(['wo-1'])} />),
    cell('grouped', 860, 380, <Orders groupBy="stage" columns={[code, title, owner, value]} />),
    cell('empty', 860, 330, <Orders data={[]} />),
    cell('loading', 860, 280, <Orders data={[]} loading selectable rowActions={acts} />),
    cell('footer', 860, 330, <Orders paginated pageSize={4} totalCount={42} page={2} summary={{ title: 'Total', value: money(15106) }} />),
    cell('bulk', 860, 330, <Orders selectable selectedIds={['wo-1', 'wo-3']} bulkActions={[{ id: 'done', label: 'Mark done', onAction: none }, { id: 'drop', label: 'Delete', destructive: true, onAction: none }]} />),
    cell('toolbar', 860, 290, <Orders columnConfigurable toolbar={<Button size="sm">New order</Button>} />),
    cell('tall', 860, 280, <Orders data={LONG} columns={[code, title, owner, value]} maxHeight="240px" />),
    cell('edit', 760, 230, <Orders columns={[code, { ...title, editable: true }, owner]} />),
    cell('editing', 760, 230, <Then act={(n) => { n.querySelector('[data-slot=editable-value]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); setTimeout(() => { const f = n.querySelector('input'); f?.setSelectionRange(f.value.length, f.value.length); }, 60); }}><Orders columns={[code, { ...title, editable: true }, owner]} /></Then>),
    cell('columns', 520, 420, <Pick first=".nx-table-columns-btn"><Orders columnConfigurable columns={[code, title, owner, priority]} hiddenColumnIds={['owner']} mobileLayout="scroll" data={ORDERS.slice(0, 1)} /></Pick>, true),
    cell('cards', 400, 760, <Orders selectable selectedIds={['wo-2']} rowActions={acts} onRowClick={none} selectionBar="none" columns={[code, title, owner, stage, value]} />),
    cell('cards-open', 400, 560, <Orders data={ORDERS.slice(0, 2)} columns={[title, owner, stage]} renderExpandedRow={() => <div>Shut off the main riser first.</div>} expandedKeys={new Set(['wo-1'])} paginated pageSize={2} totalCount={8} />),
    cell('cards-grid', 420, 510, <Orders data={ORDERS.slice(0, 3)} columns={[title, owner, stage, value, due]} cardLayout={{ primary: 'title', columns: 2 }} />),
    cell('cards-wait', 400, 480, <Orders data={[]} columns={[title, owner, value]} loading selectable rowActions={acts} pageSize={3} paginated />),
    cell('cards-group', 320, 720, <Orders columns={[code, { ...title, editable: true }, owner, value]} data={ORDERS.slice(1)} groupBy="stage" summary={{ owner: 'Total', value: money(13266) }} />),
    cell('grid', 960, 440, <CardGridView items={CARDS} selectable selectedIds={['b']} cardActions={cardActs} onCardClick={none} />),
    cell('grid-plain', 720, 330, <CardGridView columns={2} items={CARDS.slice(1).map((c) => ({ ...c, cover: <div style={{ height: 64, background: 'var(--raised)' }} /> }))} toolbar={<Button size="sm">New order</Button>} />),
    cell('grid-bulk', 960, 320, <CardGridView items={CARDS.slice(1)} selectable selectedIds={['b', 'c']} bulkActions={[{ id: 'done', label: 'Mark done', onAction: none }, { id: 'drop', label: 'Delete', danger: true, onAction: none }]} />, true),
    cell('grid-none', 760, 240, <CardGridView items={[]} />),
    cell('quick', 1000, 600, <Quick />, true),
    cell('quick-narrow', 500, 600, <Quick />, true),
    cell('filters', 900, 60, <FilterBar {...bar} actions={<Button size="sm">New order</Button>} />),
    cell('filters-set', 1000, 60, <FilterBar {...bar} search="valve" value={{ stage: ['open', 'review'], owner: ['Amina', 'Devon', 'Priya'] }} />),
    cell('filters-bare', 700, 60, <FilterBar {...bar} showSearch={false} value={{ due: ['week'] }} />),
    cell('filters-narrow', 420, 200, <FilterBar {...bar} value={{ stage: ['open', 'review'], due: ['week'] }} actions={<Button size="sm">New order</Button>} />),
    cell('filters-wrap', 700, 110, <FilterBar {...bar} value={{ stage: ['open', 'review'], owner: ['Amina'], due: ['week'] }} actions={<Button size="sm">New order</Button>} />),
    cell('filter-pick', 420, 260, <Pick first=".nx-filter-add-btn"><FilterBar {...bar} showSearch={false} value={{ owner: ['Priya'] }} /></Pick>, true),
    cell('filter-tones', 420, 330, <Pick first=".nx-filter-add-btn" then=".nx-filter-picker-option"><FilterBar facets={[{ id: 'tones', label: 'Tones', options: TONES.map((t) => ({ value: t, label: t, tone: t })) }]} showSearch={false} value={{}} /></Pick>, true),
    cell('filter-options', 420, 260, <Pick first=".nx-filter-add-btn" then=".nx-filter-picker-option"><FilterBar {...bar} showSearch={false} value={{ stage: ['open', 'review'] }} /></Pick>, true),
    cell('filter-value', 420, 280, <Pick first=".nx-filter-chip-val"><FilterBar {...bar} showSearch={false} value={{ owner: ['Priya'] }} /></Pick>, true),
    cell('filter-typed', 420, 260, <Then act={(n) => { tap('.nx-filter-chip-val')(n); setTimeout(() => type(document.querySelector('.nx-filter-popover input'), 'pr'), 120); setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 200); }}><FilterBar {...bar} showSearch={false} value={{ owner: ['Priya'] }} /></Then>, true),
    cell('filter-none', 420, 260, <Pick first=".nx-filter-add-btn" then=".nx-filter-picker-option"><FilterBar facets={[{ id: 'site', label: 'Site', options: [] }]} showSearch={false} /></Pick>, true),
  ],
  parts,
});
