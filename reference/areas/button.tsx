import { Button, type ButtonProps } from '@mistriwork/ui/Button.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { after, area, cell, live, type PartSpec } from '../lib/area.ts';

const row = { display: 'flex', gap: 12, alignItems: 'center' } as const;
const VARIANTS = ['primary', 'secondary', 'soft', 'outline', 'ghost', 'danger', 'danger-soft'] as const;
const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const Row = (props: ButtonProps) => <div style={row}>{VARIANTS.map((v) => <Button key={v} variant={v} {...props}>Save changes</Button>)}</div>;

/* Every variant in every size, at rest, held and busy: consecutive ids, so the widget finds a part by counting. */
const parts: Record<string, PartSpec> = {};
for (const [name, cellId, on] of [['FACE', 'size', true], ['HELD', 'held', false], ['BUSY', 'busy', false]] as const)
  for (const [v, variant] of VARIANTS.entries())
    for (const size of SIZES) {
      const sel = `[data-cell=${cellId}-${size}] button:nth-child(${v + 1})`;
      parts[`${name}_${variant.replace('-', '_')}_${size}`.toUpperCase()] = on ? live(sel) : { sel };
    }
for (const size of SIZES) {
  parts[`GLYPH_${size.toUpperCase()}`] = { sel: `[data-cell=icons-${size}] button:nth-child(4) svg` };
  parts[`ICON_${size.toUpperCase()}`] = { sel: `[data-cell=icons-${size}] [data-slot=button-icon] svg` };
  parts[`SQUARE_${size.toUpperCase()}`] = { sel: `[data-cell=icons-${size}] button:nth-child(4)` };
}
for (const [v, variant] of VARIANTS.entries())
  for (const size of SIZES) parts[`SPIN_${variant.replace('-', '_')}_${size}`.toUpperCase()] = after(`[data-cell=busy-${size}] button:nth-child(${v + 1})`);
parts.PILL = { sel: '[data-cell=pill] button:nth-child(2)' };
parts.SHORTCUT = { sel: '[data-cell=icons-md] kbd' };

export default area({
  name: 'button',
  cells: [
    ...SIZES.map((s) => cell(`size-${s}`, 1100, 52, <Row size={s} />)),
    ...SIZES.map((s) => cell(`held-${s}`, 1100, 52, <Row size={s} disabled />)),
    ...SIZES.map((s) => cell(`busy-${s}`, 1100, 52, <Row size={s} loading />)),
    cell('pill', 1000, 52, <Row shape="pill" />),
    ...SIZES.map((s) =>
      cell(`icons-${s}`, 900, 52, (
        <div style={row}>
          <Button size={s} variant="primary" leadingIcon={<Icon name="plus" />}>New record</Button>
          <Button size={s} trailingIcon={<Icon name="caret-down" />}>Options</Button>
          <Button size={s} shortcut="⌘K">Search</Button>
          <Button size={s} iconOnly ariaLabel="Edit"><Icon name="pencil-simple" /></Button>
          <Button size={s} variant="ghost" iconOnly ariaLabel="More"><Icon name="dots-three" /></Button>
        </div>
      )),
    ),
    cell('block', 320, 52, <Button variant="primary" block>Continue</Button>),
  ],
  parts,
});
