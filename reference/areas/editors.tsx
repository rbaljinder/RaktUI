import { Button } from '@mistriwork/ui/Button.js';
import { CodeEditor, JsonEditor, type CodeEditorProps, type JsonEditorProps } from 'mistri/packages/ui/src/primitives/codeAndJsonEditors.tsx';
import {
  KeyValueEditor,
  LineItemsEditor,
  type KeyValueEditorProps,
  type KeyValueItem,
  type LineItemColumn,
  type LineItemsEditorProps,
} from 'mistri/packages/ui/src/primitives/structuredEditors.tsx';
import { Children, useEffect, useRef, type ReactNode } from 'react';
import { area, cell, live, prose, type PartSpec } from '../lib/area.ts';

/* The sheet that comes with the behaviours the lines are sorted by. */
import 'mistri/packages/mistri/src/client/components/sdk/behaviors.css';

/* Specimens side by side, each in a column of its own, so a part is found by its place in the row; or one under another. */
const Row = ({ w, down, children }: { w: number; down?: boolean; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: down ? 'column' : 'row', gap: 16, alignItems: 'flex-start' }}>
    {Children.toArray(children).map((c, i) => <div key={i} style={{ width: w, flex: 'none' }}>{c}</div>)}
  </div>
);
/* Puts an attribute on every `on` that its component sets only while something is carried, or presses it. */
function Marked({ on, attr, press, children }: { on: string; attr?: string; press?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const all = [...(ref.current?.querySelectorAll<HTMLElement>(on) ?? [])];
    if (attr) all.forEach((el) => el.setAttribute(attr, ''));
    if (press && !done.current) all[0]?.click();
    done.current = true;
  });
  return <div ref={ref}>{children}</div>;
}

const QUERY = 'SELECT id, stage, amount\nFROM deal\nWHERE amount > 10000\nORDER BY amount DESC;';
const LONG = 'curl -H "Accept: application/json" https://ops.fieldline.example/v1/deals?stage=won&limit=200\necho done';
const JSON_OK = '{\n  "service": "fieldline",\n  "concurrency": 4\n}';
const JSON_BAD = '{\n  "service": "fieldline"\n  "concurrency": 4\n}';
const TALL = Array.from({ length: 14 }, (_, i) => `line ${i + 1}`).join('\n');

const Code = (p: CodeEditorProps) => <CodeEditor ariaLabel="Code" {...p} />;
const Json = (p: JsonEditorProps) => <JsonEditor ariaLabel="Payload" {...p} />;

const COLUMNS: LineItemColumn[] = [
  { key: 'description', label: 'Description', kind: 'text', width: '2fr', placeholder: 'What was done' },
  { key: 'quantity', label: 'Qty', kind: 'number' },
  { key: 'unitPrice', label: 'Unit price', kind: 'money' },
];
const KINDS: LineItemColumn[] = [
  { key: 'description', label: 'Description', kind: 'text' },
  { key: 'unit', label: 'Unit', kind: 'select', options: [{ value: 'hour', label: 'Hour' }, { value: 'day', label: 'Day' }] },
  { key: 'hours', label: 'Hours', kind: 'number' },
  { key: 'rate', label: 'Rate', kind: 'money', currency: 'EUR' },
  { key: 'total', label: 'Total', kind: 'computed', compute: (r) => Number(r.hours) * Number(r.rate) },
];
const ITEMS = [
  { id: 'a', description: 'Pump seal inspection', quantity: 2, unitPrice: 145 },
  { id: 'b', description: 'Replacement gasket', quantity: 4, unitPrice: 18.5 },
  { id: 'c', description: '', quantity: 1, unitPrice: 0 },
];
const WORK = [
  { id: 'a', description: 'Survey', unit: 'day', hours: 8, rate: 95 },
  { id: 'b', description: 'Fitting', unit: 'hour', hours: 3.5, rate: 120 },
];
const Lines = (p: Partial<LineItemsEditorProps>) => <LineItemsEditor ariaLabel="Lines" columns={COLUMNS} value={ITEMS} {...p} />;

const Work = (p: Partial<LineItemsEditorProps>) => <LineItemsEditor ariaLabel="Work" columns={KINDS} value={WORK} {...p} />;

const PAIRS: KeyValueItem[] = [
  { id: 'a', key: 'API_URL', value: 'https://api.fieldline.example' },
  { id: 'b', key: 'API_TOKEN', value: 'sk_live_9847654321', secret: true },
  { id: 'c', key: 'REGION', value: 'us-east-1' },
  { id: 'd', key: 'REGION', value: '' },
];
const Pairs = (p: Partial<KeyValueEditorProps>) => <KeyValueEditor ariaLabel="Variables" value={PAIRS} {...p} />;

/* Every way an empty line or pair can stand: by itself and in a field, plain, read-only and disabled. */
const ghosts = [{}, { label: 'Entries' }].flatMap((own) => [own, { ...own, readOnly: true }, { ...own, disabled: true }]);
const BLANK = [{ id: 'a', description: '', quantity: '', unitPrice: '' }];

const at = (cellId: string, n: number, rest: string) => `[data-cell=${cellId}] > div > div:nth-child(${n}) ${rest}`;
/* It has its own colour only where it is seen: the control has to be empty. */
const placeholder = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });
/* A state is forced on every such element of the cells, as the gallery poses every control it draws. */
const every = (sel: string) => cellIds.map((id) => `[data-cell=${id}] ${sel}`).join(', ');
const cellIds = ['code', 'code-error', 'code-more', 'json', 'lines', 'lines-kinds', 'lines-wrong', 'kv', 'kv-plain', 'kv-none'];
const parts: Record<string, PartSpec> = {};
const put = (name: string, part: PartSpec) => { parts[name] = part; };

const EDITOR = '.nx-code-editor';
const within = (sel: string) => live(sel, { within: true, on: every(EDITOR) });
put('CODE', within(at('code', 1, EDITOR)));
put('CODE_WRONG', within(at('code-error', 1, EDITOR)));
put('CODE_READ', { sel: at('code-off', 2, EDITOR) });
put('CODE_OFF', { sel: at('json-off', 2, EDITOR) });
put('CODE_OFF_WRONG', { sel: at('code-off', 1, EDITOR) });
/* What stands in an editor, plain and then faded with a disabled one: the same names in the same order. */
for (const off of [false, true]) {
  const add = (name: string, plain: [string, number, string], faded: [string, number, string], more: (sel: string) => PartSpec = (sel) => ({ sel })) =>
    put(`CODE_${off ? 'OFF_' : ''}${name}`, more(at(...(off ? faded : plain))));
  const own = (name: string, sel: string, more?: (sel: string) => PartSpec) => add(name, ['code', 1, sel], ['code-off', 1, sel], more);
  own('HEAD', '.nx-code-header');
  own('SIDE', '.nx-code-header-end');
  own('NAME', '.nx-code-filename');
  own('PILL', '.nx-code-lang-pill');
  own('GUTTER', '.nx-code-gutter');
  add('LINE', ['code', 1, '.nx-code-line-num:nth-child(2)'], ['code-off', 1, '.nx-code-line-num:nth-child(3)']);
  own('LINE_ON', '.nx-code-line-num:nth-child(1)');
  add('LINE_WRONG', ['code-error', 1, '.nx-code-line-num[data-error]'], ['code-off', 1, '.nx-code-line-num[data-error]']);
  own('TEXT', 'textarea', prose);
  add('GHOST', ['code-more', 1, 'textarea'], ['code-ghosts', 1, 'textarea'], (sel) => ({ ...placeholder(sel), prose: true }));
  own('FOOT', '.nx-code-footer');
  add('FOOT_NOTE', ['json', 2, '.nx-code-footer'], ['json-wrong', 1, '.nx-code-footer']);
  add('STATUS', ['code-more', 1, '.nx-code-footer-status'], ['code-off', 1, '.nx-code-footer-status']);
  own('CURSOR', '.nx-code-footer-cursor');
  add('BUTTON_HELD', ['code-more', 1, '.nx-code-action-btn'], ['code-off', 1, '.nx-code-action-btn']);
  add('VALID', ['json', 1, '.nx-json-badge'], ['json-off', 2, '.nx-json-badge']);
  add('INVALID', ['json', 2, '.nx-json-badge'], ['json-wrong', 1, '.nx-json-badge']);
  add('MESSAGE', ['json', 2, '.nx-json-error-message'], ['json-wrong', 1, '.nx-json-error-message']);
}
put('CODE_BUTTON', live(at('code', 1, '.nx-code-action-btn'), { on: every('.nx-code-action-btn:not(:disabled)') }));
put('CODE_READ_TEXT', prose(at('code-off', 2, 'textarea')));
/* In a field the kit's own sheet dresses the text area as any other: in the page's face, and in a box of its own. */
const area2 = (sel: string) => live(sel, { prose: true, on: every('[data-slot=field] textarea') });
put('CODE_FRAMED', area2(at('code', 2, 'textarea')));
put('CODE_FRAMED_WRONG', area2(at('code-error', 2, 'textarea')));
put('CODE_FRAMED_OFF', prose(at('code-framed', 1, 'textarea')));
put('CODE_FRAMED_READ', prose(at('code-framed', 2, 'textarea')));
put('CODE_FRAMED_GHOST', { ...placeholder(at('code-ghosts', 2, 'textarea')), prose: true });
put('CODE_FRAMED_OFF_GHOST', { ...placeholder(at('code-ghosts', 3, 'textarea')), prose: true });

const BOX = '.nx-line-items';
put('LINES', { sel: at('lines-plain', 1, BOX) });
put('LINES_WRONG', { sel: at('lines-kinds', 1, BOX) });
put('LINES_OFF', { sel: at('lines-off', 1, BOX) });
put('LINES_OFF_WRONG', { sel: at('off-wrong', 1, BOX) });
/* What stands in the lines, plain and then faded. */
for (const off of [false, true]) {
  const add = (name: string, sel: string, more: (sel: string) => PartSpec = (sel) => ({ sel }), where = off ? 'lines-off' : 'lines-kinds') =>
    put(`LINES_${off ? 'OFF_' : ''}${name}`, more(at(where, 1, sel)));
  add('HEAD', '.nx-line-items-header');
  add('HEADING', '.nx-line-col-heading:not([data-align=end])');
  add('HEADING_END', '.nx-line-col-heading[data-align=end]');
  add('ROW', '.nx-line-items-row:first-child', off ? undefined : (sel) => live(sel, { on: every('.nx-line-items-row') }));
  add('SYMBOL', '.nx-line-currency-symbol');
  add('COMPUTED', '.nx-line-cell-computed');
  add('EMPTY', '.nx-line-items-empty', prose, off ? 'lines-none-off' : 'lines-none');
  add('FOOT', '.nx-line-items-footer');
  add('SUMMARY', '.nx-line-items-summary');
  add('SUM', '.nx-line-summary-row');
  add('SUM_NAME', '.nx-line-summary-row dt');
  add('SUM_FIGURE', '.nx-line-summary-row dd');
  add('TOTAL', '.nx-line-summary-total');
  add('TOTAL_NAME', '.nx-line-summary-total dt');
  add('TOTAL_FIGURE', '.nx-line-summary-total dd');
}
/* The cells one types in: on their own, then in a field, whose sheet frames them; and each plain, read-only, disabled. A
   cell shows its box while its row is pointed at, so a hover is forced on both. */
const TYPED = '.nx-line-items-row, .nx-line-input, .nx-line-select';
for (const [where, cells] of [['CELL', ['lines-kinds', 'lines-read-kinds', 'lines-off']], ['FRAMED_CELL', ['lines-framed', 'lines-framed-read', 'lines-framed-off']]] as const)
  cells.forEach((id, i) => {
    const add = (name: string, sel: string) =>
      put(`${where}${['', '_READ', '_OFF'][i]}_${name}`, i === 2 ? { sel: at(id, 1, sel) } : live(at(id, 1, sel), { on: TYPED.split(', ').map((s) => `[data-cell=${id}] ${s}`).join(', ') }));
    add('TEXT', '.nx-line-input:not(.nx-line-input-num)');
    add('NUMBER', '.nx-line-cell:not(.nx-line-cell-money) > .nx-line-input-num');
    add('MONEY', '.nx-line-cell-money .nx-line-input-num');
    add('SELECT', '.nx-line-select');
    put(`${where}${['', '_READ', '_OFF'][i]}_GHOST`, placeholder(at('lines-ghosts', i + (where === 'CELL' ? 1 : 4), '.nx-line-input')));
  });
/* A field with a problem marks the first thing typed in it and no other. */
put('FRAMED_CELL_WRONG', live(at('lines-wrong', 1, '.nx-line-input'), { on: '[data-cell=lines-wrong] .nx-line-items-row, [data-cell=lines-wrong] .nx-line-input' }));
put('LINES_NARROW', { sel: at('lines-narrow', 1, '.nx-line-items-row') });
put('LINES_NARROW_CELL', { sel: at('lines-narrow', 1, '.nx-line-items-row .nx-line-cell:nth-child(2)') });
put('LINES_GRABBED', { sel: '[data-cell=lines-grab] .nx-line-items-row[data-grabbed]' });
put('LINES_DRAGGED', { sel: '[data-cell=lines-drag] .nx-line-items-row[data-dragging]' });
put('LINES_HANDLE', live(at('lines-kinds', 1, '[data-slot=sortable-handle]'), { on: every('[data-slot=sortable-handle]') }));
put('LINES_HANDLE_GRABBED', { sel: '[data-cell=lines-grab] [data-slot=sortable-handle][data-grabbed]' });
put('LINES_HANDLE_GLYPH', { sel: at('lines-kinds', 1, '[data-slot=sortable-handle] svg') });
put('LINES_REMOVE', live(at('lines-kinds', 1, '.nx-line-delete-btn'), { on: every('.nx-line-delete-btn:not(:disabled)') }));
put('LINES_REMOVE_HELD', { sel: at('lines-plain', 1, '.nx-line-delete-btn') });
put('LINES_ADD_HELD', { sel: at('lines-kinds', 1, '.nx-line-items-footer-start button') });

const PAIRS_BOX = '.nx-kv-editor';
const inside = (sel: string, cells: string) => live(sel, { within: true, on: every(cells) });
put('PAIRS', { sel: at('kv-plain', 2, PAIRS_BOX) });
put('PAIRS_WRONG', { sel: at('kv-plain', 1, PAIRS_BOX) });
put('PAIRS_OFF', { sel: at('kv-off', 2, PAIRS_BOX) });
put('PAIRS_OFF_WRONG', { sel: at('off-wrong', 2, PAIRS_BOX) });
/* What stands in the pairs, plain and then faded. */
for (const off of [false, true]) {
  const add = (name: string, sel: string, more: (sel: string) => PartSpec = (sel) => ({ sel })) =>
    put(`PAIRS_${off ? 'OFF_' : ''}${name}`, more(off ? at('kv-off', 2, sel) : at('kv', 1, sel)));
  const cellPart = (cells: string) => (off ? undefined : (sel: string) => inside(sel, cells));
  add('HEAD', '.nx-kv-header');
  add('HEADING', '.nx-kv-col-label');
  add('COUNT', '.nx-kv-header-meta');
  add('ROW', '.nx-kv-row');
  add('KEY', '.nx-kv-key-cell', cellPart('.nx-kv-key-cell'));
  add('KEY_TWICE', '[data-duplicate] .nx-kv-key-cell', cellPart('.nx-kv-key-cell'));
  add('VALUE', '.nx-kv-value-cell', cellPart('.nx-kv-value-cell'));
  add('TWICE', '.nx-kv-dupe-badge');
  add('BUTTON', '.nx-kv-value-cell .nx-kv-icon-btn', off ? undefined : (sel) => live(sel, { on: every('.nx-kv-icon-btn') }));
  put(`PAIRS_${off ? 'OFF_' : ''}EMPTY`, off ? prose(at('off-wrong', 2, '.nx-kv-empty')) : live(at('kv-none', 1, '.nx-kv-empty'), { prose: true, on: every('.nx-kv-empty') }));
}
put('PAIRS_SECRET', live(at('kv', 1, '.nx-kv-icon-btn[data-active]'), { on: every('.nx-kv-icon-btn') }));
put('PAIRS_REMOVE', live(at('kv', 1, '.nx-kv-delete-btn'), { on: every('.nx-kv-icon-btn') }));
put('PAIRS_ACTIONS', { sel: at('kv', 1, '.nx-kv-actions-cell') });
put('PAIRS_FOOT', { sel: at('kv', 1, '.nx-kv-footer') });
put('PAIRS_TIP', prose(at('kv', 1, '.nx-kv-paste-hint')));
put('PAIRS_TIP_CODE', { sel: at('kv', 1, '.nx-kv-paste-hint code') });
/* What is typed in them: on their own in the code face, in a field in the page's; each plain, read-only, disabled. */
for (const [where, cells] of [['PAIRS', [['kv-plain', 2], ['kv-off', 1], ['kv-off', 2]]], ['PAIRS_FRAMED', [['kv', 1], ['kv-framed', 1], ['kv-framed', 2]]]] as const)
  cells.forEach(([id, n], i) => {
    const name = `${where}${['', '_READ', '_OFF'][i]}`;
    put(`${name}_KEY_TEXT`, { sel: at(id, n, '.nx-kv-key-input') });
    put(`${name}_VALUE_TEXT`, { sel: at(id, n, '.nx-kv-value-input') });
    const empty = i + (where === 'PAIRS' ? 1 : 4);
    put(`${name}_KEY_GHOST`, placeholder(at('kv-ghosts', empty, '.nx-kv-key-input')));
    put(`${name}_VALUE_GHOST`, placeholder(at('kv-ghosts', empty, '.nx-kv-value-input')));
  });

export default area({
  name: 'editors',
  cells: [
    cell('code', 900, 300, (
      <Row w={440}>
        <Code language="sql" filename="won-deals.sql" value={QUERY} />
        <Code label="Diagnostic query" hint="Runs against the replica." language="typescript" lineNumbers={false} value={'const x = 1;\nexport default x;'} />
      </Row>
    )),
    cell('code-wrap', 900, 220, (
      <Row w={440}>
        <Code language="shell" value={LONG} minHeight={120} />
        <Code language="shell" value={LONG} minHeight={120} wrapLines={false} />
      </Row>
    )),
    cell('code-error', 900, 300, (
      <Row w={440}>
        <Code language="sql" value={QUERY} errorLine={3} minHeight={120} />
        <Code label="Query" required language="sql" value={QUERY} error="Unknown column amount." minHeight={120} />
      </Row>
    )),
    cell('code-off', 900, 220, (
      <Row w={440}>
        <Code language="sql" filename="won-deals.sql" value={QUERY} errorLine={2} disabled minHeight={120} />
        <Code language="sql" filename="won-deals.sql" value={QUERY} readOnly minHeight={120} />
      </Row>
    )),
    cell('code-framed', 900, 240, (
      <Row w={440}>
        <Code label="Query" language="sql" value={QUERY} disabled minHeight={120} />
        <Code label="Query" optional language="sql" value={QUERY} readOnly minHeight={120} labelTrailing="4 of 10" />
      </Row>
    )),
    cell('code-more', 900, 220, (
      <Row w={440}>
        <Code placeholder="Paste a script" minHeight={120} statusFooter="Saved a minute ago" headerActions={<Button size="xs">Run</Button>} />
        <Code language="css" value={'a { color: red }'} copyable={false} minHeight={120} statusFooter="A status that goes on for much longer than the bar it stands in has room for" />
      </Row>
    )),
    cell('code-tall', 900, 260, (
      <Row w={440}>
        <Code value={TALL} minHeight={60} maxHeight={150} />
        <Code value={TALL} lineNumbers={false} minHeight={120} />
      </Row>
    )),
    cell('code-ghosts', 1000, 190, (
      <Row w={322}>
        <Code placeholder="Paste a script" minHeight={80} disabled />
        <Code placeholder="Paste a script" minHeight={80} label="Script" />
        <Code placeholder="Paste a script" minHeight={80} label="Script" disabled />
      </Row>
    )),
    cell('json', 900, 280, (
      <Row w={440}>
        <Json value={JSON_OK} label="Adapter payload" />
        <Json value={JSON_BAD} />
      </Row>
    )),
    cell('json-more', 900, 220, (
      <Row w={440}>
        <Json minHeight={120} />
        <Json minHeight={120} allowEmpty={false} filename="hooks.json" />
      </Row>
    )),
    cell('json-off', 900, 220, (
      <Row w={440}>
        <Json value={JSON_OK} readOnly minHeight={120} />
        <Json value={JSON_OK} disabled minHeight={120} />
      </Row>
    )),
    cell('json-wrong', 900, 220, (
      <Row w={440}>
        <Json value={JSON_BAD} disabled minHeight={120} />
        <Json value={'{"rate": 08}'} readOnly minHeight={120} />
      </Row>
    )),
    cell('lines', 760, 330, <Row w={760}><Lines label="Invoice line items" hint="One line for each part or visit." /></Row>),
    cell('lines-kinds', 860, 330, (
      <Row w={860}>
        <Work taxRate={0.0825} adjustments={[{ label: 'Discount', amount: -50 }, { label: 'Travel', amount: 35 }]} invalid maxRows={2} />
      </Row>
    )),
    cell('lines-read', 760, 250, <Row w={760}><Lines readOnly /></Row>),
    cell('lines-read-kinds', 860, 200, <Row w={860}><Work readOnly /></Row>),
    cell('lines-off', 860, 200, <Row w={860}><Work disabled /></Row>),
    cell('lines-framed', 860, 240, <Row w={860}><Work label="Hours worked" /></Row>),
    cell('lines-framed-read', 860, 240, <Row w={860}><Work label="Hours worked" readOnly /></Row>),
    cell('lines-framed-off', 860, 240, <Row w={860}><Work label="Hours worked" disabled /></Row>),
    cell('lines-wrong', 760, 330, <Row w={760}><Lines label="Invoice line items" error="Give every line a description." /></Row>),
    cell('lines-plain', 760, 200, <Row w={760}><Lines sortable={false} showSummary={false} minRows={3} addLabel="Add part" /></Row>),
    cell('lines-none', 760, 220, <Row w={760}><Lines value={[]} /></Row>),
    cell('lines-none-off', 760, 220, <Row w={760}><Lines value={[]} disabled /></Row>),
    cell('lines-blank', 760, 320, <Row w={760}><Lines value={[]} empty={{ title: 'Nothing billed yet', body: 'Add the first line.' }} /></Row>),
    cell('lines-ghosts', 760, 860, <Row w={760} down>{ghosts.map((p, i) => <Lines key={i} value={BLANK} showSummary={false} {...p} />)}</Row>),
    cell('lines-narrow', 440, 520, <Row w={440}><Lines /></Row>),
    cell('lines-grab', 760, 260, <Marked on=".nx-line-items-row:nth-child(2), .nx-line-items-row:nth-child(2) [data-slot=sortable-handle]" attr="data-grabbed"><Lines /></Marked>),
    cell('lines-drag', 760, 260, <Marked on=".nx-line-items-row:nth-child(2), .nx-line-items-row:nth-child(2) [data-slot=sortable-handle]" attr="data-grabbed"><Marked on=".nx-line-items-row:nth-child(2)" attr="data-dragging"><Lines /></Marked></Marked>),
    cell('kv', 760, 330, <Row w={760}><Pairs label="Environment variables" /></Row>),
    cell('kv-shown', 760, 130, <Marked on=".nx-kv-value-cell button" press><Pairs value={PAIRS.slice(1, 2)} /></Marked>),
    cell('kv-off', 1000, 220, (
      <Row w={492}>
        <Pairs readOnly />
        <Pairs disabled />
      </Row>
    )),
    cell('kv-framed', 1000, 260, (
      <Row w={492}>
        <Pairs label="Environment variables" readOnly />
        <Pairs label="Environment variables" disabled />
      </Row>
    )),
    cell('kv-plain', 1000, 220, (
      <Row w={492}>
        <Pairs value={PAIRS.slice(0, 1)} allowSecrets={false} allowMultilinePaste={false} invalid />
        <Pairs value={[{ id: 'a', key: '', value: '', secret: true }, { id: 'b', key: '', value: '' }]} addLabel="Add variable" />
      </Row>
    )),
    cell('kv-none', 1000, 160, (
      <Row w={492}>
        <Pairs value={[]} />
        <Pairs value={[]} readOnly />
      </Row>
    )),
    cell('kv-ghosts', 492, 960, <Row w={492} down>{ghosts.map((p, i) => <Pairs key={i} value={[{ id: 'a', key: '', value: '' }]} {...p} />)}</Row>),
    cell('off-wrong', 1000, 200, (
      <Row w={492}>
        <Lines value={[]} disabled invalid showSummary={false} />
        <Pairs value={[]} disabled invalid />
      </Row>
    )),
  ],
  parts,
});
