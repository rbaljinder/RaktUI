import { useEffect, useRef, type ReactNode } from 'react';
import { Carousel } from '@mistriwork/ui/Carousel.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { NavigationGroup, ProgressSummary } from '@mistriwork/ui/NavigationGroup.js';
import { Pagination } from '@mistriwork/ui/Pagination.js';
import { Tabs } from '@mistriwork/ui/Tabs.js';
import { Breadcrumbs, Button, NavigationMenu, Stepper } from '@mistriwork/ui/primitives.js';
import { after, area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

const none = () => {};
const VARIANTS = ['line', 'underline', 'enclosed', 'pills'] as const;
const WORDS = [
  { value: 'work', label: 'Work', children: 'Three jobs this week.' },
  { value: 'crew', label: 'Crew', children: 'Two people on site.' },
  { value: 'files', label: 'Files', disabled: true, children: 'None yet.' },
];
const RICH = [
  { value: 'work', label: 'Work', icon: <Icon name="wrench" />, children: 'Three jobs this week.' },
  { value: 'crew', label: 'Crew', icon: <Icon name="users" />, count: 12, children: 'Two people on site.' },
  { value: 'files', label: 'Files', disabled: true, children: 'None yet.' },
];
const COUNTED = [{ ...RICH[0], count: 3 }, RICH[1], RICH[2]];
const Page = ({ page, pages }: { page: number; pages: number }) => <Pagination page={page} pages={pages} onPageChange={none} />;
const MENU = [
  { value: 'work', label: 'Work', icon: <Icon name="wrench" size={16} />, links: [
    { label: 'Jobs', description: 'Every visit on the books', href: '#jobs', icon: <Icon name="briefcase" size={18} /> },
    { label: 'Quotes', description: 'Sent, signed and waiting', href: '#quotes', icon: <Icon name="file-text" size={18} />, current: true },
    { label: 'Invoices', href: '#invoices' },
  ] },
  { value: 'crew', label: 'Crew', links: [{ label: 'People', href: '#people' }] },
  { value: 'prices', label: 'Prices', href: '#prices', icon: <Icon name="tag" size={16} /> },
  { value: 'help', label: 'Help', href: '#help', current: true },
  { value: 'shut', label: 'Archive', disabled: true, links: [{ label: 'Old', href: '#old' }] },
];
const TRAIL = [{ label: 'Jobs', href: '#jobs' }, { label: 'Marlow Street', href: '#marlow' }, { label: 'Quote 214' }];
const STEPS = [{ id: 'a', label: 'Site' }, { id: 'b', label: 'Quote' }, { id: 'c', label: 'Sign' }];
const TOLD = [
  { id: 'a', label: 'Site', description: 'Walked on Monday' },
  { id: 'b', label: 'Quote', description: 'Waiting on the client' },
  { id: 'c', label: 'Sign', description: 'On paper or here' },
];
/* A workflow's sheet has rules for a stepper of its own under the same class; without a workflow on the page none apply. */
const ALONE = { style: { display: 'block' } };
/* The bare list is a scroller a point smaller than its tabs, and the browser leaves it scrolled by that point or not as
   it happens. It is held where it starts. */
const Unscrolled = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = () => ref.current?.querySelectorAll('[data-slot=tabs-list]').forEach((n) => { n.scrollTop = 0; n.scrollLeft = 0; });
    const node = ref.current;
    node?.addEventListener('scroll', back, true);
    back();
    return () => node?.removeEventListener('scroll', back, true);
  }, []);
  return <div ref={ref}>{children}</div>;
};
const Slide = ({ children }: { children: ReactNode }) => <div style={{ height: 80, display: 'grid', placeItems: 'center' }}>{children}</div>;
const SLIDES = ['Kitchen', 'Hall', 'Yard'].map((label) => ({ label, children: <Slide>{label}</Slide> }));

const parts: Record<string, PartSpec> = {};
const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const put = (name: string, spec: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = typeof spec === 'string' ? { sel: spec } : spec; };

/* Tabs, lying and standing. Series: kind, then what of it. The bare kind is drawn while no tab has an icon or a count. */
const tab = (id: string, n: number, sel = '') => at(id, `[data-slot=tabs-tab]:nth-of-type(${n}) ${sel}`).trim();
for (const k of ['bare', 'plain', ...VARIANTS]) {
  put(`tab_${k}_list`, at(`tabs-${k}`, '[data-slot=tabs-list]'));
  put(`tab_${k}_off`, live(tab(`tabs-${k}`, 2)));
  put(`tab_${k}_on`, live(tab(`tabs-${k}`, 1)));
  put(`tab_${k}_held`, tab(`tabs-${k}`, 3));
  put(`tab_${k}_bar`, at(`tabs-${k}`, '[data-slot=tabs-indicator]'));
}
const tall = (k: string) => (k === 'plain' ? 'tabs-tall-underline' : `tabs-tall-${k}`);
for (const k of ['bare', 'plain', ...VARIANTS]) {
  put(`tall_${k}_list`, at(tall(k), '[data-slot=tabs-list]'));
  put(`tall_${k}_off`, live(tab(tall(k), 2)));
  put(`tall_${k}_on`, live(tab(tall(k), 1)));
  put(`tall_${k}_held`, tab(tall(k), 3));
  put(`tall_${k}_bar`, at(tall(k), '[data-slot=tabs-indicator]'));
}
for (const k of ['plain', ...VARIANTS]) {
  put(`tab_${k}_count_off`, live(tab(`tabs-${k}`, 2, '[part=tab-count]'), { on: tab(`tabs-${k}`, 2) }));
  put(`tab_${k}_count_on`, live(tab(`tabs-${k}`, 1, '[part=tab-count]'), { on: tab(`tabs-${k}`, 1) }));
}
for (const k of VARIANTS) put(`tab_fit_${k}`, at(`tabs-fit-${k}`, '[data-slot=tabs-list]'));
/* In some looks the plain tabs lie on a pill that is a drawing of its own. */
put('tab_plain_pill_off', before(tab('tabs-plain', 2), { states: true }));
put('tab_plain_pill_on', before(tab('tabs-plain', 1), { states: true }));
put('tab_icon', tab('tabs-plain', 1, '[part=tab-icon] svg'));
put('tabs', at('tabs-plain', '[data-slot=tabs]'));
put('tabs_tall', at('tabs-tall-line', '[data-slot=tabs]'));
put('tab_panel', prose(at('tabs-plain', '[data-slot=tabs-panel]')));
put('tab_panel_bare', prose(at('tabs-bare', '[data-slot=tabs-panel]')));
put('tall_panel', prose(at('tabs-tall-line', '[data-slot=tabs-panel]')));

/* The pages of a list. */
put('pages', at('pages-mid', '[data-slot=pagination-list]'));
put('page_step', live(at('pages-mid', '[data-slot=pagination-previous]')));
put('page_step_held', at('pages-few', '[data-slot=pagination-previous]'));
put('page', live(at('pages-mid', '[data-slot=pagination-item]:nth-child(2) [data-slot=pagination-link]')));
put('page_on', live(at('pages-mid', '[data-slot=pagination-link][data-current]')));
put('page_tight', at('pages-tight', '[data-slot=pagination-previous]'));
put('page_gap', at('pages-mid', '[data-slot=pagination-ellipsis]'));

put('group', at('group', '[data-slot=navigation-group]'));
put('summary', at('summary', '[data-slot=progress-summary]'));
put('summary_said', at('summary', 'strong'));
put('summary_bar', at('summary', '[data-slot=progress]'));
put('summary_empty', prose(at('summary-empty', '[part=progress-value]')));
put('progress_track', at('summary', '[data-slot=progress-track]'));
put('progress_fill', at('summary', '[data-slot=progress-indicator]'));

/* The site's menu, shut and open. */
const entry = (id: string, n: number, sel: string) => at(id, `[data-slot=navigation-menu-item]:nth-child(${n}) ${sel}`);
put('menu_list', at('menu', '[data-slot=navigation-menu-list]'));
put('menu_trigger', live(entry('menu', 1, '[data-slot=navigation-menu-trigger]')));
put('menu_trigger_held', entry('menu', 5, '[data-slot=navigation-menu-trigger]'));
put('menu_link', live(entry('menu', 3, '[data-slot=navigation-menu-link]')));
put('menu_link_on', live(entry('menu', 4, '[data-slot=navigation-menu-link]')));
put('menu_icon', entry('menu', 1, 'span svg'));
put('menu_caret', live(entry('menu', 1, '[data-slot=navigation-menu-trigger] > svg'), { on: entry('menu', 1, '[data-slot=navigation-menu-trigger]') }));
put('menu_open_trigger', live(entry('menu-open', 1, '[data-slot=navigation-menu-trigger]')));
put('menu_open_caret', live(entry('menu-open', 1, '[data-slot=navigation-menu-trigger] > svg'), { on: entry('menu-open', 1, '[data-slot=navigation-menu-trigger]') }));
const VIEW = '[data-slot=navigation-menu-viewport]';
put('menu_panel', at('menu-open', VIEW));
put('menu_grid', at('menu-open', `${VIEW} .nx-nav-menu-grid`));
put('menu_card', live(at('menu-open', `${VIEW} a:nth-of-type(1)`)));
put('menu_card_on', live(at('menu-open', `${VIEW} a:nth-of-type(2)`)));
put('menu_card_plain', live(at('menu-open', `${VIEW} a:nth-of-type(3)`)));
put('menu_card_icon', at('menu-open', `${VIEW} a:nth-of-type(1) svg`));
put('menu_card_mark', at('menu-open', `${VIEW} a:nth-of-type(1) .nx-nav-menu-card-icon`));
put('menu_card_copy', at('menu-open', `${VIEW} a:nth-of-type(1) > div`));
put('menu_card_title', prose(at('menu-open', `${VIEW} a:nth-of-type(1) > div > span:nth-child(1)`)));
put('menu_card_told', prose(at('menu-open', `${VIEW} a:nth-of-type(1) > div > span:nth-child(2)`)));

/* Where a page stands. */
put('crumbs', at('crumbs', 'ol'));
put('crumb', at('crumbs', 'li:nth-child(2)'));
put('crumb_link', live(at('crumbs', 'li:nth-child(1) a')));
put('crumb_now', at('crumbs', 'li:nth-child(3) [aria-current]'));
put('crumb_caret', at('crumbs', 'li:nth-child(2) > span svg'));
put('crumb_mark', at('crumbs-icon', 'li:nth-child(2) > span'));
put('crumb_icon', at('crumbs-icon', 'li:nth-child(1) svg'));

/* Steps along a rail: done, the one being taken, and to come. */
put('steps', at('steps', 'ol'));
put('step', at('steps', 'li:nth-child(1)'));
put('step_node', at('steps', 'li:nth-child(1) > div'));
put('step_copy', at('steps-told', 'li:nth-child(1) > div > div'));
([['done', 'steps', 1], ['active', 'steps', 2], ['next', 'steps-start', 2]] as const).forEach(([name, id, n]) => {
  put(`step_dot_${name}`, at(id, `li:nth-child(${n}) > div > span`));
  put(`step_title_${name}`, at(id, `li:nth-child(${n}) > div > div > span:nth-child(1)`));
  put(`step_rail_${name}`, at(id, `li:nth-child(${n}) > span`));
});
put('step_told', prose(at('steps-told', 'li:nth-child(1) > div > div > span:nth-child(2)')));

/* One slide at a time. */
put('slides', at('slides-1', '[data-slot=carousel]'));
put('slides_stage', at('slides-1', '[data-slot=carousel-stage]'));
put('slides_step', live(at('slides-1', '[data-slot=carousel-previous]')));
put('slides_step_held', at('slides-0', '[data-slot=carousel-previous]'));
put('slides_dots', at('slides-1', '[data-slot=carousel-indicator-group]'));
const dot = (n: number) => at('slides-1', `[data-slot=carousel-indicator]:nth-of-type(${n})`);
put('slides_dot_off', live(dot(1)));
put('slides_dot_on', live(dot(2)));
put('slides_mark_off', after(dot(1), { states: true }));
put('slides_mark_on', after(dot(2), { states: true }));

export default area({
  name: 'navigation',
  cells: [
    cell('tabs-bare', 420, 90, <Unscrolled><Tabs ariaLabel="Job" value="work" onValueChange={none} tabs={WORDS} /></Unscrolled>),
    cell('tabs-plain', 420, 90, <Tabs ariaLabel="Job" value="work" onValueChange={none} tabs={COUNTED} />),
    ...VARIANTS.map((v) => cell(`tabs-${v}`, 420, 90, <Tabs variant={v} ariaLabel="Job" value="work" onValueChange={none} tabs={COUNTED} />)),
    ...VARIANTS.map((v) => cell(`tabs-fit-${v}`, 420, 90, <Tabs variant={v} fitted ariaLabel="Job" value="crew" onValueChange={none} tabs={WORDS} />)),
    cell('tabs-tall-bare', 420, 150, <Unscrolled><Tabs orientation="vertical" ariaLabel="Job" value="work" onValueChange={none} tabs={WORDS} /></Unscrolled>),
    ...VARIANTS.map((v) => cell(`tabs-tall-${v}`, 420, 140, <Tabs variant={v} orientation="vertical" ariaLabel="Job" value="work" onValueChange={none} tabs={COUNTED} />)),
    cell('pages-few', 640, 44, <Page page={1} pages={3} />),
    cell('pages-tight', 420, 44, <Page page={2} pages={9} />),
    cell('pages-mid', 640, 44, <Page page={10} pages={20} />),
    cell('pages-last', 640, 44, <Page page={20} pages={20} />),
    cell('group', 420, 44, (
      <NavigationGroup ariaLabel="Job">
        <Button size="sm" variant="ghost">Back</Button>
        <Button size="sm">Site</Button>
        <Button size="sm">Quote</Button>
      </NavigationGroup>
    )),
    cell('summary', 480, 60, <ProgressSummary status={<strong>2 of 5 done</strong>} label="Progress" value={2} max={5} empty="" actions={<Button size="sm">Go on</Button>} />),
    cell('summary-empty', 480, 60, <ProgressSummary status={<strong>Nothing yet</strong>} label="Progress" value={0} max={0} empty="Add a step to begin." actions={<Button size="sm">Add</Button>} />),
    cell('menu', 640, 60, <NavigationMenu ariaLabel="Site" items={MENU} />),
    cell('menu-open', 640, 320, <NavigationMenu ariaLabel="Site" value="work" items={MENU} />, true),
    cell('crumbs', 480, 40, <Breadcrumbs items={TRAIL} />),
    cell('crumbs-icon', 480, 40, <Breadcrumbs separator="/" items={[{ ...TRAIL[0], icon: <Icon name="house" /> }, TRAIL[1], TRAIL[2]]} />),
    cell('steps', 560, 60, <Stepper {...ALONE} steps={STEPS} current={1} />),
    cell('steps-told', 720, 80, <Stepper {...ALONE} steps={TOLD} current={1} />),
    cell('steps-start', 560, 60, <Stepper {...ALONE} steps={STEPS} />),
    ...[0, 1, 2].map((i) => cell(`slides-${i}`, 420, 150, <Carousel index={i} onIndexChange={none} slides={SLIDES} ariaLabel="Rooms" />)),
  ],
  parts,
});
