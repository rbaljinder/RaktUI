import { useEffect, useRef } from 'react';
import { DropGroup, DropItem, DropMenu, DropSeparator } from '@mistriwork/ui/DropMenu.js';
import { Button } from '@mistriwork/ui/Button.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { CommandBox, CommandPalette, ContextMenu, DropdownMenu, Menubar, type CommandBoxProps, type CommandGroupEntry, type MenuEntry } from 'mistri/packages/ui/src/primitives/menus.tsx';
import { PreferencesPanel, ShortcutKey, ShortcutsModal, type ShortcutSection } from 'mistri/packages/ui/src/primitives/shortcutsAndPreferences.tsx';
import { area, before, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

const none = () => {};

/* A menu gives its first item the focus, and a browser rings a field nobody has clicked. The specimen is the menu as it
   stands before that, unless `then` drives it further. */
function Still({ children, then }: { children: Cell['node']; then?: () => void }) {
  const once = useRef(then);
  useEffect(() => {
    const timers = [setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 40), setTimeout(() => once.current?.(), 80)];
    return () => timers.forEach(clearTimeout);
  }, []);
  return <>{children}</>;
}
/* The pointer and the arrow keys light an entry the same way: they give it the focus. */
const light = (sel: string) => () => document.querySelector<HTMLElement>(sel)?.focus();
const ask = (words: string) => () => {
  const field = document.querySelector<HTMLInputElement>('.nx-shortcuts-search-input');
  if (!field) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(field, words);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  // Typing by script leaves a keyboard's ring on whatever has the focus.
  setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 40);
};
const solo = (id: string, w: number, h: number, node: Cell['node'], then?: () => void): Cell => cell(id, w, h, <Still then={then}>{node}</Still>, true);
const at = (left: number, top: number, node: Cell['node']) => <div style={{ position: 'absolute', left, top }}>{node}</div>;

const ITEMS: MenuEntry[] = [
  { label: 'Open record', icon: <Icon name="eye" />, shortcut: 'Enter' },
  { label: 'Duplicate', icon: <Icon name="copy" />, shortcut: 'mod+D' },
  { label: 'Move to archive', icon: <Icon name="archive" />, disabled: true },
  { type: 'separator' },
  { label: 'Share', icon: <Icon name="link" />, submenu: [{ label: 'Copy link' }, { label: 'Email a copy' }, { type: 'separator' }, { label: 'Publish to web' }] },
  { type: 'separator' },
  { label: 'Delete', icon: <Icon name="trash" />, danger: true, shortcut: 'Delete' },
];
const VIEW: MenuEntry[] = [
  {
    type: 'group',
    label: 'Columns',
    items: [
      { type: 'checkbox', value: 'owner', label: 'Owner', checked: true },
      { type: 'checkbox', value: 'due', label: 'Due date', checked: false },
      { type: 'checkbox', value: 'notes', label: 'Notes', checked: true, disabled: true },
    ],
  },
  { type: 'separator' },
  { type: 'radio-group', name: 'density', label: 'Density', value: 'cosy', items: [{ value: 'compact', label: 'Compact' }, { value: 'cosy', label: 'Cosy' }, { value: 'roomy', label: 'Roomy', disabled: true }] },
];
const FILE: MenuEntry[] = [{ label: 'New window', shortcut: 'mod+N' }, { label: 'Import' }, { type: 'separator' }, { label: 'Print', shortcut: 'mod+P' }];
const BAR = [{ label: 'File', items: FILE }, { label: 'Edit', items: ITEMS }, { label: 'View', items: VIEW }, { label: 'Help', items: FILE, disabled: true }];

const GROUPS: CommandGroupEntry[] = [
  {
    heading: 'Go to',
    items: [
      { id: 'inbox', label: 'Inbox', icon: <Icon name="tray" />, shortcut: 'mod+I' },
      { id: 'invoices', label: 'Invoices', icon: <Icon name="receipt" />, badge: '12' },
      { id: 'reports', label: 'Reports', icon: <Icon name="chart-bar" />, disabled: true },
    ],
  },
  { heading: 'Actions', items: [{ id: 'new', label: 'New record', shortcut: 'mod+N' }, { id: 'invite', label: 'Invite people' }] },
];
const Box = (props: Partial<CommandBoxProps>) => <CommandBox ariaLabel="Commands" groups={GROUPS} style={{ width: 420 }} {...props} />;

const SECTIONS: ShortcutSection[] = [
  { title: 'General', shortcuts: [{ keys: 'mod+k', description: 'Open command palette' }, { keys: '?', description: 'Show keyboard shortcuts' }, { keys: 'mod+z', description: 'Undo', scope: 'Editor' }] },
  { title: 'Rows', description: 'While a row is selected.', shortcuts: [{ keys: 'Enter', description: 'Open row' }, { keys: 'shift+mod+d', description: 'Duplicate row' }, { keys: 'g then i', description: 'Go to inbox' }] },
] as ShortcutSection[];

const Row = ({ children }: { children: Cell['node'] }) => <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>{children}</div>;
const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const VARIANTS = ['elevated', 'subtle', 'plain'] as const;

const ghost = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });
const DROP = '[data-slot=drop-menu] [data-slot=menu-trigger]';
const PLAIN = '[data-slot=menu-content]:not(.nx-menu-content)';
const ENTRY = '.nx-menu-item:not(.nx-menu-checkable-item):not(.nx-menu-sub-trigger):not([data-danger])';
const OPTION = '.nx-command-item';
const UNLIT = `${OPTION}:not([data-highlighted]):not([data-disabled])`;
const KEYS = '.nx-shortcuts-modal';
const sets = SIZES.flatMap((size) => [size.toUpperCase()].map((name) => [name, size] as const));

const parts: Record<string, string | PartSpec> = {
  DROP: live(`${DROP}[data-closed]:not([disabled])`),
  DROP_HELD: `${DROP}[disabled]`,
  DROP_OPEN: `${DROP}[data-open]`,
  DROP_PANEL: PLAIN,
  DROP_LABEL: `${PLAIN} [data-slot=menu-group-label]`,
  DROP_LINE: `${PLAIN} [data-slot=menu-separator]`,
  DROP_ITEM: `${PLAIN} [data-slot=menu-item]:not([data-disabled]):not([data-highlighted])`,
  DROP_ITEM_LIT: `${PLAIN} [data-slot=menu-item]:focus`,
  DROP_ITEM_HELD: `${PLAIN} [data-slot=menu-item][data-disabled]`,

  BAR: '.nx-menubar',
  BAR_ITEM: live('.nx-menubar-trigger[data-closed]:not([data-disabled])'),
  BAR_HELD: '.nx-menubar-trigger[data-disabled]',
  BAR_OPEN: '.nx-menubar-trigger[data-open]',

  CONTEXT: '.nx-context-trigger > div',
  PANEL: '.nx-menu-content[aria-label=View]',
  LABEL: '.nx-menu-group-label',
  LINE: '.nx-menu-content [data-slot=menu-separator]',
  ITEM: `${ENTRY}:not([data-disabled]):not([data-highlighted])`,
  ITEM_LIT: `${ENTRY}:focus`,
  ITEM_HELD: `${ENTRY}[data-disabled]`,
  DANGER: '.nx-menu-item[data-danger]:not([data-highlighted])',
  DANGER_LIT: '.nx-menu-item[data-danger]:focus',
  CHECK: '[data-slot=menu-checkbox-item]:not([data-disabled]):not([data-highlighted])',
  CHECK_LIT: '[data-slot=menu-checkbox-item]:focus',
  CHECK_HELD: '[data-slot=menu-checkbox-item][data-disabled]',
  RADIO: '[data-slot=menu-radio-item]:not([data-disabled]):not([data-highlighted])',
  RADIO_LIT: '[data-slot=menu-radio-item]:focus',
  RADIO_HELD: '[data-slot=menu-radio-item][data-disabled]',
  SUB: '.nx-menu-sub-trigger[data-closed]:not([data-highlighted])',
  SUB_LIT: '.nx-menu-sub-trigger[data-closed]:focus',
  SUB_OPEN: '.nx-menu-sub-trigger[data-open]',
  ICON: `${ENTRY}:not([data-disabled]):not([data-highlighted]) .nx-menu-item-icon`,
  ICON_LIT: `${ENTRY}:focus .nx-menu-item-icon`,
  ICON_OPEN: '.nx-menu-sub-trigger[data-open] .nx-menu-item-icon',
  ICON_HELD: `${ENTRY}[data-disabled] .nx-menu-item-icon`,
  WORDS: '.nx-menu-item-label',
  KEYS: `${ENTRY}:not([data-disabled]):not([data-highlighted]) [data-slot=menu-shortcut]`,
  KEYS_LIT: `${ENTRY}:focus [data-slot=menu-shortcut]`,
  CARET: '.nx-menu-sub-trigger[data-closed] .nx-menu-caret',
  CARET_OPEN: '.nx-menu-sub-trigger[data-open] .nx-menu-caret',
  MARK_SLOT: '.nx-menu-indicator-slot',
  MARK: '[data-slot=menu-checkbox-item]:not([data-disabled]) .nx-menu-item-indicator svg',
  MARK_LIT: '[data-slot=menu-checkbox-item]:focus .nx-menu-item-indicator svg',
  MARK_HELD: '[data-slot=menu-checkbox-item][data-disabled] .nx-menu-item-indicator svg',
  DOT: '.nx-menu-radio-dot',
  DOT_CHECK: before('[data-slot=menu-radio-item] .nx-menu-item-indicator'),

  BOX: '.nx-command-box:not(.nx-command-palette-box)',
  HEAD: '.nx-command-header',
  SEARCH: '.nx-command-search-icon',
  INPUT: '.nx-command-input',
  GHOST: ghost('.nx-command-input'),
  LIST: '.nx-command-list',
  GROUP: '.nx-command-group-label',
  OPTION: UNLIT,
  OPTION_LIT: `${OPTION}[data-highlighted]`,
  OPTION_HELD: `${OPTION}[data-disabled]`,
  OPTION_ICON: `${UNLIT} .nx-command-item-icon`,
  OPTION_ICON_LIT: `${OPTION}[data-highlighted] .nx-command-item-icon`,
  OPTION_ICON_HELD: `${OPTION}[data-disabled] .nx-command-item-icon`,
  OPTION_GLYPH: `${OPTION} .nx-command-item-icon svg`,
  OPTION_WORDS: `${OPTION} .nx-command-item-text`,
  OPTION_KEYS: `${UNLIT} .nx-command-shortcut`,
  OPTION_KEYS_LIT: `${OPTION}[data-highlighted] .nx-command-shortcut`,
  BADGE: `${UNLIT} .nx-command-badge`,
  BADGE_LIT: `${OPTION}[data-highlighted] .nx-command-badge`,
  HIT: `${UNLIT}:not([hidden]) mark`,
  HIT_LIT: `${OPTION}[data-highlighted] mark`,
  NOTHING: '.nx-command-empty[data-empty]',
  FOOT: '.nx-command-footer',
  PALETTE: '.nx-command-palette-dialog',
  PALETTE_GROUP: '.nx-command-palette-box [data-slot=command-group-label]',
  PALETTE_NOTHING: '.nx-command-palette-box [data-slot=command-empty]',
  PALETTE_HEAD: '.nx-command-palette-box .nx-command-header',
  PALETTE_FOOT: '.nx-command-palette-box .nx-command-footer',
  HINTS: '.nx-command-hints',
  HINT: '.nx-command-hint',
  HINT_KEY: '.nx-command-hint .nx-kbd',
  HINT_WORD: '.nx-command-hint > span',

  CHORD: '.nx-shortcut-chord',
  ...Object.fromEntries(VARIANTS.flatMap((v) => sets.map(([name, size]) => [`CAP_${v.toUpperCase()}_${name}`, `[data-cell=keys-${v}] [data-size=${size}] .nx-shortcut-cap`]))),
  THEN: '.nx-shortcut-chord-sep',

  SHEET: KEYS,
  SHEET_HEAD: `${KEYS} .nx-dialog-header`,
  SHEET_COPY: `${KEYS} .nx-dialog-header-copy`,
  SHEET_HEADING: `${KEYS} .nx-shortcuts-modal-heading`,
  SHEET_ICON: '.nx-shortcuts-modal-icon',
  SHEET_TITLE: `${KEYS} .nx-dialog-title`,
  SHEET_NOTE: prose(`${KEYS} .nx-dialog-description`),
  SHEET_BODY: '.nx-shortcuts-modal-body',
  FILTER: '.nx-shortcuts-search',
  FILTER_ICON: '.nx-shortcuts-search-icon',
  FILTER_INPUT: '.nx-shortcuts-search-input',
  FILTER_GHOST: ghost('.nx-shortcuts-search-input'),
  FILTER_CLEAR: live('.nx-shortcuts-search-clear'),
  FILTER_CROSS: '.nx-shortcuts-search-clear svg',
  GRID: '.nx-shortcuts-grid',
  SECTION: '.nx-shortcuts-section',
  SECTION_TITLE: '.nx-shortcuts-section-title',
  SECTION_NOTE: prose('.nx-shortcuts-section-desc'),
  ROWS: '.nx-shortcuts-list',
  ROW: '.nx-shortcuts-row',
  ROW_COPY: '.nx-shortcuts-row-copy',
  ROW_WORDS: '.nx-shortcuts-row-label',
  ROW_HIT: '.nx-shortcuts-row-label mark',
  SCOPE: '.nx-shortcuts-scope-badge',
  UNFOUND: '.nx-shortcuts-empty',
  UNFOUND_WORD: '.nx-shortcuts-empty strong',
  SHEET_FOOT: `${KEYS} .nx-dialog-footer`,
  TIP: '.nx-shortcuts-modal-tip',

  PREFS: '.nx-preferences-card',
  PREFS_HEAD: '.nx-preferences-header',
  PREFS_TITLE_ROW: '.nx-preferences-title-row',
  PREFS_ICON: '.nx-preferences-icon',
  PREFS_TITLE: '.nx-preferences-title',
  PREFS_NOTE: prose('.nx-preferences-description'),
  /* The three rows stand a little differently: an icon in the label, plain words, keys in the label. */
  ...Object.fromEntries(['MOTION', 'PLAIN', 'HINTS', 'LAST'].flatMap((name, i) => [
    [`PREFS_ITEM_${name}`, `.nx-preferences-item:nth-child(${i + 1})`],
    [`PREFS_ROW_${name}`, `.nx-preferences-item:nth-child(${i + 1}) [data-slot=switch-row]`],
    [`PREFS_LABEL_${name}`, `.nx-preferences-item:nth-child(${i + 1}) label`],
  ])),
  PREFS_COPY: '.nx-preferences-item [data-slot=switch-copy]',
  PREFS_NAME: '.nx-preferences-item-label',
  PREFS_BOLT: '.nx-preferences-item-label svg',
  PREFS_WORDS: prose('.nx-preferences-item [data-slot=switch-description]'),
};

export default area({
  name: 'menus',
  cells: [
    cell('triggers', 700, 48, (
      <Row>
        <DropMenu label="Export"><DropItem onClick={none}>CSV</DropItem></DropMenu>
        <DropMenu label="Held" disabled><DropItem onClick={none}>CSV</DropItem></DropMenu>
        <Menubar menus={BAR} ariaLabel="Main" />
      </Row>
    )),
    solo('drop', 560, 360, at(200, 40, (
      <DropMenu label="Export" open>
        <DropGroup label="Files">
          <DropItem onClick={none}>Spreadsheet (CSV)</DropItem>
          <DropItem onClick={none}>Document (PDF)</DropItem>
          <DropItem disabled onClick={none}>Archive (ZIP)</DropItem>
        </DropGroup>
        <DropSeparator />
        <DropItem onClick={none}>Print</DropItem>
      </DropMenu>
    ))),
    solo('drop-lit', 560, 360, at(200, 40, (
      <DropMenu label="Export" open align="start"><DropItem onClick={none}>CSV</DropItem><DropItem onClick={none}>PDF</DropItem></DropMenu>
    )), light('[data-slot=menu-item]')),
    solo('dropdown', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="Row" trigger={<Button>Options</Button>} items={ITEMS} />)),
    solo('dropdown-lit', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="Row" trigger={<Button>Options</Button>} items={ITEMS} />), light('[aria-keyshortcuts$=D]')),
    solo('dropdown-danger', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="Row" trigger={<Button>Options</Button>} items={ITEMS} />), light('[data-danger]')),
    solo('dropdown-share', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="Row" trigger={<Button>Options</Button>} items={ITEMS} />), light('.nx-menu-sub-trigger')),
    solo('checks-lit', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="View" trigger={<Button>View</Button>} items={VIEW} />), light('[data-slot=menu-checkbox-item]')),
    solo('radio-lit', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="View" trigger={<Button>View</Button>} items={VIEW} />), light('[data-slot=menu-radio-item][data-checked]')),
    solo('dropdown-checks', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="View" trigger={<Button>View</Button>} items={VIEW} />)),
    solo('dropdown-sub', 700, 360, at(40, 40, <DropdownMenu defaultOpen ariaLabel="Row" trigger={<Button>Options</Button>} items={ITEMS} />),
      () => document.querySelector<HTMLElement>('.nx-menu-sub-trigger')?.click()),
    solo('dropdown-top', 700, 360, at(300, 300, <DropdownMenu defaultOpen side="top" align="center" ariaLabel="Row" trigger={<Button>Options</Button>} items={FILE} />)),
    solo('context', 700, 420, at(20, 20, (
      <ContextMenu ariaLabel="Row" items={ITEMS}><div style={{ width: 300, height: 120 }}>Row 14</div></ContextMenu>
    )), () => {
      document.querySelector('.nx-context-trigger')?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 120, clientY: 80, button: 2 }));
      setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 60);
    }),
    solo('menubar', 700, 360, at(20, 20, <Menubar menus={BAR} ariaLabel="Main" />), () => document.querySelector<HTMLElement>('.nx-menubar-trigger')?.click()),

    cell('command', 460, 420, <Box />),
    cell('command-query', 460, 230, <Box query="inv" />),
    cell('command-empty', 460, 200, <Box query="zzz" />),
    cell('command-foot', 460, 440, <Box footer="Type to narrow the list" hideSearchIcon />),
    solo('palette', 800, 560, <CommandPalette defaultOpen groups={GROUPS} ariaLabel="Commands" />),
    solo('palette-empty', 800, 560, <CommandPalette defaultOpen groups={GROUPS} query="zzz" ariaLabel="Commands" />),

    ...VARIANTS.map((variant) => cell(`keys-${variant}`, 600, 44, (
      <Row>{SIZES.map((size) => <ShortcutKey key={size} keys="mod+shift+k" size={size} variant={variant} />)}<ShortcutKey keys="g then i" variant={variant} /></Row>
    ))),
    solo('shortcuts', 900, 640, <ShortcutsModal defaultOpen sections={SECTIONS} />),
    solo('shortcuts-query', 900, 640, <ShortcutsModal defaultOpen sections={SECTIONS} />, ask('row')),
    solo('shortcuts-empty', 900, 640, <ShortcutsModal defaultOpen sections={SECTIONS} />, ask('zzz')),
    cell('preferences', 640, 330, <PreferencesPanel reducedMotion={false} highContrast={false} showKeyboardHints />),
    cell('preferences-set', 640, 400, (
      <PreferencesPanel reducedMotion highContrast={false} showKeyboardHints={false}
        extraToggles={[{ id: 'sound', label: 'Sounds', description: 'Play a tone when a message arrives.', checked: false, disabled: true, onCheckedChange: none }]} />
    )),
  ],
  parts,
});
