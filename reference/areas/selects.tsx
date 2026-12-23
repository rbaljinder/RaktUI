import { Icon } from '@mistriwork/ui/Icon.js';
import { MultiSelect, Select, type SelectOption } from '@mistriwork/ui/Select.js';
import { Dropdown } from '@mistriwork/ui/Dropdown.js';
import { Typeahead } from '@mistriwork/ui/Typeahead.js';
import { Autocomplete, Combobox, Listbox, type ComboboxOption } from 'mistri/packages/ui/src/primitives/comboboxAndListbox.tsx';
import { EntityPicker, type EntityOption } from 'mistri/packages/ui/src/primitives/entityPicker.tsx';
import { Children, useEffect, useState, type ReactNode } from 'react';
import { area, cell, live, type Cell, type PartSpec } from '../lib/area.ts';

const none = () => {};
/* Specimens side by side, each in a column of its own, so a part is found by its place in the row. */
const Row = ({ w = 260, flex = false, children }: { w?: number; flex?: boolean; children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
    {Children.toArray(children).map((c, i) => <div key={i} style={{ width: w, flex: 'none', display: flex ? 'flex' : undefined }}>{c}</div>)}
  </div>
);
/* An open list alone in its window. `press` opens the one that has no prop for it, `lit` is the row under the pointer. */
function Open({ press, type, lit, w = 260, children }: { press?: string; type?: string; lit?: number; w?: number; children: ReactNode }) {
  useEffect(() => {
    if (type) {
      const input = document.querySelector('input')!;
      input.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, type);
      input.dispatchEvent(new InputEvent('input', { bubbles: true, data: type, inputType: 'insertText' }));
    }
    if (press) {
      const b = document.querySelector<HTMLElement>(press)!;
      for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const) {
        const Kind = type.startsWith('pointer') ? PointerEvent : MouseEvent;
        b.dispatchEvent(new Kind(type, { bubbles: true, cancelable: true, button: 0, detail: 1, pointerType: 'mouse' } as PointerEventInit));
      }
    }
    const timer = setTimeout(() => {
      const rows = [...document.querySelectorAll('[role=option], .nx-combobox-create, .nx-entity-create')].filter((row) => !(row as HTMLElement).hidden);
      rows.forEach((row, i) => { if (i === lit) row.setAttribute('data-highlighted', ''); else row.removeAttribute('data-highlighted'); if (row.matches('.picker-option')) row.classList.toggle('active', i === lit); });
      if (!press && !type) return;
      // The ring is a state of its own, so the box lets go of the focus here without hearing of it, or its list would shut.
      const deaf = (e: Event) => e.stopImmediatePropagation();
      for (const kind of ['blur', 'focusout']) window.addEventListener(kind, deaf, true);
      (document.activeElement as HTMLElement | null)?.blur();
      for (const kind of ['blur', 'focusout']) window.removeEventListener(kind, deaf, true);
    }, 160);
    return () => clearTimeout(timer);
  }, [press, type, lit]);
  return <div style={{ position: 'absolute', left: 20, top: 20, width: w }}>{children}</div>;
}
/* The window is wide: a narrow one gets the taller controls of a phone. */
const open = (id: string, h: number, node: ReactNode, more: { press?: string; type?: string; lit?: number; w?: number } = {}): Cell =>
  cell(id, 900, h, <Open {...more}>{node}</Open>, true);

/* mistri 1.0 draws the tick of a MultiSelect beside every option, chosen or not: its stylesheet hides `data-unchecked`,
   which UI SDK's select does not write. The tick is what tells the chosen ones, so here only they have it. */
const Ticks = ({ children }: { children: ReactNode }) => (
  <>
    <style>{'[data-slot=select-item-indicator]:not([data-selected]) { visibility: hidden }'}</style>
    {children}
  </>
);

/* The same of EntityPicker's line for an empty list: it is said under every list, full or not, because the picker hands
   UI SDK a function where the combobox hands it words, and only words are left out while there is something to choose. */
const Rest = ({ children }: { children: ReactNode }) => (
  <>
    <style>{'.nx-entity-empty:not([data-empty]) { font-size: 0; line-height: 0 }'}</style>
    {children}
  </>
);

const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const at = (cellId: string, n: number, rest: string) => `[data-cell=${cellId}] > div > div:nth-child(${n}) ${rest}`;
const one = (cellId: string, rest: string) => `[data-cell=${cellId}] ${rest}`;
const placeholder = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });

const CITIES: SelectOption[] = [
  { value: 'lisbon', label: 'Lisbon' },
  { value: 'porto', label: 'Porto' },
  { value: 'madrid', label: 'Madrid' },
  { value: 'oslo', label: 'Oslo', disabled: true },
  { value: 'berlin', label: 'Berlin' },
];
const PLANS: SelectOption[] = [
  { value: 'free', label: 'Free', detail: 'Three seats', icon: <Icon name="user" size={15} /> },
  { value: 'team', label: 'Team', detail: 'Twenty seats', badge: 'New', icon: <Icon name="users" size={15} /> },
  { value: 'late', label: 'Overdue', tone: 'critical', swatches: ['#b4232a', '#f0b429'] },
  { value: 'paid', label: 'Paid', tone: 'good', badge: '12' },
  { value: 'due', label: 'Due soon', tone: 'warning' },
  { value: 'sent', label: 'Sent', tone: 'info', disabled: true },
];
const REST = { options: CITIES, onValueChange: none, ariaLabel: 'City' };
const TRIGGER = '[data-slot=select-trigger]';

const PEOPLE: ComboboxOption<string>[] = [
  { value: 'ana', label: 'Ana Duarte', description: 'Finance', icon: <Icon name="user" size={15} />, group: 'Lisbon' },
  { value: 'bo', label: 'Bo Lindqvist', description: 'Operations', icon: <Icon name="user" size={15} />, group: 'Lisbon' },
  { value: 'cy', label: 'Cy Okafor', icon: <Icon name="user" size={15} />, group: 'Oslo', disabled: true },
  { value: 'di', label: 'Di Marsh', icon: <Icon name="user" size={15} />, group: 'Oslo' },
];
const TOWNS: ComboboxOption<string>[] = CITIES.map(({ value, label, disabled }) => ({ value, label: String(label), disabled }));
const COMBO = { options: TOWNS, ariaLabel: 'City', placeholder: 'Find a city' };

const RECORDS: EntityOption[] = [
  { id: 'a', code: 'CUS-104', label: 'Northwind Traders', subtitle: 'Lisbon, Portugal', badge: 'Active', badgeTone: 'good', group: 'Customers' },
  { id: 'b', code: 'CUS-118', label: 'Harbor Supply', subtitle: 'Oslo, Norway', badge: 'On hold', badgeTone: 'warning', group: 'Customers' },
  { id: 'c', label: 'Ana Duarte', subtitle: 'Finance', group: 'Contacts' },
  { id: 'd', code: 'VEN-007', label: 'North Mill', group: 'Vendors' },
] as EntityOption[];
const PICK = { entities: RECORDS, ariaLabel: 'Record' };
const FLAT = { entities: RECORDS.map(({ group: _group, ...rest }) => rest), ariaLabel: 'Record' };

function Finder({ start = '', items = ['Lisbon', 'Porto', 'Madrid'], opened = false }: { start?: string; items?: string[]; opened?: boolean }) {
  const [text, setText] = useState(start);
  /* mistri measures where the message of an empty list goes once, so it is made anew in each look. */
  const [look, setLook] = useState(0);
  useEffect(() => {
    if (items.length) return;
    const dressed = () => setLook((n) => n + 1);
    window.addEventListener('dressed', dressed);
    return () => window.removeEventListener('dressed', dressed);
  }, [items.length]);
  return (
    <Typeahead
      key={look}
      text={text}
      onText={setText}
      items={items}
      itemKey={(s) => s}
      itemLabel={(s) => s}
      itemClassName={(_s, lit) => `picker-option${lit ? ' active' : ''}`}
      renderItem={(s) => <bdi className="picker-label">{s}</bdi>}
      onPick={none}
      open={opened}
      onOpenChange={none}
      inputProps={{ ariaLabel: 'City', placeholder: 'Find a city', className: 'picker-input' }}
      popupClassName="picker-popup"
      listClassName="picker-list"
      empty="No city by that name"
      emptyClassName="picker-empty"
    />
  );
}

const ITEM = '[data-slot=select-item]';
/* A closed picker may keep its list in the page, hidden and unmeasured. */
const POP = '.nx-combobox-content:not([hidden])';
const ROW = `${POP} .nx-combobox-item`;
const parts: Record<string, string | PartSpec> = {
  // The closed select.
  TRIGGER_WRONG: live(`${at('select-md', 3, TRIGGER)}, ${at('select-one-wrong', 1, TRIGGER)}`),
  TRIGGER_OFF: at('select-md', 4, TRIGGER),
  TRIGGER_PILL: at('select-more', 1, TRIGGER),
  TRIGGER_OPEN: one('select-open', TRIGGER),
  TRIGGER_FRAMED: at('select-field', 1, TRIGGER),
  TRIGGER_CARET: { sel: at('select-md', 1, TRIGGER), pseudo: '::after' },
  TRIGGER_CARET_OFF: { sel: at('select-md', 4, TRIGGER), pseudo: '::after' },
  TRIGGER_CARET_OPEN: { sel: one('select-open', TRIGGER), pseudo: '::after' },
  VALUE_NONE: at('select-md', 1, '[data-slot=select-value]'),
  VALUE_ICON: at('select-more', 2, '[data-slot=option-icon]'),
  // Its list.
  SELECT_PANEL: '[data-slot=select-content]',
  SELECT_ITEM: `${ITEM}:not([data-selected], [data-highlighted], [data-disabled])`,
  SELECT_ITEM_LIT: `${ITEM}[data-highlighted]:not([data-selected])`,
  SELECT_ITEM_ON: `${ITEM}[data-selected]:not([data-highlighted])`,
  SELECT_ITEM_ON_LIT: `${ITEM}[data-selected][data-highlighted]`,
  SELECT_ITEM_OFF: `${ITEM}[data-disabled]`,
  SELECT_LABEL: `${ITEM}:not([data-disabled], [data-highlighted]) [data-slot=option-label]`,
  SELECT_LABEL_OFF: `${ITEM}[data-disabled] [data-slot=option-label]`,
  SELECT_LABEL_LIT: `${ITEM}[data-highlighted] [data-slot=option-label]`,
  SELECT_LABEL_ON: `${ITEM}[data-selected]:not([data-highlighted]) [data-slot=option-label]`,
  SELECT_ICON: `${ITEM} [data-slot=option-icon]`,
  SELECT_DETAIL: `${ITEM} [data-slot=option-detail]`,
  SELECT_BADGE: `${ITEM} [data-slot=option-badge]`,
  SELECT_SWATCHES: `${ITEM} [data-slot=swatches]`,
  SELECT_SWATCH: `${ITEM} [data-slot=swatches] > span`,
  SELECT_TICK: '[data-slot=select-item-indicator]:not([data-selected])',
  SELECT_TICK_ON: '[data-slot=select-item-indicator][data-selected]',
  SELECT_TICK_GLYPH: '[data-slot=select-item-indicator][data-selected] svg',
  SELECT_LINE: '[data-slot=select-separator]',
  SELECT_ACTION: `${ITEM}[data-kind=action]:not([data-highlighted])`,
  SELECT_ACTION_LIT: `${ITEM}[data-kind=action][data-highlighted]`,
  SELECT_CRITICAL: `${ITEM}[data-tone=critical] [data-slot=option-label]`,
  SELECT_GOOD: `${ITEM}[data-tone=good] [data-slot=option-label]`,
  SELECT_WARNING: `${ITEM}[data-tone=warning] [data-slot=option-label]`,
  SELECT_INFO: `${ITEM}[data-tone=info] [data-slot=option-label]`,
  // The list of a combobox, an autocomplete and an entity picker.
  PANEL: POP,
  AUTO_PANEL: '[data-slot=autocomplete-content]:not([hidden], [data-fit])',
  LIST: `${POP} .nx-popup-list`,
  ITEM: `${ROW}:not([data-selected], [data-highlighted], [data-disabled])`,
  ITEM_LIT: `${ROW}[data-highlighted]:not([data-selected], .nx-entity-option)`,
  ITEM_ON: `${ROW}[data-selected]:not([data-highlighted], .nx-entity-option)`,
  ITEM_ON_LIT: `${ROW}[data-selected][data-highlighted]:not(.nx-entity-option)`,
  ITEM_OFF: `${ROW}[data-disabled]`,
  ITEM_COPY: `${ROW} .nx-item-copy`,
  ITEM_LABEL: `${ROW} .nx-item-label`,
  ITEM_NOTE: `${ROW} .nx-item-description`,
  ITEM_ICON: `${ROW} .nx-item-icon`,
  ITEM_ICON_LIT: `${ROW}[data-highlighted] .nx-item-icon`,
  ITEM_MARK: `${ROW} .nx-item-label mark`,
  ITEM_TICK: `${ROW} .nx-item-indicator`,
  ITEM_TICK_GLYPH: `${ROW} .nx-item-indicator svg`,
  GROUP: `${POP} .nx-popup-group-label`,
  LINE: `${POP} .nx-popup-separator`,
  NONE: '.nx-popup-empty[data-empty]:not(:has(.nx-empty-inline))',
  REST: `${POP} .nx-popup-empty:not([data-empty])`,
  NONE_SPEC: '.nx-popup-empty .nx-empty-inline',
  CREATE: '.nx-combobox-create:not([data-highlighted])',
  CREATE_LIT: '.nx-combobox-create[data-highlighted]',
  // The boxes.
  VALUE_GLYPH: at('combo-more', 1, '.nx-input-icon'),
  CARET_GLYPH: at('combo-md', 1, '.nx-combobox-trigger svg'),
  CROSS_GLYPH: at('combo-md', 2, '.nx-input-clear svg'),
  CHIP_GLYPH: at('chips-md', 2, '.nx-combobox-chip-remove svg'),
  // The list that stands in the page.
  LISTBOX: at('listbox', 1, '.nx-listbox'),
  LISTBOX_OFF: at('listbox', 4, '.nx-listbox'),
  LISTBOX_EMPTY: at('listbox-more', 1, '.nx-listbox'),
  LISTBOX_ACROSS: at('listbox-more', 3, '.nx-listbox'),
  LISTBOX_ITEM: live(at('listbox-one', 1, '.nx-listbox-item')),
  LISTBOX_ITEM_ON: live(at('listbox', 1, '.nx-listbox-item[data-selected]')),
  LISTBOX_ITEM_OFF: at('listbox', 1, '.nx-listbox-item[data-disabled]'),
  // Records.
  RECORD: '.nx-entity-option:not([data-selected], [data-highlighted])',
  RECORD_LIT: '.nx-entity-option[data-highlighted]',
  RECORD_ON: '.nx-entity-option[data-selected]',
  RECORD_COPY: '.nx-entity-copy',
  RECORD_LINE: '.nx-entity-primary-line',
  RECORD_CODE: '.nx-entity-code',
  RECORD_LABEL: '.nx-entity-label',
  RECORD_NOTE: '.nx-entity-subtitle',
  RECORD_BADGE: '.nx-entity-option [data-slot=badge]',
  RECORD_MARK: '.nx-entity-label mark',
  RECORD_NOTE_MARK: '.nx-entity-subtitle mark',
  RECORD_CREATE: '.nx-entity-create',
  RECORD_NONE: '.nx-entity-empty[data-empty]:not([data-loading])',
  RECORD_REST: '.nx-entity-empty:not([data-empty])',
  RECORD_WAIT: '.nx-entity-empty[data-loading]',
  RECORD_BUSY: '.nx-entity-loading-row',
  RECORD_SPINNER: '.nx-entity-loading-row .nx-spinner',
  LEAD_AVATAR: at('entity-md', 2, '.nx-entity-leading-avatar'),
  LEAD_GLYPH: at('entity-md', 1, '.nx-input-icon'),
  BOX_SPINNER: at('entity-more', 3, '.nx-entity-inline-spinner'),
  RECORD_CHIP: at('entities-md', 3, '.nx-entity-chip'),
  RECORD_CHIP_CODE: at('entities-md', 3, '.nx-entity-chip-code'),
  RECORD_CHIP_LABEL: at('entities-md', 3, '.nx-combobox-chip-label'),
  RECORD_CHIP_AVATAR: at('entities-md', 3, '.nx-entity-chip-avatar'),
  // The bare box with a list under it.
  FINDER: live(one('type', 'input')),
  FINDER_GHOST: placeholder(at('type', 1, 'input')),
  FINDER_PANEL: '.picker-popup',
  FINDER_LIST: '.picker-list',
  FINDER_ITEM: '.picker-option:not(.active)',
  FINDER_ITEM_LIT: '.picker-option.active',
  FINDER_LABEL: '.picker-label',
  FINDER_NONE: '.picker-empty',
};
/* The same in four sizes: consecutive ids. */
const sized = (name: string, make: (size: string) => string | PartSpec) => {
  for (const s of SIZES) parts[`${name}_${s.toUpperCase()}`] = make(s);
};
/* Also names the same control in the cell drawn alone, where its states are compared; measured in the first. */
const alone = (s: string, first: string, cellId: string, rest: string) => (s === 'md' ? `${first}, ${at(cellId, 1, rest)}` : first);
sized('TRIGGER', (s) => live(alone(s, at(`select-${s}`, 2, TRIGGER), 'select-one', TRIGGER)));
sized('VALUE', (s) => at(`select-${s}`, 2, '[data-slot=select-value]'));
for (const [name, cellOf, box, input] of [
  ['COMBO', 'combo', '.nx-input-group', '.nx-combobox-input'],
  ['CHIPS', 'chips', '.nx-combobox-chips', '.nx-combobox-chips-input'],
  ['AUTO', 'auto', '.nx-input-group', '.nx-autocomplete-input'],
  ['ENTITY', 'entity', '.nx-input-group', '.nx-combobox-input'],
] as const) {
  const boxes = (n: number) => (s: string) => live(alone(s, at(`${cellOf}-${s}`, n, box), `${cellOf}-one`, box), { within: true });
  sized(name, boxes(1));
  sized(`${name}_OFF`, (s) => at(`${cellOf}-${s}`, 4, box));
  sized(`${name}_INPUT`, (s) => at(`${cellOf}-${s}`, 2, input));
  sized(`${name}_INPUT_OFF`, (s) => at(`${cellOf}-${s}`, 4, input));
  sized(`${name}_GHOST`, (s) => placeholder(at(`${cellOf}-${s}`, 1, input)));
  sized(`${name}_GHOST_OFF`, (s) => placeholder(at(`${cellOf}-${s}`, 4, input)));
}
for (const [name, cellOf] of [['COMBO', 'combo'], ['CHIPS', 'chips']] as const) {
  sized(`${name}_CROSS`, (s) => live(alone(s, at(`${cellOf}-${s}`, 2, '.nx-input-clear'), `${cellOf}-one`, '.nx-input-clear')));
  sized(`${name}_CARET`, (s) => live(alone(s, at(`${cellOf}-${s}`, 1, '.nx-combobox-trigger'), `${cellOf}-one`, '.nx-combobox-trigger')));
  sized(`${name}_CARET_OFF`, (s) => at(`${cellOf}-${s}`, 4, '.nx-combobox-trigger'));
}
sized('AUTO_CROSS', (s) => live(alone(s, at(`auto-${s}`, 2, '.nx-input-clear'), 'auto-one', '.nx-input-clear')));
sized('AUTO_GLYPH', (s) => at(`auto-${s}`, 1, '.nx-input-icon'));
sized('COMBO_WRONG', (s) => live(alone(s, at(`combo-${s}`, 3, '.nx-input-group'), 'combo-one-wrong', '.nx-input-group'), { within: true }));
sized('CHIP', (s) => at(`chips-${s}`, 2, '.nx-combobox-chip'));
sized('CHIP_OFF', (s) => at(`chips-${s}`, 4, '.nx-combobox-chip'));
sized('CHIP_CROSS', (s) => live(alone(s, at(`chips-${s}`, 2, '.nx-combobox-chip-remove'), 'chips-one', '.nx-combobox-chip-remove')));
sized('CHIPS_TOOLS', (s) => at(`chips-${s}`, 2, '.nx-combobox-actions'));
Object.assign(parts, {
  CHIPS_WRONG: live(at('chips-more', 1, '.nx-combobox-chips'), { within: true }),
  CHIPS_READ: live(at('chips-more', 2, '.nx-combobox-chips'), { within: true }),
  COMBO_READ: live(at('combo-more', 2, '.nx-input-group'), { within: true }),
  COMBO_INPUT_READ: at('combo-more', 2, '.nx-combobox-input'),
  COMBO_FRAMED: live(at('combo-more', 3, '.nx-input-group'), { within: true }),
  COMBO_INPUT_FRAMED: at('combo-more', 3, '.nx-combobox-input'),
  COMBO_GHOST_FRAMED: placeholder(at('combo-more', 4, '.nx-combobox-input')),
  CHIPS_FRAMED: live(at('chips-field', 1, '.nx-combobox-chips'), { within: true }),
  CHIPS_INPUT_FRAMED: at('chips-field', 1, '.nx-combobox-chips-input'),
  CHIPS_GHOST_FRAMED: placeholder(at('chips-field', 2, '.nx-combobox-chips-input')),
  AUTO_READ: live(at('auto-more', 3, '.nx-input-group'), { within: true }),
});

export default area({
  name: 'selects',
  cells: [
    ...SIZES.map((size) => cell(`select-${size}`, 1088, 70, (
      <Row flex>
        <Select {...REST} size={size} placeholder="Choose a city" />
        <Select {...REST} size={size} value="porto" />
        <Select {...REST} size={size} value="porto" problem="Wrong" />
        <Select {...REST} size={size} value="porto" disabled />
      </Row>
    ))),
    cell('select-more', 1088, 70, (
      <Row>
        <Select {...REST} value="porto" shape="pill" />
        <Select {...REST} options={PLANS} value="team" />
        <Select {...REST} options={PLANS} value="late" />
        <MultiSelect {...REST} value={['lisbon', 'madrid', 'berlin']} />
      </Row>
    )),
    cell('select-field', 1088, 130, (
      <Row>
        <Select {...REST} ariaLabel={undefined} label="City" hint="Where invoices are sent from." required value="porto" />
        <Select {...REST} ariaLabel={undefined} label="City" problem="Choose a city." placeholder="Choose" />
        <MultiSelect {...REST} ariaLabel={undefined} label="Cities" optional value={['lisbon', 'porto']} />
        <Dropdown items={CITIES as never} value="" ariaLabel="City" />
      </Row>
    )),
    cell('select-one', 292, 70, <Row><Select {...REST} value="porto" /></Row>),
    cell('select-one-wrong', 292, 70, <Row><Select {...REST} value="porto" problem="Wrong" /></Row>),
    open('select-open', 320, <Select {...REST} value="porto" />, { press: TRIGGER, lit: 2 }),
    open('select-open-rest', 320, <Select {...REST} options={PLANS} value="team" />, { press: TRIGGER }),
    open('select-open-chosen', 320, <Select {...REST} options={PLANS} value="late" />, { press: TRIGGER, lit: 1 }),
    open('select-open-actions', 340, (
      <Dropdown items={CITIES as never} value="lisbon" ariaLabel="City" actions={[{ label: 'Add a city', onSelect: none }, { label: 'Edit the list', onSelect: none }]} />
    ), { press: TRIGGER, lit: 5 }),
    open('multi-open', 320, <Ticks><MultiSelect {...REST} value={['lisbon', 'madrid']} /></Ticks>, { press: TRIGGER, lit: 1 }),
    open('multi-open-rich', 320, <Ticks><MultiSelect {...REST} options={PLANS} value={['team', 'late']} /></Ticks>, { press: TRIGGER, lit: 1 }),

    ...SIZES.map((size) => cell(`combo-${size}`, 1088, 70, (
      <Row>
        <Combobox {...COMBO} size={size} />
        <Combobox {...COMBO} size={size} defaultValue="porto" />
        <Combobox {...COMBO} size={size} defaultValue="porto" invalid />
        <Combobox {...COMBO} size={size} defaultValue="porto" disabled />
      </Row>
    ))),
    cell('combo-more', 1088, 130, (
      <Row>
        <Combobox {...COMBO} options={PEOPLE} defaultValue="ana" />
        <Combobox {...COMBO} defaultValue="porto" readOnly />
        <Combobox {...COMBO} ariaLabel={undefined} defaultValue="porto" clearable={false} label="City" hint="Where invoices are sent from." />
        <Combobox {...COMBO} ariaLabel={undefined} label="City" error="Choose a city." />
      </Row>
    )),
    cell('combo-one', 292, 70, <Row><Combobox {...COMBO} defaultValue="porto" /></Row>),
    cell('combo-one-wrong', 292, 70, <Row><Combobox {...COMBO} defaultValue="porto" invalid /></Row>),
    ...SIZES.map((size) => cell(`chips-${size}`, 1088, 130, (
      <Row>
        <Combobox {...COMBO} multiple size={size} />
        <Combobox {...COMBO} multiple size={size} defaultValue={['lisbon']} />
        <Combobox {...COMBO} multiple size={size} defaultValue={['lisbon', 'porto', 'madrid', 'berlin']} />
        <Combobox {...COMBO} multiple size={size} defaultValue={['lisbon', 'porto']} disabled />
      </Row>
    ))),
    cell('chips-field', 1088, 130, (
      <Row>
        <Combobox {...COMBO} ariaLabel={undefined} label="Cities" hint="Any number of them." multiple defaultValue={['lisbon']} />
        <Combobox {...COMBO} ariaLabel={undefined} label="Cities" error="Choose a city." multiple />
        <EntityPicker {...PICK} ariaLabel={undefined} label="Records" multiple defaultValue={['c']} />
      </Row>
    )),
    cell('chips-more', 1088, 130, (
      <Row>
        <Combobox {...COMBO} multiple defaultValue={['lisbon', 'porto']} invalid />
        <Combobox {...COMBO} multiple defaultValue={['lisbon', 'porto']} readOnly />
        <Combobox {...COMBO} multiple defaultValue={['lisbon']} clearable={false} />
      </Row>
    )),
    cell('chips-one', 292, 70, <Row><Combobox {...COMBO} multiple defaultValue={['lisbon']} /></Row>),
    open('combo-open', 320, <Combobox {...COMBO} defaultValue="porto" defaultOpen />, { lit: 2 }),
    open('combo-open-groups', 420, <Combobox {...COMBO} options={PEOPLE} defaultValue="ana" defaultOpen />, { lit: 1 }),
    open('combo-open-chosen', 420, <Combobox {...COMBO} options={PEOPLE} defaultValue="ana" defaultOpen />, { lit: 0 }),
    open('combo-open-create', 200, <Combobox {...COMBO} creatable />, { type: 'Turin', lit: 0 }),
    open('combo-open-create-rest', 200, <Combobox {...COMBO} creatable />, { type: 'Turin' }),
    open('combo-open-empty', 200, <Combobox {...COMBO} />, { type: 'Turin' }),
    open('combo-open-query', 200, <Combobox {...COMBO} />, { type: 'o', lit: 1 }),
    open('combo-open-query-groups', 260, <Combobox {...COMBO} options={PEOPLE} />, { type: 'an' }),
    open('combo-open-spec', 260, (
      <Combobox {...COMBO} options={[]} defaultOpen empty={{ title: 'No cities yet', body: 'Add the first one in settings.' }} />
    )),
    open('chips-open', 320, <Combobox {...COMBO} multiple defaultValue={['lisbon', 'madrid']} defaultOpen />, { lit: 1 }),

    ...SIZES.map((size) => cell(`auto-${size}`, 1088, 70, (
      <Row>
        <Autocomplete ariaLabel="City" suggestions={['Lisbon', 'Porto']} size={size} />
        <Autocomplete ariaLabel="City" suggestions={['Lisbon', 'Porto']} size={size} defaultValue="Porto" />
        <Autocomplete ariaLabel="City" suggestions={['Lisbon', 'Porto']} size={size} defaultValue="Porto" invalid />
        <Autocomplete ariaLabel="City" suggestions={['Lisbon', 'Porto']} size={size} defaultValue="Porto" disabled />
      </Row>
    ))),
    cell('auto-more', 1088, 130, (
      <Row>
        <Autocomplete label="City" hint="Any city will do." suggestions={[]} leadingIcon={false} />
        <Autocomplete label="City" error="Name a city." suggestions={[]} defaultValue="Porto" clearable={false} />
        <Autocomplete ariaLabel="City" suggestions={[]} leadingIcon={<Icon name="map-pin" size={15} />} defaultValue="Porto" readOnly />
      </Row>
    )),
    cell('auto-one', 292, 70, <Row><Autocomplete ariaLabel="City" suggestions={['Lisbon']} defaultValue="Porto" /></Row>),
    open('auto-open', 320, (
      <Autocomplete
        ariaLabel="City"
        defaultOpen
        suggestions={['Lisbon', { value: 'Porto', description: 'On the Douro', icon: <Icon name="map-pin" size={15} /> }, 'Madrid', { value: 'Oslo', disabled: true }]}
      />
    ), { lit: 1 }),

    cell('listbox', 1088, 330, (
      <Row>
        <Listbox ariaLabel="City" options={TOWNS} defaultValue="porto" />
        <Listbox ariaLabel="City" options={PEOPLE} defaultValue="ana" />
        <Listbox ariaLabel="City" options={TOWNS} multiple defaultValue={['lisbon', 'berlin']} />
        <Listbox ariaLabel="City" options={TOWNS} defaultValue="porto" disabled />
      </Row>
    )),
    cell('listbox-more', 1088, 200, (
      <Row w={350}>
        <Listbox ariaLabel="City" options={[]} />
        <Listbox label="City" hint="Pick one." options={TOWNS.slice(0, 2)} />
        <Listbox ariaLabel="City" options={TOWNS.slice(0, 3)} orientation="horizontal" defaultValue="lisbon" />
      </Row>
    )),
    cell('listbox-one', 292, 120, <Row><Listbox ariaLabel="City" options={TOWNS.slice(0, 1)} /></Row>),

    ...SIZES.map((size) => cell(`entity-${size}`, 1328, 70, (
      <Row w={320}>
        <EntityPicker {...PICK} size={size} />
        <EntityPicker {...PICK} size={size} defaultValue="a" />
        <EntityPicker {...PICK} size={size} defaultValue="a" invalid />
        <EntityPicker {...PICK} size={size} defaultValue="a" disabled />
      </Row>
    ))),
    ...SIZES.map((size) => cell(`entities-${size}`, 1328, 130, (
      <Row w={320}>
        <EntityPicker {...PICK} multiple size={size} />
        <EntityPicker {...PICK} multiple size={size} defaultValue={['c']} />
        <EntityPicker {...PICK} multiple size={size} defaultValue={['a', 'b', 'c']} />
        <EntityPicker {...PICK} multiple size={size} defaultValue={['a']} disabled />
      </Row>
    ))),
    cell('entity-more', 1328, 130, (
      <Row w={320}>
        <EntityPicker {...PICK} ariaLabel={undefined} label="Customer" hint="Who is billed." defaultValue="c" />
        <EntityPicker {...PICK} ariaLabel={undefined} label="Customer" error="Choose a customer." />
        <EntityPicker ariaLabel="Record" loadEntities={() => new Promise(none)} loadOnMount />
        <EntityPicker {...PICK} defaultValue="a" readOnly />
      </Row>
    )),
    cell('entity-one', 292, 70, <Row><EntityPicker {...PICK} defaultValue="c" /></Row>),
    open('entity-open', 460, <Rest><EntityPicker {...PICK} defaultValue="a" /></Rest>, { press: '.nx-combobox-trigger', lit: 1, w: 380 }),
    open('entity-open-query', 320, <Rest><EntityPicker {...PICK} /></Rest>, { type: 'nor', lit: 1, w: 380 }),
    open('entities-open', 320, <Rest><EntityPicker {...FLAT} multiple defaultValue={['a']} /></Rest>, { press: '.nx-combobox-trigger', lit: 1, w: 380 }),
    open('entity-open-create', 220, <EntityPicker {...FLAT} onCreateNew={none} />, { type: 'Fern', lit: 0, w: 380 }),
    open('entity-open-empty', 220, <EntityPicker {...FLAT} />, { type: 'Fern', w: 380 }),
    open('entity-open-loading', 220, <EntityPicker ariaLabel="Record" loadEntities={() => new Promise(none)} />, { type: 'Fern', w: 380 }),

    cell('type', 1088, 70, <Row><Finder /><Finder start="Lis" /></Row>),
    open('type-open', 260, <Finder start="Lis" opened />, { lit: 1 }),
    open('type-empty', 200, <Finder start="Turin" items={[]} opened />),
  ],
  parts,
});
