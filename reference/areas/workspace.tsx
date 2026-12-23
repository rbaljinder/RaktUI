import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@mistriwork/ui';
import { Avatar } from '@mistriwork/ui/Avatar.js';
import {
  DeckStage, Discussion, DraftWizard, PlanReview, Presence, ProposalReviewList, RangeGrid, ViewSwitcher,
  type DraftStep, type GridColumn, type Message, type ProposalItem, type ProposalStep, type Receipt,
} from 'mistri/packages/ui/src/workspace.ts';
import sheet from 'mistri/packages/ui/src/workspace.css?inline';
import { area, before, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

const none = () => {};
/** An answer that never comes. */
const never = () => new Promise<never>(none);
/* The workspace's own sheet, without the plain tokens it gives a page that has no look. */
const Sheet = () => <style>{sheet.replace(/@layer m-guest \{[\s\S]*?\n\}\n/, '')}</style>;

/** Holds the clock of the presenter's view at its first second. */
const Still = ({ children }: { children: ReactNode }) => {
  useState(() => { window.setInterval = (() => 0) as unknown as typeof window.setInterval; });
  return children;
};

type Step = [act: 'press' | 'write' | 'down' | 'enter' | 'dragstart' | 'dragover', sel: string, words?: string];
/** Does what a person would to what stands in it, a step at a time, and leaves the keyboard on nothing. */
const Done = ({ steps, children }: { steps: Step[]; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let i = 0;
    const next = () => {
      const step = steps[i++];
      if (!step) return (document.activeElement as HTMLElement | null)?.blur();
      const [act, sel, words = ''] = step;
      const el = box.current!.querySelector<HTMLElement>(sel)!;
      const mouse = { bubbles: true, button: 0, buttons: 1, pointerType: 'mouse' };
      if (act === 'press') el.click();
      else if (act === 'down') el.dispatchEvent(new PointerEvent('pointerdown', mouse));
      else if (act === 'enter') el.dispatchEvent(new PointerEvent('pointerover', mouse));
      else if (act !== 'write') el.dispatchEvent(new DragEvent(act, { bubbles: true, cancelable: true }));
      else {
        const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
        Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, words);
        el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
      }
      setTimeout(next, 25);
    };
    setTimeout(next, 25);
    // Once: a second run would press through to what comes after.
  }, []);
  return <div ref={box}>{children}</div>;
};

/* ---------- views ---------- */
const views = [
  { id: 'list', label: 'List', icon: <Icon name="list" size={16} /> },
  { id: 'grid', label: 'Grid', icon: <Icon name="table" size={16} /> },
  { id: 'board', label: 'Board', icon: <Icon name="kanban" size={16} /> },
  { id: 'notes', label: 'Notes' },
];
const Views = ({ at }: { at: string }) => (
  <ViewSwitcher label="View" views={views} value={at} onChange={none}>
    <p style={{ margin: 0 }}>Six orders, two of them late.</p>
  </ViewSwitcher>
);

/* ---------- plans ---------- */
const plan: ProposalStep[] = [
  { id: 'move', title: 'Move the install to Thursday', reason: 'The glazier confirmed Thursday and the site is empty then.', changes: [{ field: 'Install', before: '12 March', after: '14 March' }] },
  { id: 'crew', title: 'Give it to the second crew', reason: 'Crew one is on the Lantern Road job until Friday, which ran over by a day when the counters arrived without their brackets.', changes: [{ field: 'Crew', before: 'Crew one', after: 'Crew two' }, { field: 'Hours', before: '6', after: '8' }] },
  { id: 'tell', title: 'Tell the customer', reason: 'They asked for a day of notice.', changes: [{ field: 'Notice', before: 'Not sent', after: 'Sent' }] },
];
const applied = (step: string, message: string): Receipt => ({ step, status: 'applied', message });
const Plan = ({ steps = plan, ...p }: Partial<Parameters<typeof PlanReview>[0]>) => <PlanReview title="Reschedule Marlow Street" steps={steps} apply={never} {...p} />;

/* ---------- proposals ---------- */
const items: ProposalItem[] = [
  { id: 'p1', status: 'pending', original: 'Ship on Friday at 5pm', replacement: 'Ship on Thursday at 2pm after QA sign-off', proposer: 'Ada', createdAt: '2026-12-22 09:15', anchorLabel: 'Launch schedule', summary: 'Move launch window earlier to avoid weekend on-call.' },
  { id: 'p2', status: 'stale', original: 'Draft budget: $12,000', replacement: 'Approved budget: $14,500', proposer: 'Sam', createdAt: '2026-12-21 16:40', reason: 'The underlying paragraph changed in revision 9.', error: 'Document changed on server (409).' },
  { id: 'p3', status: 'accepted', original: 'Beta rollout', replacement: 'Phased rollout', proposer: 'Nora', createdAt: '2026-12-20 11:00', reviewer: 'Liam', decidedAt: '2026-12-20 14:22', reason: 'Clearer for external stakeholders.' },
  { id: 'p4', status: 'rejected', original: 'Keep legacy flag enabled', replacement: 'Remove legacy flag immediately', proposer: 'Kai', createdAt: '2026-12-19 08:30', reviewer: 'Liam', decidedAt: '2026-12-19 09:10' },
];
const bare: ProposalItem = { ...items[0]!, anchorLabel: undefined, summary: undefined };
const Review = (p: Partial<Parameters<typeof ProposalReviewList>[0]>) => <ProposalReviewList items={items} title="Document proposals" canReview onAccept={none} onReject={none} onSelect={none} {...p} />;

/* ---------- people ---------- */
const people = ['Priya Shah', 'Tomas Berg', 'Tomas Lind'];
const peer = (name: string, editing: boolean) => ({ id: name, name, record: '1', editing, seenAt: 0 });
const messages: Message[] = [
  { id: 'a', author: 'Nadia Alvarez', time: '9:02', text: 'The customer wants the counters a hand lower. @Priya Shah can you check the brackets still fit under them?' },
  { id: 'c', author: 'Tomas Berg', time: '10:15', text: 'Measured twice, @Tomas Lind did too.\nThey fit.', resolved: true },
  { id: 'b', author: 'Priya Shah', time: '9:40', text: 'They do, by a finger.', parentId: 'a' },
  { id: 'd', author: 'Nadia Alvarez', time: '9:41', text: 'Good.', parentId: 'a', resolved: true },
];
const Talk = (p: Partial<Parameters<typeof Discussion>[0]>) => <Discussion names={people} messages={messages} onSend={never} {...p} />;

/* ---------- drafts ---------- */
const steps: DraftStep[] = [
  {
    title: 'The order',
    fields: [
      { id: 'site', label: 'Site', required: true, help: 'As it stands on the gate.' },
      { id: 'crew', label: 'Crew', kind: 'select', choices: ['Crew one', 'Crew two'] },
      { id: 'due', label: 'Due', kind: 'date' },
      { id: 'hours', label: 'Hours', kind: 'number' },
    ],
  },
  { title: 'The work', fields: [{ id: 'tasks', label: 'Tasks', kind: 'lines' }, { id: 'notes', label: 'Notes', kind: 'textarea', help: 'Only the crew reads these.' }] },
];
const initial = { site: 'Marlow Street', crew: '', due: '2026-03-14', hours: '6', tasks: 'Take out the old counters\nFit the brackets', notes: 'Key is with the neighbour.' };
const Wizard = (p: Partial<Parameters<typeof DraftWizard>[0]>) => <DraftWizard steps={steps} initial={initial} revision="1" onSave={never} onCancel={none} {...p} />;
const Stale = () => {
  const [now, set] = useState({ initial, revision: '1' });
  useEffect(() => { setTimeout(() => set({ initial: { ...initial, hours: '8' }, revision: '2' }), 80); }, []);
  return <Wizard {...now} />;
};

/* ---------- the grid ---------- */
interface Order { id: string; site: string; crew: string; hours: number; rate: number }
const orders: Order[] = [
  ['WO-101', 'Marlow Street', 'Crew one', 6, 48], ['WO-102', 'Lantern Road', 'Crew two', 12, 52.5], ['WO-103', 'Kitchen refit at the old mill by the river', 'Crew one', 0, 48],
  ['WO-104', 'Station Yard', 'Crew two', 8, 52.5], ['WO-105', 'Elm Court', 'Crew one', 4, 48], ['WO-106', 'North Pier', 'Crew two', 10, 60],
].map(([id, site, crew, hours, rate]) => ({ id, site, crew, hours, rate }) as Order);
const whole = (s: string) => { if (!/^\d+$/.test(s)) throw Error('Hours are whole numbers.'); return Number(s); };
const columns: GridColumn<Order>[] = [
  { id: 'id', label: 'Order', width: 110, value: (r) => r.id },
  { id: 'site', label: 'Site', width: 180, value: (r) => r.site, parse: (s) => s },
  { id: 'crew', label: 'Crew', value: (r) => r.crew, parse: (s) => s },
  { id: 'hours', label: 'Hours', width: 100, value: (r) => r.hours, parse: whole, summary: 'sum' },
  { id: 'cost', label: 'Cost', width: 120, value: (r) => r.hours * r.rate, summary: 'avg' },
];
const span = (a: [number, number], b: [number, number] = a) => ({ anchor: { row: a[0], col: a[1] }, focus: { row: b[0], col: b[1] } });
const keyOf = (r: Order) => r.id;
const crewOf = (r: Order) => r.crew;
const Grid = (p: Partial<Parameters<typeof RangeGrid<Order>>[0]>) => <RangeGrid label="Orders" rows={orders} columns={columns} getId={keyOf} height={310} {...p} />;
const sheets = [{ id: 'spring', label: 'Spring' }, { id: 'summer', label: 'Summer' }];
const full = {
  onCommit: none, onOpen: none, onSelectedIdsChange: none, selectedIds: ['WO-102'], showFormulaBar: true, sheets, activeSheetId: 'spring', onAddSheet: none,
  sort: { column: 'crew', direction: 'asc' as const }, onSortChange: none, filters: { crew: 'crew' }, onFilterChange: none, resizableColumns: true,
};

/* ---------- the deck ---------- */
const slides = [{ id: 's1', title: 'Cover' }, { id: 's2', title: 'Spring orders' }, { id: 's3', title: 'Next' }];
const long = [slides[0]!, { id: 's2', title: 'What the spring orders cost us in the end' }, slides[2]!];
const slide = (s: (typeof slides)[number]) => <p style={{ margin: 0 }}>{s.title}</p>;
const Deck = (p: Partial<Parameters<typeof DeckStage<(typeof slides)[number]>>[0]>) => (
  <DeckStage slides={slides} getId={(s) => s.id} getTitle={(s) => s.title} activeId="s2" onSelect={none} renderSlide={slide} {...p} />
);
const editing = { onAdd: none, onMove: none, onDuplicate: none, onDelete: none, onReorder: none, onNotesChange: none };

/** A cell in a window of its own, with the sheet the page of many cells has from its first. */
const alone = (id: string, w: number, h: number, node: ReactNode) => cell(id, w, h, <><Sheet />{node}</>, true);

const cells: Cell[] = [
  cell('views', 520, 110, <><Sheet /><Views at="grid" /></>),
  cell('views-plain', 520, 110, <Views at="notes" />),
  cell('plan', 600, 640, <Plan history={[applied('move', 'Moved, and the calendar with it.')]} />),
  cell('plan-new', 600, 560, <Plan steps={plan.slice(1)} />),
  cell('plan-working', 600, 360, <Done steps={[['press', '.mw-primary']]}><Plan steps={plan.slice(2)} /></Done>),
  cell('plan-refused', 600, 420, <Plan steps={plan.slice(2)} history={[{ step: 'tell', status: 'refused', message: 'The mail server is away.' }]} />),
  cell('plan-stopped', 600, 380, <Plan steps={plan.slice(2)} history={[{ step: 'tell', status: 'declined', message: 'Remaining steps declined' }]} />),
  cell('plan-done', 600, 380, <Plan steps={plan.slice(2)} history={[applied('tell', 'Sent.')]} />),
  cell('plan-invalid', 600, 60, <Plan steps={[{ ...plan[0]!, changes: [] }]} />),
  cell('review', 640, 970, <Review activeId="p1" />),
  cell('review-compact', 420, 1110, <Review compact title="" canReview={false} />),
  cell('review-busy', 640, 260, <Review items={[bare]} busyIds={['p1']} title="" />),
  cell('review-read', 640, 220, <Review items={[items[0]!]} canReview={false} onSelect={undefined} title="" />),
  cell('review-decided', 640, 330, <Review items={[items[3]!]} title="" />),
  cell('review-empty', 640, 130, <Review items={[]} />),
  alone('review-narrow', 460, 330, <Review items={[items[0]!]} title="" />),
  cell('presence', 420, 30, <Presence peers={[peer('Priya Shah', true), peer('Tomas Berg', false)]} />),
  cell('presence-offline', 420, 30, <Presence peers={[]} offline />),
  cell('talk', 520, 590, <Talk avatar={(name) => <Avatar name={name} size={28} />} renderActions={(m) => (m.parentId ? null : <button type="button">{m.resolved ? 'Reopen' : 'Resolve'}</button>)} />),
  cell('talk-empty', 520, 240, <Talk messages={[]} />),
  cell('talk-read', 520, 310, <Talk onSend={undefined} header={false} />),
  cell('talk-typed', 520, 180, <Done steps={[['write', 'textarea', 'Thanks @Priya Shah, that settles it.\nClosing this one.']]}><Talk composerOnly /></Done>),
  cell('talk-sending', 520, 180, <Done steps={[['write', 'textarea', 'Closing this one.'], ['press', '.mw-primary']]}><Talk composerOnly /></Done>),
  cell('talk-refused', 520, 180, <Done steps={[['write', 'textarea', 'Closing this one.'], ['press', '.mw-primary']]}><Talk composerOnly onSend={async () => { throw Error('Offline'); }} /></Done>),
  cell('talk-mention', 520, 230, <Done steps={[['write', 'textarea', 'Thanks @t']]}><Talk composerOnly /></Done>),
  cell('wizard', 560, 560, <Wizard />),
  cell('wizard-wrong', 560, 560, <Done steps={[['write', 'input', ''], ['press', '.mw-primary']]}><Wizard /></Done>),
  cell('wizard-last', 560, 560, <Done steps={[['press', '.mw-primary']]}><Wizard submitLabel="Save order" /></Done>),
  cell('wizard-busy', 560, 560, <Done steps={[['press', '.mw-primary'], ['press', '.mw-primary']]}><Wizard /></Done>),
  cell('wizard-refused', 560, 600, <Done steps={[['press', '.mw-primary'], ['press', '.mw-primary']]}><Wizard onSave={async () => { throw Error('The order was locked by Priya Shah.'); }} /></Done>),
  cell('wizard-stale', 560, 720, <Done steps={[['write', 'input[type=number]', '7']]}><Stale /></Done>),
  cell('wizard-none', 560, 60, <Wizard steps={[]} />),
  cell('grid', 700, 400, <Grid />),
  cell('grid-full', 700, 540, <Grid {...full} initialRange={span([1, 1], [2, 2])} />),
  cell('grid-groups', 700, 480, <Grid groupBy={crewOf} height={390} selectedIds={['WO-101', 'WO-103']} initialRange={span([0, 0])} />),
  cell('grid-editing', 700, 400, <Done steps={[['press', '.mw-stats button:last-of-type'], ['write', '[data-current] input', '12']]}><Grid onCommit={none} initialRange={span([1, 3])} /></Done>),
  cell('grid-fill', 700, 400, <Done steps={[['down', '.mw-grid-fill-handle'], ['enter', '[role=row][aria-rowindex="5"] > :nth-child(4)']]}><Grid onCommit={none} initialRange={span([0, 3], [1, 3])} /></Done>),
  cell('grid-narrow', 420, 440, <Grid onCommit={none} onOpen={none} onSelectedIdsChange={none} initialRange={span([0, 1], [1, 1])} />),
  cell('grid-empty', 420, 30, <Grid rows={[]} />),
  cell('deck', 1000, 660, <Deck {...editing} notes="Leave time for questions." />),
  cell('deck-read', 1000, 730, <Deck slides={long} readOnly notes="" activeId="s1" aspectRatio="4/3" allowPresent={false} />),
  cell('deck-empty', 1000, 330, <Deck slides={[]} activeId={null} onAdd={none} aspectRatio="auto" />),
  cell('deck-drop', 1000, 480, <Done steps={[['dragstart', 'li:first-child'], ['dragover', 'li:nth-child(2)']]}><Deck {...editing} aspectRatio="auto" activeId="s3" /></Done>),
  alone('deck-present', 1000, 660, <Deck presenting />),
  alone('deck-blackout', 1000, 660, <Done steps={[['press', '.mw-deck-toolbar button[aria-pressed]']]}><Deck presenting /></Done>),
  alone('deck-presenter', 1000, 560, <Still><Deck presenterMode notes={'Welcome everyone.\nLeave time for questions.'} /></Still>),
  alone('deck-presenter-end', 1000, 560, <Still><Deck presenterMode activeId="s3" /></Still>),
];

const at = (id: string, sel: string) => `[data-cell="${id}"] ${sel}`;
const placeholder = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });
const from = (id: string) => (sel: string) => at(id, sel);
const [step, talk, form, sheetOf, deck] = [from('plan'), from('talk'), from('wizard'), from('grid-full'), from('deck')];
const card = (n: number, sel = '') => at('review', `[data-group=${n > 2 ? 'completed' : 'pending'}] li:nth-child(${n > 2 ? n - 2 : n}) .mw-review-card ${sel}`);
const seen = (sel: string) => talk(`article[data-resolved]:not([data-reply]) ${sel}`);
const foot = (id: string, sel: string) => at(id, `.mw-tools:last-child ${sel}`);

const parts: Record<string, PartSpec> = {
  // The switcher.
  SWITCH: { sel: at('views', '.mw-switch') },
  VIEW: live(at('views', '.mw-switch button:first-child')),
  VIEW_ON: live(at('views', '.mw-switch button:nth-child(2)')),
  PANEL: { sel: at('views', '.mw-panel') },

  // The buttons of plans, discussions and wizards.
  PLAIN: live(step('.mw-tools:nth-of-type(2) button:first-of-type')),
  MAIN: live(step('.mw-primary')),
  PLAIN_OFF: { sel: at('plan-working', 'button:not(.mw-primary)') },
  MAIN_OFF: { sel: at('plan-working', '.mw-primary') },
  TOOLS: { sel: step('.mw-tools') },
  SAID: { sel: foot('plan-new', 'span') },

  // Plans.
  PLAN_TITLE: { sel: step('h3') },
  STEP: { sel: step('li:first-child') },
  STEP_NOW: { sel: step('li:nth-child(2)') },
  STEP_DISC: { sel: step('li:first-child > b') },
  STEP_DISC_NOW: { sel: step('li:nth-child(2) > b') },
  STEP_TITLE: prose(step('li:first-child strong')),
  STEP_WHY: prose(step('li:nth-child(2) p')),
  CHANGE: { sel: step('.mw-diff') },
  CHANGE_FIELD: { sel: step('.mw-diff > span:first-child') },
  CHANGE_OLD: { sel: step('.mw-diff del') },
  CHANGE_NEW: { sel: step('.mw-diff ins') },
  PLAN_PROBLEM: prose(at('plan-refused', '[role=alert]')),
  HISTORY_TITLE: { sel: step('h4') },
  HISTORY_LINE: prose(step('h4 ~ p')),
  PLAN_INVALID: prose(at('plan-invalid', '[role=alert]')),

  // Proposals.
  REVIEW: { sel: at('review', '.mw-review') },
  REVIEW_TITLE: prose(at('review', '.mw-review-title')),
  REVIEW_GROUP: { sel: at('review', '.mw-review-group') },
  GROUP_TITLE: { sel: at('review', '.mw-review-group-head h3') },
  GROUP_COUNT: { sel: at('review', '.mw-review-count') },
  REVIEW_EMPTY: prose(at('review-empty', '.mw-review-empty')),
  REVIEW_LIST: { sel: at('review', '.mw-review-list') },
  CARD: { sel: card(2) },
  CARD_ACTIVE: { sel: card(1) },
  CARD_SNUG: { sel: at('review-compact', '.mw-review-card') },
  CARD_HEAD: { sel: card(1, '.mw-review-card-head') },
  CARD_META: { sel: card(1, '.mw-review-meta') },
  BADGE_PENDING: { sel: card(1, '.mw-review-badge') },
  BADGE_STALE: { sel: card(2, '.mw-review-badge') },
  BADGE_ACCEPTED: { sel: card(3, '.mw-review-badge') },
  BADGE_REJECTED: { sel: card(4, '.mw-review-badge') },
  ANCHOR: live(card(1, '.mw-review-anchor')),
  ANCHOR_TEXT: { sel: at('review-read', '.mw-review-anchor-text') },
  BYLINE: prose(card(1, '.mw-review-byline')),
  AUTHOR: prose(card(1, '.mw-review-author')),
  WHEN: prose(card(1, '.mw-review-time')),
  SUMMARY: prose(card(1, '.mw-review-summary')),
  REVIEW_PROBLEM: prose(card(2, '.mw-review-error')),
  DIFF: { sel: card(1, '.mw-review-diff') },
  PANE_OLD: { sel: card(1, '[data-kind=original]') },
  PANE_NEW: { sel: card(1, '[data-kind=replacement]') },
  PANE_LABEL: { sel: card(1, '.mw-review-diff-label') },
  PANE_WAS: prose(card(1, '[data-kind=original] .mw-review-diff-text')),
  PANE_IS: prose(card(1, '[data-kind=replacement] .mw-review-diff-text')),
  REVIEW_ACTIONS: { sel: card(1, '.mw-review-actions') },
  REVIEW_PLAIN: live(card(1, '.mw-review-actions button:last-child')),
  REVIEW_MAIN: live(card(1, '.mw-review-actions .mw-primary')),
  REVIEW_PLAIN_OFF: { sel: at('review-busy', '.mw-review-actions button:nth-child(2)') },
  REVIEW_MAIN_OFF: { sel: at('review-busy', '.mw-review-actions .mw-primary') },

  // People.
  PEERS: { sel: at('presence', '.mw-presence') },
  EDITING: { sel: at('presence', 'span[data-editing=true]') },
  EDITING_DOT: before(at('presence', 'span[data-editing=true]')),
  VIEWING: { sel: at('presence', '.mw-presence > span:last-child') },
  VIEWING_DOT: before(at('presence', '.mw-presence > span:last-child')),
  PEERS_AWAY: prose(at('presence-offline', '[role=status]')),
  TALK_TITLE: { sel: talk('h3') },
  TALK_EMPTY: prose(at('talk-empty', 'section > p')),
  MESSAGE: { sel: talk('article:not([data-reply])') },
  MESSAGE_SEEN: { sel: seen('').trim() },
  REPLY: { sel: talk('article[data-reply]') },
  REPLY_SEEN: { sel: talk('article[data-reply][data-resolved]') },
  META: { sel: talk('.mw-discussion-meta') },
  WHO: { sel: talk('strong') },
  WHO_SEEN: { sel: seen('strong') },
  MESSAGE_TIME: { sel: talk('time') },
  MESSAGE_TIME_SEEN: { sel: seen('time') },
  RESOLVED: { sel: seen('.mw-discussion-resolved') },
  MESSAGE_WORDS: prose(talk('article p')),
  MESSAGE_WORDS_SEEN: prose(seen('p')),
  MENTION: prose(talk('article p b')),
  MENTION_SEEN: prose(seen('p b')),
  FACE: { sel: talk('[data-slot=avatar]') },
  FACE_SEEN: { sel: seen('[data-slot=avatar]') },
  FACE_WORDS: { sel: talk('[data-slot=avatar-fallback]') },
  FACE_WORDS_SEEN: { sel: seen('[data-slot=avatar-fallback]') },
  PLAIN_SEEN: live(seen('button')),
  AREA: live(at('talk-typed', 'textarea'), { prose: true }),
  AREA_GHOST: { ...placeholder(talk('textarea')), prose: true },
  TALK_FORM: talk('form'),

  // Wizards.
  STAGES: { sel: form('ol') },
  STAGE: { sel: form('li:last-child') },
  STAGE_NOW: { sel: form('li:first-child') },
  STAGE_DISC: { sel: form('li:last-child span') },
  STAGE_DISC_NOW: { sel: form('li:first-child span') },
  FIELDS: { sel: form('fieldset') },
  LEGEND: { sel: form('legend') },
  FIELD: { sel: form('.mw-field') },
  FIELD_LABEL: { sel: form('label') },
  FIELD_BOX: live(form('input[type=text]')),
  FIELD_DATE: live(form('input[type=date]')),
  FIELD_NOTE: prose(form('.mw-field small')),
  FIELD_WRONG: prose(at('wizard-wrong', '.mw-field small')),
  LINE: { sel: at('wizard-last', '.mw-line') },
  STALE: { sel: at('wizard-stale', 'aside') },
  STALE_TITLE: prose(at('wizard-stale', 'aside b')),
  STALE_LINE: prose(at('wizard-stale', 'aside p')),
  WIZARD_PROBLEM: prose(at('wizard-refused', 'p[role=alert]')),
  WIZARD_NONE: prose(at('wizard-none', '[role=alert]')),

  // The grid.
  GRID: { sel: sheetOf('.mw-grid-wrap') },
  FX: { sel: sheetOf('.mw-grid-fx') },
  FX_REF: { sel: sheetOf('.mw-grid-fx-ref') },
  FX_GLYPH: { sel: sheetOf('.mw-grid-fx-glyph') },
  FX_INPUT: live(sheetOf('.mw-grid-fx-input')),
  HEAD: { sel: sheetOf('.mw-grid-head') },
  HEAD_CELL: { sel: sheetOf('.mw-grid-colhead:nth-child(2)') },
  HEAD_WORDS: { sel: at('grid', '.mw-grid-head > :nth-child(2)') },
  SORT: live(sheetOf('.mw-grid-sort')),
  RESIZE: live(sheetOf('.mw-grid-colresize')),
  FILTERS: { sel: sheetOf('.mw-grid-filters') },
  FILTER_CELL: { sel: sheetOf('.mw-grid-filter-cell:nth-child(2)') },
  FILTER_INPUT: live(sheetOf('.mw-grid-filter-cell:nth-child(3) input')),
  FILTER_GHOST: placeholder(sheetOf('.mw-grid-filter-cell input')),
  CELL: { sel: at('grid', '[aria-rowindex="3"] > :nth-child(2)') },
  CELL_ON: { sel: sheetOf('[aria-rowindex="3"] > :nth-child(2)') },
  CELL_NOW: live(sheetOf('[data-current]')),
  CELL_PICKED: { sel: sheetOf('[data-picked] > :first-child') },
  CELL_PICKED_NOW: { sel: at('grid-groups', '[data-current]') },
  CELL_FILL: { sel: at('grid-fill', '[data-fill-target]') },
  CELL_INPUT: { sel: at('grid-editing', '[data-current] input') },
  FILL_HANDLE: { sel: sheetOf('.mw-grid-fill-handle') },
  GRID_GROUP: { sel: at('grid-groups', '[role=rowheader]') },
  TOTALS: { sel: sheetOf('.mw-grid-summary') },
  TOTAL: { sel: sheetOf('.mw-grid-summary > :nth-child(4)') },
  TABS: { sel: sheetOf('.mw-grid-tabs') },
  TAB: live(sheetOf('.mw-grid-tab[aria-selected=false]')),
  TAB_ON: live(sheetOf('.mw-grid-tab[aria-selected=true]')),
  TAB_ADD: live(sheetOf('.mw-grid-tab-add')),
  STATS: { sel: sheetOf('.mw-stats') },
  STATS_SAID: { sel: sheetOf('.mw-stats [role=status]') },
  STATS_BUTTON: live(sheetOf('.mw-stats button')),
  STATS_COUNT: { sel: sheetOf('.mw-stats b') },
  GRID_NONE: prose(at('grid-empty', '[role=status]')),

  // The deck.
  DECK: { sel: deck('.mw-deck') },
  DECK_FULL: { sel: at('deck-presenter', '.mw-deck') },
  RAIL: { sel: deck('.mw-deck-rail') },
  RAIL_COUNT: { sel: deck('.mw-deck-rail-head span') },
  RAIL_ADD: live(deck('.mw-deck-rail-head .mw-primary')),
  FILM: { sel: deck('.mw-deck-filmstrip') },
  THUMB: live(deck('li:first-child .mw-deck-thumb')),
  THUMB_ON: live(deck('li:nth-child(2) .mw-deck-thumb')),
  THUMB_NUMBER: { sel: deck('.mw-deck-index') },
  THUMB_WORDS: { sel: deck('.mw-deck-thumb-body') },
  THUMB_DROP: { sel: at('deck-drop', '[data-drop-target]') },
  DESK: { sel: deck('.mw-deck-workspace') },
  DECK_TOOLS: { sel: deck('.mw-deck-toolbar') },
  DECK_POSITION: { sel: deck('.mw-deck-position') },
  DECK_PLAIN: live(deck('.mw-deck-toolbar button')),
  DECK_MAIN: live(deck('.mw-deck-toolbar .mw-primary')),
  DECK_PLAIN_OFF: { sel: at('deck-drop', '.mw-deck-toolbar button:disabled') },
  CANVAS: { sel: deck('.mw-deck-canvas') },
  CANVAS_LOW: { sel: at('deck-drop', '.mw-deck-canvas') },
  DECK_NONE: prose(at('deck-empty', '.mw-deck-empty')),
  NOTES: { sel: deck('.mw-deck-notes') },
  NOTES_LABEL: { sel: deck('.mw-deck-notes label') },
  NOTES_AREA: live(deck('.mw-deck-notes textarea'), { prose: true }),
  NOTES_GHOST: { ...placeholder(at('deck-read', '.mw-deck-notes textarea')), prose: true },
  PRESENTER: { sel: at('deck-presenter', '.mw-deck-presenter') },
  PRESENTER_SIDE: { sel: at('deck-presenter', '.mw-deck-presenter-side') },
  NEXT: { sel: at('deck-presenter', '.mw-deck-next') },
  NEXT_LABEL: { sel: at('deck-presenter', '.mw-deck-next-label') },
  NEXT_NONE: prose(at('deck-presenter-end', '.mw-deck-empty')),
  SPOKEN: prose(at('deck-presenter', '.mw-deck-notes p')),
  TIMER: { sel: at('deck-presenter', '.mw-deck-timer') },
  BLACKOUT: { sel: at('deck-blackout', '.mw-deck-blackout') },
};

export default area({ name: 'workspace', cells, parts });
