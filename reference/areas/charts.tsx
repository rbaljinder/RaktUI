import { useEffect, useRef, type ReactNode } from 'react';
import {
  AreaChart,
  BarChart,
  BreakdownList,
  ComposedChart,
  DonutChart,
  FunnelChart,
  FunnelSteps,
  HeatmapMatrix,
  LineChart,
  MiniBars,
  RadarChart,
  RadialGauge,
  ScatterChart,
  Sparkline,
  StackedBarChart,
} from '@mistriwork/ui/charts.js';
import { area, cell, live, prose, type PartSpec } from '../lib/area.ts';

type Rows = Record<string, string | number>[];

/* A chart keeps what the pointer is on to itself, so a cell that shows a reading has the pointer put there: `kind` on what
   `on` matches, `x` of the way across it. */
function Poke({ on, kind = 'mousemove', x = 0.5, then, children }: { on: string; kind?: string; x?: number; then?: [string, number]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const send = (what: string, at: number) => {
      const el = ref.current?.querySelector(on);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const init = { bubbles: true, clientX: r.left + r.width * at, clientY: r.top + r.height / 2 };
      el.dispatchEvent(what.startsWith('pointer') ? new PointerEvent(what, init) : new MouseEvent(what, init));
    };
    const ids = [setTimeout(() => send(kind, x), 90)];
    if (then) ids.push(setTimeout(() => send(then[0], then[1]), 150));
    return () => ids.forEach(clearTimeout);
  }, []);
  return <div ref={ref}>{children}</div>;
}

const table = (names: string[], keys: Record<string, (number | null)[]>): Rows =>
  names.map((name, i) => Object.fromEntries([['name', name], ...Object.entries(keys).map(([k, v]) => [k, v[i]])]) as Rows[number]);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];
const sales = table(MONTHS, {
  web: [4200, 5100, 4800, 6300, 7200, 6900, 8100, 9400],
  shop: [2400, 2100, 2900, 3100, 2800, 3600, 3300, 4100],
  field: [900, 1300, 1100, 1700, 1500, 2100, 2600, 2300],
});
const THREE = [{ key: 'web', label: 'Web orders' }, { key: 'shop', label: 'Shop' }, { key: 'field', label: 'Field sales' }];
const TWO = THREE.slice(0, 2);
const holes = table(MONTHS, { web: [42, 51, null, 63, null, 69, 81, 94], shop: [24, 21, 29, null, null, 36, 33, 41] });
const signed = table(['Q1', 'Q2', 'Q3', 'Q4', 'Q5'], { web: [32, -14, 21, -28, 40], shop: [-12, 18, -9, 15, 24], field: [8, -6, 12, -4, 10] });
const long = Array.from({ length: 30 }, (_, i) => ({ name: `${i + 1} Mar`, web: 40 + ((i * 37) % 23) * 3 + i }));
const speed = table(MONTHS, { web: [420, 510, 480, 630, 720, 690, 810, 940], shop: [82, 74, 91, 68, 88, 72, 64, 59] });
const regions = table(['North America', 'Europe', 'Asia Pacific', 'Latin America'], { web: [820, 640, 510, 230], shop: [420, 510, 280, 160], field: [120, 90, 210, 60] });
const wordy = table(['Enterprise accounts', 'Small business', 'Education and research', 'Government', 'Partners', 'Others'], { web: [82, 64, 51, 23, 47, 12] });
const money = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const dollars = table(MONTHS, { web: [124000, 151000, 148000, 163000, 172000, 169000, 181000, 194000] });

const SPARK = [12, 18, 14, 22, 19, 27, 31, 28, 36];
const TONES = ['accent', 'neutral', 'info', 'good', 'warning', 'critical'] as const;
const line = { display: 'flex', gap: 20, alignItems: 'center', height: '100%' } as const;

const parts4 = [{ label: 'Direct', value: 4200 }, { label: 'Search', value: 2800 }, { label: 'Referral', value: 1400 }, { label: 'Social', value: 620 }];
const rows4 = [{ label: 'Invoices', value: 1840 }, { label: 'Quotes', value: 1210 }, { label: 'Receipts', value: 640 }, { label: 'Credit notes', value: 85 }];
const noted = [
  { label: 'Invoices', value: 18400.5, tone: 'good' as const, note: '12 this week' },
  { label: 'Quotes', value: 12100, tone: 'info' as const },
  { label: 'Receipts', value: 6400, tone: 'warning' as const, note: 'Due Friday' },
  { label: 'Credit notes', value: 40, tone: 'critical' as const },
];
const stages = [
  { label: 'Visited', value: 12400 }, { label: 'Signed up', value: 5200, hint: 'Last 30 days' }, { label: 'Activated', value: 3100 }, { label: 'Paid', value: 860 },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = ['Morning', 'Midday', 'Afternoon', 'Evening'];
const heat = [[12, 18, 25, 31, 22, 6, 3], [28, 35, 41, 48, 39, 14, 9], [22, 30, 37, 44, 33, 11, 0], [8, 12, 15, 19, 26, 21, 17]];
const axes = ['Speed', 'Quality', 'Reach', 'Cost', 'Support', 'Trust'].map((label) => ({ label, max: 100 }));
const web2 = [{ label: 'This year', values: [82, 74, 61, 55, 88, 79] }, { label: 'Last year', values: [64, 81, 48, 70, 62, 66] }];
const points = [
  { x: 12, y: 34, label: 'Alpha' }, { x: 25, y: 52, label: 'Beta' }, { x: 38, y: 41, label: 'Gamma' }, { x: 47, y: 78, label: 'Delta', series: 'b' },
  { x: 58, y: 63, label: 'Epsilon', series: 'b' }, { x: 66, y: 91, label: 'Zeta', series: 'b' }, { x: 81, y: 72, label: 'Eta' }, { x: 90, y: 38, label: 'Theta' },
];
const bubbles = points.map((p, i) => ({ ...p, size: [10, 30, 55, 24, 80, 42, 66, 18][i]! }));
const steps = [
  { title: 'Lead in', count: 1240, basis: null },
  { title: 'Qualified', count: 820, basis: 0 },
  { title: 'Demo booked', count: 310, basis: 1, optional: true },
  { title: 'Proposal sent', count: 460, basis: 1 },
  { title: 'Won', count: 12, basis: 3 },
];
const doors = steps.map((s) => ({ ...s, reached: { open: () => {} }, dropped: { open: () => {} } }));
const waiting = steps.map(({ count: _, ...s }) => s);

const parts: Record<string, string | PartSpec> = {
  CHART: '[data-cell=line] .nx-chart',
  LEGEND: '[data-cell=line] .nx-chart-legend',
  LEGEND_ITEM: live('[data-cell=line] .nx-chart-legend-item'),
  LEGEND_MUTED: live('[data-cell=line-muted] .nx-chart-legend-item[data-muted]'),
  SWATCH: '[data-cell=line] .nx-chart-swatch',
  PLOT: live('[data-cell=line] .nx-chart-svg'),
  AXIS: '[data-cell=line] .nx-chart-axis-text',
  RULE: '[data-cell=line] .nx-chart-gridline[stroke-dasharray]',
  RULE_ZERO: '[data-cell=line] .nx-chart-gridline:not([stroke-dasharray])',
  STROKE: '[data-cell=line] .nx-chart-stroke',
  AREA: '[data-cell=area] .nx-chart-area',
  DOT: '[data-cell=line-dots] .nx-chart-dot',
  TIP: '[data-cell=stack-hover] .nx-chart-tooltip',
  TIP_TITLE: '[data-cell=stack-hover] .nx-chart-tooltip-title',
  TIP_ROWS: '[data-cell=stack-hover] .nx-chart-tooltip-rows',
  TIP_ROW: '[data-cell=stack-hover] .nx-chart-tooltip-row',
  TIP_KEY: '[data-cell=stack-hover] .nx-chart-tooltip-key',
  TIP_VAL: '[data-cell=stack-hover] .nx-chart-tooltip-val',
  TIP_TOTAL: '[data-cell=stack-hover] .nx-chart-tooltip-total',
  TIP_TOTAL_KEY: '[data-cell=stack-hover] .nx-chart-tooltip-total > span',
  TIP_TOTAL_VAL: '[data-cell=stack-hover] .nx-chart-tooltip-total .nx-chart-tooltip-val',
  TIP_AXIS: '[data-cell=scatter-hover] .nx-chart-tooltip-row > span',
  TIP_FIGURE: '[data-cell=scatter-hover] .nx-chart-tooltip-row > strong',
  SPARK_TIP: '[data-cell=spark-hover] .nx-sparkline-readout',
  BARS: '[data-cell=minibars] .kit-minibars-bars',
  BAR: '[data-cell=minibars] > div > :nth-child(2) i:not(.is-lit)',
  BAR_LIT: '[data-cell=minibars] > div > :nth-child(2) i.is-lit',
  BAR_ZERO: '[data-cell=minibars] .kit-minibars-zero',
  DONUT: '[data-cell=donut] .nx-donut-wrap',
  DONUT_CENTER: '[data-cell=donut] .nx-donut-center',
  DONUT_VALUE: '[data-cell=donut] .nx-donut-value',
  DONUT_LABEL: prose('[data-cell=donut] .nx-donut-label'),
  DONUT_KEYS: '[data-cell=donut] .nx-donut-legend',
  DONUT_ROW: '[data-cell=donut] .nx-donut-legend-row',
  DONUT_NAME: '[data-cell=donut] .nx-donut-legend-name',
  DONUT_FIGURE: '[data-cell=donut] .nx-donut-legend-value',
  DONUT_SHARE: '[data-cell=donut] .nx-donut-legend-share',
  LIST: '[data-cell=breakdown] .nx-breakdown-list',
  LIST_ROW: live('[data-cell=breakdown] .nx-breakdown-row'),
  LIST_ROW_WIDE: '[data-cell=breakdown-wide] .nx-breakdown-row',
  LIST_ON: '[data-cell=breakdown-active] .nx-breakdown-row[data-active]',
  LIST_LABEL: '[data-cell=breakdown] .nx-breakdown-label',
  LIST_NAME: '[data-cell=breakdown] .nx-breakdown-name',
  LIST_METER: '[data-cell=breakdown] .nx-breakdown-track',
  LIST_TRACK: '[data-cell=breakdown] .pct-bar',
  LIST_FILL: '[data-cell=breakdown] .pct-fill',
  LIST_FIGURE: '[data-cell=breakdown] .nx-breakdown-metrics',
  LIST_COUNT: '[data-cell=breakdown] .nx-breakdown-count',
  LIST_PCT: '[data-cell=breakdown-notes] .nx-breakdown-pct',
  LIST_NOTE: '[data-cell=breakdown-notes] .nx-breakdown-hint',
  FUNNEL: '[data-cell=funnel] .nx-funnel',
  STAGE: '[data-cell=funnel] .nx-funnel-stage',
  STAGE_ON: '[data-cell=funnel-hover] .nx-funnel-stage[data-hovered]',
  STAGE_META: '[data-cell=funnel] .nx-funnel-meta',
  STAGE_TITLE: '[data-cell=funnel] .nx-funnel-title-row',
  STAGE_NUM: '[data-cell=funnel] .nx-funnel-step-num',
  STAGE_LABEL: '[data-cell=funnel] .nx-funnel-label',
  STAGE_HINT: '[data-cell=funnel] .nx-funnel-hint',
  STAGE_STATS: '[data-cell=funnel] .nx-funnel-stats',
  STAGE_KEPT: '[data-cell=funnel] .nx-badge',
  STAGE_VALUE: '[data-cell=funnel] .nx-funnel-value',
  STAGE_OVERALL: '[data-cell=funnel] .nx-funnel-overall',
  STAGE_TRACK: '[data-cell=funnel] .nx-funnel-bar-track',
  STAGE_TRACK_ON: '[data-cell=funnel-hover] .nx-funnel-stage[data-hovered] .nx-funnel-bar-track',
  STAGE_FILL: '[data-cell=funnel] .nx-funnel-bar-fill',
  HEAT: '[data-cell=heat] .nx-heatmap',
  HEAT_STAGE: '[data-cell=heat] .nx-heatmap-stage',
  HEAT_ROW: '[data-cell=heat] .nx-heatmap-row',
  HEAT_CORNER: '[data-cell=heat] .nx-heatmap-corner',
  HEAT_COL: '[data-cell=heat] .nx-heatmap-col-label',
  HEAT_LABEL: '[data-cell=heat] .nx-heatmap-row-label',
  HEAT_CELL: live('[data-cell=heat-values] .nx-heatmap-cell:not([data-contrast])'),
  HEAT_CELL_ON: '[data-cell=heat-hover] .nx-heatmap-cell[data-hovered]',
  HEAT_CELL_HIGH: '[data-cell=heat-values] .nx-heatmap-cell[data-contrast]',
  HEAT_FOOT: '[data-cell=heat] .nx-heatmap-footer',
  HEAT_CAPTION: '[data-cell=heat] .nx-heatmap-scale-caption',
  HEAT_SWATCHES: '[data-cell=heat] .nx-heatmap-scale-swatches',
  HEAT_SWATCH: '[data-cell=heat] .nx-heatmap-scale-swatch',
  RADAR_LABEL: '[data-cell=radar] .nx-radar-axis-label',
  RADAR_LABEL_ON: '[data-cell=radar-hover] .nx-radar-axis-label[data-active]',
  RADAR_TIP: '[data-cell=radar-hover] .nx-radar-tooltip',
  GAUGE_CENTER: '[data-cell=gauge] .nx-radial-gauge-center',
  GAUGE_CENTER_HALF: '[data-cell=gauge-half] .nx-radial-gauge-center',
  GAUGE_VALUE: '[data-cell=gauge] .nx-radial-gauge-value',
  GAUGE_LABEL: prose('[data-cell=gauge] .nx-radial-gauge-label'),
  GAUGE_SUB: prose('[data-cell=gauge] .nx-radial-gauge-sublabel'),
  GAUGE_END: '[data-cell=gauge] .nx-radial-gauge-endpoint',
  STEPS: '[data-cell=steps] .dash-funnel',
  STEP_NAME: '[data-cell=steps] .dash-funnel-name',
  STEP_TAG: '[data-cell=steps] .dash-funnel-tag',
  STEP_TRACK: '[data-cell=steps] .dash-funnel-track',
  STEP_FILL: '[data-cell=steps] .dash-funnel-fill',
  STEP_FILL_SIDE: '[data-cell=steps] .is-optional .dash-funnel-fill',
  STEP_VALUE: '[data-cell=steps] .dash-funnel-value',
  STEP_SHARE: '[data-cell=steps] .dash-funnel-share',
  STEP_DROP: '[data-cell=steps] .dash-funnel-drop',
  STEP_DOOR: live('[data-cell=steps-doors] .dash-funnel-main.dash-funnel-door'),
  STEP_DOOR_NAME: live('[data-cell=steps-doors] .dash-funnel-name', { on: '.dash-funnel-main.dash-funnel-door' }),
  STEP_DROP_DOOR: live('[data-cell=steps-doors] .dash-funnel-drop.dash-funnel-door'),
  STEPS_NARROW: '[data-cell=steps-narrow] .dash-funnel',
  STEP_NAME_NARROW: '[data-cell=steps-narrow] li:nth-child(2) .dash-funnel-name',
};

const W = 560;
const H = 220;
const base = { xKey: 'name', height: H };

export default area({
  name: 'charts',
  cells: [
    cell('spark', 960, 60, (
      <div style={line}>
        <Sparkline data={SPARK} />
        <Sparkline data={SPARK} fill={false} />
        <Sparkline data={SPARK} curve="linear" showEndDot />
        <Sparkline data={[4, -3, 6, -8, 2, 9]} tone="info" />
        <Sparkline data={[5, 5, 5, 5]} tone="good" />
        <Sparkline data={[7]} tone="warning" />
        <Sparkline data={SPARK} width={160} height={48} showEndDot />
        <Sparkline data={[]} />
      </div>
    )),
    cell('spark-tones', 760, 40, <div style={line}>{TONES.map((t) => <Sparkline key={t} data={SPARK} tone={t} showEndDot />)}</div>),
    cell('spark-hover', 220, 76, <Poke on="svg" x={0.5}><div style={{ padding: '34px 40px 0' }}><Sparkline data={SPARK} width={120} height={32} /></div></Poke>),
    cell('area', W, 270, <AreaChart data={sales} series={TWO} {...base} />),
    cell('area-stacked', W, 270, <AreaChart data={sales} series={THREE} stacked {...base} />),
    cell('area-linear', W, H, <AreaChart data={sales} series={THREE.slice(0, 1)} curve="linear" showDots {...base} />),
    cell('area-hover', W, 270, <Poke on=".nx-chart-svg" x={0.36}><AreaChart data={sales} series={THREE} stacked {...base} /></Poke>),
    cell('area-gaps', W, 270, <AreaChart data={holes} series={TWO} {...base} />),
    cell('line', W, 270, <LineChart data={sales} series={THREE} {...base} />),
    cell('line-dots', W, 270, <LineChart data={sales} series={TWO} curve="linear" showDots {...base} />),
    cell('line-gaps', W, 270, <LineChart data={holes} series={TWO} {...base} />),
    cell('line-target', W, 270, <LineChart data={sales} series={TWO} referenceLines={[{ value: 7500, label: 'Target' }, { value: 4, axis: 'x', label: 'Launch' }]} {...base} />),
    cell('line-right', W, 270, <LineChart data={speed} series={[TWO[0]!, { ...TWO[1]!, axis: 'right' }]} rightUnit="ms" {...base} />),
    cell('line-negative', W, 270, <LineChart data={signed} series={THREE} {...base} />),
    cell('line-long', W, H, <LineChart data={long as Rows} series={THREE.slice(0, 1)} {...base} />),
    cell('line-money', W, H, <LineChart data={dollars} series={THREE.slice(0, 1)} formatValue={money} {...base} />),
    cell('line-hover', W, 270, <Poke on=".nx-chart-svg" x={0.76}><LineChart data={sales} series={THREE} {...base} /></Poke>),
    cell('line-brush', W, 270, (
      <Poke on=".nx-chart-svg" kind="pointerdown" x={0.3} then={['mousemove', 0.7]}><LineChart data={sales} series={TWO} onRangeSelect={() => {}} {...base} /></Poke>
    )),
    cell('line-muted', W, 270, <Poke on=".nx-chart-legend-item:nth-child(2)" kind="click"><LineChart data={sales} series={THREE} {...base} /></Poke>),
    cell('line-empty', W, 270, <LineChart data={[]} series={TWO} {...base} />),
    cell('bar', W, 270, <BarChart data={sales} series={THREE} {...base} />),
    cell('bar-single', W, H, <BarChart data={wordy} series={THREE.slice(0, 1)} referenceLines={[{ value: 60, label: 'Goal' }]} {...base} />),
    cell('bar-negative', W, 270, <BarChart data={signed} series={TWO} {...base} />),
    cell('bar-hover', W, 270, <Poke on=".nx-chart-bar-group:nth-of-type(8)" kind="mouseover"><BarChart data={sales} series={TWO} {...base} /></Poke>),
    cell('bar-across', W, 270, <BarChart data={regions} series={TWO} orientation="horizontal" {...base} />),
    cell('bar-across-negative', W, 270, <BarChart data={signed} series={TWO} orientation="horizontal" {...base} />),
    cell('bar-empty', W, H, <BarChart data={[]} series={THREE.slice(0, 1)} {...base} />),
    cell('stack', W, 270, <StackedBarChart data={sales} series={THREE} {...base} />),
    cell('stack-negative', W, 270, <StackedBarChart data={signed} series={THREE} {...base} />),
    cell('stack-across', W, 270, <StackedBarChart data={regions} series={THREE} orientation="horizontal" {...base} />),
    cell('stack-hover', W, 270, <Poke on=".nx-chart-bar-group:nth-of-type(8)" kind="mouseover"><StackedBarChart data={sales} series={THREE} {...base} /></Poke>),
    cell('minibars', 760, 60, (
      <div style={line}>
        <MiniBars data={SPARK} />
        <MiniBars data={SPARK} highlight={6} />
        <MiniBars data={SPARK} tone="good" width={140} height={44} />
        <MiniBars data={SPARK} tone="warning" highlight={3} />
        <MiniBars data={[4, -3, 6, -8, 0, 9]} width={120} height={44} />
        <MiniBars data={[{ value: 5, tone: 'good' }, { value: 8, tone: 'critical' }, { value: 3, tone: 'info' }, { value: 0 }]} />
      </div>
    )),
    cell('minibars-hover', 220, 76, <Poke on="i:nth-child(5)" kind="mouseover"><div style={{ padding: '34px 40px 0' }}><MiniBars data={SPARK} labels={MONTHS} width={120} /></div></Poke>),
    cell('donut', 480, 200, <DonutChart data={parts4} centerLabel="Visits" />),
    cell('donut-narrow', 260, 330, <DonutChart data={parts4} centerLabel="Visits" />),
    cell('donut-active', 480, 200, <DonutChart data={parts4} activeIndex={1} />),
    cell('donut-small', 480, 130, (
      <div style={line}>
        <DonutChart data={parts4} size={120} thickness={14} showLegend={false} centerLabel="Visits" />
        <DonutChart data={[{ label: 'Done', value: 72, tone: 'good' }, { label: 'Left', value: 28, tone: 'neutral' }]} size={96} thickness={10} showLegend={false} centerValue="72%" />
        <DonutChart data={[{ label: 'All', value: 5 }]} size={110} showLegend={false} />
      </div>
    )),
    cell('donut-empty', 480, 200, <DonutChart data={[]} />),
    cell('breakdown', 420, 250, <BreakdownList items={rows4} />),
    cell('breakdown-notes', 420, 250, <BreakdownList items={noted} showPercent format="money" total={40000} />),
    cell('breakdown-active', 420, 250, <BreakdownList items={rows4} activeIndex={1} showPercent />),
    cell('breakdown-wide', 640, 180, <BreakdownList items={noted} showPercent />),
    cell('funnel', W, 280, <FunnelChart stages={stages} />),
    cell('funnel-hover', W, 280, <Poke on=".nx-funnel-stage:nth-child(2)" kind="mouseover"><FunnelChart stages={stages} /></Poke>),
    cell('heat', W, 200, <HeatmapMatrix rows={HOURS} columns={DAYS} values={heat} />),
    cell('heat-values', W, 220, <HeatmapMatrix rows={HOURS} columns={DAYS} values={heat} showValues cellHeight={36} />),
    cell('heat-hover', W, 230, <Poke on=".nx-heatmap-row:nth-child(2) button:nth-child(4)" kind="mouseover"><HeatmapMatrix rows={HOURS} columns={DAYS} values={heat} /></Poke>),
    cell('radar', 460, 410, <RadarChart axes={axes} series={web2} />),
    cell('radar-hover', 460, 410, <Poke on="circle.nx-radar-hit" kind="mouseover"><RadarChart axes={axes} series={web2} /></Poke>),
    cell('radar-narrow', 300, 260, <RadarChart axes={axes.slice(0, 5)} series={web2.slice(0, 1)} levels={3} showDots={false} />),
    cell('gauge', 640, 200, (
      <div style={line}>
        <RadialGauge value={82} label="Health" sublabel="Last 7 days" />
        <RadialGauge value={48} label="Capacity" />
        <RadialGauge value={18} />
      </div>
    )),
    cell('gauge-half', 640, 150, (
      <div style={line}>
        <RadialGauge arc={180} value={71} label="Load" invertThresholds />
        <RadialGauge arc={180} value={340} max={500} tone="info" showEndpoints={false} label="Seats" sublabel="of 500" />
        <RadialGauge arc={180} value={0} tone="accent" label="Idle" />
      </div>
    )),
    cell('gauge-small', 480, 150, (
      <div style={line}>
        <RadialGauge value={1250} max={2000} size={140} thickness={10} tone="accent" />
        <RadialGauge value={100} size={130} thickness={18} tone="neutral" />
      </div>
    )),
    cell('scatter', W, H, <ScatterChart data={points} height={H} />),
    cell('scatter-bubbles', W, H, <ScatterChart data={bubbles} height={H} />),
    cell('scatter-hover', W, H, <Poke on="circle:nth-of-type(4)" kind="mouseover"><ScatterChart data={points} height={H} xLabel="Cost" yLabel="Score" /></Poke>),
    cell('composed', W, 270, <ComposedChart data={sales} series={[TWO[0]!, { ...THREE[2]!, type: 'line' }]} referenceLines={[{ value: 8000, label: 'Target' }]} {...base} />),
    cell('composed-right', W, 270, (
      <ComposedChart data={speed} series={[{ ...TWO[0]! }, { ...TWO[1]!, type: 'line', axis: 'right' }]} rightUnit="%" {...base} />
    )),
    cell('steps', W, 150, <FunnelSteps steps={steps} />),
    cell('steps-doors', W, 150, <FunnelSteps steps={doors} />),
    cell('steps-waiting', W, 150, <FunnelSteps steps={waiting} />),
    cell('steps-narrow', 340, 280, <FunnelSteps steps={steps} />),
  ],
  parts,
});
