import type { ReactNode } from 'react';
import { ActionBar, Columns, ReviewList, StepHeader } from '@mistriwork/ui/FormParts.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { TextField } from '@mistriwork/ui/TextField.js';
import { Button, FormActions, FormColumns, FormSection, Input } from '@mistriwork/ui/primitives.js';
import { area, cell, prose, type PartSpec } from '../lib/area.ts';

const none = () => {};
const Field = ({ label, value = '', ...more }: { label: string; value?: string; hint?: string; problem?: string; readOnly?: boolean }) => (
  <TextField label={label} value={value} onValueChange={none} {...more} />
);
const Box = ({ label, value = '' }: { label: string; value?: string }) => <Input label={label} value={value} onValueChange={none} />;
const back = { label: 'Back', onClick: none };
const go = { label: 'Continue', onClick: none };
const save = <><Button variant="ghost">Cancel</Button><Button variant="primary">Save changes</Button></>;
const LEAD = 'This helps us pre-qualify you for vehicles in your budget.';
const TOLD = 'Shown on every quote and invoice you send, and on the page a client signs.';
const Gap = ({ children }: { children: ReactNode }) => <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>{children}</div>;

const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const parts: Record<string, PartSpec> = {
  STEP: { sel: at('step', '[data-slot=step-header]') },
  STEP_TITLE: prose(at('step', 'h1')),
  STEP_TITLE_LOW: prose(at('step-low', 'h2')),
  STEP_LEAD: prose(at('step', '[data-slot=step-lead]')),
  STEP_MARK: { sel: at('step-mark', '[data-slot=step-mark]') },
  STEP_GLYPH: { sel: at('step-mark', '[data-slot=step-mark] svg') },
  BAR: { sel: at('bar', '[data-slot=action-bar]') },
  BAR_GLYPH: { sel: at('bar-icons', '[data-slot=action-bar] svg') },
  COLUMNS: { sel: at('columns', '[data-slot=columns]') },
  COLUMNS_FREE: { sel: at('columns-free', '[data-slot=columns]') },
  REVIEW: { sel: at('review', '[data-slot=review-list]') },
  REVIEW_ROW: { sel: at('review', '[data-slot=review-list] > div:nth-child(1)') },
  REVIEW_NEXT: { sel: at('review', '[data-slot=review-list] > div:nth-child(2)') },
  REVIEW_FIELD: { sel: at('review', '[data-slot=review-list] > div:nth-child(1) > :nth-child(1)') },
  REVIEW_CONTROL: { sel: at('review', '[data-slot=review-list] > div:nth-child(1) > :nth-child(2)') },
  SECTION: { sel: at('section', '.nx-form-section') },
  SECTION_NEXT: { sel: at('sections', '.nx-form-section:nth-child(2)') },
  SECTION_STACKED: { sel: at('section-stacked', '.nx-form-section') },
  SECTION_INTRO: { sel: at('section', '.nx-form-section-intro') },
  SECTION_HEADING: { sel: at('section', '.nx-form-section-heading-group') },
  SECTION_TITLE: prose(at('section', '.nx-form-section-title')),
  SECTION_SAID: prose(at('section', '.nx-form-section-description')),
  SECTION_BODY: { sel: at('section', '.nx-form-section-body') },
  SECTION_FIELDS: { sel: at('section', '.nx-form-section-fields') },
  SECTION_FOOT: { sel: at('section', '.nx-form-section-footer') },
  GRID_SM: { sel: at('grid-3', '.nx-form-columns') },
  GRID_MD: { sel: at('grid-2', '.nx-form-columns') },
  GRID_LG: { sel: at('grid-4', '.nx-form-columns') },
  ACTIONS: { sel: at('actions', '.nx-form-actions') },
  ACTIONS_BARE: { sel: at('actions-start', '.nx-form-actions') },
  ACTIONS_STICKY: { sel: at('actions-sticky', '.nx-form-actions') },
};

export default area({
  name: 'forms',
  cells: [
    cell('step', 560, 90, <StepHeader title="Next, your income." lead={LEAD} />),
    cell('step-bare', 560, 60, <StepHeader title="Next, your income." />),
    cell('step-low', 560, 90, <StepHeader level={2} title="Invite your crew" lead={LEAD} />),
    cell('step-mark', 300, 140, <StepHeader mark={<Icon name="briefcase" size={22} />} title="Where do you work now?" lead={LEAD} />),
    cell('bar', 560, 80, <ActionBar back={back} primary={go} />),
    cell('bar-alone', 560, 80, <ActionBar primary={{ ...go, disabled: true }} />),
    cell('bar-busy', 560, 80, <ActionBar back={back} primary={{ ...go, loading: true, loadingLabel: 'Saving' }} />),
    cell('bar-icons', 560, 80, (
      <ActionBar back={{ ...back, icon: <Icon name="arrow-left" size={16} /> }} primary={{ ...go, icon: <Icon name="arrow-right" size={16} /> }} />
    )),
    cell('columns', 560, 110, <Columns cols="1fr 1.4fr"><Field label="Phone" value="(678) 678-6781" /><Field label="Born" value="04/12/1988" /></Columns>),
    cell('columns-free', 560, 110, <Columns><Field label="City" value="Marlow" /><Field label="State" value="GA" /><Field label="Zip" value="30301" /></Columns>),
    cell('columns-wrap', 300, 200, <Columns><Field label="City" value="Marlow" /><Field label="State" value="GA" /><Field label="Zip" value="30301" /></Columns>),
    cell('review', 560, 230, (
      <ReviewList label="Your answers">
        <Field label="Employer" value="Northwind" readOnly />
        <Field label="Monthly income" value="$2,500" readOnly />
      </ReviewList>
    )),
    cell('section', 860, 330, (
      <FormSection title="Company profile" description={TOLD} aside={<Button size="sm">Preview</Button>} footer={save}>
        <Box label="Company name" value="Lantern Freight" />
        <Box label="Website" value="lanternfreight.com" />
      </FormSection>
    )),
    cell('section-stacked', 560, 330, (
      <FormSection layout="stacked" title="Company profile" description={TOLD} footer={save}>
        <Box label="Company name" value="Lantern Freight" />
        <Box label="Website" value="lanternfreight.com" />
      </FormSection>
    )),
    cell('section-bare', 560, 160, <FormSection><Box label="Company name" value="Lantern Freight" /><Box label="Website" /></FormSection>),
    cell('sections', 860, 360, (
      <div>
        <FormSection title="Company profile" description="The name your clients know."><Box label="Company name" value="Lantern Freight" /></FormSection>
        <FormSection title="Billing address"><Box label="Street" value="12 Marlow Street" /></FormSection>
        <FormSection bordered={false} title="Tax"><Box label="VAT number" /></FormSection>
      </div>
    )),
    cell('grid-2', 560, 160, <FormColumns><Box label="First name" value="Maya" /><Box label="Last name" value="Chen" /><Box label="Email" value="maya@northwind.com" /></FormColumns>),
    cell('grid-3', 560, 80, <FormColumns columns={3} gap="sm"><Box label="City" value="Marlow" /><Box label="State" value="GA" /><Box label="Zip" value="30301" /></FormColumns>),
    cell('grid-4', 860, 80, <FormColumns columns={4} gap="lg"><Box label="Day" value="12" /><Box label="Month" value="April" /><Box label="Year" value="1988" /><Box label="Zone" value="EST" /></FormColumns>),
    cell('grid-end', 560, 80, <FormColumns align="end"><Box label="Coupon" value="SPRING" /><Button>Apply</Button></FormColumns>),
    cell('grid-1', 260, 160, <FormColumns columns={1}><Box label="City" value="Marlow" /><Box label="State" value="GA" /></FormColumns>),
    cell('actions', 560, 70, <FormActions>{save}</FormActions>),
    cell('actions-start', 560, 70, <FormActions align="start" bordered={false}>{save}</FormActions>),
    cell('actions-between', 560, 70, <FormActions align="between">{save}</FormActions>),
    cell('actions-sticky', 560, 70, <FormActions sticky>{save}</FormActions>),
    cell('form', 560, 460, (
      <Gap>
        <StepHeader title="Tell us where you work" lead={LEAD} />
        <Columns><Field label="Employer" value="Northwind" /><Field label="Monthly income" value="25" problem="Enter an amount over $500." /></Columns>
        <Field label="Work email" hint="We only write to confirm." />
        <ActionBar back={back} primary={go} />
      </Gap>
    )),
  ],
  parts,
});
