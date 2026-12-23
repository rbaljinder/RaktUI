import { Field } from '@mistriwork/ui/Field.js';
import { FileField } from '@mistriwork/ui/FileField.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { SensitiveField } from '@mistriwork/ui/SensitiveField.js';
import { TextArea } from '@mistriwork/ui/TextArea.js';
import { MaskedField, MoneyField, TextField } from '@mistriwork/ui/TextField.js';
import { Input, Label, PasswordInput } from 'mistri/packages/ui/src/primitives/inputs.tsx';
import { FileDropzone, NumberInput, OTPInput, TokenInput } from 'mistri/packages/ui/src/primitives/numericAndTokenInputs.tsx';
import { Children, useEffect, useRef, type ReactNode } from 'react';
import { area, cell, live, prose, type PartSpec } from '../lib/area.ts';

const W = 260;
/* Specimens side by side, each in a column of its own, so a part is found by its place in the row. */
const Row = ({ w = W, children }: { w?: number; children: ReactNode }) => (
  <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
    {Children.toArray(children).map((c, i) => <div key={i} style={{ width: w, flex: 'none' }}>{c}</div>)}
  </div>
);
/* Wears an attribute its component sets only while it is focused or dragged over. */
function Marked({ on, attr, value = '', children }: { on: string; attr: string; value?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.querySelector(on)?.setAttribute(attr, value));
  return <div ref={ref}>{children}</div>;
}
const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const words = 'Shown on every invoice.';
const wrong = 'Enter a name.';
const glass = <Icon name="magnifying-glass" size={15} />;
const mail = <Icon name="envelope" size={15} />;

const at = (cellId: string, n: number, rest: string) => `[data-cell=${cellId}] > div > div:nth-child(${n}) ${rest}`;
/* What stands inside an input while it is empty. */
const placeholder = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });

/* A box around an input: focused means the input in it is. A state is forced on every such box of the cell, as the
   gallery poses every control it draws. */
const box = (cellId: string, n: number, sel: string) =>
  live(at(cellId, n, sel), { within: true, on: `[data-cell=${cellId}] ${sel}:not([data-disabled], :has(:disabled), [data-slot=token-input][data-disabled])` });
/* The same for a bare input or button. */
const each = (cellId: string, n: number, sel: string) => live(at(cellId, n, sel), { on: `[data-cell=${cellId}] ${sel}:not(:disabled)` });

const parts: Record<string, PartSpec> = {
  // The frame every form control stands in.
  FIELD: { sel: at('text', 2, '[data-slot=field]') },
  FIELD_BARE: { sel: at('text', 1, '[data-slot=field]') },
  FIELD_HEAD: { sel: at('text', 2, '[data-slot=field-head]') },
  FIELD_LABEL: { sel: at('text', 2, '[data-slot=field-label]') },
  FIELD_REQUIRED: { sel: at('text', 2, '[data-slot=field-required]') },
  FIELD_OPTIONAL: { sel: at('text', 3, '[data-slot=field-optional]') },
  FIELD_HINT: prose(at('text', 2, '[data-slot=field-description]')),
  FIELD_RESERVE: { sel: at('text', 2, '[data-slot=field-reserve]') },
  FIELD_ERROR: prose(at('text-off', 1, '[data-slot=field-error]')),
  // What the tables need beyond the boxes: the head's three shapes, whose words share a baseline, and the glyphs.
  FIELD_HEAD_BARE: { sel: at('text', 1, '[data-slot=field-head]') },
  FIELD_LABEL_BARE: { sel: at('text', 1, '[data-slot=field-label]') },
  FIELD_HEAD_SOFT: { sel: at('text', 3, '[data-slot=field-head]') },
  FIELD_LABEL_SOFT: { sel: at('text', 3, '[data-slot=field-label]') },
  SHELL_HEAD_BARE: { sel: at('shell', 3, '.nx-field-header') },
  SHELL_LABEL_BARE: { sel: at('shell', 3, '.nx-field-label') },
  SHELL_META: { sel: at('shell', 3, '.nx-field-meta') },
  SHELL_META_SOFT: { sel: at('shell', 2, '.nx-field-meta') },
  CLEAR_GLYPH: { sel: at('group-md', 2, '.nx-input-clear svg') },
  STEP_GLYPH: { sel: at('number-md', 1, '.nx-number-step svg') },
  SCRUB_GLYPH: { sel: at('number-more', 1, '.nx-number-scrub svg') },
  REVEAL_GLYPH: { sel: at('password-md', 1, '.nx-password-toggle svg') },
  COPY_GLYPH: { sel: at('password-more', 2, '.nx-input-action svg') },
  TOKEN_HOST: { sel: at('tokens', 1, '[data-slot=token-input-host]') },
  TOKEN_X_GLYPH: { sel: at('tokens', 1, '.nx-token-chip-remove svg') },
  DROP_GLYPH: { sel: at('drop', 1, '.nx-dropzone-icon svg') },
  DROP_SMALL_GLYPH: { sel: at('drop-small', 1, '.nx-dropzone-icon svg') },
  DROP_NAME_GLYPH: { sel: at('drop', 2, '.nx-dropzone-filename svg') },
  DROP_NAME_WORDS: { sel: at('drop', 2, '.nx-dropzone-filename span') },
  FILES_GLYPH: { sel: at('files', 1, '.nx-file-item-icon svg') },
  FILES_X_GLYPH: { sel: at('files', 1, '.nx-file-item-remove svg') },
  // Field.tsx, which lays its lines in a plain column.
  WRAP: { sel: at('wrap', 1, '[data-slot=field]') },
  WRAP_LABEL: { sel: at('wrap', 1, '[data-slot=field-label]') },
  WRAP_COMPACT: { sel: at('wrap', 3, '[data-slot=field]') },
  WRAP_COMPACT_LABEL: { sel: at('wrap', 3, '[data-slot=field-label]') },
  WRAP_RESERVE: { sel: at('wrap', 4, '[data-slot=field-error]') },
  WRAP_ERROR: prose(at('wrap', 2, '[data-slot=field-error]')),
  // The primitives' frame.
  SHELL: { sel: at('shell', 1, '.nx-field') },
  SHELL_HEAD: { sel: at('shell', 1, '.nx-field-header') },
  SHELL_WRAP: { sel: at('shell', 1, '.nx-field-label-wrap') },
  SHELL_LABEL: { sel: at('shell', 1, '.nx-field-label') },
  SHELL_REQUIRED: { sel: at('shell', 1, '.nx-field-required') },
  SHELL_OPTIONAL: { sel: at('shell', 2, '.nx-field-optional') },
  SHELL_BODY: { sel: at('shell', 1, '.nx-field-body') },
  SHELL_HINT: prose(at('shell', 1, '.nx-field-hint')),
  SHELL_ERROR: prose(at('shell', 2, '.nx-field-error')),
  SHELL_LABEL_ALONE: { sel: at('shell', 4, '.nx-field-label') },
  // The text box: a bordered box and the bare input in it.
  BOX: box('text', 1, '[data-slot=field-box]'),
  BOX_WRONG: box('text-off', 1, '[data-slot=field-box]'),
  BOX_OFF: { sel: at('text-off', 2, '[data-slot=field-box]') },
  BOX_READ: box('text-off', 3, '[data-slot=field-box]'),
  BOX_PILL: { sel: at('text-more', 2, '[data-slot=field-box]') },
  BOX_INPUT: { sel: at('text', 2, '[data-slot=input]') },
  BOX_INPUT_OFF: { sel: at('text-off', 2, '[data-slot=input]') },
  BOX_INPUT_READ: { sel: at('text-off', 3, '[data-slot=input]') },
  BOX_INPUT_MARK: { sel: at('text-more', 1, '[data-slot=input]') },
  BOX_INPUT_PILL: { sel: at('text-more', 2, '[data-slot=input]') },
  BOX_GHOST: placeholder(at('text', 1, '[data-slot=input]')),
  MARK: { sel: at('text-more', 1, '[data-slot=field-mark]') },
  MARK_TICK: { sel: at('text-more', 1, '[data-slot=field-mark]'), pseudo: '::before' },
  MARK_TICK_AFTER: { sel: at('text-more', 1, '[data-slot=field-mark]'), pseudo: '::after' },
  // Short answers keep to the width of what is asked.
  SHORT_NUMBER: { sel: at('short', 1, '[data-slot=field-box]') },
  SHORT_MONEY: { sel: at('short', 2, '[data-slot=field-box]') },
  SHORT_DATE: { sel: at('short', 3, '[data-slot=field-box]') },
  SHORT_DATETIME: { sel: at('short', 4, '[data-slot=field-box]') },
  // Several lines.
  AREA: each('area', 1, '[data-slot=textarea]'),
  AREA_WRONG: each('area-off', 1, '[data-slot=textarea]'),
  AREA_OFF: { sel: at('area-off', 2, '[data-slot=textarea]') },
  AREA_READ: each('area-off', 3, '[data-slot=textarea]'),
  AREA_TEXT: prose(at('area', 2, '[data-slot=textarea]')),
  AREA_TEXT_OFF: prose(at('area-off', 2, '[data-slot=textarea]')),
  AREA_TEXT_READ: prose(at('area-off', 3, '[data-slot=textarea]')),
  AREA_MONO: prose(at('area', 3, '[data-slot=textarea]')),
  AREA_GHOST: { ...placeholder(at('area', 1, '[data-slot=textarea]')), prose: true },
  // A number kept out of sight.
  SECRET_ROW: { sel: at('secret', 1, '[data-slot=field-with-action]') },
  SECRET_INPUT: { sel: at('secret', 1, '[data-slot=input]') },
  SECRET_SHOW: each('secret', 1, '[data-slot=button]'),
  SECRET_SHOW_OFF: { sel: at('secret', 3, '[data-slot=button]') },
  SECRET_MARK: { sel: at('secret', 2, '[data-slot=field-mark]') },
  SECRET_NOTE: { sel: at('secret', 2, '[data-slot=field-note]') },
  // A file.
  FILE: box('file', 1, '[data-slot=file-field]'),
  // Its halo waits for `:focus-visible` on the hidden input.
  FILE_ON: live(at('file', 1, '[data-slot=file-field]'), { on: '[data-cell=file] [data-slot=field-control]:not(:disabled)' }),
  FILE_OFF: { sel: at('file', 3, '[data-slot=file-field]') },
  FILE_BUTTON: each('file', 1, '[data-slot=button]'),
  FILE_BUTTON_OFF: { sel: at('file', 3, '[data-slot=button]') },
  FILE_NONE: { sel: at('file', 1, '[data-slot=file-field-names]') },
  FILE_NAME: { sel: at('file', 2, '[data-slot=file-field-names]') },
  FILE_NONE_OFF: { sel: at('file', 3, '[data-slot=file-field-names]') },
};
/* The primitives in four sizes: consecutive ids. */
const sized = (name: string, make: (size: string) => PartSpec) => {
  for (const s of SIZES) parts[`${name}_${s.toUpperCase()}`] = make(s);
};
sized('INPUT', (s) => each(`input-${s}`, 1, '.nx-input'));
sized('INPUT_WRONG', (s) => each(`input-off-${s}`, 1, '.nx-input'));
sized('INPUT_OFF', (s) => ({ sel: at(`input-off-${s}`, 2, '.nx-input') }));
sized('INPUT_READ', (s) => each(`input-off-${s}`, 3, '.nx-input'));
sized('INPUT_MONO', (s) => ({ sel: at(`input-${s}`, 3, '.nx-input') }));
sized('INPUT_GHOST', (s) => placeholder(at(`input-${s}`, 1, '.nx-input')));
sized('GROUP', (s) => box(`group-${s}`, 1, '.nx-input-group'));
sized('GROUP_WRONG', (s) => box(`group-off-${s}`, 1, '.nx-input-group'));
sized('GROUP_OFF', (s) => ({ sel: at(`group-off-${s}`, 2, '.nx-input-group') }));
sized('GROUP_READ', (s) => box(`group-off-${s}`, 3, '.nx-input-group'));
sized('GROUP_INPUT', (s) => ({ sel: at(`group-${s}`, 3, '.nx-input') }));
sized('GROUP_INPUT_OFF', (s) => ({ sel: at(`group-off-${s}`, 2, '.nx-input') }));
sized('GROUP_INPUT_READ', (s) => ({ sel: at(`group-off-${s}`, 3, '.nx-input') }));
sized('GROUP_GHOST', (s) => placeholder(at(`group-${s}`, 1, '.nx-input')));
sized('AFFIX', (s) => ({ sel: at(`group-${s}`, 3, '.nx-input-affix[data-side=start]') }));
sized('AFFIX_END', (s) => ({ sel: at(`group-${s}`, 3, '.nx-input-affix[data-side=end]') }));
sized('AFFIX_OFF', (s) => ({ sel: at(`group-off-${s}`, 2, '.nx-input-affix[data-side=start]') }));
sized('GLYPH', (s) => ({ sel: at(`group-${s}`, 1, '.nx-input-icon') }));
sized('KBD', (s) => ({ sel: at(`group-${s}`, 1, '.nx-input-kbd') }));
sized('CLEAR', (s) => each(`group-${s}`, 2, '.nx-input-clear'));
sized('NUMBER', (s) => box(`number-${s}`, 1, '.nx-number-group'));
sized('NUMBER_WRONG', (s) => box(`number-${s}`, 3, '.nx-number-group'));
sized('NUMBER_OFF', (s) => ({ sel: at(`number-${s}`, 4, '.nx-number-group') }));
sized('NUMBER_INPUT', (s) => ({ sel: at(`number-${s}`, 1, '.nx-number-control') }));
sized('NUMBER_INPUT_OFF', (s) => ({ sel: at(`number-${s}`, 4, '.nx-number-control') }));
sized('PASSWORD', (s) => box(`password-${s}`, 1, '.nx-password-input'));
sized('PASSWORD_WRONG', (s) => box(`password-${s}`, 3, '.nx-password-input'));
sized('PASSWORD_OFF', (s) => ({ sel: at(`password-${s}`, 4, '.nx-password-input') }));
sized('PASSWORD_INPUT', (s) => ({ sel: at(`password-${s}`, 2, '.nx-password-control') }));
sized('PASSWORD_INPUT_OFF', (s) => ({ sel: at(`password-${s}`, 4, '.nx-password-control') }));
sized('PASSWORD_GHOST', (s) => placeholder(at(`password-${s}`, 1, '.nx-password-control')));
for (const s of ['sm', 'md', 'lg']) {
  parts[`OTP_${s.toUpperCase()}`] = { sel: at(`otp-${s}`, 1, '.nx-otp-slot:nth-child(1)') };
  parts[`OTP_ON_${s.toUpperCase()}`] = { sel: at(`otp-${s}`, 2, '.nx-otp-separator ~ .nx-otp-group .nx-otp-slot') };
  parts[`OTP_WRONG_${s.toUpperCase()}`] = { sel: at(`otp-${s}`, 3, '.nx-otp-slot:nth-child(1)') };
}
Object.assign(parts, {
  GROUP_PILL: { sel: at('group-more', 1, '.nx-input-group') },
  // The controls a medium `Field` holds: some looks give them other corners, padding, borders or sizes there.
  FRAMED: box('wrap', 1, 'input'),
  FRAMED_GROUP: box('framed', 4, '.nx-input-group'),
  FRAMED_NUMBER: box('framed', 2, '.nx-number-group'),
  FRAMED_NUMBER_INPUT: { sel: at('framed', 2, '.nx-number-control') },
  FRAMED_PASSWORD: box('framed', 1, '.nx-password-input'),
  FRAMED_PASSWORD_INPUT: { sel: at('framed', 1, '.nx-password-control') },
  FRAMED_TOKENS: box('framed', 3, '.nx-token-input-box'),
  // A plain input in a small `Field`, which mistri sets lower than its own small size.
  INPUT_SNUG: { sel: at('wrap', 3, 'input') },
  INPUT_PILL: { sel: at('group-more', 2, '.nx-input') },
  NUMBER_STACK: { sel: at('number-more', 1, '.nx-number-input') },
  NUMBER_SCRUB: { sel: at('number-more', 1, '.nx-number-scrub') },
  STEPPERS: { sel: at('number-md', 1, '.nx-number-steppers') },
  STEPPERS_OFF: { sel: at('number-md', 4, '.nx-number-steppers') },
  STEP: each('number-md', 1, '.nx-number-step:nth-child(1)'),
  STEP_NEXT: each('number-md', 1, '.nx-number-step:nth-child(2)'),
  STEP_OFF: { sel: at('number-md', 4, '.nx-number-step:nth-child(1)') },
  STEP_NEXT_OFF: { sel: at('number-md', 4, '.nx-number-step:nth-child(2)') },
  REVEAL: each('password-md', 1, '.nx-password-toggle'),
  REVEAL_OFF: { sel: at('password-md', 4, '.nx-password-toggle') },
  COPY: each('password-more', 2, '.nx-input-action'),
  PASSWORD_MONO: { sel: at('password-more', 2, '.nx-password-control') },
  COPY_OFF: { sel: at('password-more', 3, '.nx-input-action') },
  CAPS: { sel: at('password-more', 4, '.nx-caps-badge') },
  STRENGTH_STACK: { sel: at('strength', 1, '.nx-password-stack') },
  STRENGTH: { sel: at('strength', 1, '.nx-password-strength') },
  STRENGTH_BARS: { sel: at('strength', 1, '.nx-password-strength-bars') },
  STRENGTH_WORD: { sel: at('strength', 1, '.nx-password-strength-label') },
  STRENGTH_REST: { sel: at('strength', 1, '.nx-password-strength-bar:nth-child(4)') },
  STRENGTH_WEAK: { sel: at('strength', 1, '.nx-password-strength-bar:nth-child(1)') },
  STRENGTH_FAIR: { sel: at('strength', 2, '.nx-password-strength-bar:nth-child(1)') },
  STRENGTH_GOOD: { sel: at('strength', 3, '.nx-password-strength-bar:nth-child(1)') },
  STRENGTH_STRONG: { sel: at('strength', 4, '.nx-password-strength-bar:nth-child(1)') },
  OTP_ROW: { sel: at('otp-md', 2, '.nx-otp-input') },
  OTP_GROUP: { sel: at('otp-md', 2, '.nx-otp-group') },
  OTP_BAR: { sel: at('otp-md', 2, '.nx-otp-separator') },
  TOKENS: box('tokens', 1, '.nx-token-input-box'),
  TOKENS_WRONG: box('tokens', 3, '.nx-token-input-box'),
  TOKENS_OFF: { sel: at('tokens', 4, '.nx-token-input-box') },
  TOKENS_EDITOR: { sel: at('tokens', 1, '.nx-token-editor') },
  TOKENS_EDITOR_OFF: { sel: at('tokens', 4, '.nx-token-editor') },
  TOKENS_GHOST: { sel: at('tokens', 2, '.nx-token-editor'), pseudo: '::before' },
  TOKEN: { sel: at('tokens', 1, '.nx-token-chip') },
  TOKEN_LABEL: { sel: at('tokens', 1, '.nx-token-chip-label') },
  TOKEN_X: each('tokens', 1, '.nx-token-chip-remove'),
  TOKEN_OFF: { sel: at('tokens', 4, '.nx-token-chip') },
  DROP_STACK: { sel: at('drop', 1, '.nx-file-input') },
  DROP: each('drop', 1, '.nx-dropzone'),
  DROP_WRONG: each('drop', 2, '.nx-dropzone'),
  DROP_OFF: { sel: at('drop', 3, '.nx-dropzone') },
  DROP_SMALL: each('drop-small', 1, '.nx-dropzone'),
  DROP_OVER: { sel: '[data-cell=drop-over] .nx-dropzone' },
  DROP_ICON: { sel: at('drop', 1, '.nx-dropzone-icon') },
  DROP_ICON_OFF: { sel: at('drop', 3, '.nx-dropzone-icon') },
  DROP_COPY: { sel: at('drop', 1, '.nx-dropzone-copy') },
  DROP_TITLE: prose(at('drop', 1, '.nx-dropzone-title')),
  DROP_TITLE_OFF: prose(at('drop', 3, '.nx-dropzone-title')),
  DROP_HINT: prose(at('drop', 1, '.nx-dropzone-hint')),
  DROP_HINT_OFF: prose(at('drop', 3, '.nx-dropzone-hint')),
  DROP_BADGES: { sel: at('drop', 2, '.nx-dropzone-badges') },
  DROP_BADGE: { sel: at('drop', 2, '.nx-dropzone-badge') },
  DROP_NAME: { sel: at('drop', 2, '.nx-dropzone-filename') },
  DROP_BUTTON: each('drop', 1, '.nx-dropzone-trigger'),
  DROP_BUTTON_OFF: { sel: at('drop', 3, '.nx-dropzone-trigger') },
  FILES: { sel: at('files', 1, '.nx-file-list') },
  FILES_ROW: { sel: at('files', 1, '.nx-file-item') },
  FILES_ICON: { sel: at('files', 1, '.nx-file-item-icon') },
  FILES_INFO: { sel: at('files', 1, '.nx-file-item-info') },
  FILES_NAME: { sel: at('files', 1, '.nx-file-item-name') },
  FILES_SIZE: { sel: at('files', 1, '.nx-file-item-size') },
  FILES_X: each('files', 1, '.nx-file-item-remove'),
});

const file = (name: string, size: number) => new File([new Uint8Array(size)], name);
const said = { value: 'Lantern Freight' };
const none = () => {};

export default area({
  name: 'fields',
  cells: [
    cell('text', 1100, 118, (
      <Row>
        <TextField label="Name" value="" placeholder="Customer name" />
        <TextField label="Name" required hint={words} {...said} />
        <TextField label="Reference" optional="(optional)" value="PO-2291" />
        <TextField label="Name" labelHidden reserve={false} {...said} />
      </Row>
    )),
    cell('text-off', 1100, 134, (
      <Row>
        <TextField label="Name" value="" placeholder="Customer name" problem={wrong} />
        <TextField label="Name" disabled {...said} />
        <TextField label="Name" readOnly {...said} />
        <TextField label="Name" hint={words} problem="This name is already taken by another customer in this list." {...said} />
      </Row>
    )),
    cell('text-more', 1100, 72, (
      <Row>
        <TextField label="Name" valid {...said} />
        <TextField label="Name" shape="pill" {...said} />
        <MaskedField label="Phone" mask="phone" value="6786786781" />
        <MoneyField label="Amount" value="1250.5" />
      </Row>
    )),
    cell('short', 1100, 72, (
      <Row>
        <MaskedField label="Seats" kind="number" mask="digits" value="24" />
        <MoneyField label="Amount" value="2500" />
        <MaskedField label="Due" kind="date" mask="date" value="" />
        <TextField label="Starts" kind="datetime" value="03/14/2027 08:30" />
      </Row>
    )),
    cell('wrap', 1100, 96, (
      <Row>
        <Field label="Name" hint={words}><Input {...said} onValueChange={none} /></Field>
        <Field label="Name" required problem={wrong}><Input {...said} onValueChange={none} invalid /></Field>
        <Field label="Name" size="sm" hint={words}><Input {...said} size="sm" onValueChange={none} /></Field>
        <Field label="Name" reserve optional="(optional)"><Input {...said} onValueChange={none} /></Field>
      </Row>
    )),
    cell('framed', 1100, 72, (
      <Row>
        <Field label="Password"><PasswordInput value="correct" visible onValueChange={none} /></Field>
        <Field label="Seats"><NumberInput value={1250.5} prefix="$" onValueChange={none} /></Field>
        <Field label="Tags"><TokenInput tags={['Freight']} onTagsChange={none} /></Field>
        <Field label="Search"><Input leadingIcon={glass} prefix="https://" {...said} onValueChange={none} /></Field>
      </Row>
    )),
    cell('shell', 1100, 96, (
      <Row>
        <Input label="Name" required hint={words} {...said} onValueChange={none} />
        <Input label="Name" optional error={wrong} {...said} onValueChange={none} />
        <Input label="Name" reserve labelTrailing="2 of 5" {...said} onValueChange={none} />
        <Label>Customer name</Label>
      </Row>
    )),
    ...SIZES.map((s) => cell(`input-${s}`, 1100, 44, (
      <Row>
        <Input size={s} placeholder="Customer name" ariaLabel="Name" />
        <Input size={s} {...said} onValueChange={none} ariaLabel="Name" />
        <Input size={s} monospace value="INV-20931" onValueChange={none} ariaLabel="Name" />
        <Input size={s} {...said} onValueChange={none} ariaLabel="Name" />
      </Row>
    ))),
    ...SIZES.map((s) => cell(`input-off-${s}`, 1100, 44, (
      <Row>
        <Input size={s} invalid {...said} onValueChange={none} ariaLabel="Name" />
        <Input size={s} disabled {...said} ariaLabel="Name" />
        <Input size={s} readOnly {...said} ariaLabel="Name" />
        <Input size={s} invalid placeholder="Customer name" ariaLabel="Name" />
      </Row>
    ))),
    ...SIZES.map((s) => cell(`group-${s}`, 1100, 44, (
      <Row>
        <Input size={s} leadingIcon={glass} placeholder="Search customers" shortcut="⌘K" ariaLabel="Search" />
        <Input size={s} leadingIcon={glass} clearable {...said} onValueChange={none} ariaLabel="Search" />
        <Input size={s} prefix="https://" suffix=".com" value="lantern" onValueChange={none} ariaLabel="Site" />
        <Input size={s} trailingIcon={mail} value="ops@lantern.com" onValueChange={none} ariaLabel="Email" />
      </Row>
    ))),
    ...SIZES.map((s) => cell(`group-off-${s}`, 1100, 44, (
      <Row>
        <Input size={s} invalid leadingIcon={glass} {...said} onValueChange={none} ariaLabel="Name" />
        <Input size={s} disabled prefix="https://" value="lantern" ariaLabel="Site" />
        <Input size={s} readOnly leadingIcon={glass} {...said} ariaLabel="Name" />
        <Input size={s} disabled leadingIcon={glass} {...said} ariaLabel="Name" />
      </Row>
    ))),
    cell('group-more', 1100, 44, (
      <Row>
        <Input shape="pill" leadingIcon={glass} placeholder="Search customers" ariaLabel="Search" />
        <Input shape="pill" {...said} onValueChange={none} ariaLabel="Name" />
      </Row>
    )),
    cell('area', 1100, 140, (
      <Row>
        <TextArea label="Notes" value="" placeholder="Anything the driver should know" />
        <TextArea label="Notes" value={'Ring the bell twice, then wait by the side gate for someone to come down.'} />
        <TextArea label="Query" monospace value={'select *\nfrom orders'} />
        <TextArea label="Notes" rows={2} hint={words} value={'Leave at the desk.'} />
      </Row>
    )),
    cell('area-off', 1100, 140, (
      <Row>
        <TextArea label="Notes" value="" placeholder="Anything the driver should know" problem="Enter a note." />
        <TextArea label="Notes" disabled value={'Leave at the desk.'} />
        <TextArea label="Notes" readOnly value={'Leave at the desk.'} />
      </Row>
    )),
    cell('secret', 1100, 92, (
      <Row>
        <SensitiveField label="Social security number" mask="ssn" value="123456789" showLabel="Show" hideLabel="Hide" />
        <SensitiveField label="Tax number" mask="ssn" valid value="123456789" showLabel="Show" hideLabel="Hide" note="Kept encrypted." reserve={false} />
        <SensitiveField label="Tax number" mask="ssn" disabled value="123456789" showLabel="Show" hideLabel="Hide" />
        <SensitiveField label="Tax number" mask="ssn" value="" showLabel="Show" hideLabel="Hide" problem="Enter nine digits." />
      </Row>
    )),
    ...SIZES.map((s) => cell(`number-${s}`, 1100, 44, (
      <Row>
        <NumberInput size={s} value={24} onValueChange={none} ariaLabel="Seats" />
        <NumberInput size={s} value={1250.5} prefix="$" suffix="USD" onValueChange={none} ariaLabel="Amount" />
        <NumberInput size={s} value={24} invalid onValueChange={none} ariaLabel="Seats" />
        <NumberInput size={s} value={24} disabled ariaLabel="Seats" />
      </Row>
    ))),
    cell('number-more', 1100, 60, (
      <Row>
        <NumberInput value={24} scrubLabel="Seats" onValueChange={none} ariaLabel="Seats" />
        <NumberInput value={24} hideSteppers suffix="kg" onValueChange={none} ariaLabel="Weight" />
      </Row>
    )),
    ...SIZES.map((s) => cell(`password-${s}`, 1100, 44, (
      <Row>
        <PasswordInput size={s} placeholder="Password" ariaLabel="Password" />
        <PasswordInput size={s} value="correct horse" onValueChange={none} ariaLabel="Password" />
        <PasswordInput size={s} value="correct" visible invalid onValueChange={none} ariaLabel="Password" />
        <PasswordInput size={s} value="correct" disabled ariaLabel="Password" />
      </Row>
    ))),
    cell('password-more', 1100, 44, (
      <Row>
        <PasswordInput leadingIcon={<Icon name="lock" size={15} />} value="correct" onValueChange={none} ariaLabel="Password" />
        <PasswordInput copyable visible monospace value="sk-29f1c0" onValueChange={none} ariaLabel="Key" />
        <PasswordInput copyable value="" onValueChange={none} ariaLabel="Key" />
        <div className="nx-password-input" data-slot="password-input" data-size="md"><span className="nx-caps-badge">CAPS</span></div>
      </Row>
    )),
    cell('strength', 1100, 64, (
      <Row>
        <PasswordInput showStrength value="abc" onValueChange={none} ariaLabel="Password" />
        <PasswordInput showStrength value="abcdefgh1!" onValueChange={none} ariaLabel="Password" />
        <PasswordInput showStrength value="Abcdefgh1!" onValueChange={none} ariaLabel="Password" />
        <PasswordInput showStrength value="Abcdefghijk1!" onValueChange={none} ariaLabel="Password" />
      </Row>
    )),
    ...(['sm', 'md', 'lg'] as const).map((s) => cell(`otp-${s}`, 1100, 56, (
      <Row w={350}>
        <OTPInput size={s} value="" onValueChange={none} ariaLabel="Code" />
        <Marked on=".nx-otp-separator ~ .nx-otp-group .nx-otp-slot" attr="data-active">
          <OTPInput size={s} value="482" separatorAfter={3} onValueChange={none} ariaLabel="Code" />
        </Marked>
        <OTPInput size={s} value="482917" invalid onValueChange={none} ariaLabel="Code" />
      </Row>
    ))),
    cell('tokens', 1100, 72, (
      <Row>
        <TokenInput tags={['Freight', 'Cold chain']} onTagsChange={none} ariaLabel="Tags" />
        <TokenInput tags={[]} onTagsChange={none} ariaLabel="Tags" />
        <TokenInput tags={['Freight']} invalid onTagsChange={none} ariaLabel="Tags" />
        <TokenInput tags={['Freight']} disabled ariaLabel="Tags" />
      </Row>
    )),
    cell('file', 1100, 72, (
      <Row>
        <FileField label="Statement" value={null} />
        <FileField label="Statement" value={file('march.csv', 10)} />
        <FileField label="Statements" multiple disabled value={[]} />
      </Row>
    )),
    cell('drop', 1100, 260, (
      <Row w={340}>
        <FileDropzone ariaLabel="Files" />
        <FileDropzone ariaLabel="Files" invalid title="Drop a price list" acceptBadges={['.xlsx', '.csv', '.pdf']} fileName="prices-2027.xlsx" />
        <FileDropzone ariaLabel="Files" disabled accept=".csv" maxSize={5000000} maxFiles={3} />
      </Row>
    )),
    cell('drop-small', 1100, 96, (
      <Row w={520}>
        <FileDropzone ariaLabel="Files" compact />
        <FileDropzone ariaLabel="Files" compact title="Import contacts" acceptBadges={['.csv', '.vcf']} buttonLabel="Browse" />
      </Row>
    )),
    cell('drop-over', 340, 200, <Marked on=".nx-dropzone" attr="data-drag-over" value="true"><FileDropzone ariaLabel="Files" /></Marked>),
    cell('files', 1100, 170, (
      <Row w={520}>
        <FileDropzone ariaLabel="Files" compact value={[file('march-statement.csv', 18432)]} />
      </Row>
    )),
  ],
  parts,
});
