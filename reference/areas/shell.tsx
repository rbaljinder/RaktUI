import { useEffect, type ReactNode } from 'react';
import { Badge } from '@mistriwork/ui/primitives.js';
import { Button } from '@mistriwork/ui/Button.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { AppShell, PageHeader, Sidebar, TopBar, type AppShellProps, type PageHeaderProps, type SidebarProps } from '@mistriwork/ui/views.js';
import { HighlightMatch, UndoRedoBar } from 'mistri/packages/ui/src/primitives/systemPrimitives.tsx';
import { CountedLabel, GhostTrigger, LinkEndedCard, PageHead, ScopeChoice, ToneMark, Waiting, WhyNot } from 'mistri/packages/ui/src/primitives/ergonomics.tsx';
import { WorkspaceSplit } from 'mistri/packages/ui/src/workspace/shell.tsx';
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from '@ui-sdk/react/menu';
/* An App tells the kit's parts what it knows: with it a plain page head is drawn as the App's own heads are. */
import 'mistri/packages/mistri/src/client/components/sdk/seam.tsx';
import split from 'mistri/packages/ui/src/workspace.css?inline';
import { after, area, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

const none = () => {};
const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;

/* A menu and a drawer give something in them the focus. The specimen is how they stand before that. */
function Then({ children, press, light }: { children: ReactNode; press?: string; light?: string }) {
  useEffect(() => {
    const timers = [
      setTimeout(() => press && document.querySelector<HTMLElement>(press)?.click(), 60),
      setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 160),
      setTimeout(() => light && document.querySelector<HTMLElement>(light)?.focus(), 200),
    ];
    return () => timers.forEach(clearTimeout);
  }, [press, light]);
  return <>{children}</>;
}
const solo = (id: string, w: number, h: number, node: ReactNode, press?: string, light?: string): Cell =>
  cell(id, w, h, <Then press={press} light={light}>{node}</Then>, true);

const icon = (name: string, size = 16) => <Icon name={name as never} size={size} />;
const SIDE: SidebarProps = {
  workspaces: [
    { id: 'north', name: 'Northgate Joinery', plan: 'Workshop plan' },
    { id: 'harbour', name: 'Harbour Fit-out', monogram: 'HF', accentColor: '#0f766e' },
  ],
  activeWorkspaceId: 'north',
  onCreateWorkspace: none,
  onSearchTrigger: none,
  items: [
    { id: 'today', label: 'Today', icon: icon('calendar') },
    { id: 'jobs', label: 'Jobs', icon: icon('briefcase'), count: 24 },
    { id: 'quotes', label: 'Quotes', icon: icon('file-text'), count: 3, tone: 'warning' },
    { id: 'inbox', label: 'Inbox', icon: icon('tray'), shortcut: 'G I' },
    { id: 'reports', label: 'Reports', icon: icon('chart-bar'), disabled: true },
  ],
  favorites: [{ id: 'marlow', label: 'Marlow Street', icon: icon('push-pin') }],
  sections: [
    { id: 'crew', label: 'Crew', items: [{ id: 'people', label: 'People', icon: icon('users'), count: 8 }, { id: 'hours', label: 'Hours', icon: icon('clock') }] },
    { id: 'stock', label: 'Stock', defaultOpen: false, items: [{ id: 'timber', label: 'Timber' }] },
  ],
  activeItemId: 'jobs',
  onSelectItem: none,
  user: { name: 'Mira Patel', email: 'mira@northgate.example' },
  onSettingsClick: none,
};
/* Every tone of a count, what is held with one, and a heading that does not fold. */
const TONED: SidebarProps = {
  activeItemId: 'neutral',
  onSelectItem: none,
  sections: [
    { id: 'tones', label: 'Collections', collapsible: false, items: [
      ...TONES.map((tone, i) => ({ id: tone, label: ['Drafts', 'Sent', 'Signed', 'Waiting', 'Overdue', 'Mine'][i], count: i * 7 + 2, tone })),
      { id: 'held', label: 'Archive', count: 90, disabled: true },
      { id: 'keys', label: 'Notes', icon: icon('note'), shortcut: 'G N', disabled: true },
    ] },
  ],
  footerSlot: <Button size="sm" block leadingIcon={icon('plus', 14)}>Invite people</Button>,
};
const TRAIL = [{ label: 'Jobs', onClick: none }, { label: 'Marlow Street', onClick: none }, { label: 'Quote 214' }];
const ACTIONS = (
  <>
    <Button size="sm">Share</Button>
    <Button size="sm" variant="primary">New job</Button>
  </>
);
const TABS = [
  { id: 'open', label: 'Open', count: 12, icon: icon('briefcase', 14) },
  { id: 'waiting', label: 'Waiting', count: 4 },
  { id: 'done', label: 'Done' },
  { id: 'old', label: 'Archive', disabled: true },
];
const Page = (props: Partial<PageHeaderProps>) => <PageHeader title="Jobs" {...props} />;
const FULL: Partial<PageHeaderProps> = {
  icon: icon('briefcase'),
  badge: <Badge tone="good">On track</Badge>,
  description: 'Every visit on the books, and who is on it.',
  tabs: TABS,
  actions: ACTIONS,
};
const Shell = (props: Partial<AppShellProps>) => (
  <AppShell sidebarProps={SIDE} breadcrumbs={TRAIL} topBarActions={<Button size="sm" variant="ghost" leadingIcon={icon('bell', 14)}>Alerts</Button>} header={<Page {...FULL} />} {...props}>
    <p className="note" style={{ margin: 0 }}>Three jobs start this week.</p>
  </AppShell>
);
/* Opening the switcher throws in mistri: its label stands outside a group, which the menu refuses. This is the same menu
   from the same pieces with the group around it. */
const WorkspaceMenu = () => (
  <aside className="nx-sidebar" style={{ width: 244 }}>
    <div className="nx-sidebar-top">
      <Menu defaultOpen>
        <MenuTrigger className="nx-workspace-trigger" aria-label="Switch workspace (Northgate Joinery)">
          <span className="nx-workspace-logo">NJ</span>
          <span className="nx-workspace-info">
            <span className="nx-workspace-name">Northgate Joinery</span>
            <span className="nx-workspace-plan">Workshop plan</span>
          </span>
          <Icon name="caret-up-down" size={13} className="nx-workspace-caret" />
        </MenuTrigger>
        <MenuContent align="start" sideOffset={6} className="nx-workspace-menu">
          <MenuGroup>
            <MenuGroupLabel className="nx-menu-group-label">Workspaces</MenuGroupLabel>
            <MenuItem value="north" className="nx-workspace-menu-item">
              <span className="nx-workspace-logo nx-workspace-logo-sm">NJ</span>
              <span className="nx-workspace-menu-name">Northgate Joinery</span>
              <Icon name="check" size={13} weight="bold" className="nx-workspace-check" />
            </MenuItem>
            <MenuItem value="harbour" className="nx-workspace-menu-item">
              <span className="nx-workspace-logo nx-workspace-logo-sm" style={{ background: '#0f766e' }}>HF</span>
              <span className="nx-workspace-menu-name">Harbour Fit-out</span>
            </MenuItem>
          </MenuGroup>
          <MenuSeparator className="nx-menu-sep" />
          <MenuItem value="create-workspace" className="nx-workspace-menu-item">
            <Icon name="plus" size={13} weight="bold" />
            <span>Create workspace…</span>
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  </aside>
);
const Bare = ({ children }: { children: ReactNode }) => <div style={{ display: 'flex', height: '100%' }}>{children}</div>;
/* The workspace's own sheet, without the plain tokens it gives a page that has no look. */
const Split = ({ children }: { children: ReactNode }) => (
  <>
    <style>{split.replace(/@layer m-guest \{[\s\S]*?\n\}\n/, '')}</style>
    {children}
  </>
);

const parts: Record<string, PartSpec> = {};
/* A drawer is drawn on the page and not in its cell: a place is a cell's name or a selector. */
const at = (id: string, sel = '') => `${id.startsWith('.') ? id : `[data-cell=${id}]`} ${sel}`.trim();
const put = (name: string, spec: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = typeof spec === 'string' ? { sel: spec } : spec; };

/* The navigation rail, open and folded, in a panel and in a page of its own: the same parts in the same order, so the
   widget finds one by counting. */
const item = (id: string, n: number, sel = '') => at(id, `.nx-sidebar-nav > .nx-sidebar-group > :nth-child(${n}) ${sel}`);
const rail = (kit: string, id: string) => {
  const p = (name: string, spec: string | PartSpec) => put(`${kit}_${name}`, spec);
  p('side', at(id, '.nx-sidebar'));
  p('top', at(id, '.nx-sidebar-top'));
  p('trigger', live(at(id, '.nx-workspace-trigger')));
  p('logo', at(id, '.nx-workspace-logo'));
  p('search_wrap', at(id, '.nx-sidebar-search-wrap'));
  p('search', live(at(id, '.nx-sidebar-search-btn')));
  p('search_icon', at(id, '.nx-sidebar-search-icon'));
  p('nav', at(id, '.nx-sidebar-nav'));
  p('group', at(id, '.nx-sidebar-group'));
  p('section', at(id, '.nx-sidebar-section'));
  p('item', live(item(id, 1)));
  p('item_on', live(item(id, 2)));
  p('item_held', item(id, 5));
  p('foot', at(id, '.nx-sidebar-footer'));
  p('user', at(id, '.nx-sidebar-user-info'));
  p('disc', at(id, '.nx-sidebar-avatar'));
  p('disc_word', at(id, '.nx-sidebar-avatar-fallback'));
};
const words = (kit: string, id: string, toned: string) => {
  const p = (name: string, spec: string | PartSpec) => put(`${kit}_${name}`, spec);
  p('info', at(id, '.nx-workspace-info'));
  p('name', at(id, '.nx-workspace-name'));
  p('plan', at(id, '.nx-workspace-plan'));
  p('caret', at(id, '.nx-workspace-caret'));
  p('keys', at(id, '.nx-sidebar-search-btn .nx-kbd'));
  p('pinned', at(id, '.nx-sidebar-section-head'));
  p('fold', live(at(id, '.nx-sidebar-section-btn')));
  p('fold_caret', at(id, '.nx-sidebar-section-caret'));
  p('item_keys', item(id, 4, '.nx-kbd'));
  p('count', item(id, 2, '.nx-sidebar-item-count'));
  TONES.forEach((_, i) => p(`count_${TONES[i]}`, at(toned, `.nx-sidebar-item:nth-child(${i + 1}) .nx-sidebar-item-count`)));
  p('count_plain', at(id, '.nx-sidebar-section .nx-sidebar-item-count'));
  p('count_held', at(toned, '.nx-sidebar-item:nth-child(7) .nx-sidebar-item-count'));
  p('keys_held', at(toned, '.nx-sidebar-item:nth-child(8) .nx-kbd'));
  p('user_row', at(id, '.nx-sidebar-user-row'));
  p('user_text', at(id, '.nx-sidebar-user-text'));
  p('user_name', at(id, '.nx-sidebar-user-name'));
  p('user_sub', at(id, '.nx-sidebar-user-sub'));
  p('gear', live(at(id, '.nx-sidebar-settings-btn')));
};
rail('side', 'side');
rail('side_rail', 'side-rail');
rail('work', 'work');
rail('work_rail', 'work-rail');
rail('drawer', '.nx-shell-drawer-content');
words('side', 'side', 'side-toned');
words('work', 'work', 'work-toned');
words('drawer', '.nx-shell-drawer-content', 'side-toned');
put('work_side_mid', at('work-mid', '.nx-sidebar'));

/* The menu of workspaces. */
const MENU = '.nx-workspace-menu';
put('menu', `${MENU}`);
put('menu_label', `${MENU} .nx-menu-group-label`);
put('menu_item', `${MENU} [data-slot=menu-item]:nth-of-type(2)`);
put('menu_item_lit', '[data-cell=side-menu-lit] .nx-workspace-menu [data-slot=menu-item]:nth-of-type(2)');
put('menu_logo', `${MENU} .nx-workspace-logo-sm`);
put('menu_name', `${MENU} .nx-workspace-menu-name`);
put('menu_check', `${MENU} .nx-workspace-check`);
put('menu_line', `${MENU} .nx-menu-sep`);

/* The frame and the bar over the page. */
put('shell', at('shell', '.nx-app-shell'));
put('stage', at('shell', '.nx-app-shell-stage'));
put('note', prose(at('shell', 'main > .note')));
put('main', at('shell', '.nx-app-shell-main'));
put('main_work', at('work', '.nx-app-shell-main'));
put('main_work_mid', at('work-mid', '.nx-app-shell-main'));
put('main_work_small', at('work-small', '.nx-app-shell-main'));
put('skip', live(at('shell', '.nx-skip-link')));
const bar = (kit: string, id: string) => {
  const p = (name: string, spec: string | PartSpec) => put(`${kit}_${name}`, spec);
  p('bar', at(id, '.nx-topbar'));
  p('left', at(id, '.nx-topbar-left'));
  p('toggle', live(at(id, '.nx-topbar-toggle')));
  p('trail', at(id, '.nx-breadcrumbs'));
  p('now', at(id, '.nx-breadcrumb-current'));
  p('actions', at(id, '.nx-topbar-actions'));
};
bar('top', 'topbar');
bar('top_small', 'shell-small');
bar('top_work', 'work');
bar('top_work_mid', 'work-mid');
bar('top_work_tight', 'work-tight');
bar('top_work_small', 'work-small');
put('crumb', live(at('topbar', '.nx-breadcrumb-link')));
put('crumb_still', at('topbar-still', '.nx-breadcrumb-link'));
put('crumb_caret', at('topbar', '.nx-breadcrumb-sep'));
put('crumb_icon', at('topbar-still', '.nx-breadcrumb-link .nx-breadcrumb-icon'));
put('drawer_scrim', '.nx-shell-drawer-backdrop');
put('drawer_box', '.nx-shell-drawer-content');
put('drawer_bar', '.nx-shell-drawer-bar');
put('drawer_cross', '.nx-shell-drawer-close svg');
put('drawer_close', live('.nx-shell-drawer-close'));

/* A page's head: alone, over the stage, and in a page of its own at each width. */
const head = (kit: string, id: string) => {
  const p = (name: string, spec: string | PartSpec) => put(`${kit}_${name}`, spec);
  p('head', at(id, '.nx-page-header'));
  p('row', at(id, '.nx-page-header-main'));
  p('copy', at(id, '.nx-page-header-copy'));
  p('title_row', at(id, '.nx-page-header-title-row'));
  p('icon', at(id, '.nx-page-header-icon'));
  p('title', prose(at(id, '.nx-page-header-title')));
  p('about', prose(at(id, '.nx-page-header-subtitle')));
  p('verbs', at(id, '.nx-page-header-actions'));
  p('tabs', at(id, '.nx-page-header-tabs'));
  p('tab', live(at(id, '.nx-page-header-tab:nth-child(2)')));
  p('tab_on', live(at(id, '.nx-page-header-tab:nth-child(1)')));
  p('tab_held', at(id, '.nx-page-header-tab:nth-child(4)'));
  p('tab_bar', after(at(id, '.nx-page-header-tab:nth-child(1)')));
  p('tab_count', at(id, '.nx-page-header-tab:nth-child(2) .nx-badge'));
  p('tab_count_on', at(id, '.nx-page-header-tab:nth-child(1) .nx-badge'));
};
head('head', 'head-tabs');
head('head_stage', 'shell');
head('head_small', 'shell-small');
head('head_work', 'work');
head('head_work_mid', 'work-mid');
head('head_work_tight', 'work-tight');
head('head_work_small', 'work-small');
put('head_foot', at('head-back', '.nx-page-header'));
put('head_foot_stage', at('shell-badge', '.nx-page-header'));
put('head_foot_work', at('work-badge', '.nx-page-header'));

/* A head with neither icon, badge nor tabs is the App's own kind: words at the start, buttons at the end. */
const simple = (kit: string, id: string) => {
  put(`${kit}_head`, at(id, '.dash-head'));
  put(`${kit}_title`, prose(at(id, '.applist-title')));
  put(`${kit}_about`, prose(at(id, '.dash-description')));
};
simple('simple', 'head-plain');
simple('simple_small', 'head-phone');
simple('simple_stage', 'shell-plain');
simple('simple_work', 'work-plain');
put('simple_verbs', at('head-plain', '.dash-head-actions'));
put('simple_small_verbs', at('head-phone', '.dash-head-actions'));
put('simple_back', at('head-way', '.dash-head-back'));
put('head_tabrow', at('head-verbs', '.nx-page-header-tabrow'));
put('head_tab_verbs', at('head-verbs', '.nx-page-header-tab-actions'));

/* The small ones. */
put('mark', at('marks', '.nx-highlight-match'));
put('mark_words', at('marks', 'span'));
put('undo', at('undo', '.nx-undo-redo-bar'));
put('undo_float', at('undo-float', '.nx-undo-redo-bar'));
put('undo_buttons', at('undo', '.nx-undo-redo-actions'));
put('undo_button', live(at('undo', '.nx-undo-redo-btn')));
put('undo_button_held', at('undo-empty', '.nx-undo-redo-btn'));
put('undo_keys', at('undo', '.nx-kbd'));
put('undo_keys_held', at('undo-empty', '.nx-kbd'));
put('undo_rule', at('undo', '.nx-undo-redo-divider'));
put('undo_meta', at('undo', '.nx-undo-redo-meta'));
put('undo_step', at('undo', '.nx-undo-redo-step'));
put('undo_step_none', at('undo-empty', '.nx-undo-redo-step'));
put('undo_said', at('undo', '.nx-undo-redo-description'));
put('undo_said_none', at('undo-empty', '.nx-undo-redo-description'));
put('undo_clear', live(at('undo', '.nx-undo-redo-clear')));
put('page', at('page', '.nx-page-head'));
put('page_main', at('page', '.nx-page-head-main'));
put('page_over', at('page', '.nx-page-head-eyebrow'));
put('page_title', prose(at('page', '.nx-page-head-title')));
put('page_about', prose(at('page', '.nx-page-head-subtitle')));
put('page_meta', at('page', '.nx-page-head-meta'));
put('page_verbs', at('page', '.nx-page-head-actions'));
put('waiting', at('waiting', '.nx-waiting'));
put('waiting_card', at('waiting-card', '.nx-waiting-card'));
put('waiting_table', at('waiting-table', '.nx-waiting-table'));
put('waiting_row', at('waiting-table', '.nx-waiting-row'));
put('why', at('why', '.nx-why-not'));
put('why_said', prose(at('why', '.nx-why-not-reason')));
put('why_beside', at('why-beside', '.nx-why-not'));
TONES.forEach((tone) => put(`tone_${tone}`, at('tones', `.nx-tone-mark[data-tone=${tone}]`)));
put('tone_label', at('tones', '.nx-tone-mark-label'));
put('counted', at('counted', '.nx-counted-label'));
put('counted_words', at('counted', '.nx-counted-label-text'));
TONES.forEach((tone) => put(`counted_${tone}`, at('counted', `.nx-counted-label-badge[data-tone=${tone}]`)));
put('ended', at('ended', '.nx-link-ended-card'));
put('ended_head', at('ended', '.nx-link-ended-head'));
put('ended_title', prose(at('ended', '.nx-link-ended-title')));
put('ended_said', prose(at('ended', '.nx-link-ended-desc')));
put('ended_hint', prose(at('ended', '.nx-link-ended-hint')));
put('ended_verb', at('ended', '.nx-link-ended-action'));
put('ghost', live(at('ghost', '.nx-ghost-trigger')));
put('scope', at('scope', '.nx-scope-choice'));
put('split', at('split', '.mw-split'));
put('split_side', at('split', '.mw-split > aside'));
put('split_handle', live(at('split', '.mw-split-handle')));
put('split_line', after(at('split', '.mw-split-handle'), { states: true }));
put('split_small', at('split-small', '.mw-split'));
put('split_side_small', at('split-small', '.mw-split > aside'));

const row = { display: 'flex', gap: 24, alignItems: 'center' } as const;
const SCOPES = ['Mine', 'Crew', 'Everyone', 'Archived', 'Drafts', 'Shared'].map((label) => ({ value: label.toLowerCase(), label }));
const HISTORY = { canUndo: true, canRedo: false, step: 3, totalSteps: 3, latestAction: 'Moved Marlow Street to Tuesday' };

export default area({
  name: 'shell',
  cells: [
    cell('side', 244, 640, <Bare><Sidebar {...SIDE} /></Bare>),
    cell('side-toned', 244, 420, <Bare><Sidebar {...TONED} /></Bare>),
    cell('side-rail', 56, 640, <Bare><Sidebar {...SIDE} collapsed /></Bare>),
    cell('topbar', 720, 46, <TopBar breadcrumbs={TRAIL} onToggleSidebar={none} actions={ACTIONS} />),
    cell('topbar-still', 720, 46, <TopBar breadcrumbs={[{ label: 'Jobs', icon: icon('briefcase', 14) }, { label: 'Marlow Street' }]} isMobile onToggleSidebar={none} />),
    cell('head-plain', 720, 90, <Page description="Every visit on the books, and who is on it." actions={ACTIONS} />),
    cell('head-way', 720, 150, <Page back={{ label: 'Jobs', onClick: none }} title="Marlow Street" description="Kitchen refit, two weeks." />),
    solo('head-phone', 390, 240, <Page back={{ label: 'Jobs', onClick: none }} title="Marlow Street" description="Kitchen refit, two weeks." actions={ACTIONS} />),
    cell('head-back', 720, 160, <Page back={{ label: 'Jobs', onClick: none }} title="Marlow Street" badge={<Badge tone="warning">Waiting</Badge>} description="Kitchen refit, two weeks." />),
    cell('head-tabs', 720, 160, <Page {...FULL} />),
    cell('head-verbs', 720, 160, <Page {...FULL} actions={undefined} tabActions={<Button size="sm">Sort</Button>} />),
    cell('head-long', 420, 280, <Page {...FULL} tabs={undefined} title="A title long enough to need a second line" description="Every visit on the books and who is on it, whatever the week looks like from here." />),
    cell('shell', 1000, 600, <Shell />),
    cell('shell-plain', 1000, 600, <Shell collapsed header={<Page description="Every visit on the books, and who is on it." />} />),
    cell('shell-badge', 1000, 600, <Shell collapsed header={<Page badge={<Badge tone="good">On track</Badge>} description="Every visit on the books, and who is on it." />} />),
    solo('work-badge', 1360, 700, <Shell layout="workspace" header={<Page badge={<Badge tone="good">On track</Badge>} description="Every visit on the books, and who is on it." />} />),
    solo('side-menu', 420, 300, <Bare><WorkspaceMenu /></Bare>),
    solo('side-menu-lit', 420, 300, <Bare><WorkspaceMenu /></Bare>, undefined, '.nx-workspace-menu [data-slot=menu-item]:nth-of-type(2)'),
    solo('shell-small', 390, 700, <Shell />),
    solo('shell-drawer', 390, 760, <AppShell sidebarProps={SIDE}>{null}</AppShell>, '.nx-topbar-toggle'),
    solo('work', 1360, 800, <Shell layout="workspace" />),
    solo('work-plain', 1360, 700, <Shell layout="workspace" header={<Page description="Every visit on the books, and who is on it." />} />),
    solo('work-rail', 1360, 800, <Shell layout="workspace" collapsed />),
    solo('work-toned', 1360, 700, <Shell layout="workspace" sidebarProps={{ ...SIDE, ...TONED }} />),
    solo('work-mid', 1100, 700, <Shell layout="workspace" />),
    solo('work-tight', 700, 700, <Shell layout="workspace" />),
    solo('work-small', 390, 700, <Shell layout="workspace" />),
    cell('marks', 420, 80, (
      <div style={{ display: 'grid', gap: 4 }}>
        <HighlightMatch text="Marlow Street kitchen" query="street" mode="contains" />
        <HighlightMatch text="Marlow Street kitchen" query="mar" mode="startsWith" />
        <HighlightMatch text="Marlow Street kitchen" query="mski" />
      </div>
    )),
    cell('undo', 620, 96, <UndoRedoBar {...HISTORY} canRedo showClear bindShortcuts={false} />),
    cell('undo-empty', 620, 96, <UndoRedoBar bindShortcuts={false} />),
    solo('undo-float', 1000, 120, <UndoRedoBar {...HISTORY} floating showShortcuts={false} bindShortcuts={false} />),
    cell('page', 720, 130, <PageHead title="Jobs" eyebrow="Northgate / Table" subtitle="Changes last until reload." meta={<Badge tone="info">Open</Badge>} actions={ACTIONS} />),
    cell('page-plain', 720, 60, <PageHead headingLevel={2} title="Jobs" />),
    cell('waiting', 320, 80, <Waiting />),
    cell('waiting-card', 320, 130, <Waiting variant="card" lines={2} />),
    cell('waiting-table', 420, 110, <Waiting variant="table" />),
    cell('why', 320, 80, <WhyNot reason="Only an owner can close the books."><Button disabled>Close the books</Button></WhyNot>),
    cell('why-beside', 480, 50, <WhyNot placement="inline" reason="Only an owner can close the books."><Button disabled>Close the books</Button></WhyNot>),
    cell('tones', 720, 30, <div style={row}>{TONES.map((tone) => <ToneMark key={tone} tone={tone} label={tone[0].toUpperCase() + tone.slice(1)} />)}</div>),
    cell('tones-sizes', 320, 30, <div style={row}>{(['sm', 'md', 'lg'] as const).flatMap((size) => [<ToneMark key={size} size={size} tone="critical" ariaLabel="Late" />, <ToneMark key={`${size}t`} size={size} tone="warning" ariaLabel="Soon" />])}</div>),
    cell('counted', 720, 30, <div style={row}>{TONES.map((tone, i) => <CountedLabel key={tone} label="Jobs" count={i * 40} max={99} tone={tone} hideZero={false} />)}</div>),
    cell('ended', 420, 230, <LinkEndedCard title="This link has ended" description="It was good for seven days and those are over." action={<Button variant="primary">Ask for another</Button>} supportHint="Or call the office on Marlow Street." />),
    cell('ended-locked', 420, 110, <LinkEndedCard reason="locked" title="This link is locked" description="Too many wrong codes." />),
    cell('ghost', 200, 30, <GhostTrigger>Mira Patel</GhostTrigger>),
    cell('scope', 420, 40, <ScopeChoice ariaLabel="Whose jobs" options={SCOPES.slice(0, 3)} value="crew" onValueChange={none} />),
    cell('scope-many', 420, 40, <ScopeChoice ariaLabel="Whose jobs" options={SCOPES} value="crew" onValueChange={none} />),
    cell('split', 900, 200, <Split><WorkspaceSplit label="Details" width={320} onResize={none} inspector={<p style={{ margin: 0 }}>Kitchen refit, two weeks.</p>}><p style={{ margin: 0 }}>Marlow Street</p></WorkspaceSplit></Split>),
    cell('split-small', 420, 200, <Split><WorkspaceSplit label="Details" width={320} onResize={none} inspector={<p style={{ margin: 0 }}>Kitchen refit, two weeks.</p>}><p style={{ margin: 0 }}>Marlow Street</p></WorkspaceSplit></Split>),
  ],
  parts,
});
