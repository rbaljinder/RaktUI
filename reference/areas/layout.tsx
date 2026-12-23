import type { ReactNode } from 'react';
import { Resizable as Group, ResizablePanel } from '@ui-sdk/react/resizable';
import { Badge } from '@mistriwork/ui/HeroBlocks.js';
import { Button } from '@mistriwork/ui/Button.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { Resizable } from '@mistriwork/ui/Resizable.js';
import { ScrollArea } from '@mistriwork/ui/ScrollArea.js';
import { Accordion, Beside, Box, Card, Cluster, Collapsible, Container, Grid, ResizableHandle, Row, Separator, SplitLayout, Stack } from '@mistriwork/ui/primitives.js';
import { area, cell, live, prose, type PartSpec } from '../lib/area.ts';

const SURFACES = ['none', 'subtle', 'surface', 'elevated', 'inset'] as const;
const ROUNDS = ['none', 'sm', 'md', 'lg', 'xl'] as const;
const PADS = ['none', 'xs', 'sm', 'md', 'lg', 'xl'] as const;
const GAPS = ['tight', 'field', 'section', 'none', 'xs', 'sm', 'md', 'lg', 'xl'] as const;
const WIDTHS = ['sm', 'md', 'lg', 'xl', '2xl', 'full'] as const;
const CARDS = ['default', 'subtle', 'elevated', 'ghost'] as const;
const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
const FOLDS = ['default', 'bordered', 'separated'] as const;
const LONG = 'Shipments leave the depot at six each morning, so an order placed before midnight is on its way the same day.';
const parts: Record<string, string | PartSpec> = {};
const up = (s: string) => s.replace(/-/g, '_').toUpperCase();
/** A flat block standing for whatever an app puts there. */
const Tile = ({ w, h = 24 }: { w?: number | string; h?: number | string }) => <div style={{ width: w, height: h, background: 'var(--accent)', flex: 'none' }} />;
const WRAPPED = [[90, 24], [120, 16], [70, 24], [140, 32], [60, 16]] as const;
const line = (children: ReactNode, gap = 12) => <div style={{ display: 'flex', gap, alignItems: 'flex-start' }}>{children}</div>;
const wide = (w: number, node: ReactNode) => <div key={`${w}${Math.random()}`} style={{ width: w }}>{node}</div>;

for (const [i, s] of SURFACES.entries()) parts[`BOX_${up(s)}`] = `[data-cell=box-surface] > div > :nth-child(${i + 1})`;
for (const [i, s] of ROUNDS.entries()) parts[`BOX_ROUND_${up(s)}`] = `[data-cell=box-round] > div > :nth-child(${i + 1})`;
for (const [i, s] of PADS.entries()) parts[`BOX_PAD_${up(s)}`] = `[data-cell=box-pad] > div > :nth-child(${i + 1})`;
for (const [i, s] of WIDTHS.entries()) parts[`CONTAINER_${up(s)}`] = `[data-cell=container-sizes] > div > :nth-child(${i + 1})`;
for (const [i, s] of GAPS.entries()) parts[`GAP_${up(s)}`] = `[data-cell=stack-gap] > div > :nth-child(${i + 1}) > *`;
parts.BESIDE = '[data-cell=beside-end] .nx-beside';

for (const s of CARDS) {
  const at = `[data-cell=card-${s}] .nx-card`;
  parts[`CARD_${up(s)}`] = at; parts[`CARD_TITLE_${up(s)}`] = prose(`${at} > .nx-card-title`); parts[`CARD_SAID_${up(s)}`] = prose(`${at} > .nx-card-description`); parts[`CARD_FOOT_${up(s)}`] = `${at} > .nx-card-footer`;
}
parts.CARD_HEAD = '[data-cell=card-count] .kit-card-head'; parts.CARD_HEAD_TITLE = prose('[data-cell=card-count] .nx-card-title'); parts.CARD_COUNT = '[data-cell=card-count] .kit-card-count'; parts.CARD_ACTIONS = '[data-cell=card-count] .nx-card-actions';
parts.CARD_HEAD_RULED = '[data-cell=card-ruled] .kit-card-head'; parts.CARD_HEAD_BADGE = '[data-cell=card-ruled] .kit-card-head';
for (const [i, t] of TONES.entries()) parts[`CARD_TONE_${up(t)}`] = prose(`[data-cell=card-tones] > div > :nth-child(${i + 1}) .nx-card-title`);
parts.CARD_PRESS = live('[data-cell=card-press] .nx-card'); parts.CARD_NAV = '[data-cell=card-nav] .nx-card'; parts.CARD_NAV_TITLE = prose('[data-cell=card-nav] .nx-card-title'); parts.CARD_NAV_SAID = prose('[data-cell=card-nav] .nx-card-description');
parts.CARD_FLUSH = '[data-cell=card-flush] .nx-card'; parts.CARD_FLUSH_BODY = '[data-cell=card-flush] .nx-card-body';
parts.CARD_GROUP = '[data-cell=card-nested] .kit-group'; parts.CARD_GROUP_TITLE = '[data-cell=card-nested] .kit-group .nx-card-title';
const made = '[data-cell=card-made] .nx-card';
parts.CARD_MADE = made; parts.CARD_MADE_HEAD = `${made} .nx-card-header`; parts.CARD_MADE_TITLE = `${made} .nx-card-title`; parts.CARD_MADE_SAID = prose(`${made} .nx-card-description`); parts.CARD_MADE_BODY = `${made} .nx-card-body`; parts.CARD_MADE_FOOT = `${made} .nx-card-footer`;
parts.CARD_MADE_RULED = '[data-cell=card-made-ruled] .nx-card-header'; parts.CARD_MADE_BODY_RULED = '[data-cell=card-made-ruled] .nx-card-body';

parts.SPLIT = '[data-cell=split-start] .nx-split-layout'; parts.SPLIT_SIDE = '[data-cell=split-start] .nx-split-layout-side'; parts.SPLIT_NARROW = '[data-cell=split-drawer] .nx-split-layout'; parts.SPLIT_BAR = '[data-cell=split-drawer] .nx-split-layout-drawer-bar'; parts.SPLIT_COUNT = '[data-cell=split-drawer] .nx-split-layout-count';

parts.SEPARATOR = '[data-cell=separator] .nx-separator'; parts.SEPARATOR_TALL = '[data-cell=separator-tall] .nx-separator'; parts.SEPARATOR_ROW = '[data-cell=separator-label] .nx-separator-with-label'; parts.SEPARATOR_LABEL = '[data-cell=separator-label] .nx-separator-label';

for (const f of FOLDS) {
  const at = `[data-cell=fold-${f}]`, item = (n: number) => `${at} .nx-accordion-item:nth-child(${n})`;
  parts[`FOLDS_${up(f)}`] = `${at} .nx-accordion`; parts[`FOLD_${up(f)}`] = item(1); parts[`FOLD_LAST_${up(f)}`] = item(3);
  parts[`FOLD_PRESS_${up(f)}`] = live(`${item(1)} .nx-accordion-trigger`); parts[`FOLD_BODY_${up(f)}`] = prose(`${item(1)} .nx-accordion-panel-inner`); parts[`FOLD_HELD_${up(f)}`] = `${item(3)} .nx-accordion-trigger`;
}
const fold = '[data-cell=fold-default] .nx-accordion-item:nth-child(1)', held = '[data-cell=fold-default] .nx-accordion-item:nth-child(3)';
parts.FOLD_MAIN = `${fold} .nx-accordion-trigger-main`; parts.FOLD_ICON = `${fold} .nx-accordion-icon`; parts.FOLD_GLYPH = `${fold} .nx-accordion-icon svg`; parts.FOLD_COPY = `${fold} .nx-accordion-heading-copy`; parts.FOLD_TITLE = `${fold} .nx-accordion-title`; parts.FOLD_SAID = `${fold} .nx-accordion-subtitle`; parts.FOLD_CARET = `${fold} .nx-accordion-chevron`;
parts.FOLD_HELD_ICON = `${held} .nx-accordion-icon`; parts.FOLD_HELD_TITLE = `${held} .nx-accordion-title`; parts.FOLD_HELD_SAID = `${held} .nx-accordion-subtitle`; parts.FOLD_HELD_CARET = `${held} .nx-accordion-chevron`;
parts.OPENER = '[data-cell=opener-open] .nx-collapsible'; parts.OPENER_PRESS = live('[data-cell=opener-open] .nx-collapsible-trigger'); parts.OPENER_CARET = '[data-cell=opener-open] .nx-accordion-chevron'; parts.OPENER_BODY = '[data-cell=opener-open] .nx-collapsible-panel';

parts.PANES = '[data-cell=panes] [data-slot=resizable]'; parts.PANES_BAR = live('[data-cell=panes] [data-slot=resizable-handle]'); parts.PANES_BAR_TALL = live('[data-cell=panes-tall] [data-slot=resizable-handle]');
parts.PANES_GRIP_BAR = live('[data-cell=panes-grip] .nx-resizable-handle'); parts.PANES_GRIP = '[data-cell=panes-grip] .nx-resizable-grip';

parts.SCROLL = '[data-cell=scroll] [data-slot=scroll-area]'; parts.SCROLL_BAR = '[data-cell=scroll] [data-slot=scroll-area-scrollbar]'; parts.SCROLL_THUMB = '[data-cell=scroll] [data-slot=scroll-area-thumb]';
parts.SCROLL_BAR_WIDE = '[data-cell=scroll-wide] [data-slot=scroll-area-scrollbar]'; parts.SCROLL_THUMB_WIDE = '[data-cell=scroll-wide] [data-slot=scroll-area-thumb]'; parts.SCROLL_CORNER = '[data-cell=scroll-both] [data-slot=scroll-area-corner]';
parts.SCROLL_NAV = '[data-cell=scroll-nav] [data-slot=navigation-group]'; parts.SCROLL_NAV_SHARE = '[data-cell=scroll-nav] [data-slot=navigation-group] > span';

parts.SCROLL_VIEW = live('[data-cell=scroll] [data-slot=scroll-area-viewport]'); parts.SCROLL_BODY = '[data-cell=scroll] [data-slot=scroll-area-content]';
parts.TILE_NAV = '[data-cell=card-nav] .nx-card > div:last-child';

const posed = [...FOLDS.flatMap((f) => [1, 2].map((n) => `fold-${f}] .nx-accordion-item:nth-child(${n}) .nx-accordion-trigger`)).filter((s) => !s.includes('(1)')), 'opener-shut] .nx-collapsible-trigger', 'card-count] button', ...CARDS.map((x) => `card-${x}] button`), 'card-made] button', 'split-drawer] button',
  'scroll-nav] [data-slot=navigation-group] > button:nth-of-type(1)', 'scroll-nav] [data-slot=navigation-group] > button:nth-of-type(3)'];
for (const [i, sel] of posed.entries()) parts[`POSE_${i}`] = live(`[data-cell=${sel}`);

const folds = [
  { value: 'a', title: 'Delivery', subtitle: 'Six in the morning', icon: <Icon name="truck" size={16} />, content: LONG },
  { value: 'b', title: 'Returns', content: 'Within thirty days.' },
  { value: 'c', title: 'Archive', subtitle: 'Not on this plan', icon: <Icon name="archive" size={16} />, content: 'Nothing.', disabled: true },
];
const rows = (n: number, w?: number) => <div style={{ display: 'grid', gap: 8, width: w }}>{Array.from({ length: n }, (_, i) => <Tile key={i} h={20} />)}</div>;

export default area({
  name: 'layout',
  parts,
  cells: [
    cell('box-surface', 560, 60, line(SURFACES.map((s) => <Box key={s} surface={s} padding="md"><Tile w={60} /></Box>))),
    cell('box-round', 580, 100, line(ROUNDS.map((s) => <Box key={s} bordered rounded={s} surface="surface" padding="lg"><Tile w={40} /></Box>))),
    cell('box-pad', 560, 120, line(PADS.map((s) => <Box key={s} bordered padding={s}><Tile w={40} /></Box>))),
    cell('container', 800, 40, <Container size="sm"><Tile /></Container>),
    cell('container-sizes', 1500, 40, <div>{WIDTHS.map((s) => <Container key={s} size={s} />)}</div>),
    cell('stack-gap', 560, 100, line(GAPS.map((g) => <div key={g}><Stack gap={g}><Tile w={40} h={16} /><Tile w={40} h={16} /></Stack></div>))),
    cell('stack-align', 560, 60, line((['stretch', 'start', 'center', 'end'] as const).map((a) => wide(120, <Stack gap="xs" align={a}><Tile w={a === 'stretch' ? undefined : 40} h={16} /><Tile w={a === 'stretch' ? undefined : 70} h={16} /></Stack>)))),
    cell('row-align', 560, 50, line((['start', 'center', 'end', 'stretch'] as const).map((a) => <Row key={a} gap="sm" align={a}><Tile w={30} h={40} /><Tile w={30} h={a === 'stretch' ? 'auto' : 16} /></Row>))),
    cell('row-justify', 340, 150, <div style={{ display: 'grid', gap: 12 }}>{(['start', 'center', 'end', 'between', 'around'] as const).map((j) => <Row key={j} justify={j}><Tile w={40} h={16} /><Tile w={60} h={16} /></Row>)}</div>),
    cell('row-wrap', 300, 100, <Row>{WRAPPED.map(([w, h]) => <Tile key={w} w={w} h={h} />)}</Row>),
    cell('row-wrap-between', 300, 100, <Row gap="sm" justify="between" align="end">{WRAPPED.map(([w, h]) => <Tile key={w} w={w} h={h} />)}</Row>),
    cell('cluster', 640, 90, <Cluster min="12rem" gap="md">{[1, 2, 3, 4, 5].map((n) => <Tile key={n} />)}</Cluster>),
    cell('grid-2', 480, 80, <Grid>{[1, 2, 3].map((n) => <Tile key={n} />)}</Grid>),
    cell('grid-3', 480, 60, <Grid columns={3} align="center"><Tile h={48} /><Tile /><Tile h={36} /></Grid>),
    cell('grid-even', 480, 160, <Grid><Card title="Short" /><Card title="Long"><Tile h={60} /></Card></Grid>),
    cell('beside-end', 900, 60, <Beside rail={<Tile />}><Tile h={48} /></Beside>),
    cell('beside-start', 900, 60, <Beside rail={<Tile />} side="start" railWidth="12rem" gap="md"><Tile h={48} /></Beside>),
    cell('beside-stacked', 480, 100, <Beside rail={<Tile />}><Tile h={48} /></Beside>),

    ...CARDS.map((s) => cell(`card-${s}`, 380, 190, <Card variant={s} title="Billing" description="What this workspace pays for." footer={<Button size="sm">Change plan</Button>}><Tile /></Card>)),
    cell('card-count', 380, 120, <Card title="Orders" count={12} action={<Button size="sm">New</Button>}><Tile /></Card>),
    cell('card-ruled', 380, 130, <Card title="Orders" badge={<Badge tone="good">Live</Badge>} borderedHeader><Tile /></Card>),
    cell('card-tones', 700, 120, line(TONES.map((t) => <Card key={t} title={t} tone={t}><Tile w={40} /></Card>))),
    cell('card-press', 380, 110, <Card interactive tabIndex={0} title="Open it"><Tile /></Card>),
    cell('card-nav', 380, 110, <Card ground="nav" title="On the side" description="Drawn on the navigation's ground."><Tile /></Card>),
    cell('card-flush', 380, 110, <Card flush title="To the edge"><Tile /></Card>),
    cell('card-nested', 380, 190, <Card title="Plan"><Card title="Seats"><Tile /></Card><Card title="Storage"><Tile /></Card></Card>),
    cell('card-made', 380, 210, <Card><Card.Header><div><Card.Title>Billing</Card.Title><Card.Description>What this workspace pays for.</Card.Description></div></Card.Header><Card.Body><Tile /></Card.Body><Card.Footer><Button size="sm">Change plan</Button></Card.Footer></Card>),
    cell('card-made-ruled', 380, 150, <Card><Card.Header bordered><Card.Title>Billing</Card.Title></Card.Header><Card.Body><Tile /></Card.Body></Card>),

    cell('split-start', 900, 70, <SplitLayout side={<Tile h={48} />}><Tile h={60} /></SplitLayout>),
    cell('split-end', 900, 70, <SplitLayout sidePosition="end" sideWidth="12rem" side={<Tile h={48} />}><Tile h={60} /></SplitLayout>),
    cell('split-drawer', 480, 130, <SplitLayout side={<Tile h={48} />} drawerLabel="Filters" drawerCount={2}><Tile h={60} /></SplitLayout>, true),

    cell('separator', 320, 20, <Separator />),
    cell('separator-label', 320, 30, <Separator label="Or" />),
    cell('separator-tall', 60, 48, <div style={{ display: 'flex', height: 40 }}><Separator orientation="vertical" /></div>),

    ...FOLDS.map((f) => cell(`fold-${f}`, 440, 280, <Accordion variant={f} items={folds} defaultValue={['a']} multiple />)),
    cell('opener-open', 440, 80, <Collapsible title="More options" defaultOpen><Tile /></Collapsible>),
    cell('opener-shut', 440, 60, <Collapsible title="More options"><Tile /></Collapsible>),

    cell('panes', 480, 120, <div style={{ height: 110 }}><Resizable panels={[{ children: <Tile h={110} />, defaultSize: 30 }, { children: <Tile h={110} />, defaultSize: 70 }]} /></div>),
    cell('panes-tall', 240, 180, <div style={{ height: 170 }}><Resizable direction="vertical" panels={[{ children: <Tile h={80} /> }, { children: <Tile h={80} /> }]} /></div>),
    cell('panes-grip', 480, 120, <div style={{ height: 110 }}><Group orientation="horizontal" defaultLayout={[50, 50]}><ResizablePanel><Tile h={110} /></ResizablePanel><ResizableHandle /><ResizablePanel><Tile h={110} /></ResizablePanel></Group></div>),

    cell('scroll', 260, 130, <ScrollArea maxHeight="120px" ariaLabel="Lines">{rows(10)}</ScrollArea>),
    cell('scroll-wide', 260, 110, <ScrollArea orientation="horizontal" ariaLabel="Lines">{rows(3, 600)}</ScrollArea>),
    cell('scroll-both', 260, 130, <ScrollArea orientation="both" maxHeight="120px" ariaLabel="Lines">{rows(10, 600)}</ScrollArea>),
    cell('scroll-nav', 400, 140, <ScrollArea orientation="horizontal" ariaLabel="Lines" navigation={{ previousLabel: 'Back', nextLabel: 'Forward', selected: { label: 'Show the chosen one', ref: { current: null } } }}>{rows(3, 900)}</ScrollArea>),
  ],
});
