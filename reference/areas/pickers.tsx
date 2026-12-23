import { Icon } from '@mistriwork/ui/Icon.js';
import { DateField } from '@mistriwork/ui/DateField.js';
import { CalendarGrid, ColorPicker, DatePicker, TimeInput, TriggerMenu } from 'mistri/packages/ui/src/primitives/pickers.tsx';
import { DateTimePicker, TreeSelect, type TreeSelectNode } from 'mistri/packages/ui/src/primitives/dateTimeAndTreePickers.tsx';
import { Children, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { area, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

/* Today is Wednesday 18 June 2025, at noon UTC: the calendars ring it, and the presets count from it. Only this area's
   page is loaded with it, so the clock is changed for no other. */
const NOON = Date.UTC(2025, 5, 18, 12);
Date.now = () => NOON;
const NOW = new Date(NOON);

const none = () => {};
/* mistri's tree box centres its cross with `translate: 0 -50%`, which the measuring takes for points: the same place said in
   points. */
const CENTRED = '.nx-tree-select .nx-tree-select-clear { translate: none; inset-block-start: calc(50% - 0.625rem) }';
/* Specimens side by side, each in a column of its own, so a part is found by its place in the row. */
const Row = ({ w = 260, children }: { w?: number; children: ReactNode }) => (
  <>
    <style>{CENTRED}</style>
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      {Children.toArray(children).map((c, i) => <div key={i} style={{ width: w, flex: 'none' }}>{c}</div>)}
    </div>
  </>
);
const press = (el: Element) => {
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const) {
    const Kind = type.startsWith('pointer') ? PointerEvent : MouseEvent;
    el.dispatchEvent(new Kind(type, { bubbles: true, cancelable: true, button: 0, detail: 1, pointerType: 'mouse' } as PointerEventInit));
  }
};
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
/* An open layer alone in its window. `opens` is pressed first, `types` is written into the box that `into` names. */
function Open({ opens, into, types, w = 260, children }: { opens?: string; into?: string; types?: string; w?: number; children: ReactNode }) {
  useEffect(() => {
    void (async () => {
      if (opens) {
        press(document.querySelector(opens)!);
        await wait(160);
      }
      if (types) {
        const box = document.querySelector<HTMLInputElement>(into!)!;
        box.focus();
        // Typed as a hand types it: a menu of mentions hears no other.
        document.execCommand('insertText', false, types);
      }
      await wait(160);
      // The ring is a state of its own, so what has the focus lets go of it without hearing of it, or its layer would shut.
      const deaf = (e: Event) => e.stopImmediatePropagation();
      for (const kind of ['blur', 'focusout']) window.addEventListener(kind, deaf, true);
      (document.activeElement as HTMLElement | null)?.blur();
      for (const kind of ['blur', 'focusout']) window.removeEventListener(kind, deaf, true);
    })();
  }, [opens, into, types]);
  return <div style={{ position: 'absolute', left: 20, top: 20, width: w }}>{children}</div>;
}
/* The window is wide: a narrow one gets the taller controls of a phone, and one month. */
const open = (id: string, h: number, node: ReactNode, more: { opens?: string; into?: string; types?: string; w?: number } = {}): Cell =>
  cell(id, 900, h, <Open {...more}>{node}</Open>, true);

/* mistri 1.0 hands UI SDK the days that cannot be chosen under a name it does not read, so none is ever drawn so. The
   stylesheet knows how they look; here they are marked by hand. */
function Taken({ days, children }: { days: string[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const cells = [...root.current!.querySelectorAll('[data-slot=calendar-day]:not([data-outside])')];
    for (const day of cells) if (days.includes(day.textContent!.trim())) { day.setAttribute('data-unavailable', ''); day.setAttribute('data-disabled', ''); }
  });
  return <div ref={root}>{children}</div>;
}

/* mistri 1.0 centres the sliders in their column, which leaves a bar that has no width of its own none at all: only its
   grip is seen. They fill the column here, as their stylesheet means them to. */
const Bars = ({ children }: { children: ReactNode }) => (
  <>
    <style>{'.nx-color-sliders.nx-color-sliders { align-items: stretch }'}</style>
    {children}
  </>
);
/* mistri 1.0 lays a date that cannot be cleared out as a column inside this one box, its button over its words. It stands in
   a line here, as every other date does. */
const Lined = ({ children }: { children: ReactNode }) => (
  <>
    <style>{'.nx-datetime-date-col .nx-date-picker-control.nx-date-picker-control { display: flex; flex-flow: row; align-items: center }'}</style>
    {children}
  </>
);
/* The swatches mistri takes from the theme are read once, when the page opens; these stand still. */
const SWATCHES = ['#2563eb', '#0891b2', '#0d9488', '#16a34a', '#ca8a04', '#ea580c', '#dc2626', '#e11d48'];

const SIZES = ['sm', 'md', 'lg'] as const;
const at = (cellId: string, n: number, rest: string) => `[data-cell=${cellId}] > div > div:nth-child(${n}) ${rest}`;
const one = (cellId: string, rest: string) => `[data-cell=${cellId}] ${rest}`;
const placeholder = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });

const DATE = { onValueChange: none, now: NOW, ariaLabel: 'Due', locale: 'en-US' };
const PICK = { ariaLabel: 'Due', locale: 'en-US' };

const TREE: TreeSelectNode[] = [
  {
    value: 'finance', label: 'Finance', children: [
      { value: 'payables', label: 'Payables', badge: '12' },
      { value: 'receivables', label: 'Receivables', children: [{ value: 'dunning', label: 'Dunning' }, { value: 'credit', label: 'Credit notes' }] },
      { value: 'tax', label: 'Tax', disabled: true },
    ],
  },
  { value: 'people', label: 'People', children: [{ value: 'hiring', label: 'Hiring' }] },
  { value: 'office', label: 'Office' },
];
const NODES = { options: TREE, ariaLabel: 'Team' };
const PEOPLE = [
  { value: 'ana', label: 'Ana Duarte' },
  { value: 'bo', label: 'Bo Lindqvist' },
  { value: 'anders', label: 'Anders Holm', disabled: true },
  { value: 'mina', label: 'Mina Anand' },
];
const WHO = { trigger: '@', items: PEOPLE, ariaLabel: 'Note' };

const DAY = '.nx-calendar-day';
const CELL = '[data-cell=cal-single] ' + DAY;
const FIELD = '[data-slot=popover-content][data-kind=calendar]';
const PLAIN = `${FIELD} [data-slot=calendar-day]`;
const POP = '.nx-date-picker-content';
const TREE_ROW = '.nx-tree-select-row';
const TREE_POP = '.nx-tree-select-content';

const parts: Record<string, string | PartSpec> = {
  // The typed date.
  DATE: live(at('date-one', 1, '[data-slot=date-field]'), { within: true }),
  DATE_WRONG: live(at('date', 3, '[data-slot=date-field]'), { within: true }),
  DATE_OFF: at('date', 4, '[data-slot=date-field]'),
  DATE_INPUT: at('date', 2, '[data-slot=input]'),
  DATE_INPUT_OFF: at('date', 4, '[data-slot=input]'),
  DATE_GHOST: placeholder(at('date', 1, '[data-slot=input]')),
  DATE_TIME: at('date-more', 1, '[data-slot=date-field-time]'),
  DATE_BUTTON: live(at('date-one', 1, '[data-slot=popover-trigger]')),
  DATE_BUTTON_OFF: at('date', 4, '[data-slot=popover-trigger]'),
  DATE_GLYPH: at('date', 1, '[data-slot=popover-trigger] svg'),
  DATE_FRAMED: live(at('date-field', 1, '[data-slot=date-field]'), { within: true }),
  DATE_INPUT_FRAMED: at('date-field', 1, '[data-slot=input]'),
  // Its calendar.
  DATE_PANEL: FIELD,
  DATE_MONTH: `${FIELD} [data-slot=calendar]`,
  DATE_STEP: live(`${FIELD} [data-slot=calendar-previous]`),
  DATE_STEP_OFF: `${FIELD} [data-slot=calendar-next][data-disabled]`,
  DATE_HEADING: `${FIELD} [data-slot=calendar-heading]`,
  DATE_GRID: `${FIELD} [data-slot=calendar-grid]`,
  DATE_WEEKDAY: `${FIELD} [data-slot=calendar-weekday]`,
  DATE_DAY: `${PLAIN}:not([data-outside], [data-today], [data-selected], [data-disabled])`,
  DATE_DAY_OUT: `${PLAIN}[data-outside]:not([data-disabled])`,
  DATE_DAY_TODAY: `${PLAIN}[data-today]:not([data-selected])`,
  DATE_DAY_ON: `${PLAIN}[data-selected]`,
  DATE_DAY_OFF: `${PLAIN}[data-disabled]:not([data-outside])`,
  DATE_FOOT: `${FIELD} [data-slot=action-bar]`,
  // The clock.
  TIME_ICON: at('time-md', 1, '.nx-segmented-input-icon'),
  TIME_SEGMENTS: at('time-md', 1, '.nx-segmented-input-segments'),
  TIME_COLON: at('time-md', 1, '.nx-time-segment[data-type=literal]'),
  TIME_FRAMED: live(at('time-more', 3, '.nx-time-input'), { within: true }),
  TIME_PART_FRAMED: live(at('time-more', 3, '.nx-time-segment:not([data-type=literal])')),
  TIME_COLON_FRAMED: at('time-more', 3, '.nx-time-segment[data-type=literal]'),
  // The month in the page.
  MONTH: one('cal-single', '.nx-calendar'),
  MONTH_BARE: one('cal-plain', '.nx-calendar'),
  MONTH_SHELL: one('cal-single', '.nx-calendar-shell'),
  MONTH_HEAD: one('cal-single', '.nx-calendar-header'),
  MONTH_STEP: live(one('cal-single', '.nx-calendar-nav')),
  MONTH_STEP_OFF: one('cal-bounds', '.nx-calendar-nav[data-disabled]'),
  MONTH_HEADING: one('cal-single', '.nx-calendar-heading'),
  MONTH_SELECTS: one('cal-select', '.nx-calendar-selects'),
  MONTH_SELECT: live(one('cal-select', '.nx-calendar-select')),
  MONTHS: one('cal-range', '.nx-calendar-months'),
  GRID: one('cal-single', '.nx-calendar-grid'),
  PICK_WEEKDAY: `${POP} .nx-calendar-weekday`,
  WEEKDAY: one('cal-single', '.nx-calendar-weekday'),
  DAY: live(`${CELL}:not([data-outside], [data-today], [data-selected])`),
  DAY_OUT: `${CELL}[data-outside]`,
  DAY_TODAY: live(`${CELL}[data-today]`),
  DAY_ON: live(`${CELL}[data-selected]`),
  DAY_ON_TODAY: `[data-cell=cal-today] ${DAY}[data-selected]`,
  DAY_START: `[data-cell=cal-range] ${DAY}[data-range-start]`,
  DAY_MID: `[data-cell=cal-range] ${DAY}[data-range-middle]:not([data-today])`,
  DAY_MID_TODAY: `[data-cell=cal-range] ${DAY}[data-range-middle][data-today]`,
  DAY_END: `[data-cell=cal-range] ${DAY}[data-range-end]`,
  DAY_OFF: `[data-cell=cal-bounds] ${DAY}[data-disabled]:not([data-outside], [data-unavailable])`,
  DAY_OFF_OUT: `[data-cell=cal-bounds] ${DAY}[data-disabled][data-outside]`,
  /* The days of the month beside are left out between two months; the page's own rule under a table's rows shows there. */
  DAY_NONE: `[data-cell=cal-range] td:not([data-slot])`,
  DAY_GONE: `[data-cell=cal-bounds] ${DAY}[data-unavailable]`,
  // The picker's popup.
  PICK_PANEL: POP,
  PICK_LAYOUT: `${POP} .nx-date-picker-popover-layout[data-has-presets]`,
  PICK_PRESETS: `${POP} .nx-date-picker-presets`,
  PICK_LABEL: `${POP} .nx-popup-group-label`,
  PICK_PRESET: live(`${POP} .nx-date-picker-preset:not([data-selected])`),
  PICK_PRESET_ON: `${POP} .nx-date-picker-preset[data-selected]`,
  PICK_FRAMED: live(at('date-field', 3, '.nx-date-picker-control'), { within: true }),
  PICK_INPUT_FRAMED: at('date-field', 3, '.nx-date-picker-input'),
  RANGE_INPUT: at('range', 2, '.nx-date-picker-input'),
  PICK_SEP: at('range', 1, '.nx-date-picker-range-sep'),
  // A date, a time and a zone in one box.
  WHEN_WRONG: live(at('when-zone', 2, '.nx-datetime-picker-box'), { within: true }),
  // The colour.
  COLOUR: at('colour', 1, '.nx-color-picker'),
  COLOUR_AREA: at('colour', 1, '.nx-color-area'),
  COLOUR_THUMB: at('colour', 1, '.nx-color-area-thumb'),
  COLOUR_ALPHA_GRIP: at('colour', 1, '.nx-color-slider-alpha .nx-color-slider-thumb'),
  COLOUR_SLIDERS: at('colour', 1, '.nx-color-sliders'),
  COLOUR_SLIDER: at('colour', 1, '.nx-color-slider'),
  COLOUR_ALPHA: at('colour', 1, '.nx-color-slider-alpha'),
  COLOUR_GRIP: at('colour', 1, '.nx-color-slider-thumb'),
  COLOUR_CONTROLS: at('colour', 1, '.nx-color-controls'),
  COLOUR_NOW: at('colour', 1, '.nx-color-current-swatch'),
  COLOUR_INPUT: live(at('colour-one', 1, '.nx-color-hex-input')),
  COLOUR_DROPPER: live(at('colour-one', 1, '.nx-color-eyedropper')),
  COLOUR_SWATCHES: at('colour', 1, '.nx-color-swatches'),
  COLOUR_SWATCH: at('colour', 1, '.nx-color-swatch-item:not([data-selected])'),
  COLOUR_SWATCH_ON: at('colour', 3, '.nx-color-swatch-item[data-selected]'),
  // Mentions.
  NOTE: live(at('note-one', 1, 'textarea')),
  NOTE_OFF: at('note', 4, 'textarea'),
  NOTE_WRONG: at('note', 3, 'textarea'),
  NOTE_TEXT: prose(at('note-one', 1, 'textarea')),
  NOTE_TEXT_OFF: prose(at('note', 4, 'textarea')),
  NOTE_GHOST: { ...placeholder(at('note', 1, 'textarea')), prose: true },
  SLASH: live(at('note-more', 1, 'input')),
  SLASH_GHOST: placeholder(at('note-more', 1, 'input')),
  NOTE_FRAME: at('note-more', 2, '.nx-trigger-menu-box'),
  NOTE_PANEL: '.nx-trigger-menu-content',
  NOTE_LIST: '.nx-trigger-menu-content .nx-popup-list',
  NOTE_ITEM: '.nx-trigger-menu-content [role=option]:not([data-highlighted], [data-disabled], [aria-disabled=true])',
  NOTE_ITEM_LIT: '.nx-trigger-menu-content [role=option][data-highlighted]',
  NOTE_ITEM_OFF: '.nx-trigger-menu-content [role=option]:is([data-disabled], [aria-disabled=true])',
  NOTE_NONE: '.nx-trigger-menu-content .nx-popup-empty',
  // The tree.
  TREE_CARET: at('tree-md', 1, '.nx-tree-select-trigger-actions'),
  TREE_CARET_GLYPH: at('tree-md', 1, '.nx-tree-select-trigger-actions svg'),
  TREE_CARET_OFF: at('tree-md', 4, '.nx-tree-select-trigger-actions'),
  TREE_GHOST: at('tree-md', 1, '.nx-tree-select-placeholder'),
  TREE_GHOST_OFF: at('tree-off', 1, '.nx-tree-select-placeholder'),
  TREE_CLEAR: live(`${at('tree-md', 2, '.nx-tree-select-clear')}, ${at('tree-one', 1, '.nx-tree-select-clear')}`),
  TREE_CLEAR_GLYPH: at('tree-md', 2, '.nx-tree-select-clear svg'),
  TREE_VALUE: at('tree-more', 4, '.nx-tree-select-single-value'),
  TREE_VALUE_ICON: at('tree-more', 4, '.nx-tree-select-value-icon'),
  TREE_CHIPS: at('tree-more', 1, '.nx-tree-select-chips'),
  TREE_CHIP: at('tree-more', 1, '.nx-tree-select-chip'),
  TREE_CHIP_MORE: at('tree-more', 2, '.nx-tree-select-chip-more'),
  TREE_CHIP_OFF: at('tree-more', 3, '.nx-tree-select-chip'),
  TREE_CHIP_MORE_OFF: at('tree-off', 2, '.nx-tree-select-chip-more'),
  TREE_CHIP_CROSS: live(at('tree-more', 1, '.nx-tree-select-chip-remove')),
  TREE_CHIP_GLYPH: at('tree-more', 1, '.nx-tree-select-chip-remove svg'),
  TREE_FRAMED: live(at('tree-field', 1, '.nx-tree-select-trigger')),
  TREE_PANEL: TREE_POP,
  TREE_SEARCH: `${TREE_POP} .nx-tree-select-search`,
  TREE_SEARCH_ICON: `${TREE_POP} .nx-popup-search-icon`,
  TREE_SEARCH_INPUT: `${TREE_POP} .nx-popup-search-input`,
  TREE_SEARCH_GHOST: placeholder(`${TREE_POP} .nx-popup-search-input`),
  TREE_SEARCH_CROSS: live(`${TREE_POP} .nx-tree-select-search-clear`),
  TREE_SEARCH_CROSS_GLYPH: `${TREE_POP} .nx-tree-select-search-clear svg`,
  TREE_VIEW: `${TREE_POP} .nx-tree-select-viewport`,
  TREE: `${TREE_POP} .nx-tree-select-tree`,
  TREE_ROW: live(`${TREE_POP} .nx-tree-select-item:not([data-selected], [data-disabled]) > ${TREE_ROW}`, { on: `${TREE_POP} ${TREE_ROW}` }),
  TREE_ROW_ON: `${TREE_POP} .nx-tree-select-item[data-selected] > ${TREE_ROW}`,
  TREE_ROW_OFF: `${TREE_POP} .nx-tree-select-item[data-disabled] > ${TREE_ROW}`,
  TREE_CHEVRON: live(`${TREE_POP} .nx-tree-select-chevron`),
  TREE_CHEVRON_GLYPH: `${TREE_POP} .nx-tree-select-chevron svg`,
  TREE_SPACER: `${TREE_POP} .nx-tree-select-leaf-spacer`,
  TREE_BOX: `${TREE_POP} .nx-tree-select-checkbox:not([data-checked], [data-indeterminate])`,
  TREE_BOX_ON: `${TREE_POP} .nx-tree-select-checkbox[data-checked]`,
  TREE_BOX_SOME: `${TREE_POP} .nx-tree-select-checkbox[data-indeterminate]`,
  TREE_BOX_GLYPH: `${TREE_POP} .nx-tree-select-checkbox[data-checked] svg`,
  TREE_ICON: `${TREE_POP} .nx-tree-select-node-icon`,
  TREE_LABEL: `${TREE_POP} .nx-tree-select-node-label`,
  TREE_MARK: `${TREE_POP} .nx-tree-select-node-label mark`,
  TREE_BADGE: `${TREE_POP} .nx-tree-select-badge`,
  TREE_TICK: `${TREE_POP} .nx-tree-select-selected-mark`,
  TREE_GROUP: `${TREE_POP} .nx-tree-select-group`,
  TREE_NONE: `${TREE_POP} .nx-popup-empty`,
  TREE_FOOT: `${TREE_POP} .nx-tree-select-footer`,
  TREE_RESET: live(`${TREE_POP} .nx-tree-select-reset-btn`),
};
/* The same in three sizes: consecutive ids. */
const sized = (name: string, make: (size: string) => string | PartSpec) => {
  for (const s of SIZES) parts[`${name}_${s.toUpperCase()}`] = make(s);
};
const CONTROL = '.nx-date-picker-control';
/* Also names the same control in the cell drawn alone, where its states are compared; measured in the first. */
const alone = (s: string, first: string, cellId: string, rest: string) => (s === 'md' ? `${first}, ${at(cellId, 1, rest)}` : first);
sized('PICK', (s) => live(alone(s, at(`pick-${s}`, 1, CONTROL), 'pick-one', CONTROL), { within: true }));
sized('PICK_WRONG', (s) => live(at(`pick-${s}`, 3, CONTROL), { within: true }));
sized('PICK_OFF', (s) => at(`pick-${s}`, 4, CONTROL));
sized('PICK_INPUT', (s) => at(`pick-${s}`, 2, '.nx-date-picker-input'));
sized('PICK_INPUT_OFF', (s) => at(`pick-${s}`, 4, '.nx-date-picker-input'));
sized('PICK_GHOST', (s) => placeholder(at(`pick-${s}`, 1, '.nx-date-picker-input')));
sized('PICK_BUTTON', (s) => live(alone(s, at(`pick-${s}`, 1, '.nx-date-picker-trigger'), 'pick-one', '.nx-date-picker-trigger')));
sized('PICK_CROSS', (s) => live(alone(s, at(`pick-${s}`, 2, '.nx-date-picker-clear'), 'pick-one', '.nx-date-picker-clear')));
sized('TIME', (s) => live(alone(s, at(`time-${s}`, 1, '.nx-time-input'), 'time-one', '.nx-time-input'), { within: true }));
sized('TIME_WRONG', (s) => live(at(`time-${s}`, 3, '.nx-time-input'), { within: true }));
sized('TIME_OFF', (s) => at(`time-${s}`, 4, '.nx-time-input'));
sized('TIME_PART', (s) => live(alone(s, at(`time-${s}`, 1, '.nx-time-segment:not([data-type=literal])'), 'time-one', '.nx-time-segment:not([data-type=literal])')));
sized('TIME_PART_NONE', (s) => live(at(`time-${s}`, 2, '.nx-time-segment[data-empty]')));
sized('TIME_GHOST', (s) => placeholder(at(`time-${s}`, 2, '.nx-time-segment[data-empty]')));
sized('TIME_PART_OFF', (s) => at(`time-${s}`, 4, '.nx-time-segment:not([data-type=literal])'));
const when = (s: string, n: number, rest: string) => at(s === 'md' ? 'when' : `when-${s}`, n, rest);
const zoned = (s: string, rest: string) => at(s === 'md' ? 'when-zone' : `when-${s}`, 1, rest);
sized('WHEN', (s) => live(alone(s, when(s, 1, '.nx-datetime-picker-box'), 'when-one', '.nx-datetime-picker-box'), { within: true }));
sized('WHEN_PICK', (s) => when(s, 1, '.nx-date-picker-control'));
sized('WHEN_INPUT', (s) => when(s, 1, '.nx-date-picker-input'));
sized('WHEN_BUTTON', (s) => when(s, 1, '.nx-date-picker-trigger'));
sized('WHEN_CROSS', (s) => when(s, 1, '.nx-date-picker-clear'));
sized('WHEN_GHOST', (s) => placeholder(when(s, 2, '.nx-date-picker-input')));
sized('WHEN_OFF', (s) => when(s, 3, '.nx-datetime-picker-box'));
sized('WHEN_INPUT_OFF', (s) => when(s, 3, '.nx-date-picker-input'));
sized('WHEN_CLOCK', (s) => live(alone(s, when(s, 1, '.nx-time-input'), 'when-one', '.nx-time-input'), { within: true }));
sized('WHEN_CLOCK_OFF', (s) => when(s, 3, '.nx-time-input'));
sized('WHEN_TIME', (s) => when(s, 1, '.nx-datetime-time-col'));
sized('WHEN_ZONE', (s) => zoned(s, '.nx-datetime-tz-col'));
sized('WHEN_TRIGGER', (s) => live(zoned(s, '[data-slot=select-trigger]')));
sized('TREE_TRIGGER', (s) => live(alone(s, at(`tree-${s}`, 1, '.nx-tree-select-trigger'), 'tree-one', '.nx-tree-select-trigger')));
sized('TREE_WRONG', (s) => live(at(`tree-${s}`, 3, '.nx-tree-select-trigger')));
sized('TREE_OFF', (s) => at(`tree-${s}`, 4, '.nx-tree-select-trigger'));

export default area({
  name: 'pickers',
  cells: [
    cell('date', 1088, 70, (
      <Row>
        <DateField {...DATE} value="" />
        <DateField {...DATE} value="2025-06-12" />
        <DateField {...DATE} value="13/45" />
        <DateField {...DATE} value="2025-06-12" disabled />
      </Row>
    )),
    cell('date-more', 812, 70, (
      <Row>
        <DateField {...DATE} value="2025-06-12 14:30" withTime />
        <DateField {...DATE} value="" withTime />
      </Row>
    )),
    cell('date-field', 812, 130, (
      <Row>
        <DateField {...DATE} ariaLabel={undefined} label="Due" hint="The day the invoice falls due." required value="2025-06-12" />
        <DateField {...DATE} ariaLabel={undefined} label="Due" problem="Choose a date." value="" />
        <DatePicker {...PICK} ariaLabel={undefined} label="Due" hint="Any day this year." defaultValue="2025-06-12" />
      </Row>
    )),
    cell('date-one', 292, 70, <Row><DateField {...DATE} value="2025-06-12" /></Row>),
    open('date-open', 430, <DateField {...DATE} value="2025-06-12" />, { opens: '[data-slot=popover-trigger]' }),
    open('date-open-bounds', 430, <DateField {...DATE} value="" min="2025-06-05" max="2025-06-25" />, { opens: '[data-slot=popover-trigger]' }),
    ...SIZES.map((size) => cell(`time-${size}`, 1088, 70, (
      <Row>
        <TimeInput ariaLabel="At" locale="en-US" size={size} defaultValue="14:30" />
        <TimeInput ariaLabel="At" locale="en-US" size={size} />
        <TimeInput ariaLabel="At" locale="en-US" size={size} defaultValue="14:30" invalid />
        <TimeInput ariaLabel="At" locale="en-US" size={size} defaultValue="14:30" disabled />
      </Row>
    ))),
    cell('time-more', 812, 130, (
      <Row>
        <TimeInput ariaLabel="At" hourCycle={24} granularity="second" defaultValue="14:30:05" />
        <TimeInput ariaLabel="At" locale="en-US" granularity="hour" showIcon={false} defaultValue="09:00" />
        <TimeInput label="Starts" hint="In the shop's own time." locale="en-US" defaultValue="09:05" />
      </Row>
    )),
    cell('time-one', 292, 70, <Row><TimeInput ariaLabel="At" locale="en-US" defaultValue="14:30" /></Row>),
    cell('cal-single', 330, 380, <CalendarGrid locale="en-US" defaultValue="2025-06-12" />),
    cell('cal-today', 330, 380, <CalendarGrid locale="en-US" defaultValue="2025-06-18" />),
    cell('cal-range', 640, 380, <CalendarGrid locale="en-US" mode="range" months={2} defaultValue={['2025-06-11', '2025-06-20']} />),
    cell('cal-many', 330, 380, <CalendarGrid locale="en-US" mode="multiple" defaultValue={['2025-06-03', '2025-06-04', '2025-06-24']} />),
    cell('cal-bounds', 330, 380, (
      <Taken days={['10', '15', '22']}><CalendarGrid locale="en-US" min="2025-06-05" max="2025-06-25" /></Taken>
    )),
    cell('cal-select', 330, 380, <CalendarGrid locale="en-US" monthYearPicker defaultValue="2025-06-12" />),
    cell('cal-plain', 330, 380, <CalendarGrid locale="en-US" bordered={false} fixedWeeks={false} showOutsideDays={false} />),
    ...SIZES.map((size) => cell(`pick-${size}`, 1088, 70, (
      <Row>
        <DatePicker {...PICK} size={size} placeholder="Any day" />
        <DatePicker {...PICK} size={size} defaultValue="2025-06-12" />
        <DatePicker {...PICK} size={size} defaultValue="2025-06-12" invalid />
        <DatePicker {...PICK} size={size} defaultValue="2025-06-12" disabled />
      </Row>
    ))),
    cell('range', 1000, 70, (
      <Row w={310}>
        <DatePicker {...PICK} mode="range" />
        <DatePicker {...PICK} mode="range" defaultValue={['2025-06-12', '2025-06-20']} />
        <DatePicker {...PICK} mode="range" defaultValue={['2025-06-12', '2025-06-20']} disabled />
      </Row>
    )),
    cell('pick-one', 292, 70, <Row><DatePicker {...PICK} defaultValue="2025-06-12" /></Row>),
    open('pick-open', 440, <DatePicker {...PICK} defaultOpen defaultValue="2025-06-12" />),
    open('pick-open-presets', 440, <DatePicker {...PICK} defaultOpen presets defaultValue="2025-06-18" />),
    open('range-open', 440, <DatePicker {...PICK} mode="range" defaultOpen defaultValue={['2025-06-12', '2025-06-18']} />, { w: 310 }),
    cell('when', 1398, 70, (
      <Row w={450}>
        <DateTimePicker ariaLabel="Starts" locale="en-US" defaultValue="2025-06-12T14:30" />
        <Lined><DateTimePicker ariaLabel="Starts" locale="en-US" /></Lined>
        <DateTimePicker ariaLabel="Starts" locale="en-US" defaultValue="2025-06-12T14:30" disabled />
      </Row>
    )),
    ...(['sm', 'lg'] as const).map((size) => cell(`when-${size}`, 1398, 70, (
      <Row w={450}>
        <DateTimePicker ariaLabel="Starts" locale="en-US" size={size} defaultValue="2025-06-12T14:30" showTimezone />
        <Lined><DateTimePicker ariaLabel="Starts" locale="en-US" size={size} /></Lined>
        <DateTimePicker ariaLabel="Starts" locale="en-US" size={size} defaultValue="2025-06-12T14:30" disabled />
      </Row>
    ))),
    cell('when-zone', 976, 70, (
      <Row w={450}>
        <DateTimePicker ariaLabel="Starts" locale="en-US" defaultValue="2025-06-12T14:30" showTimezone />
        <DateTimePicker ariaLabel="Starts" locale="en-US" hourCycle={12} defaultValue="2025-06-12T14:30" invalid />
      </Row>
    )),
    cell('when-one', 382, 70, <Row w={350}><DateTimePicker ariaLabel="Starts" locale="en-US" defaultValue="2025-06-12T14:30" /></Row>),
    cell('colour', 1000, 390, (
      <Row w={296}>
        <Bars><ColorPicker defaultValue="#7c3aed" ariaLabel="Colour" swatches={SWATCHES} /></Bars>
        <ColorPicker defaultValue="#2563eb80" ariaLabel="Colour" swatches={['#2563eb', '#dc2626']} />
        <ColorPicker defaultValue="#ea580c" ariaLabel="Colour" showAlpha={false} showEyeDropper={false} swatches={['#ea580c', '#16a34a', '#7c3aed']} />
      </Row>
    )),
    cell('colour-one', 328, 390, <Row w={296}><Bars><ColorPicker defaultValue="#7c3aed" ariaLabel="Colour" swatches={SWATCHES} /></Bars></Row>),
    cell('note', 1088, 120, (
      <Row>
        <TriggerMenu {...WHO} />
        <TriggerMenu {...WHO} defaultValue="Ask Ana about the invoice." />
        <TriggerMenu {...WHO} defaultValue="Ask Ana" invalid />
        <TriggerMenu {...WHO} defaultValue="Ask Ana" disabled />
      </Row>
    )),
    cell('note-more', 812, 130, (
      <Row>
        <TriggerMenu trigger="/" items={PEOPLE} multiline={false} ariaLabel="Command" />
        <TriggerMenu {...WHO} ariaLabel={undefined} label="Note" hint="Everyone named is told." rows={2} />
      </Row>
    )),
    cell('note-one', 292, 120, <Row><TriggerMenu {...WHO} defaultValue="Ask Ana" /></Row>),
    open('note-open', 330, <TriggerMenu {...WHO} />, { into: 'textarea', types: '@' }),
    open('note-open-query', 330, <TriggerMenu {...WHO} />, { into: 'textarea', types: 'Ask @an' }),
    open('note-open-none', 330, <TriggerMenu {...WHO} />, { into: 'textarea', types: '@zz' }),
    ...SIZES.map((size) => cell(`tree-${size}`, 1088, 70, (
      <Row>
        <TreeSelect {...NODES} size={size} />
        <TreeSelect {...NODES} size={size} defaultValue="payables" />
        <TreeSelect {...NODES} size={size} defaultValue="payables" invalid />
        <TreeSelect {...NODES} size={size} defaultValue="payables" disabled />
      </Row>
    ))),
    cell('tree-more', 1760, 70, (
      <Row w={420}>
        <TreeSelect {...NODES} multiple defaultValue={['payables', 'hiring']} />
        <TreeSelect {...NODES} multiple defaultValue={['tax', 'hiring', 'office', 'dunning', 'credit']} />
        <TreeSelect {...NODES} multiple defaultValue={['payables', 'hiring']} disabled />
        <TreeSelect ariaLabel="Team" options={[{ value: 'a', label: 'Finance', icon: <Icon name="user" size={15} /> }]} defaultValue="a" clearable={false} />
      </Row>
    )),
    cell('tree-off', 720, 100, (
      <Row w={340}>
        <TreeSelect {...NODES} disabled />
        <TreeSelect {...NODES} multiple defaultValue={['tax', 'hiring', 'office', 'dunning', 'credit']} disabled />
      </Row>
    )),
    cell('tree-field', 536, 130, (
      <Row>
        <TreeSelect options={TREE} label="Team" hint="Where the work is done." defaultValue="office" />
        <TreeSelect options={TREE} label="Team" problem="Choose a team." />
      </Row>
    )),
    cell('tree-one', 292, 70, <Row><TreeSelect {...NODES} defaultValue="payables" /></Row>),
    open('tree-open', 420, <TreeSelect {...NODES} defaultValue="payables" />, { opens: '.nx-tree-select-trigger' }),
    open('tree-open-many', 420, (
      <TreeSelect {...NODES} multiple checkStrategy="cascade" defaultExpandedValues={['finance', 'receivables']} defaultValue={['dunning', 'office']} />
    ), { opens: '.nx-tree-select-trigger' }),
    open('tree-open-query', 420, <TreeSelect {...NODES} />, { opens: '.nx-tree-select-trigger', into: '.nx-popup-search-input', types: 'cre' }),
    open('tree-open-none', 420, <TreeSelect {...NODES} />, { opens: '.nx-tree-select-trigger', into: '.nx-popup-search-input', types: 'zzz' }),
  ],
  parts,
});
