import { useEffect, useRef, type ReactNode } from 'react';
import { createToaster } from '@ui-sdk/react/toast';
import { Button } from '@mistriwork/ui/Button.js';
import { ProgressBar } from '@mistriwork/ui/FormParts.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { Alert, EmptyState, Meter, Skeleton, SkeletonCard, SkeletonText, Toaster } from '@mistriwork/ui/primitives.js';
import { area, cell, live, prose, type PartSpec } from '../lib/area.ts';

const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const SIZES = ['xs', 'sm', 'md', 'lg'] as const;
const TOASTS = ['default', 'info', 'success', 'warning', 'error', 'loading'] as const;
const RADII = ['xs', 'sm', 'md', 'lg', 'full'] as const;
const LONG = 'Shipments leave the depot at six each morning, so an order placed before midnight is on its way the same day.';
const parts: Record<string, string | PartSpec> = {};
const up = (s: string) => s.replace(/-/g, '_').toUpperCase();
const col = (children: ReactNode, gap = 12) => <div style={{ display: 'grid', gap }}>{children}</div>;
const row = (children: ReactNode, gap = 12) => <div style={{ display: 'flex', gap, alignItems: 'center' }}>{children}</div>;

for (const t of TONES) {
  const at = `[data-cell=alert-${t}] .nx-alert`;
  parts[`ALERT_${up(t)}`] = at; parts[`ALERT_ICON_${up(t)}`] = `${at} .nx-alert-icon`; parts[`ALERT_TITLE_${up(t)}`] = prose(`${at} .nx-alert-title`); parts[`ALERT_BODY_${up(t)}`] = prose(`${at} .nx-alert-description`); parts[`ALERT_CUT_${up(t)}`] = live(`${at} .nx-alert-dismiss`);
}
parts.ALERT_COPY = '[data-cell=alert-neutral] .nx-alert-content'; parts.ALERT_ACTIONS = '[data-cell=alert-action] .nx-alert-actions';

for (const [k, id] of [['EMPTY', 'empty'], ['EMPTY_COMPACT', 'empty-compact']] as const) {
  const at = `[data-cell=${id}] .nx-empty-state`;
  parts[k] = at; parts[`${k}_ICON`] = `${at} .nx-empty-state-icon`; parts[`${k}_GLYPH`] = `${at} .nx-empty-state-icon svg`; parts[`${k}_COPY`] = `${at} .nx-empty-state-copy`;
  parts[`${k}_TITLE`] = prose(`${at} .nx-empty-state-title`); parts[`${k}_BODY`] = prose(`${at} .nx-empty-state-description`); parts[`${k}_ACTIONS`] = `${at} .nx-empty-state-actions`;
}

parts.BONE = '[data-cell=skeleton] > div > :nth-child(1)';
for (const [i, r] of RADII.entries()) parts[`BONE_${up(r)}`] = `[data-cell=skeleton-radius] > div > :nth-child(${i + 1})`;
parts.BONE_ROUND = '[data-cell=skeleton-circle] > div > :nth-child(1)';
parts.BONES = '[data-cell=skeleton-lines] > span'; parts.BONES_TEXT = '[data-cell=skeleton-text] > div'; parts.BONES_BAR = '[data-cell=skeleton-text] > div > span';
const card = '[data-cell=skeleton-card-full] .nx-skeleton-card';
parts.BONE_CARD = card; parts.BONE_HEAD = `${card} .nx-card-header`; parts.BONE_HEAD_IN = `${card} .nx-skeleton-card-head`; parts.BONE_TITLES = `${card} .nx-skeleton-card-titles`; parts.BONE_BODY = `${card} .nx-card-body`; parts.BONE_FOOT = `${card} .nx-card-footer`;
parts.BONE_BODY_ALONE = '[data-cell=skeleton-card-bare] .nx-card-body'; parts.BONE_BODY_LAST = '[data-cell=skeleton-card] .nx-card-body';

for (const t of TOASTS) {
  const at = `[data-cell=toast-${t}] .nx-toast`;
  parts[`TOAST_${up(t)}`] = at; parts[`TOAST_ICON_${up(t)}`] = `${at} .nx-toast-icon`;
}
parts.TOAST_COPY = '[data-cell=toast-info] .nx-toast-body'; parts.TOAST_TITLE = prose('[data-cell=toast-info] .nx-toast-title'); parts.TOAST_BODY = prose('[data-cell=toast-info] .nx-toast-description');
parts.TOAST_CUT = live('[data-cell=toast-info] .nx-toast-close-btn'); parts.TOAST_X = '[data-cell=toast-info] .nx-toast-close-btn svg'; parts.TOAST_ACTIONS = '[data-cell=toast-action] .nx-toast-actions';
parts.TOAST_ACT = live('[data-cell=toast-action] .nx-toast-action-btn'); parts.TOAST_CANCEL = live('[data-cell=toast-cancel] .nx-toast-cancel-btn'); parts.TOAST_SPIN = '[data-cell=toast-loading] .nx-spinner';
parts.TOAST_REGION = '[data-cell=toasts] .nx-toast-region'; parts.TOAST_LIST = '[data-cell=toasts] .nx-toast-region > *';

for (const [i, t] of TONES.entries()) { const at = `[data-cell=meter-tones] > div > :nth-child(${i + 1})`; parts[`METER_${up(t)}`] = `${at} .nx-gauge-track`; parts[`METER_FILL_${up(t)}`] = `${at} .nx-gauge-indicator`; }
for (const [i, s] of SIZES.entries()) {
  parts[`METER_SIZE_${up(s)}`] = `[data-cell=meter-sizes] > div > :nth-child(${i + 1}) .nx-gauge-track`;
  const at = `[data-cell=gauge-sizes] > div > :nth-child(${i + 1})`; parts[`GAUGE_${up(s)}`] = at; parts[`GAUGE_TRACK_${up(s)}`] = `${at} .nx-gauge-track`; parts[`GAUGE_LABEL_${up(s)}`] = `${at} .nx-gauge-label`; parts[`GAUGE_VALUE_${up(s)}`] = `${at} .nx-gauge-value`; parts[`GAUGE_HEAD_${up(s)}`] = `${at} .nx-gauge-header`;
}
for (const [i, t] of TONES.entries()) parts[`GAUGE_FILL_${up(t)}`] = `[data-cell=gauge-tones] > div > :nth-child(${i + 1}) .nx-gauge-indicator`;
parts.METER_WRAP = '[data-cell=meter-label] > .meter-wrap'; parts.METER_WORD = '[data-cell=meter-label] > .meter-wrap > .num-value'; parts.METER_LABEL_TRACK = '[data-cell=meter-label] .nx-gauge-track';
parts.METER_FLUID = '[data-cell=meter-fluid] .nx-gauge-track'; parts.GAUGE_WAIT = '[data-cell=gauge-wait] .nx-gauge-indicator'; parts.GAUGE_WAIT_TRACK = '[data-cell=gauge-wait] .nx-gauge-track'; parts.METER_WAIT = '[data-cell=meter-wait] .nx-gauge-track';

parts.PROGRESS = '[data-cell=progress] > div > :nth-child(2) [data-slot=progress-track]'; parts.PROGRESS_FILL = '[data-cell=progress] > div > :nth-child(2) [data-slot=progress-indicator]';


// Every control of a cell is posed together with the ones measured above.
const posed = ['alert-action] .nx-alert-actions button', 'alert-action] .nx-alert-dismiss', 'empty] .nx-empty-state-actions > :nth-child(1)', 'empty] .nx-empty-state-actions > :nth-child(2)', 'empty-compact] button',
  ...['default', 'success', 'warning', 'error', 'loading', 'action'].map((t) => `toast-${t}] .nx-toast-close-btn`), 'toast-cancel] .nx-toast-action-btn', ...[1, 2, 3].map((n) => `toasts] li:nth-child(${n}) .nx-toast-close-btn`)];
for (const [i, sel] of posed.entries()) parts[`POSE_${i}`] = live(`[data-cell=${sel}`);

const said = {
  default: { title: 'Draft saved' }, info: { title: 'A new version is ready', description: 'Reload to get it.' }, success: { title: 'Order sent', description: 'It leaves at six.' },
  warning: { title: 'Stock is low' }, error: { title: 'Could not save', description: LONG }, loading: { title: 'Sending the order' },
} as const;
/** One region holding its toasts, kept in its cell: out of the browser's top layer its fixed place is measured from the
    transformed wrapper. */
function Toasts({ list, h }: { list: object[]; h: number }) {
  const made = useRef<ReturnType<typeof createToaster> | null>(null);
  if (!made.current) made.current = createToaster();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const one of list) (made.current as any)({ duration: Infinity, ...one });
    const down = setInterval(() => box.current?.querySelector('[popover]')?.removeAttribute('popover'), 20);
    return () => clearInterval(down);
  }, []);
  return <div ref={box} style={{ position: 'relative', transform: 'translate(0)', width: 420, height: h }}><Toaster toaster={made.current as any} /></div>;
}

export default area({
  name: 'feedback',
  parts,
  cells: [
    ...TONES.map((t) => cell(`alert-${t}`, 460, 80, <Alert tone={t} title={`A ${t} one`} description="What it says about it." onDismiss={() => {}} />)),
    cell('alert-title', 460, 60, <Alert tone="info" title="Only a title" />),
    cell('alert-body', 460, 60, <Alert tone="good" description="Only what it says about it." />),
    cell('alert-bare', 460, 80, <Alert tone="warning" title="No icon" description="What it says about it." icon={false} />),
    cell('alert-icon', 460, 80, <Alert title="Its own icon" description="What it says about it." icon={<Icon name="truck" size={17} />} />),
    cell('alert-action', 460, 80, <Alert tone="critical" title="Payment failed" description="Try another card." action={<Button size="sm">Try again</Button>} onDismiss={() => {}} />),
    cell('alert-long', 460, 120, <Alert tone="accent" title="Collections change on Friday" description={LONG} />),

    cell('empty', 480, 260, <EmptyState icon={<Icon name="tray" size={22} />} title="Nothing waiting" body="New work shows up here." action={<Button variant="primary">New order</Button>} secondaryAction={<Button>Import</Button>} />),
    cell('empty-compact', 480, 200, <EmptyState compact icon={<Icon name="tray" size={18} />} title="Nothing waiting" body="New work shows up here." action={<Button size="sm">New order</Button>} />),
    cell('empty-title', 480, 160, <EmptyState title="Nothing waiting" />),
    cell('empty-long', 480, 220, <EmptyState title="Nothing waiting for you this morning" body={LONG} />),

    cell('skeleton', 320, 60, col(<><Skeleton /><Skeleton width={120} height={20} /></>)),
    cell('skeleton-circle', 320, 60, row(<><Skeleton circle height="2.5rem" /><Skeleton circle width={24} height={24} /></>)),
    cell('skeleton-radius', 420, 60, row(RADII.map((r) => <Skeleton key={r} radius={r} width={64} height={32} />))),
    cell('skeleton-lines', 320, 80, <Skeleton lines={3} />),
    cell('skeleton-text', 320, 80, <SkeletonText />),
    cell('skeleton-card', 360, 200, <SkeletonCard />),
    cell('skeleton-card-full', 360, 240, <SkeletonCard showAvatar showFooter lines={2} />),
    cell('skeleton-card-bare', 360, 140, <SkeletonCard showHeader={false} />),

    ...TOASTS.map((t) => cell(`toast-${t}`, 420, t === 'error' ? 160 : 110, <Toasts h={t === 'error' ? 160 : 110} list={[{ type: t, ...said[t] }]} />)),
    cell('toast-action', 420, 110, <Toasts h={110} list={[{ type: 'success', title: 'Order archived', action: { label: 'Undo', onClick: () => {} } }]} />),
    cell('toast-cancel', 420, 110, <Toasts h={110} list={[{ type: 'warning', title: 'Leave the page?', description: 'Nothing is saved yet.', action: { label: 'Leave', onClick: () => {} }, cancel: { label: 'Stay' } }]} />),
    cell('toast-kept', 420, 110, <Toasts h={110} list={[{ type: 'info', title: 'Kept until it is done', dismissible: false }]} />),
    cell('toasts', 420, 300, <Toasts h={300} list={[{ type: 'default', ...said.default }, { type: 'info', ...said.info }, { type: 'warning', ...said.warning }]} />),

    cell('meter-tones', 200, 150, col(TONES.map((t) => <Meter key={t} tone={t} value={62} ariaLabel={t} />))),
    cell('meter-sizes', 200, 110, col(SIZES.map((s) => <Meter key={s} size={s} value={40} ariaLabel={s} />))),
    cell('meter-label', 240, 40, <Meter value={73} label="73%" />),
    cell('meter-fluid', 320, 40, <Meter value={25} fluid ariaLabel="A quarter" />),
    cell('meter-wait', 320, 40, <Meter value={0} indeterminate ariaLabel="Working" />),
    cell('gauge-tones', 320, 330, col(TONES.map((t) => <Meter key={t} tone={t} value={62} label={`A ${t} one`} showValue format="percent" />))),
    cell('gauge-sizes', 320, 240, col(SIZES.map((s) => <Meter key={s} size={s} value={40} label={s} showValue />))),
    cell('gauge-bare', 320, 60, <Meter value={8} max={12} showValue ariaLabel="Seats" />),
    cell('gauge-wait', 320, 60, <Meter value={0} indeterminate label="Copying" />),

    cell('progress', 320, 70, col([0, 30, 100].map((n) => <ProgressBar key={n} value={n} max={100} label={`${n}`} />))),
  ],
});
