import { useEffect, useRef, type ReactNode } from 'react';
import { KanbanBoard, SplitView, type KanbanCard, type KanbanColumn, type SplitViewItem } from '@mistriwork/ui/views.js';
import { Badge, Button } from '@mistriwork/ui/primitives.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { after, area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

/* The sheet that comes with the behaviours a view is built on. */
import 'mistri/packages/mistri/src/client/components/sdk/behaviors.css';
import 'mistri/packages/mistri/src/client/components/SplitListDetail.css';

const none = () => {};
const parts: Record<string, string | PartSpec> = {};
const put = (name: string, part: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = part; };
const at = (id: string, sel: string) => `[data-cell="${id}"] ${sel}`;

/* ---- the board ---- */
const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const LANES: KanbanColumn[] = [
  { id: 'open', title: 'Open', tone: 'info' },
  { id: 'review', title: 'In review', tone: 'warning', wipLimit: 2 },
  { id: 'done', title: 'Done', tone: 'good' },
  { id: 'later', title: 'Later' },
];
const ABOUT = 'The valve over bay four weeps when the pumps start. Shut off the main riser before the housing comes off.';
const CARDS: KanbanCard[] = [
  { id: 'a', code: 'WO-101', title: 'Replace rooftop valve', description: ABOUT, priority: 'urgent', tags: [{ label: 'Roof' }, { label: 'Leak', tone: 'critical' }], assignee: { name: 'Amina Yusuf' }, dueDate: '12 May', overdue: true, metric: 8 },
  { id: 'b', code: 'WO-102', title: 'Calibrate the lobby sensor before the inspection', priority: 'high', tags: [{ label: 'Lobby', series: 2 }], assignee: { name: 'Devon Park' }, dueDate: '14 May' },
  { id: 'c', code: 'WO-103', title: 'Inspect backup battery', priority: 'medium', assignee: { name: 'Priya Shah' }, metric: 3 },
  { id: 'd', code: 'WO-104', title: 'Repaint loading bay floor', priority: 'low', tags: [{ label: 'Yard', tone: 'good' }] },
  { id: 'e', title: 'Order new labels' },
];
const PLACED = { open: ['a', 'b'], review: ['c', 'd'], done: ['e'], later: [] };
type Props = Partial<Parameters<typeof KanbanBoard>[0]>;
const board = (p: Props = {}) => <KanbanBoard columns={LANES} cards={CARDS} defaultValue={PLACED} {...p} />;

/* Presses what `act` does in the board once it stands. */
function Acted({ act, children }: { act: (box: HTMLElement) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = setTimeout(() => box.current && act(box.current), 60); return () => clearTimeout(timer); }, []);
  return <div ref={box}>{children}</div>;
}
/* Picks a card up by its handle and moves it with the arrows, as the keyboard does. */
const carry = (nth: number, keys: string[]) => (box: HTMLElement) => {
  const grip = box.querySelectorAll<HTMLElement>('.nx-kanban-card-grip')[nth]!;
  grip.focus();
  const go = (at: number) => {
    const key = [' ', ...keys][at];
    if (key === undefined) return;
    (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    setTimeout(() => go(at + 1), 20);
  };
  go(0);
};
const press = (sel: string, then?: (box: HTMLElement) => void) => (box: HTMLElement) => {
  box.querySelector<HTMLElement>(sel)?.click();
  setTimeout(() => { then?.(box); (document.activeElement as HTMLElement | null)?.blur(); }, 40);
};

const layouts = [['kb', 'board', 'tones'], ['kd', 'detailed', 'tones-detailed']] as const;
for (const [p, id, tones] of layouts) {
  const lane = (n: number) => `.nx-kanban-lane:nth-child(${n})`;
  put(`${p}-board`, at(id, '.nx-kanban-board'));
  put(`${p}-lane`, at(id, lane(1)));
  TONES.forEach((tone, i) => {
    // The first of the toned lanes holds more than it may, which colours it.
    const in_ = (what: string) => (i === 0 ? at(id, `${lane(4)} ${what}`) : at(tones, `${lane(i + 1)} ${what}`));
    put(`${p}-head-${tone}`, in_('.nx-kanban-lane-header'));
    put(`${p}-dot-${tone}`, in_('.nx-kanban-lane-title-group > .nx-status-dot'));
    put(`${p}-name-${tone}`, in_('.nx-kanban-lane-title'));
  });
  TONES.forEach((tone, i) => put(`${p}-led-${tone}`, before(`${i === 0 ? at(id, lane(4)) : at(tones, lane(i + 1))} .nx-kanban-lane-title-group > .nx-status-dot`)));
  put(`${p}-group`, at(id, '.nx-kanban-lane-title-group'));
  put(`${p}-fold`, live(at(id, '.nx-kanban-collapse-btn')));
  put(`${p}-fold-glyph`, at(tones, '.nx-kanban-collapse-btn svg'));
  put(`${p}-count`, at(id, `${lane(1)} .nx-kanban-lane-title-group > .nx-badge`));
  put(`${p}-over`, at(tones, `${lane(1)} .nx-kanban-lane-title-group > .nx-badge`));
  put(`${p}-over-dot`, before(at(tones, `${lane(1)} .nx-kanban-lane-title-group > .nx-badge`)));
  put(`${p}-over-glyph`, at(tones, `${lane(1)} .nx-kanban-lane-title-group > .nx-badge svg`));
  put(`${p}-meta`, at(id, '.nx-kanban-lane-meta'));
  put(`${p}-sum`, at(id, '.nx-kanban-lane-sum'));
  put(`${p}-add`, live(at(id, `${lane(1)} .nx-kanban-header-add`)));
  put(`${p}-add-held`, at(id, `${lane(2)} .nx-kanban-header-add`));
  put(`${p}-cards`, at(id, '.nx-kanban-cards'));
  put(`${p}-none`, at(id, '.nx-kanban-empty'));
  put(`${p}-card`, live(at(id, '.nx-kanban-card')));
  put(`${p}-picked`, live(at(id, `${lane(2)} .nx-kanban-card:nth-child(2)`)));
  for (const n of ['top', 'id-group', 'code', 'bottom', 'tags', 'due', 'metric']) put(`${p}-${n}`, at(id, `.nx-kanban-card-${n}`));
  put(`${p}-due-late`, at(id, '.nx-kanban-card-due[data-overdue]'));
  put(`${p}-due-plain`, at(id, '.nx-kanban-card-due:not([data-overdue])'));
  put(`${p}-due-glyph`, at(id, '.nx-kanban-card-due svg'));
  put(`${p}-title`, prose(at(id, '.nx-kanban-card-title')));
  put(`${p}-said`, at(id, '.nx-kanban-card-desc'));
  put(`${p}-avatar`, at(id, '.nx-kanban-avatar'));
  put(`${p}-initials`, at(id, '.nx-kanban-avatar-fallback'));
  put(`${p}-grip`, live(at(id, '.nx-kanban-card-grip')));
  put(`${p}-grip-dots`, before(at(id, '.nx-kanban-card-grip')));
  put(`${p}-foot`, at(id, '.nx-kanban-lane-footer'));
  put(`${p}-new`, live(at(id, `${lane(1)} .nx-kanban-add-btn`)));
  put(`${p}-new-held`, at(id, `${lane(2)} .nx-kanban-add-btn`));
  for (const n of ['none', 'low', 'medium', 'high', 'urgent']) put(`${p}-mark-${n}`, at(id, `.nx-kanban-priority[data-priority='${n}']`));
}
TONES.forEach((tone, i) => {
  const tag = at('tags', `.nx-kanban-card:nth-child(1) .nx-badge:nth-child(${i + 1})`);
  put(`tag-${tone}`, tag);
  put(`tag-dot-${tone}`, before(tag));
  const plain = at('tags-plain', `.nx-kanban-card:nth-child(1) .nx-badge:nth-child(${i + 1})`);
  put(`word-${tone}`, plain);
  put(`word-dot-${tone}`, before(plain));
});
for (let n = 1; n <= 8; n++) {
  put(`series-${n}`, at('tags-plain', `.nx-kanban-card:nth-child(2) .nx-badge:nth-child(${n})`));
  const tag = at('tags', `.nx-kanban-card:nth-child(2) .nx-badge:nth-child(${n})`);
  put(`cat-${n}`, tag);
  put(`cat-dot-${n}`, before(tag));
}
for (const n of ['board', 'cards', 'card']) put(`kw-${n}`, n === 'card' ? live(at('detailed-wide', '.nx-kanban-card')) : at('detailed-wide', `.nx-kanban-${n}`));
put('kw-picked', live(at('detailed-wide', '.nx-kanban-lane:nth-child(2) .nx-kanban-card:nth-child(2)')));
put('kn-board', at('dense', '.nx-kanban-board'));
put('kn-cards', at('dense', '.nx-kanban-cards'));
put('kn-card', live(at('dense', '.nx-kanban-card')));
put('kn-picked', live(at('dense', '.nx-kanban-lane:nth-child(2) .nx-kanban-card:nth-child(2)')));
put('kn-title', prose(at('dense', '.nx-kanban-card-title')));
put('kn-bottom', at('dense', '.nx-kanban-card-bottom'));
put('kn-owner', at('dense', '.nx-kanban-owner'));
put('ks-cards', at('narrow', '.nx-kanban-cards'));
put('ks-card', live(at('narrow', '.nx-kanban-card')));
put('ks-board', at('narrow', '.nx-kanban-board'));
put('carried', at('carried', '[data-carried].nx-kanban-card'));
put('lane-over', at('carried', '.nx-kanban-lane[data-over]'));
put('lane-takes', at('carried', '.nx-kanban-lane[data-takes]:not([data-over])'));
put('lane-refuses', at('carried', '.nx-kanban-lane[data-refuses]'));
put('lane-banner', at('carried', '.nx-kanban-lane-banner'));
put('creator', at('adding', '.nx-kanban-creator'));
put('creator-in', at('adding', '.nx-kanban-creator-input'));
put('creator-ghost', { sel: at('adding', '.nx-kanban-creator-input'), pseudo: '::placeholder' as never });
put('creator-acts', at('adding', '.nx-kanban-creator-actions'));
put('edit', live(at('editable', '.nx-kanban-edit')));
put('rename', at('renaming', '.nx-kanban-card form'));
put('rename-in', at('renaming', '.nx-kanban-creator-input'));
put('rename-acts', at('renaming', '.nx-kanban-creator-actions'));

const toned = TONES.map((tone, i) => ({ id: tone, title: ['Later', 'Open', 'Done', 'In review', 'Blocked', 'Mine'][i]!, tone, ...(i === 0 ? { wipLimit: 1 } : {}) })) as KanbanColumn[];
const few: KanbanCard[] = [{ id: 'x', title: 'Order new labels' }, { id: 'y', title: 'Count the spares' }];
const tagged: KanbanCard[] = [
  { id: 'x', title: 'Every tone', tags: TONES.map((tone) => ({ label: tone, tone })) },
  { id: 'y', title: 'Every series', tags: ([1, 2, 3, 4, 5, 6, 7, 8] as const).map((series) => ({ label: `Kind ${series}`, series })) },
];
const oneLane: KanbanColumn[] = [{ id: 'one', title: 'Open' }];
const picked = { selectedCardId: 'd', onCardClick: none } as Props;
const inert = { readOnly: true } as Props;

/* ---- a list beside what it lists ---- */
const MAIL: SplitViewItem[] = [
  { id: 'a', code: 'WO-101', title: 'Replace rooftop valve', meta: '12 May', subtitle: 'Amina Yusuf', preview: 'It weeps when the pumps start, and more so in the cold.', badge: <Badge tone="critical">Late</Badge>, unread: true },
  { id: 'b', code: 'WO-102', title: 'Calibrate the lobby sensor before the inspection', meta: '14 May', subtitle: 'Devon Park', preview: 'Two degrees out since the refit.' },
  { id: 'c', title: 'Inspect backup battery', meta: '20 May', icon: <Icon name="flag" size={14} /> },
  { id: 'd', title: 'Order new labels' },
];
const record = (item: SplitViewItem) => <p style={{ margin: 0 }}>{item.title}</p>;
const split = (p: object = {}) => <SplitView items={MAIL} listTitle="Orders" listLabel="Orders" searchable renderDetail={record} {...p} />;
const type = (text: string) => (box: HTMLElement) => {
  const field = box.querySelector('input')!;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, text);
  field.dispatchEvent(new Event('input', { bubbles: true }));
};
const words = <p style={{ margin: 0, padding: 16 }}>Six orders are open.</p>;
const pane = (p: object = {}) => <SplitView list={words} detail={<p style={{ margin: 0 }}>It weeps when the pumps start.</p>} detailTitle="Order" onCloseDetail={none} {...p} />;

put('split', at('split', '.nx-split-view'));
put('split-handle', live(at('split', '.nx-split-handle')));
put('split-head', at('split', '.nx-split-master-head'));
put('split-title-row', at('split', '.nx-split-master-title-row'));
put('split-title', at('split', '.nx-split-master-title'));
put('split-count', at('split', '.nx-split-master-title .nx-badge'));
put('split-master', at('split', '.nx-split-master'));
put('split-search', live(at('split', '.nx-split-search'), { on: at('split', '.nx-split-search-input'), within: true }));
put('split-glass', at('split', '.nx-split-search-icon'));
put('split-words', at('split-typed', '.nx-split-search-input'));
put('split-ghost', { sel: at('split', '.nx-split-search-input'), pseudo: '::placeholder' as never });
put('split-clear', live(at('split-typed', '.nx-split-search-clear')));
put('split-list', at('split', '.nx-split-list'));
put('split-option', live(at('split', '.nx-split-option:nth-of-type(2)')));
put('split-picked', live(at('split', '.nx-split-option[data-picked]')));
/* The same alone in a narrow place, where it stands in larger text. */
const CARD = {
  card: '.nx-split-item-card',
  top: '.nx-split-item-top',
  heading: '.nx-split-item-heading',
  dot: '.nx-split-unread-dot',
  icon: '.nx-split-item-icon',
  glyph: '.nx-split-item-icon svg',
  code: '.nx-split-item-code',
  name: '.nx-split-item-title',
  meta: '.nx-split-item-meta',
  under: '.nx-split-item-subtitle',
  bottom: '.nx-split-item-bottom',
  preview: '.nx-split-item-preview',
};
for (const [p, id] of [['split', 'split'], ['lone', 'split-listed']] as const) for (const [name, sel] of Object.entries(CARD)) put(`${p}-${name}`, at(id, sel));
put('split-pane', live(at('split', '.nx-split-pane')));
put('split-body', at('split', '.nx-split-detail-body'));
put('split-none', at('split-none', '.nx-split-list-empty'));
put('split-hint', at('split-none', '.nx-split-placeholder'));
put('split-bar', at('split-narrow', '.nx-split-mobile-bar'));
put('split-back', live(at('split-narrow', '.nx-split-back-btn')));
put('split-back-glyph', at('split-narrow', '.nx-split-back-btn svg'));
put('split-bar-code', at('split-narrow', '.nx-split-mobile-code'));
put('pane-list', at('pane', '.split-list-detail-list'));
put('pane-side', at('pane', '.split-list-detail-pane'));
put('pane-head', at('pane', '.split-list-detail-head'));
put('pane-title', at('pane', '.split-list-detail-title'));
put('pane-close', live(at('pane', '.split-list-detail-close')));
put('pane-body', at('pane', '.split-list-detail-body'));
put('pane-dialog', '.split-list-detail-modal');
put('pane-dialog-body', '.split-list-detail-modal .split-list-detail-body');
put('pane-dialog-head', '.split-list-detail-modal .split-list-detail-head');
put('pane-empty', at('pane-none', '.split-list-detail-empty'));

export default area({
  name: 'boards',
  cells: [
    cell('board', 1160, 520, board({ ...picked, allowCreate: true, onCreateCard: none })),
    cell('detailed', 1160, 600, board({ ...picked, cardLayout: 'detailed', allowCreate: true, onCreateCard: none }), true),
    cell('detailed-wide', 1400, 600, board({ ...picked, cardLayout: 'detailed' }), true),
    cell('dense', 1160, 560, board({ ...picked, cardLayout: 'dense' })),
    cell('tones', 1160, 220, board({ ...inert, columns: toned, cards: few, defaultValue: { neutral: ['x', 'y'] } })),
    cell('tones-detailed', 1160, 220, board({ ...inert, columns: toned, cards: few, defaultValue: { neutral: ['x', 'y'] }, cardLayout: 'detailed' }), true),
    cell('tags', 420, 360, board({ ...inert, columns: oneLane, cards: tagged, cardLayout: 'detailed', mobileLayout: 'stack' }), true),
    cell('tags-plain', 420, 320, board({ ...inert, columns: oneLane, cards: tagged })),
    cell('read', 900, 380, board({ ...inert, onCardClick: none, columns: LANES.slice(0, 3), formatMetric: (n) => `${n} h` })),
    cell('folded', 900, 420, board({ defaultCollapsedLanes: ['review', 'later'] })),
    cell('narrow', 420, 1000, board({ allowCreate: true, onCreateCard: none })),
    cell('slide', 420, 460, board({ mobileLayout: 'scroll' })),
    cell('wrap', 760, 900, board({ laneLayout: 'wrap', minLaneWidth: 300 })),
    cell('carried', 1160, 520, <Acted act={carry(0, ['ArrowRight', 'ArrowRight'])}>{board()}</Acted>, true),
    cell('adding', 900, 480, <Acted act={press('.nx-kanban-add-btn')}>{board({ columns: LANES.slice(0, 3), allowCreate: true, onCreateCard: none })}</Acted>, true),
    cell('editable', 900, 440, board({ columns: LANES.slice(0, 3), onTitleChangeRequest: none })),
    cell('renaming', 900, 460, <Acted act={press('.nx-kanban-edit')}>{board({ columns: LANES.slice(0, 3), onTitleChangeRequest: none })}</Acted>, true),
    cell('split', 900, 400, split()),
    cell('split-typed', 900, 400, <Acted act={type('pump')}>{split()}</Acted>, true),
    cell('split-none', 900, 400, split({ items: [], searchable: false })),
    cell('split-narrow', 420, 400, split()),
    cell('split-listed', 420, 400, split({ value: null })),
    cell('pane', 900, 400, pane({ detailActions: <Button size="sm">Open</Button> })),
    cell('pane-compact', 900, 400, pane({ listWidth: 'compact' })),
    // A resizable one of these stands wrong in mistri itself: its columns take the panes for the first of them.
    cell('pane-none', 900, 400, pane({ detail: undefined, selected: false })),
    cell('pane-narrow', 900, 640, <Acted act={() => (document.activeElement as HTMLElement | null)?.blur()}><div style={{ width: 700 }}>{pane()}</div></Acted>, true),
  ],
  parts,
});
