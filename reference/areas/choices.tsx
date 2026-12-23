import type { ReactNode } from 'react';
import { Checkbox, CheckCards, ChoiceCards, Consent, YesNo } from '@mistriwork/ui/Choices.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { Slider } from '@mistriwork/ui/Slider.js';
import { Switch } from '@mistriwork/ui/Switch.js';
import { BulkActionBar, Button, Chip, SegmentedControl, Toggle, ToggleGroup, Toolbar } from '@mistriwork/ui/primitives.js';
import { CheckboxGroup, RadioGroup, RangeSlider, Rating } from '@mistriwork/ui/primitives.js';
import { area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

const row = { display: 'flex', gap: 16, alignItems: 'center' } as const;
const col = { display: 'grid', gap: 12 } as const;
const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const Row = ({ children }: { children: ReactNode }) => <div style={row}>{children}</div>;
const none = () => {};

const SHIP = [
  { value: 'standard', label: 'Standard', description: 'Three to five days' },
  { value: 'express', label: 'Express', description: 'Next working day' },
  { value: 'pickup', label: 'Pickup', description: 'Closed this week', disabled: true },
];
const TRADES = [
  { value: 'wiring', label: 'Wiring', icon: <Icon name="lightning" size={20} /> },
  { value: 'plumbing', label: 'Plumbing', icon: <Icon name="drop" size={20} /> },
  { value: 'paint', label: 'Painting', icon: <Icon name="palette" size={20} /> },
  { value: 'none', label: 'None of these' },
];
const VIEWS = [
  { value: 'list', label: 'List', icon: <Icon name="list" /> },
  { value: 'board', label: 'Board', icon: <Icon name="kanban" />, count: 12 },
  { value: 'table', label: 'Table', icon: <Icon name="table" />, disabled: true },
];
const PLAIN = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];
const TONES = [undefined, 'neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const VARIANTS = ['default', 'outline', 'ghost'] as const;
const ACTS = ['primary', 'secondary', 'soft', 'outline', 'ghost', 'danger', 'danger-soft'] as const;
const BARS = ['surface', 'subtle', 'plain'] as const;
const parts: Record<string, PartSpec> = {};
const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const put = (name: string, spec: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = typeof spec === 'string' ? { sel: spec } : spec; };
const placeholder = (sel: string): PartSpec => ({ sel, pseudo: '::placeholder' as never });
const ON = ['off', 'on', 'some'] as const;

/* The box to tick, its three marks in every size, then the same held. Series: size, then mark. */
const box = (size: string, n: number) => at(`box-${size}`, `[data-slot=checkbox]:nth-of-type(${n})`);
for (const s of SIZES) ON.forEach((mark, i) => put(`box_${s}_${mark}`, live(box(s, i + 1))));
for (const s of SIZES) ON.forEach((mark, i) => put(`box_held_${s}_${mark}`, box(s, i + 4)));
for (const s of SIZES) put(`tick_${s}`, before(`${box(s, 2)} [data-slot=checkbox-indicator]`));
for (const s of SIZES) put(`tick_held_${s}`, before(`${box(s, 5)} [data-slot=checkbox-indicator]`));
put('box_bad', live(at('check', '[data-slot=field]:nth-child(3) [data-slot=checkbox]')));
put('box_bad_on', live(at('check', '[data-slot=field]:nth-child(5) [data-slot=checkbox]')));

/* A field's frame: beside a box to tick, over a control of the kit, and over one of the primitives. */
const nth = (n: number, sel: string) => at('check', `[data-slot=field]:nth-child(${n}) ${sel}`);
put('check_field', at('check', '[data-slot=field]:nth-child(1)'));
put('check_copy', nth(1, '[data-slot=field-head]').replace(/ \[data-slot=field-head\]$/, ' > div'));
put('check_head', nth(2, '[data-slot=field-head]'));
put('check_label', prose(nth(1, '[data-slot=field-label]')));
put('check_label_required', prose(nth(2, '[data-slot=field-label]')));
put('check_label_bad', prose(nth(3, '[data-slot=field-label]')));
put('check_label_held', prose(nth(4, '[data-slot=field-label]')));
put('check_required', nth(2, '[data-slot=field-required]'));
put('check_optional', nth(3, '[data-slot=field-optional]'));
put('check_hint', prose(nth(2, '[data-slot=field-description]')));
put('check_error', prose(nth(3, '[data-slot=field-error]')));
put('check_reserve', nth(1, '[data-slot=field-reserve]'));
put('consent_label', prose(at('consent', '[data-slot=field-label]')));
for (const [name, id, held] of [['kit', 'cards', 'slider-off'], ['set', 'check-group', 'rating-field']] as const) {
  const top = name === 'kit' ? '' : '> [data-slot=field] > [data-slot=field-head] ';
  put(`${name}_field`, at(id, '> [data-slot=field]'));
  put(`${name}_head`, at(id, '> [data-slot=field] > [data-slot=field-head]'));
  put(`${name}_label`, at(id, `${top}[data-slot=field-label]`));
  put(`${name}_label_held`, at(held, '[data-slot=field-label]'));
}
put('kit_label_bad', at('cards-many', '[data-slot=field-label]'));
put('kit_hint', prose(at('cards', '[data-slot=field-description]')));
put('kit_error', prose(at('cards-many', '[data-slot=field-error]')));
put('kit_reserve', at('cards', '[data-slot=field-reserve]'));
put('kit_required', at('cards-required', '[data-slot=field-required]'));
put('kit_label_required', at('cards-required', '[data-slot=field-label]'));
put('set_label_required', at('radio-group', '[data-slot=field-label]'));
put('set_words', at('radio-group', '[data-slot=field-head] > div'));
put('set_required', at('radio-group', '[data-slot=field-required]'));
put('set_body', at('check-group', '> [data-slot=field] > [data-slot=field-head] + div'));
put('set_hint', prose(at('check-group', '> [data-slot=field] > div > [data-slot=field-description]')));
put('set_error', prose(at('radio-group', '[data-slot=field-error]')));
put('ticks_col', at('check-group', '[data-slot=checkbox-group]'));
put('ticks_row', at('check-row', '[data-slot=checkbox-group]'));

/* One of several, as a round button: loose, all held, and one held among the rest. */
const pick = (id: string, n: number, sel = '') => at(id, `[data-slot=radio-group] > label:nth-of-type(${n}) ${sel}`);
put('radio_off', live(pick('radio-row', 1, '[data-slot=radio]')));
put('radio_on', live(pick('radio-row', 2, '[data-slot=radio]')));
put('radio_held_off', pick('radio-off', 1, '[data-slot=radio]'));
put('radio_held_on', pick('radio-off', 2, '[data-slot=radio]'));
put('radio_lost_off', pick('radio-row', 3, '[data-slot=radio]'));
put('radio_lost_on', pick('radio-lost', 3, '[data-slot=radio]'));
put('radio_bad_off', live(pick('radio-group', 2, '[data-slot=radio]')));
put('radio_bad_on', live(pick('radio-group', 1, '[data-slot=radio]')));
put('radio_bad_lost', pick('radio-group', 3, '[data-slot=radio]'));
put('radio_dot', pick('radio-row', 2, '[data-slot=radio-indicator]'));
put('radio_dot_held', pick('radio-off', 2, '[data-slot=radio-indicator]'));
put('radio_dot_lost', pick('radio-lost', 3, '[data-slot=radio-indicator]'));
put('radio_row', pick('radio-group', 1));
put('radio_copy', pick('radio-group', 1, '> span'));
put('radio_label', prose(pick('radio-group', 1, '> span > span:nth-child(1)')));
put('radio_label_lost', prose(pick('radio-group', 3, '> span > span:nth-child(1)')));
put('radio_hint', prose(pick('radio-group', 1, '> span > span:nth-child(2)')));
put('radio_hint_lost', prose(pick('radio-group', 3, '> span > span:nth-child(2)')));
put('radios_col', at('radio-group', '[data-slot=radio-group]'));
put('radios_row', at('radio-row', '[data-slot=radio-group]'));

/* The same as cards, with a dot, and as a pair without one. */
const card = (id: string, n: number, sel = '') => at(id, `[data-slot=choice]:nth-of-type(${n}) ${sel}`);
for (const [name, id, off, on] of [['card', 'cards', 1, 2], ['pair', 'yesno', 2, 1]] as const) {
  put(`${name}_off`, live(card(id, off).trim()));
  put(`${name}_on`, live(card(id, on).trim()));
  put(`${name}_ring_off`, live(card(id, off).trim(), { on: card(id, off, '[data-slot=radio]') }));
  put(`${name}_ring_on`, live(card(id, on).trim(), { on: card(id, on, '[data-slot=radio]') }));
  put(`${name}_label_off`, prose(card(id, off, '[data-slot=choice-label]')));
  put(`${name}_label_on`, prose(card(id, on, '[data-slot=choice-label]')));
  put(`${name}_row`, at(id, '[data-slot=radio-group]'));
}
put('card_dot_off', before(card('cards', 1).trim()));
put('card_dot_on', before(card('cards', 2).trim()));
put('card_icon_off', card('cards', 1, '[data-slot=choice-icon] svg'));
put('card_icon_on', card('cards', 2, '[data-slot=choice-icon] svg'));

/* Cards of which several may be on: off, on, then the same held. */
const TILE = '[data-slot=check-cards-card]';
for (const [name, id, on, off] of [['tile', 'check-cards', 1, 2], ['tile_held', 'check-cards-held', 1, 2]] as const)
  for (const [mark, n] of [['off', off], ['on', on]] as const) {
    const one = at(id, `${TILE}:nth-child(${n})`);
    put(`${name}_${mark}`, name === 'tile' ? live(one) : one);
    put(`${name}_box_${mark}`, `${one} [data-slot=checkbox]`);
    put(`${name}_label_${mark}`, prose(`${one} [data-slot=choice-label]`));
    put(`${name}_hint_${mark}`, prose(`${one} [data-slot=choice-hint]`));
    put(`${name}_icon_${mark}`, `${one} [data-slot=choice-icon] svg`);
    put(`${name}_tick_${mark}`, before(at(id, `${TILE}:nth-child(${on}) [data-slot=checkbox-indicator]`)));
  }
put('tiles', at('check-cards', '[data-slot=check-cards]'));
put('tiles_fit', at('check-cards-brief', '[data-slot=check-cards]'));

/* The switch: every size, off and on, then held, then busy. */
const flip = (s: string, n: number) => at(`switch-${s}`, `[data-slot=switch-row]:nth-child(${n}) [data-slot=switch]`);
for (const [name, from] of [['switch', 1], ['switch_held', 3], ['switch_busy', 5]] as const)
  for (const s of SIZES)
    for (const n of [0, 1]) put(`${name}_${s}_${ON[n]}`, name === 'switch' ? live(flip(s, from + n)) : flip(s, from + n));
for (const [name, from] of [['thumb', 1], ['thumb_held', 3], ['thumb_busy', 5]] as const)
  for (const s of SIZES)
    for (const n of [0, 1]) put(`${name}_${s}_${ON[n]}`, name === 'thumb' ? live(`${flip(s, from + n)} [data-slot=switch-thumb]`, { on: flip(s, from + n) }) : `${flip(s, from + n)} [data-slot=switch-thumb]`);
put('switch_row', at('switch-row', '[data-slot=switch-row]:nth-child(2)'));
put('switch_copy', at('switch-row', '[data-slot=switch-row]:nth-child(2) [data-slot=switch-copy]'));
put('switch_label', prose(at('switch-row', '[data-slot=switch-row]:nth-child(2) label')));
put('switch_label_held', prose(at('switch-row', '[data-slot=switch-row]:nth-child(4) label')));
put('switch_hint', prose(at('switch-row', '[data-slot=switch-row]:nth-child(2) [data-slot=switch-description]')));
put('switch_hint_held', prose(at('switch-row', '[data-slot=switch-row]:nth-child(4) [data-slot=switch-description]')));

/* An amount on a line. The browser's own range draws its line and handle in parts no script can read, so the tones they
   are drawn in stand in a cell of their own. */
put('slider_readout', at('slider', '[data-slot=slider-readout]'));
put('slider_readout_held', at('slider-off', '[data-slot=slider-readout]'));
put('slider_range', live(at('slider', 'input[data-kind=range]')));
put('slider_range_held', at('slider-off', 'input[data-kind=range]'));
put('slider_ends', at('slider', '[data-slot=slider-ends]'));
put('slider_end', at('slider', '[data-slot=slider-ends] span'));
put('slider_end_held', at('slider-off', '[data-slot=slider-ends] span'));
put('slider_wrap', live(at('slider-edit', '[data-slot=slider-input-wrap]'), { within: true }));
put('slider_input', live(at('slider-edit', '[data-slot=slider-input]')));
put('slider_affix', at('slider-edit', '[data-slot=slider-affix]'));
put('handle', at('tones', 'i:nth-child(1)'));
put('handle_held', at('tones', 'i:nth-child(2)'));
put('line', at('tones', 'i:nth-child(3)'));
put('line_held', at('tones', 'i:nth-child(4)'));
put('on_accent', at('tones', 'i:nth-child(5)'));
for (const [name, id] of [['span', 'range'], ['span_held', 'range-off']] as const) {
  const root = name === 'span' ? '[data-slot=field] > div:nth-child(2) > div' : '> div';
  put(name, at(id, root));
  put(`${name}_boxes`, at(id, `${root} > div:nth-child(1)`));
  put(`${name}_box`, name === 'span' ? live(at(id, `${root} label`), { within: true }) : at(id, `${root} label:nth-of-type(1)`));
  put(`${name}_input`, name === 'span' ? live(at(id, `${root} label input`)) : at(id, `${root} label:nth-of-type(1) input`));
  put(`${name}_affix`, at(id, `${root} label:nth-of-type(1) span`));
  put(`${name}_dash`, at(id, `${root} > div:nth-child(1) > span`));
  put(`${name}_control`, at(id, '[data-slot=slider-control]'));
  put(`${name}_track`, at(id, '[data-slot=slider-track]'));
  put(`${name}_fill`, at(id, '[data-slot=slider-indicator]'));
  put(`${name}_thumb`, name === 'span' ? live(at(id, '[data-slot=slider-thumb]'), { on: at(id, '[data-slot=slider-thumb-input]') }) : at(id, '[data-slot=slider-thumb]'));
  put(`${name}_end`, at(id, `${root} > div:last-child > span`));
}

/* Stars: the one under, the lit one over it, its place in the row, and how much it says. */
for (const s of SIZES) {
  const root = at(`rating-${s}`, '[data-slot=rating]');
  put(`star_${s}`, `${root} > [data-slot=rating-item]:nth-of-type(1) > span > svg`);
  put(`star_lit_${s}`, `${root} > [data-slot=rating-item]:nth-of-type(1) > span > span`);
  put(`stars_${s}`, root);
  put(`star_hit_${s}`, live(`${root} > [data-slot=rating-item]:nth-of-type(1) > [data-slot=rating-radio]`));
}
put('stars_row', at('rating-md', '[data-slot=rating]').replace(/ \[data-slot=rating\]$/, ' > div > div'));
put('stars_value', at('rating-md', '[data-slot=rating] + span'));
for (const s of SIZES) put(`star_under_${s}`, before(at(`rating-${s}`, '[data-slot=rating-item]:nth-of-type(1)')));
put('star_under_held', before(at('rating-field', '[data-slot=rating-item]:nth-of-type(1)')));
put('star_held', at('rating-field', '[data-slot=rating-item]:nth-of-type(1) > span > svg'));
put('star_lit_held', at('rating-field', '[data-slot=rating-item]:nth-of-type(1) > span > span'));

/* One of a few, side by side. */
const seg = (id: string, n: number, sel = '') => at(id, `[data-slot=segmented-control-item]:nth-of-type(${n}) ${sel}`).trim();
for (const s of SIZES) {
  put(`segments_${s}`, at(`segment-${s}`, '[data-slot=segmented-control]'));
  put(`segment_${s}_off`, live(seg(`segment-${s}`, 2)));
  put(`segment_${s}_on`, live(seg(`segment-${s}`, 1)));
  put(`segment_${s}_held`, seg(`segment-${s}`, 3));
  put(`segment_${s}_words`, seg(`segment-${s}`, 2, '> span:nth-child(2)'));
  put(`segment_${s}_icon`, seg(`segment-${s}`, 2, 'svg'));
  put(`segment_${s}_count`, seg(`segment-${s}`, 2, '> span:nth-child(3)'));
}
put('segment_count_on', seg('segment-count', 2, '> span:last-child'));
put('segments_held', at('segment-off', '[data-slot=segmented-control]'));
put('segment_held_off', seg('segment-off', 1));
put('segment_held_on', seg('segment-off', 2));
put('segments_tall', at('segment-tall', '[data-slot=segmented-control]'));
put('segment_tall_off', seg('segment-tall', 1));

/* A button that stays down. Series: size, variant, up or down. */
const tog = (s: string, n: number, sel = '') => at(`toggle-${s}`, `[data-slot=toggle]:nth-of-type(${n}) ${sel}`).trim();
for (const s of SIZES) VARIANTS.forEach((v, i) => [0, 1].forEach((n) => put(`toggle_${s}_${v}_${ON[n]}`, live(tog(s, i * 2 + n + 1)))));
for (const s of SIZES) {
  put(`toggle_${s}_square_off`, live(tog(s, 7)));
  put(`toggle_${s}_square_on`, live(tog(s, 8)));
  put(`toggle_${s}_square_icon`, tog(s, 7, 'svg'));
  put(`toggle_${s}_icon`, tog(s, 1, 'svg'));
}
VARIANTS.forEach((v, i) => [0, 1].forEach((n) => put(`toggle_held_${v}_${ON[n]}`, tog('held', i * 2 + n + 1))));
const mark = (n: number) => at('toggle-group', `[data-slot=toggle-group]:nth-child(1) [data-slot=toggle]:nth-of-type(${n})`);
put('marks', at('toggle-group', '[data-slot=toggle-group]'));
put('mark_first', mark(1));
put('mark_mid', mark(2));
put('mark_last', mark(3));
put('marks_tall', at('toggle-tall', '[data-slot=toggle-group]'));

/* A bar of commands. */
BARS.forEach((v) => put(`bar_${v}`, at(`toolbar-${v}`, '[data-slot=toolbar]')));
put('bar_tall', at('toolbar-tall', '[data-slot=toolbar]'));
put('bar_group', at('toolbar-surface', '[data-slot=toolbar-group]'));
put('bar_rule', at('toolbar-surface', '[data-slot=toolbar-separator]'));
put('bar_rule_tall', at('toolbar-tall', '[data-slot=toolbar-separator]'));
/* Series: size, then every variant a button has. */
for (const s of SIZES) ACTS.forEach((v, i) => put(`bar_act_${s}_${v}`, live(at(`toolbar-acts-${s}`, `[data-slot=toolbar-button]:nth-of-type(${i + 1})`))));
ACTS.forEach((v, i) => put(`bar_held_${v}`, at('toolbar-held', `[data-slot=toolbar-button]:nth-of-type(${i + 1})`)));
put('bar_square', at('toolbar-surface', '[data-slot=toolbar-group] > :nth-child(1)'));
put('bar_square_icon', at('toolbar-surface', '[data-slot=toolbar-group] > :nth-child(1) svg'));
put('bar_link', live(at('toolbar-surface', '[data-slot=toolbar-link]')));
put('bar_input', live(at('toolbar-surface', '[data-slot=toolbar-input]')));
put('bar_input_ghost', placeholder(at('toolbar-surface', '[data-slot=toolbar-input]')));

/* What can be done with what is picked. */
put('bulk', at('bulk', '[data-slot=action-bar]'));
put('bulk_float', at('bulk-float', '[data-slot=action-bar]'));
put('bulk_said', at('bulk', '[data-slot=action-bar] > div:nth-child(1)'));
put('bulk_count', at('bulk', '[data-slot=action-bar] > div:nth-child(1) > span:nth-child(1)'));
put('bulk_label', at('bulk', '[data-slot=action-bar] > div:nth-child(1) > span:nth-child(2)'));
put('bulk_clear', live(at('bulk', '[data-slot=action-bar] button[aria-label="Clear selection"]')));
put('bulk_rule', at('bulk', '[data-slot=action-bar] > div:nth-child(1) > span[aria-hidden]:last-child'));
put('bulk_acts', at('bulk', '[data-slot=action-bar] > div:nth-child(2)'));

/* A word that can be on, off or taken away. Series: size, tone, off or on. */
const TONE_NAMES = TONES.map((tone) => tone ?? 'bare');
for (const s of ['sm', 'md'] as const)
  TONE_NAMES.forEach((tone, i) => ['', '-on'].forEach((on, n) => put(`chip_${s}_${tone}_${ON[n]}`, live(at(`chip-${s}${on}`, `[data-slot=chip]:nth-of-type(${i + 1})`)))));
for (const s of ['sm', 'md'] as const)
  TONE_NAMES.forEach((tone, i) => ['', '-on'].forEach((on, n) => put(`chip_held_${s}_${tone}_${ON[n]}`, at(`chip-held-${s}${on}`, `[data-slot=chip]:nth-of-type(${i + 1})`))));
for (const s of ['sm', 'md'] as const) {
  const more = (n: number, sel: string) => at(`chip-more-${s}`, `[data-slot=chip]:nth-child(${n}) ${sel}`);
  put(`chip_${s}_icon`, more(1, 'svg'));
  put(`chip_${s}_count`, live(more(1, 'span:last-child'), { on: more(1, '').trim() }));
  put(`chip_${s}_count_on`, live(more(2, 'span:last-child'), { on: more(2, '').trim() }));
  put(`chip_${s}_count_held`, more(3, 'span:last-child'));
  put(`chip_${s}_count_held_on`, more(4, 'span:last-child'));
  put(`chip_${s}_pill`, more(5, '').trim());
  put(`chip_${s}_body`, live(more(6, '> button:nth-child(1)')));
  put(`chip_${s}_drop`, live(more(5, '> button')));
  put(`chip_${s}_drop_on`, live(more(6, '> button:nth-child(2)')));
  put(`chip_${s}_drop_held`, more(7, '> button'));
}

export default area({
  name: 'choices',
  cells: [
    ...SIZES.map((s) =>
      cell(`box-${s}`, 320, 32, (
        <Row>
          <Checkbox size={s} ariaLabel="Off" checked={false} />
          <Checkbox size={s} ariaLabel="On" checked />
          <Checkbox size={s} ariaLabel="Some" checked="indeterminate" />
          <Checkbox size={s} ariaLabel="Off" checked={false} disabled />
          <Checkbox size={s} ariaLabel="On" checked disabled />
          <Checkbox size={s} ariaLabel="Some" checked="indeterminate" disabled />
        </Row>
      )),
    ),
    cell('check', 360, 270, (
      <div style={col}>
        <Checkbox label="Send a receipt" checked />
        <Checkbox label="Share with the crew" hint="They see the address and the time." checked={false} required />
        <Checkbox label="I have checked the site" problem="Check the site before you start." checked={false} optional="(optional)" />
        <Checkbox label="Lock the job" checked disabled reserve={false} />
        <Checkbox label="Skip the walk-through" problem="Someone has to walk it." checked reserve={false} />
      </div>
    )),
    cell('consent', 420, 110, <Consent label="I agree to the terms of the service agreement, including the parts about late payment, cancellation and the storage of my details." checked />),
    cell('check-group', 420, 260, (
      <CheckboxGroup label="Extras" hint="Choose any." value={['standard']} options={SHIP} onValueChange={none} />
    )),
    cell('check-row', 640, 140, <CheckboxGroup ariaLabel="Extras" orientation="horizontal" value={['express']} options={SHIP.map(({ value, label }) => ({ value, label }))} onValueChange={none} />),
    cell('radio-group', 420, 240, <RadioGroup label="Delivery" required error="Choose how it ships." value="standard" options={SHIP} onValueChange={none} />),
    cell('radio-row', 640, 40, <RadioGroup ariaLabel="Delivery" orientation="horizontal" value="express" options={SHIP.map(({ value, label, disabled }) => ({ value, label, disabled }))} onValueChange={none} />),
    cell('radio-lost', 640, 40, <RadioGroup ariaLabel="Delivery" orientation="horizontal" value="pickup" options={SHIP.map(({ value, label, disabled }) => ({ value, label, disabled }))} onValueChange={none} />),
    cell('radio-off', 320, 170, <RadioGroup ariaLabel="Delivery" disabled value="express" options={SHIP} onValueChange={none} />),
    cell('cards', 640, 170, <ChoiceCards label="Trade" hint="One trade each visit." options={TRADES} value={['plumbing']} />),
    cell('cards-required', 640, 140, <ChoiceCards label="Trade" required options={TRADES.slice(0, 2)} value={[]} />),
    cell('cards-many', 640, 230, <ChoiceCards label="Trades" multiple exclusive="none" problem="Pick one more." options={TRADES} value={['wiring', 'paint']} />),
    cell('yesno', 360, 110, <YesNo label="Is the power off?" yes="Yes" no="No" value="yes" />),
    cell('yesno-bare', 360, 110, <YesNo label="Is the power off?" problem="Say yes or no." yes="Yes" no="No" value="" />),
    cell('check-cards', 640, 190, (
      <CheckCards ariaLabel="Checks" onToggle={none} cards={[
        { key: 'a', label: 'Smoke alarm', help: 'Test the button', icon: <Icon name="bell" size={20} />, on: true },
        { key: 'b', label: 'Fuse box', help: 'Label every fuse', icon: <Icon name="lightning" size={20} />, on: false },
        { key: 'c', label: 'Water main', on: true },
      ]} />
    )),
    cell('check-cards-held', 640, 190, (
      <CheckCards ariaLabel="Checks" disabled onToggle={none} cards={[
        { key: 'a', label: 'Smoke alarm', help: 'Test the button', icon: <Icon name="bell" size={20} />, on: true },
        { key: 'b', label: 'Fuse box', help: 'Label every fuse', icon: <Icon name="lightning" size={20} />, on: false },
        { key: 'c', label: 'Water main', on: true },
      ]} />
    )),
    cell('check-cards-off', 640, 90, <CheckCards ariaLabel="Checks" disabled fit="short" onToggle={none} cards={[{ key: 'a', label: 'Mon', on: true }, { key: 'b', label: 'Tue', on: false }, { key: 'c', label: 'Wed', on: false }]} />),
    cell('check-cards-brief', 640, 90, <CheckCards ariaLabel="Checks" fit="brief" onToggle={none} cards={[{ key: 'a', label: 'Mornings', on: true }, { key: 'b', label: 'Afternoons', on: false }, { key: 'c', label: 'Evenings', on: false }]} />),
    ...SIZES.map((s) =>
      cell(`switch-${s}`, 420, 36, (
        <Row>
          <Switch size={s} ariaLabel="Off" checked={false} />
          <Switch size={s} ariaLabel="On" checked />
          <Switch size={s} ariaLabel="Off" checked={false} disabled />
          <Switch size={s} ariaLabel="On" checked disabled />
          <Switch size={s} ariaLabel="Off" checked={false} loading />
          <Switch size={s} ariaLabel="On" checked loading />
        </Row>
      )),
    ),
    cell('switch-row', 420, 210, (
      <div style={col}>
        <Switch label="Text the client" checked />
        <Switch label="Weekly summary" description="Sent on Monday at eight." checked={false} />
        <Switch label="Away mode" description="Calls go to the desk." controlPosition="end" checked />
        <Switch label="Night rate" description="Not on this plan." disabled checked={false} />
      </div>
    )),
    cell('slider', 360, 185, <Slider label="Budget" format="money" min={0} max={5000} value={1800} step={100} hint="Materials only." />),
    cell('slider-edit', 360, 170, <Slider label="Deposit" format="percent" editable min={0} max={100} value={35} />),
    cell('slider-off', 360, 170, <Slider label="Budget" min={0} max={5000} value={1800} disabled />),
    cell('tones', 360, 40, (
      <div style={{ ...row, gap: 12 }}>
        {[1, 0.5].map((opacity) => <i key={opacity} style={{ display: 'block', boxSizing: 'border-box', width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--m-accent)', background: 'var(--m-surface)', boxShadow: 'var(--m-shadow-control)', opacity }} />)}
        {[1, 0.5].map((opacity) => <i key={opacity} style={{ display: 'block', width: 60, height: 4, borderRadius: 2, background: 'var(--m-line-strong)', color: 'var(--m-accent)', opacity }} />)}
        <i style={{ display: 'block', width: 18, height: 18, background: 'var(--m-on-accent)' }} />
      </div>
    )),
    cell('range', 360, 130, <RangeSlider label="Price" format="money" min={0} max={1000} value={[200, 750]} />),
    cell('range-bare', 360, 60, <RangeSlider ariaLabel="Price" inputs={false} min={0} max={100} value={[20, 75]} />),
    cell('range-off', 360, 100, <RangeSlider ariaLabel="Price" format="percent" disabled min={0} max={100} value={[20, 75]} />),
    ...SIZES.map((s) => cell(`rating-${s}`, 420, 36, (
      <Row>
        <Rating size={s} ariaLabel="Score" value={3} onValueChange={none} showValue />
        <Rating size={s} ariaLabel="Score" value={2.5} allowHalf onValueChange={none} />
      </Row>
    ))),
    cell('rating-field', 360, 90, <Rating label="Quality" hint="Five is best." value={4} disabled />),
    ...SIZES.map((s) => cell(`segment-${s}`, 760, 44, (
      <Row>
        <SegmentedControl size={s} ariaLabel="View" value="list" options={VIEWS} />
        <SegmentedControl size={s} ariaLabel="Range" value="week" options={PLAIN} />
      </Row>
    ))),
    cell('segment-count', 420, 44, <SegmentedControl ariaLabel="View" value="board" options={VIEWS} />),
    cell('segment-block', 420, 44, <SegmentedControl block ariaLabel="Range" value="week" options={PLAIN} />),
    cell('segment-off', 420, 44, <SegmentedControl disabled ariaLabel="Range" value="week" options={PLAIN} />),
    cell('segment-tall', 200, 130, <SegmentedControl orientation="vertical" ariaLabel="Range" value="week" options={PLAIN} />),
    cell('segment-many', 700, 44, <SegmentedControl ariaLabel="Range" value="week" options={[...PLAIN, { value: 'quarter', label: 'Quarter' }, { value: 'year', label: 'Year' }]} />),
    ...SIZES.map((s) => cell(`toggle-${s}`, 1000, 48, (
      <Row>
        {VARIANTS.map((variant) => [
          <Toggle key={`${variant}0`} variant={variant} size={s} pressed={false} leadingIcon={<Icon name="star" />}>Star</Toggle>,
          <Toggle key={`${variant}1`} variant={variant} size={s} pressed leadingIcon={<Icon name="star" />}>Star</Toggle>,
        ])}
        <Toggle size={s} pressed={false} iconOnly ariaLabel="Pin"><Icon name="push-pin" /></Toggle>
        <Toggle size={s} pressed iconOnly ariaLabel="Pin"><Icon name="push-pin" /></Toggle>
      </Row>
    ))),
    cell('toggle-held', 760, 48, (
      <Row>
        {VARIANTS.map((variant) => [
          <Toggle key={`${variant}0`} variant={variant} pressed={false} disabled leadingIcon={<Icon name="star" />}>Star</Toggle>,
          <Toggle key={`${variant}1`} variant={variant} pressed disabled leadingIcon={<Icon name="star" />}>Star</Toggle>,
        ])}
      </Row>
    )),
    cell('toggle-group', 600, 48, (
      <Row>
        <ToggleGroup multiple ariaLabel="Marks" value={['star', 'pin']} items={[{ value: 'star', label: 'Star', icon: <Icon name="star" /> }, { value: 'flag', label: 'Flag', icon: <Icon name="flag" /> }, { value: 'pin', label: 'Pin', icon: <Icon name="push-pin" />, disabled: true }]} />
        <ToggleGroup size="sm" ariaLabel="Align" value={['left']} items={[{ value: 'left', label: 'Left' }, { value: 'mid', label: 'Middle' }, { value: 'right', label: 'Right' }]} />
      </Row>
    )),
    cell('toggle-tall', 160, 130, <ToggleGroup orientation="vertical" ariaLabel="Align" value={['left']} items={[{ value: 'left', label: 'Left' }, { value: 'mid', label: 'Middle' }, { value: 'right', label: 'Right' }]} />),
    ...BARS.map((variant) => cell(`toolbar-${variant}`, 760, 52, (
      <Row>
        <Toolbar variant={variant} ariaLabel="Edit">
          <Toolbar.Group>
            <Toolbar.Button iconOnly ariaLabel="Link"><Icon name="link" /></Toolbar.Button>
            <Toolbar.Button iconOnly ariaLabel="Image"><Icon name="image" /></Toolbar.Button>
          </Toolbar.Group>
          <Toolbar.Separator />
          <Toolbar.Button>Format</Toolbar.Button>
          <Toolbar.Button variant="secondary">Preview</Toolbar.Button>
          <Toolbar.Link href="#help">Help</Toolbar.Link>
          <Toolbar.Input ariaLabel="Find" placeholder="Find" />
          <Toolbar.Button variant="primary">Publish</Toolbar.Button>
        </Toolbar>
      </Row>
    ))),
    ...SIZES.map((s) => cell(`toolbar-acts-${s}`, 760, 60, (
      <Toolbar ariaLabel="Acts" size={s}>{ACTS.map((v) => <Toolbar.Button key={v} size={s} variant={v}>Publish</Toolbar.Button>)}</Toolbar>
    ))),
    cell('toolbar-held', 760, 52, <Toolbar ariaLabel="Held">{ACTS.map((v) => <Toolbar.Button key={v} disabled variant={v}>Publish</Toolbar.Button>)}</Toolbar>),
    cell('toolbar-tall', 160, 160, (
      <Toolbar orientation="vertical" ariaLabel="Edit">
        <Toolbar.Button iconOnly ariaLabel="Link"><Icon name="link" /></Toolbar.Button>
        <Toolbar.Separator />
        <Toolbar.Button iconOnly ariaLabel="Image"><Icon name="image" /></Toolbar.Button>
      </Toolbar>
    )),
    cell('bulk', 640, 60, <BulkActionBar selectedCount={3} onClearSelection={none}><Button size="sm">Archive</Button><Button size="sm" variant="danger">Delete</Button></BulkActionBar>),
    cell('bulk-float', 640, 80, <BulkActionBar floating label="Unsaved changes"><Button size="sm" variant="primary">Save</Button></BulkActionBar>, true),
    ...(['sm', 'md'] as const).flatMap((s) => [false, true].map((on) => cell(`chip-${s}${on ? '-on' : ''}`, 760, 40, (
      <Row>
        {TONES.map((tone, i) => <Chip key={i} size={s} tone={tone} selected={on} onSelectedChange={none}>{tone ?? 'plain'}</Chip>)}
      </Row>
    )))),
    ...(['sm', 'md'] as const).flatMap((s) => [false, true].map((on) => cell(`chip-held-${s}${on ? '-on' : ''}`, 760, 40, (
      <Row>
        {TONES.map((tone, i) => <Chip key={i} size={s} tone={tone} selected={on} disabled onSelectedChange={none}>{tone ?? 'plain'}</Chip>)}
      </Row>
    )))),
    ...(['sm', 'md'] as const).map((s) => cell(`chip-more-${s}`, 900, 40, (
      <Row>
        <Chip size={s} leadingIcon={<Icon name="tag" />} count={8} onSelectedChange={none}>Repairs</Chip>
        <Chip size={s} selected leadingIcon={<Icon name="tag" />} count={8} onSelectedChange={none}>Repairs</Chip>
        <Chip size={s} disabled count={8} onSelectedChange={none}>Repairs</Chip>
        <Chip size={s} disabled selected count={8} onSelectedChange={none}>Repairs</Chip>
        <Chip size={s} onRemove={none}>Late</Chip>
        <Chip size={s} selected onRemove={none} onSelectedChange={none} count={2}>Late</Chip>
        <Chip size={s} disabled onRemove={none}>Late</Chip>
      </Row>
    ))),
  ],
  parts,
});
