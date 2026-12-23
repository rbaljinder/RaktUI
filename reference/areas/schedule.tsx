import { useEffect, useRef, type ReactNode } from 'react';
import { CalendarView, type CalendarEvent, type CalendarViewProps } from 'mistri/packages/ui/src/views/CalendarView.tsx';
import { GanttView, WaterfallView, type GanttTask, type WaterfallSpanItem } from 'mistri/packages/ui/src/views/GanttView.tsx';
import { ResourceScheduleBoard, type ResourceScheduleBoardProps } from 'mistri/packages/ui/src/views/ResourceScheduleBoard.tsx';
import { Button } from '@mistriwork/ui/primitives/actions.js';
import { area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

/* The clock stands at eleven twenty on the morning the gallery is told is today. */
const Real = globalThis.Date;
const NOON = new Real(2026, 8, 16, 11, 20).getTime();
class Frozen extends Real {
  constructor(...args: ConstructorParameters<typeof Date> | []) {
    if (args.length === 0) super(NOON);
    else super(...(args as ConstructorParameters<typeof Date>));
  }
  static override now() { return NOON; }
}
globalThis.Date = Frozen as DateConstructor;
const TODAY = '2026-09-16';
const none = () => {};

const ev = (id: string, title: string, date: string, startMinutes?: number, endMinutes?: number, more: Partial<CalendarEvent> = {}): CalendarEvent =>
  ({ id, title, date, startMinutes, endMinutes, ...more });
const EVENTS: CalendarEvent[] = [
  ev('kickoff', 'Site kickoff', '2026-09-01', 540, 600, { tone: 'accent' }),
  ev('permit', 'Permit window opens', '2026-09-03', undefined, undefined, { allDay: true, tone: 'info' }),
  ev('survey', 'Drone mapping', '2026-09-08', 570, 690, { tone: 'info' }),
  ev('boiler', 'Boiler inspection', '2026-09-14', 540, 600, { tone: 'info', location: 'Plant room' }),
  ev('crane', 'Crane on site', '2026-09-14', undefined, undefined, { allDay: true, tone: 'warning' }),
  ev('concrete', 'Concrete pour, north slab', '2026-09-15', 480, 720, { tone: 'accent', location: 'North slab' }),
  ev('safety', 'Safety walk', '2026-09-15', 540, 585, { tone: 'critical' }),
  ev('delivery', 'Steel delivery', '2026-09-15', 600, 660, { tone: 'good', location: 'Gate B' }),
  ev('standup', 'Stand-up', '2026-09-16', 510, 540, { tone: 'neutral' }),
  ev('review', 'Design review', '2026-09-16', 600, 690, { tone: 'accent', location: 'Room 4' }),
  ev('client', 'Client call', '2026-09-16', 630, 690, { tone: 'good' }),
  ev('handover', 'Shift handover', '2026-09-16', 1020, 1050, { tone: 'warning' }),
  ev('audit', 'Quarterly audit of the subcontractor files', '2026-09-16', 780, 870, { tone: 'critical', location: 'Office', locked: true }),
  ev('training', 'First aid training', '2026-09-17', undefined, undefined, { allDay: true, tone: 'good' }),
  ev('unset', 'Order samples', '2026-09-17', undefined, undefined, { tone: 'info' }),
  ev('late', 'Night works', '2026-09-18', 1260, 1320, { tone: 'neutral' }),
  ev('early', 'Fuel drop', '2026-09-19', 300, 360, { tone: 'warning', location: 'Yard' }),
  ev('invoice', 'Invoice run', '2026-09-30', 660, 720, { tone: 'good' }),
  ev('next', 'October planning', '2026-10-01', 600, 660, { tone: 'accent' }),
];
const Calendar = (props: Partial<CalendarViewProps>) => <CalendarView events={EVENTS} defaultSelectedDate="2026-09-14" today={TODAY} locale="en-US" {...props} />;

const TASKS: GanttTask[] = [
  { id: 't1', code: 'A-1', name: 'API contract freeze', owner: 'Ada Lovelace', status: 'Done', tone: 'good', start: 0, end: 4, progress: 100 },
  { id: 't2', code: 'A-2', name: 'UI views and i18n', owner: 'Grace Hopper', status: 'In progress', tone: 'info', start: 4, end: 9, progress: 70, dependsOn: ['t1'] },
  { id: 't3', name: 'Security review', owner: 'Alan Turing', status: 'Blocked', tone: 'critical', start: 7, end: 11, progress: 25, dependsOn: ['t2'] },
  { id: 't4', name: 'Beta sign-off', milestone: true, tone: 'warning', status: 'Waiting', start: 13, end: 14, dependsOn: ['t2', 't3'] },
  { id: 't5', name: 'Release verification', owner: 'Radia', ownerInitials: 'RP', start: 14, end: 19, progress: 20, dependsOn: ['t4'], locked: true },
  { id: 't6', name: 'Documentation', tone: 'neutral', status: 'Planned', start: 10, end: 18 },
];
const PLAIN: GanttTask[] = [
  { id: 'm1', name: 'Roof membrane', start: 1, end: 8, tone: 'accent' },
  { id: 'm2', name: 'Solar array', start: 7, end: 16, tone: 'good' },
];

const TRACE: WaterfallSpanItem[] = [
  { value: 'root', label: 'POST /v1/checkout', start: 0, duration: 486, service: 'gateway', tone: 'info', statusText: '200 OK', children: [
    { value: 'auth', label: 'verify session', start: 6, duration: 38, service: 'auth', tone: 'good' },
    { value: 'cart', label: 'load cart', start: 48, duration: 122, service: 'orders', tone: 'accent', children: [
      { value: 'sql', label: 'SELECT cart_items', start: 54, duration: 96.4, service: 'postgres', tone: 'neutral' },
      { value: 'cache', label: 'cache write', start: 156, duration: 0.6 },
    ] },
    { value: 'charge', label: 'charge card', start: 176, duration: 268, service: 'payments', tone: 'warning', statusText: 'Retried once' },
    { value: 'mail', label: 'queue receipt', start: 452, duration: 24, service: 'mail', tone: 'critical' },
  ] },
];

type Board = ResourceScheduleBoardProps;
const RESOURCES: Board['resources'] = [
  { id: 'bay-1', label: 'Bay 1', subtitle: 'Alignment rack', tone: 'good' },
  { id: 'bay-2', label: 'Bay 2', subtitle: 'Two post lift', tone: 'warning' },
  { id: 'bay-3', label: 'Bay 3', subtitle: 'Tyres and brakes' },
];
const JOBS: Board['events'] = [
  { id: 'j1', resourceId: 'bay-1', title: 'Brake inspection', subtitle: 'Van 12, two hours', startMinute: 480, endMinute: 600 },
  { id: 'j2', resourceId: 'bay-1', title: 'Wheel alignment', startMinute: 690, endMinute: 780, tone: 'good' },
  { id: 'j3', resourceId: 'bay-2', title: 'Clutch replacement', subtitle: 'Truck 4', startMinute: 540, endMinute: 840, tone: 'warning' },
  { id: 'j4', resourceId: 'bay-3', title: 'Oil change', startMinute: 600, endMinute: 630, locked: true },
  { id: 'j5', resourceId: 'bay-3', title: 'Tyre fitting', subtitle: 'Fleet order', startMinute: 960, endMinute: 1080 },
];
const Schedule = (props: Partial<Board>) => (
  <ResourceScheduleBoard resources={RESOURCES} events={JOBS} date={TODAY} nowMinute={680} onDateChange={none} onOpenSlotClick={none} onEventMove={none} {...props} />
);

/* The rest of a day's events open on a press. A browser rings what has the focus in a page nobody has touched. */
function More({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('.nx-calendar-more-btn');
    const at = el?.getBoundingClientRect();
    const init = { bubbles: true, cancelable: true, composed: true, button: 0, clientX: (at?.left ?? 0) + 4, clientY: (at?.top ?? 0) + 4 };
    el?.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
    el?.dispatchEvent(new MouseEvent('mousedown', init));
    el?.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
    el?.dispatchEvent(new MouseEvent('mouseup', init));
    el?.dispatchEvent(new MouseEvent('click', init));
    const timer = setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 160);
    return () => clearTimeout(timer);
  }, []);
  return <div ref={box}>{children}</div>;
}

const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const up = (s: string) => s.toUpperCase();
const M = '[data-cell=cal-month]', W = '[data-cell=cal-week]', D = '[data-cell=cal-day]', A = '[data-cell=cal-agenda]', T = '[data-cell=cal-tones]';
const G = '[data-cell=gantt]', F = '[data-cell=waterfall]', B = '[data-cell=board]';
const parts: Record<string, string | PartSpec> = {
  CAL: `${M} .nx-calendar`,
  CAL_HEAD: `${M} .nx-calendar-header`,
  CAL_TITLES: `${M} .nx-calendar-title-group`,
  CAL_TITLE: `${M} .nx-calendar-title`,
  CAL_NAV: `${M} .nx-calendar-nav`,
  CAL_CONTROLS: `${M} .nx-calendar-controls`,
  CAL_MODES: `${M} .nx-calendar-mode-switch`,
  CAL_MODE: live(`${M} .nx-calendar-mode-btn:not([data-active])`),
  CAL_MODE_ON: live(`${M} .nx-calendar-mode-btn[data-active]`),
  CAL_WEEKDAYS: `${M} .nx-calendar-weekdays`,
  CAL_WEEKDAY: `${M} .nx-calendar-weekday`,
  CAL_WEEK: `${M} .nx-calendar-week-row`,
  CAL_WEEK_LAST: `${M} .nx-calendar-week-row:last-child`,
  CAL_DAY: live(`${M} .nx-calendar-day-cell:not([data-outside], [data-selected], [data-today], :last-child)`),
  CAL_DAY_OUTSIDE: live(`${M} .nx-calendar-day-cell[data-outside]:not(:last-child)`),
  CAL_DAY_SELECTED: live(`${M} .nx-calendar-day-cell[data-selected]`),
  CAL_DAY_TOP: `${M} .nx-calendar-day-top`,
  CAL_NUM: `${M} .nx-calendar-day-cell:not([data-outside], [data-selected], [data-today]) .nx-calendar-day-num`,
  CAL_NUM_OUTSIDE: `${M} .nx-calendar-day-cell[data-outside] .nx-calendar-day-num`,
  CAL_NUM_TODAY: `${M} .nx-calendar-day-cell[data-today] .nx-calendar-day-num`,
  CAL_ADD: live(`${M} .nx-calendar-day-cell:not([data-outside], [data-selected], [data-today]) .nx-calendar-day-add`),
  CAL_EVENTS: `${M} .nx-calendar-day-events`,
  CAL_MORE: live(`${M} .nx-calendar-more-btn`),
  CAL_PILL_TIME: `${M} .nx-calendar-event-time`,
  CAL_PILL_TITLE: `${M} .nx-calendar-event-title`,
  CAL_POP: '[data-cell=cal-more] .nx-calendar-more-popover, .nx-calendar-more-popover',
  CAL_POP_HEAD: '.nx-calendar-more-header',
  CAL_POP_LIST: '.nx-calendar-more-list',

  CAL_COLS_HEAD: `${W} .nx-calendar-schedule-head`,
  CAL_CORNER: `${W} .nx-calendar-gutter-corner`,
  CAL_COL: live(`${W} .nx-calendar-col-head:not(:last-child)`),
  CAL_COL_LAST: live(`${W} .nx-calendar-col-head:last-child`),
  CAL_COL_DAY: `${W} .nx-calendar-col-dow`,
  CAL_COL_NUM: `${W} .nx-calendar-col-head:not([data-today]) .nx-calendar-col-num`,
  CAL_COL_NUM_TODAY: `${W} .nx-calendar-col-head[data-today] .nx-calendar-col-num`,
  CAL_ALL_DAY: `${W} .nx-calendar-allday-row`,
  CAL_ALL_DAY_LABEL: `${W} .nx-calendar-allday-label`,
  CAL_ALL_DAY_CELL: `${W} .nx-calendar-allday-cell:not(:last-child)`,
  CAL_SCROLL: `${W} .nx-calendar-schedule-scroll`,
  CAL_SPANS: `${W} .nx-calendar-spans-root`,
  CAL_GUTTER: `${W} .nx-calendar-time-gutter`,
  CAL_HOUR: `${W} .nx-calendar-time-gutter [data-slot=spans-axis-label]`,
  CAL_LINE: `${W} .nx-calendar-tracks [data-slot=spans-axis-line]`,
  CAL_TRACK: `${W} .nx-calendar-day-track:not(:last-child)`,
  CAL_NOW: `${W} .nx-calendar-now`,
  CAL_NOW_DOT: before(`${W} .nx-calendar-now`),
  CAL_SPAN_BODY: `${W} .nx-calendar-span-body`,
  CAL_SPAN_TIME: `${W} .nx-calendar-span-time`,
  CAL_SPAN_TITLE: `${W} .nx-calendar-span-title`,
  CAL_SPAN_LOC: `${D} .nx-calendar-span-loc`,
  CAL_SPAN_PLACE: prose(`${D} .nx-calendar-span-loc > span`),
  CAL_AGENDA: `${A} .nx-calendar-agenda`,

  GANTT: `${G} .nx-gantt`,
  GANTT_SHEET: `${G} .nx-gantt-sheet`,
  GANTT_HEAD: `${G} .nx-gantt-sheet-head`,
  GANTT_ROW: live(`${G} .nx-gantt-sheet-row:not(:last-child)`),
  GANTT_ROW_LAST: live(`${G} .nx-gantt-sheet-row:last-child`),
  GANTT_TASK: `${G} .nx-gantt-sheet-row .nx-gantt-col-task`,
  GANTT_MILESTONE: `${G} .nx-gantt-milestone-icon`,
  GANTT_CODE: `${G} .nx-gantt-task-code`,
  GANTT_NAME: `${G} .nx-gantt-task-name`,
  GANTT_LOCK: `${G} .nx-gantt-lock-icon`,
  GANTT_OWNER: `${G} .nx-gantt-owner-chip`,
  GANTT_AVATAR: `${G} .nx-gantt-avatar`,
  GANTT_INITIALS: `${G} .nx-gantt-avatar-fallback`,
  GANTT_OWNER_NAME: `${G} .nx-gantt-owner-name`,
  GANTT_NONE: `${G} .nx-gantt-muted`,
  GANTT_RULER: `${G} .nx-gantt-ruler`,
  GANTT_TICK: `${G} .nx-gantt-ruler [data-slot=spans-axis-label]`,
  GANTT_LINE: `${G} .nx-gantt-tracks-stage [data-slot=spans-axis-line]`,
  GANTT_REGION: `${G} [data-slot=spans-region]`,
  GANTT_NOW: `${G} .nx-gantt-now`,
  GANTT_TRACK: `${G} .nx-gantt-track:not(:last-child)`,
  GANTT_BAR_IN: `${G} .nx-gantt-bar-content`,
  GANTT_BAR_LABEL: `${G} .nx-gantt-bar-label`,
  GANTT_BAR_META: `${G} .nx-gantt-bar-meta`,
  GANTT_DEP: `${G} .nx-gantt-dep-line`,
  GANTT_INK: '[data-cell=tones] .nx-gantt-lock-icon',

  FALL: `${F} .nx-waterfall-wrap`,
  FALL_BAR: `${F} .nx-waterfall-toolbar`,
  FALL_TITLE: `${F} .nx-waterfall-toolbar-title`,
  FALL_COUNT: `${F} .nx-waterfall-toolbar-title .nx-badge`,
  FALL_ACTIONS: `${F} .nx-waterfall-toolbar-actions`,
  FALL_BUTTON: live(`${F} .nx-waterfall-toolbar-actions button`),
  FALL_BUTTON_ICON: `${F} .nx-waterfall-toolbar-actions button svg`,
  FALL_HEAD: `${F} .nx-waterfall-header-row`,
  FALL_COL_NAME: `${F} .nx-waterfall-col-name`,
  FALL_COL_TIME: `${F} .nx-waterfall-col-dur`,
  FALL_COL_AXIS: `${F} .nx-waterfall-col-timeline`,
  FALL_TICK: `${F} .nx-waterfall-tick`,
  FALL_MARK: `${F} .nx-waterfall-mark`,
  FALL_ROW: live(`${F} .nx-waterfall-row:not([data-selected], :last-child)`),
  FALL_ROW_LAST: live(`${F} .nx-waterfall-row:last-child`),
  FALL_ROW_ON: live(`${F} .nx-waterfall-row[data-selected]`),
  FALL_NAME: `${F} .nx-waterfall-name-cell`,
  FALL_TURN: live('[data-cell=waterfall-closed] .nx-waterfall-ind'),
  FALL_CARET: '[data-cell=waterfall-closed] .nx-waterfall-ind svg',
  FALL_LEAF: `${F} .nx-waterfall-leaf-spacer`,
  FALL_LABEL: `${F} .nx-waterfall-span-label`,
  FALL_TIME: `${F} .nx-waterfall-dur-cell`,
  FALL_TIME_CELL: `${F} .nx-waterfall-bar-cell`,
  FALL_TRACK: `${F} .nx-waterfall-bar-track`,
  FALL_INSPECT: `${F} .nx-waterfall-inspector`,
  FALL_META: `${F} .nx-waterfall-inspector-meta`,
  FALL_STRONG: `${F} .nx-waterfall-inspector strong`,

  BOARD: `${B} .nx-schedule-board`,
  BOARD_BARE: '[data-cell=board-static] .nx-schedule-board',
  BOARD_BAR: `${B} .nx-schedule-toolbar`,
  BOARD_NAV: `${B} .nx-schedule-date-nav`,
  BOARD_ACTIONS: `${B} .nx-schedule-actions`,
  BOARD_DATE: live(`${B} .nx-schedule-date-input`),
  BOARD_DATE_TEXT: '[data-cell=board-static] .nx-schedule-date-static',
  BOARD_GRID: `${B} .nx-schedule-grid`,
  BOARD_RULER: `${B} .nx-schedule-ruler`,
  BOARD_RULER_HEAD: `${B} .nx-schedule-ruler-head`,
  BOARD_TICK: `${B} .nx-schedule-tick`,
  BOARD_COLUMN: `${B} .nx-schedule-column`,
  BOARD_HEAD: `${B} .nx-schedule-column .nx-schedule-col-head`,
  BOARD_TITLE: `${B} .nx-schedule-col-title`,
  BOARD_TITLE_TEXT: `${B} .nx-schedule-col-title > span:last-child`,
  BOARD_SUB: `${B} .nx-schedule-col-sub`,
  BOARD_TRACK: `${B} .nx-schedule-track`,
  BOARD_LINE: `${B} .nx-schedule-grid-slot`,
  BOARD_OPEN: live(`${B} .nx-schedule-open-slot`),
  BOARD_NOW: `${B} .nx-schedule-now-line`,
  BOARD_EVENT: live(`${B} .nx-schedule-event`),
  BOARD_EVENT_TIME: `${B} .nx-schedule-event-time`,
  BOARD_EVENT_TITLE: `${B} .nx-schedule-event-title`,
  BOARD_EVENT_SUB: `${B} .nx-schedule-event-sub`,
};
for (const t of TONES) {
  parts[`CAL_PILL_${up(t)}`] = live(`${T} .nx-calendar-event-pill[data-tone=${t}]:not([data-all-day])`);
}
for (const t of TONES) parts[`CAL_PILL_ALL_${up(t)}`] = live(`${T} .nx-calendar-event-pill[data-tone=${t}][data-all-day]`);
for (const t of TONES) parts[`CAL_SPAN_${up(t)}`] = live(`${W} .nx-calendar-span-event[data-tone=${t}]`);
for (const [i, t] of TONES.entries()) { const at = `[data-cell=gantt-tones] .nx-gantt-sheet-row:nth-child(${i + 1}) .nx-status-dot`; parts[`GANTT_STATUS_${up(t)}`] = at; parts[`GANTT_DOT_${up(t)}`] = before(at); }
for (const t of TONES) parts[`GANTT_BAR_${up(t)}`] = live(`[data-cell=gantt-tones] .nx-gantt-bar[data-tone=${t}]`);
for (const t of TONES) parts[`GANTT_DONE_${up(t)}`] = `[data-cell=gantt-tones] .nx-gantt-bar[data-tone=${t}] .nx-gantt-bar-progress`;
for (const t of TONES) { const at = `${F} .nx-waterfall-name-cell .nx-badge[data-tone=${t}]`; parts[`FALL_BADGE_${up(t)}`] = at; parts[`FALL_LED_${up(t)}`] = before(at); }
for (const t of TONES) { const at = `[data-cell=agenda-tones] .nx-status-dot[data-tone=${t}]`; parts[`CAL_STATE_${up(t)}`] = at; parts[`CAL_STATE_DOT_${up(t)}`] = before(at); }
for (const [i, t] of TONES.entries()) { const at = `[data-cell=fall-notes] > div > :nth-child(${i + 1}) .nx-waterfall-inspector .nx-badge`; parts[`FALL_NOTE_${up(t)}`] = at; parts[`FALL_NOTE_LED_${up(t)}`] = before(at); }
for (const t of TONES) parts[`FALL_FILL_${up(t)}`] = `${F} .nx-waterfall-bar-fill[data-tone=${t}]`;
delete parts.GANTT_INK;

const TONED = TONES.flatMap((tone, i) => [
  ev(`t-${tone}`, `A ${tone} visit`, `2026-02-${String(9 + i).padStart(2, '0')}`, 540, 600, { tone }),
  ev(`a-${tone}`, `All ${tone}`, `2026-02-${String(9 + i).padStart(2, '0')}`, undefined, undefined, { tone, allDay: true }),
]);

export default area({
  name: 'schedule',
  cells: [
    cell('cal-month', 1000, 660, <Calendar onCreateEvent={none} />),
    cell('cal-tones', 980, 460, <Calendar weekStart={0} defaultSelectedDate="2026-02-04" events={TONED} />),
    cell('cal-week', 1100, 740, <Calendar defaultMode="week" onCreateEvent={none} />),
    cell('cal-week-plain', 900, 560, <Calendar defaultMode="week" defaultSelectedDate="2026-10-01" scheduleHeight={400} dayStartHour={8} dayEndHour={18} />),
    cell('cal-day', 700, 620, <Calendar defaultMode="day" defaultSelectedDate="2026-09-16" scheduleHeight={500} />),
    cell('cal-agenda', 430, 760, <Calendar mobileAgenda onEventClick={none} events={EVENTS.slice(0, 9)} />),
    cell('agenda-tones', 430, 560, <Calendar mobileAgenda onEventClick={none} events={TONED.filter((e) => !e.allDay)} defaultSelectedDate="2026-02-11" />),
    cell('cal-agenda-empty', 430, 200, <Calendar mobileAgenda defaultSelectedDate="2026-11-04" />),
    cell('cal-more', 1000, 700, <More><Calendar /></More>, true),

    cell('gantt', 1120, 310, <GanttView tasks={TASKS} startDate="2026-11-02" locale="en-US" now={8.5} regions={[{ from: 5, to: 7, label: 'Freeze' }, { from: 16, to: 18, label: 'Holiday', track: 't6' }]} onTaskClick={none} />),
    cell('gantt-plain', 900, 130, <GanttView tasks={PLAIN} />),
    cell('gantt-tones', 900, 290, <GanttView max={16} tasks={TONES.map((tone, i) => ({ id: tone, name: `Works in ${tone}`, tone, start: i, end: i + 8, progress: 40, status: `Now ${tone}` }))} />),
    cell('gantt-narrow', 520, 300, <GanttView tasks={TASKS} startDate="2026-11-02" locale="en-US" axisStep={1} />),
    cell('waterfall', 900, 400, <WaterfallView items={TRACE} defaultValue="charge" marks={[{ time: 200, label: 'First byte' }, { time: 430 }, { time: 900 }]} />),
    cell('waterfall-closed', 640, 180, <WaterfallView title="Nightly import" items={TRACE} defaultExpanded={['cart']} range={[0, 1500]} />),
    cell('fall-notes', 880, 540, <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 430px)', alignItems: 'start', gap: 12 }}>{TONES.map((tone) => <WaterfallView key={tone} title={`One ${tone}`} items={[{ value: 'one', label: 'only', start: 0, duration: 10, tone, statusText: `Now ${tone}` }]} defaultValue="one" />)}</div>),
    cell('board', 1000, 640, <Schedule headerActions={<Button size="sm" variant="outline">Assign crew</Button>} />),
    cell('board-static', 760, 580, <Schedule framed={false} onDateChange={undefined} onOpenSlotClick={undefined} onEventMove={undefined} nowMinute={null} startMinute={540} endMinute={900} stepMinutes={60} />),
  ],
  parts,
});
