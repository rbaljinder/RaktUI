import { Fragment, useEffect, useState, type ReactNode } from 'react';
import {
  AiAssistantPanel,
  AiAssistantSurface,
  AiPromptComposer,
  AiProposalCard,
  AiReasoning,
  DecisionChip,
  ProvenanceBar,
  ReviewQueueView,
  type AiAssistantPanelProps,
  type AiAssistantSurfaceProps,
  type AiMessage,
  type AiProposalCardProps,
  type ReviewQueueItem,
  type ReviewQueueViewProps,
} from '@mistriwork/ui/views.js';
import { after, area, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

const none = () => {};

/* Stands anew in each look: what mistri measures once, a field's height or how far a thread is scrolled, would keep the first
   look's in a page that changes its look, which an App does not do. */
function Anew({ children }: { children: ReactNode }) {
  const [n, set] = useState(0);
  useEffect(() => {
    const again = () => set((x) => x + 1);
    const wait = setInterval(() => {
      const rakt = (window as never as { rakt?: { dress: (...a: unknown[]) => Promise<void>; anew?: Set<() => void> } }).rakt;
      if (!rakt) return;
      clearInterval(wait);
      if (!rakt.anew) {
        const all = (rakt.anew = new Set()), dress = rakt.dress;
        let last: unknown;
        rakt.dress = async (...a) => {
          await dress(...a);
          if (a[0] === last) return;
          last = a[0];
          all.forEach((f) => f());
          await new Promise((r) => setTimeout(r, 1500));
        };
      }
      rakt.anew.add(again);
    }, 20);
    return () => clearInterval(wait);
  }, []);
  return <Fragment key={n}>{children}</Fragment>;
}

/* What a story does to a specimen once it stands: clicks in turn, then the focus is put down again. */
function Then({ children, press = [] }: { children: ReactNode; press?: string[] }) {
  useEffect(() => {
    // The queue writes the hour of each decision, which the pictures must not depend on.
    Date.prototype.toLocaleTimeString = () => '09:41';
    const timers = press.map((sel, i) => setTimeout(() => document.querySelector<HTMLElement>(sel)?.click(), 60 + i * 90));
    timers.push(setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 200 + press.length * 90));
    return () => timers.forEach(clearTimeout);
  }, [press]);
  return <>{children}</>;
}
const solo = (id: string, w: number, h: number, node: ReactNode, press?: string[]): Cell => cell(id, w, h, <Then press={press}>{node}</Then>, true);
const pad = (node: ReactNode) => <div style={{ padding: 20 }}>{node}</div>;

/* The words of a joinery workshop: nothing here names a product of anyone's. */
const PROPOSAL: AiProposalCardProps = {
  title: 'Move the delivery to Thursday',
  targetLabel: 'WO-1042',
  confidence: 0.92,
  rationale: 'The oak arrives on Wednesday afternoon, so the panels cannot be cut before Thursday morning.',
  changes: [
    { field: 'Delivery day', from: 'Tuesday', to: 'Thursday' },
    { field: 'Fitter', to: 'Ravi Desai' },
  ],
  evidence: [{ label: 'Stock ledger', detail: 'row 18' }, 'Supplier note'],
};
const PLAIN: AiProposalCardProps = { title: 'Set the reorder point to 40 sheets', changes: [{ field: 'Reorder point', from: '25', to: '40' }] };

const CONTEXT = [
  { id: 'orders', label: 'work_orders', kind: 'table' as const, detail: '1,204 rows' },
  { id: 'wo', label: 'WO-1042', kind: 'record' as const, detail: 'Kitchen fit' },
  { id: 'cut', label: 'cutlist.csv', kind: 'file' as const, detail: '18 KB' },
  { id: 'late', label: 'late_orders', kind: 'query' as const, detail: 'Saved' },
];
const EFFORTS = ['low', 'medium', 'high'] as const;
const THINKING = 'The order asks for twelve oak panels. The ledger shows seven in the rack and a delivery booked for Wednesday.\nCutting takes half a day, so the earliest honest date is Thursday.';
const LONG_THINKING = Array.from({ length: 9 }, (_, i) => `Step ${i + 1}. Compare the promised day with the stock on hand, then with the hours left on the saw this week.`).join('\n');

const TOOLS: AiMessage['toolCalls'] = [
  { id: 't1', name: 'read_stock', status: 'done', summary: 'Oak panel, 22 mm', durationMs: 240, query: 'find stock\nwhere sheet = "oak 22"', output: '7 in rack, 12 on order' },
  { id: 't2', name: 'read_calendar', status: 'done', summary: 'Saw bench, this week', durationMs: 1180 },
];
const RUNNING: AiMessage['toolCalls'] = [
  { id: 'r1', name: 'read_stock', status: 'done', summary: 'Oak panel, 22 mm', durationMs: 240 },
  { id: 'r2', name: 'check_supplier', status: 'error', summary: 'The supplier did not answer', durationMs: 5000, output: 'No reply after 5 s' },
  { id: 'r3', name: 'read_calendar', status: 'running', summary: 'Saw bench, this week' },
];
const ASK: AiMessage = { id: 'u1', role: 'user', content: 'Can we still deliver WO-1042 on Tuesday?', timestamp: '09:41', context: [CONTEXT[0], CONTEXT[1]] };
const REPLY: AiMessage = {
  id: 'a1',
  role: 'assistant',
  model: 'Careful',
  timestamp: '09:42',
  content: 'Not on Tuesday. Seven panels are in the rack and WO-1042 needs twelve; the rest arrive on Wednesday. Thursday morning is the earliest day that `cut_time` allows, and @ravi is free to fit it.',
  reasoning: { id: 'r', text: THINKING, durationMs: 4200 },
  toolCalls: TOOLS,
  citations: [
    { id: 'c1', label: 'Stock ledger' },
    { id: 'c2', label: 'Supplier note' },
    { id: 'c3', label: 'Bench calendar' },
  ],
  proposals: [{ id: 'p1', ...PROPOSAL, evidence: undefined, rationale: undefined, status: 'pending' }],
};
const MORE: AiMessage = { id: 'u2', role: 'user', content: 'Good. Draft a note to the customer, and keep it short.', timestamp: '09:44' };
const STREAMING: AiMessage = {
  id: 'a2',
  role: 'assistant',
  timestamp: '09:44',
  streaming: true,
  content: 'Hello Mira, your panels are being cut on Thursday morning',
  reasoning: { id: 's', text: 'Keep the tone plain and give one date.', streaming: true },
  blocks: [{ id: 'b1', kind: 'note', status: 'loading' }],
};
const MODELS = [
  { value: 'careful', label: 'Careful', provider: 'Slower, checks twice' },
  { value: 'quick', label: 'Quick', provider: 'Answers at once' },
];
const STARTERS = [
  { id: 's1', title: 'What is late this week?', prompt: 'List the work orders that will miss their promised day, with the reason for each.', category: 'Orders' },
  { id: 's2', title: 'Check the oak', prompt: 'Compare the oak on hand with what the open orders need.', category: 'Stock' },
  { id: 's3', title: 'Plan the saw bench', prompt: 'Lay out the cutting for the next five days so that nothing waits on the bench longer than it must.' },
];
const panel: AiAssistantPanelProps = {
  title: 'Workshop assistant',
  subtitle: 'Reads orders, stock and the calendar',
  models: MODELS,
  defaultModel: 'careful',
  availableContexts: CONTEXT,
  defaultAttachments: [CONTEXT[0]],
  efforts: EFFORTS,
  effort: 'medium',
};
const EMPTY = { title: 'How can I help?', body: 'Ask about an order, the stock or who is free.' };
const Panel = (p: AiAssistantPanelProps) => <AiAssistantPanel {...panel} {...p} />;
const Rail = () => (
  <>
    <strong className="rail-title">Conversations</strong>
    <span className="rail-row">Delivery of WO-1042</span>
    <span className="rail-row">Oak for the week</span>
  </>
);
const railStyle = <style>{'.rail-title{font-size:13px;font-weight:600;padding:4px 8px}.rail-row{font-size:13px;padding:4px 8px}'}</style>;
const surface = (p: Partial<AiAssistantSurfaceProps>, q: AiAssistantPanelProps) => (
  <>
    {railStyle}
    <AiAssistantSurface onOpenChange={none} onPresentationChange={none} {...p}>
      <Panel onPresentationChange={none} onOpenPage={none} onClose={none} models={undefined} presentation={p.presentation} {...q} />
    </AiAssistantSurface>
  </>
);

const ITEMS: ReviewQueueItem[] = [
  {
    id: 'q1',
    code: 'AP-201',
    title: 'Raise the credit limit for Harbour Fit-out',
    category: 'Credit',
    priority: 'high',
    submittedAt: 'Today, 09:20',
    requester: { name: 'Mira Kaur', role: 'Accounts' },
    summary: 'Harbour Fit-out has paid its last eight invoices early and asks for room to order a second kitchen this month.',
    provenance: { basedOn: 'Ledger of 14 October', approves: 'Credit limit only', state: 'Ready to approve', tone: 'good' },
    diffs: [
      { field: 'Credit limit', before: '£8,000', after: '£14,000' },
      { field: 'Review date', after: '1 March 2027', changeType: 'added' },
    ],
    metadata: [
      { label: 'Open orders', value: '3' },
      { label: 'Owed today', value: '£2,140' },
      { label: 'Customer since', value: '2019' },
    ],
  },
  { id: 'q2', code: 'AP-202', title: 'New supplier for walnut veneer', category: 'Purchasing', priority: 'medium', requester: { name: 'Owen Brooks' }, summary: 'A second supplier would cover the weeks when the first one closes.' },
  { id: 'q3', code: 'AP-203', title: 'Refund the damaged worktop', category: 'Refund', tone: 'warning', priority: 'urgent', requester: { name: 'Ravi Desai' }, summary: 'The worktop arrived cracked.' },
  { id: 'q4', code: 'AP-204', title: 'Extend the van hire by a week', requester: { name: 'Lena Fischer' }, summary: 'The new van is late.' },
];
const QUEUES = [
  { id: 'all', label: 'Approvals', count: 4 },
  { id: 'flags', label: 'Flagged', count: 2, tone: 'warning' as const },
];
const REASONS = [
  { id: 'dup', label: 'Duplicate', detail: 'The same request is already in the queue' },
  { id: 'old', label: 'No longer needed', detail: 'The requester withdrew it' },
  { id: 'other', label: 'Another reason' },
];
const Review = (p: Partial<ReviewQueueViewProps>) => <ReviewQueueView title="Approvals" items={ITEMS} {...p} />;
const APPROVE = '.nx-review-footer-primary > :nth-child(1)';
const CHANGES = '.nx-review-footer-primary > :nth-child(2)';

const cells: Cell[] = [
  cell('proposal', 560, 300, pad(<AiProposalCard {...PROPOSAL} />)),
  cell('proposal-accepted', 560, 300, pad(<AiProposalCard {...PROPOSAL} status="accepted" />)),
  cell('proposal-dismissed', 560, 140, pad(<AiProposalCard {...PROPOSAL} status="dismissed" />)),
  cell('proposal-plain', 560, 200, pad(<AiProposalCard {...PLAIN} />)),
  cell('proposal-small', 340, 440, pad(<AiProposalCard {...PROPOSAL} />)),
  cell(
    'chips',
    560,
    70,
    <div style={{ padding: 20, display: 'flex', gap: 12 }}>
      <DecisionChip value="Thursday" confidence={0.92} reason="" />
      <DecisionChip value="Ravi Desai" reason="" />
      <DecisionChip value="40 sheets" status="accepted" confidence={0.8} reason="" />
      <DecisionChip value="Thursday" previousValue="Tuesday" status="reverted" reason="" />
    </div>,
  ),
  ...(['suggested', 'accepted'] as const).map((status) =>
    solo(
      `chip-${status}`,
      700,
      360,
      <div style={{ padding: 24 }}>
        <DecisionChip
          value="Thursday"
          previousValue="Tuesday"
          field="delivery_day"
          confidence={0.92}
          model="Assistant"
          source="Stock ledger"
          status={status}
          reason="The oak arrives on Wednesday afternoon, so the panels cannot be cut before Thursday morning."
        />
      </div>,
      ['.nx-decision-chip'],
    ),
  ),
  cell(
    'thinking',
    560,
    400,
    <div style={{ padding: 20, display: 'grid', gap: 12 }}>
      <AiReasoning text="" streaming />
      <AiReasoning text={THINKING} durationMs={4200} />
      <AiReasoning text={THINKING} summary="Compared the stock with the order" durationMs={860} />
      <AiReasoning text="" redacted durationMs={1500} />
      <AiReasoning text={THINKING} redacted defaultOpen />
    </div>,
  ),
  cell('thinking-long', 420, 320, pad(<Anew><AiReasoning text={LONG_THINKING} streaming defaultOpen autoCollapse={false} /></Anew>)),
  cell('composer', 640, 190, pad(<AiPromptComposer defaultAttachments={CONTEXT} availableContexts={CONTEXT} efforts={EFFORTS} effort="medium" defaultValue="Can we still deliver on Tuesday?" />)),
  cell('composer-plain', 640, 140, pad(<AiPromptComposer placeholder="Ask about this order" />)),
  cell('composer-busy', 640, 140, pad(<AiPromptComposer isGenerating />)),
  cell('composer-long', 440, 290, pad(<Anew><AiPromptComposer defaultValue={'Write to the customer.\nSay that the oak is late, that we cut on Thursday morning and that Ravi fits it in the afternoon.\nKeep it to three sentences and do not promise a time of day.\nThank them for waiting.\nSign it from the workshop.\nLeave out the price.'} /></Anew>)),
  solo('composer-menu', 700, 330, <div style={{ padding: 24, paddingTop: 200 }}><AiPromptComposer defaultAttachments={[CONTEXT[0]]} availableContexts={CONTEXT} /></div>, ['.nx-ai-context-add']),
  solo('composer-none', 700, 330, <div style={{ padding: 24, paddingTop: 200 }}><AiPromptComposer defaultAttachments={[CONTEXT[0]]} availableContexts={[CONTEXT[0]]} /></div>, ['.nx-ai-context-add']),
  cell('panel', 680, 760, pad(<Panel messages={[ASK, { ...REPLY, reasoning: undefined, toolCalls: undefined }]} />)),
  cell('panel-empty', 680, 744, pad(<Panel starterPrompts={STARTERS} empty={EMPTY} subtitle={undefined} efforts={undefined} />)),
  cell('panel-small', 400, 744, pad(<Panel title="Assistant" subtitle={undefined} models={undefined} efforts={undefined} starterPrompts={STARTERS} empty={EMPTY} availableContexts={undefined} defaultAttachments={undefined} />)),
  cell('panel-bare', 560, 520, pad(<AiAssistantPanel />)),
  cell('thread', 640, 1000, <div style={{ height: 1000 }}><AiAssistantPanel fill reasoningVisibility="expanded" messages={[ASK, REPLY, MORE]} /></div>),
  cell('thread-live', 640, 760, <Anew><div style={{ height: 760 }}><AiAssistantPanel fill isGenerating messages={[MORE, STREAMING, { id: 'a3', role: 'assistant', content: 'One moment.', toolCalls: RUNNING }]} /></div></Anew>),
  cell('thread-bits', 640, 320, <div style={{ height: 320 }}><AiAssistantPanel fill messages={[{ id: 'a1', role: 'assistant', content: '`cut_time` is a day for @ravi.' }]} /></div>),
  solo('thread-tools', 520, 460, <div style={{ height: 460 }}><AiAssistantPanel fill messages={[{ id: 'a1', role: 'assistant', content: 'Seven panels are in the rack.', toolCalls: TOOLS }]} /></div>, ['.nx-ai-tool-toggle']),
  solo('dock', 1000, 640, surface({ presentation: 'sidebar' }, { messages: [ASK] })),
  solo('floating', 760, 700, surface({ presentation: 'floating' }, { messages: [ASK] })),
  solo('full', 1100, 640, surface({ presentation: 'fullscreen', rail: <Rail /> }, { messages: [ASK, MORE] })),
  solo('page', 1100, 640, <div style={{ height: 640 }}>{surface({ presentation: 'page', rail: <Rail /> }, { messages: [ASK, MORE], onClose: undefined })}</div>),
  solo('page-small', 390, 640, <div style={{ height: 640 }}>{surface({ presentation: 'page', rail: <Rail />, railOpen: true }, { messages: [ASK, MORE], onClose: undefined })}</div>),
  solo('sheet-small', 390, 640, surface({ presentation: 'sidebar' }, { messages: [ASK] })),
  cell('provenance', 640, 110, pad(<ProvenanceBar basedOn="Ledger of 14 October" approves="Credit limit only" state="Ready to approve" tone="good" />)),
  cell('review', 1060, 860, pad(<Review queues={QUEUES} discardReasons={REASONS} />)),
  solo('review-mid', 1060, 640, pad(<Review framed={false} />), [APPROVE, CHANGES]),
  solo('review-log', 1060, 560, pad(<Review items={ITEMS.slice(0, 3)} />), [APPROVE, CHANGES, APPROVE]),
  cell('review-zero', 1060, 560, pad(<Review defaultValue={ITEMS.map((i) => i.id)} />)),
  cell('review-note', 320, 80, pad(<div className="nx-review-zero-log-row"><span className="nx-review-zero-log-note">“The limit is right.”</span></div>)),
  cell('review-empty', 640, 260, pad(<Review items={[]} />)),
  solo('review-small', 400, 1400, pad(<Review items={ITEMS.slice(0, 1)} discardReasons={REASONS} />)),
  solo('review-stacked', 760, 1200, pad(<Review discardReasons={REASONS} />)),
  solo('review-discard', 1060, 640, pad(<Review items={ITEMS.slice(1)} discardReasons={REASONS} />), ['.nx-review-footer-primary > :nth-child(3)']),
];

const parts: Record<string, PartSpec> = {};
const at = (id: string, sel = '') => `[data-cell=${id}] ${sel}`.trim();
const put = (name: string, spec: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = typeof spec === 'string' ? { sel: spec } : spec; };
/** Many parts of one place, named by the class that draws them. */
const each = (kit: string, id: string, names: string[], make: (sel: string) => PartSpec = (sel) => ({ sel })) =>
  names.forEach((n) => { const [name, cls = n] = n.split('='); put(`${kit}_${name}`, make(at(id, cls.startsWith('.') ? cls : `.nx-${cls}`))); });

/* A proposed change. */
each('proposal', 'proposal', [
  'card=ai-proposal', 'head=ai-proposal-head', 'title_row=ai-proposal-title-row', 'sure=.nx-ai-proposal-head > :last-child', 'target=ai-proposal-target', 'title=ai-proposal-title',
  'changes=ai-proposal-changes', 'row=ai-diff-row', 'row_next=.nx-ai-diff-row + .nx-ai-diff-row', 'field=ai-diff-field', 'values=ai-diff-values',
  'from=ai-diff-from', 'unset=.nx-ai-diff-from[data-empty]', 'arrow=ai-diff-arrow', 'to=ai-diff-to', 'evidence=ai-proposal-evidence',
  'evidence_label=ai-evidence-label', 'pills=ai-evidence-pills', 'pill=ai-evidence-pill', 'detail=ai-evidence-detail', 'foot=ai-proposal-footer',
  'actions=ai-proposal-actions',
]);
put('proposal_rationale', prose(at('proposal', '.nx-ai-proposal-rationale')));
put('proposal_accepted', at('proposal-accepted', '.nx-ai-proposal'));
put('proposal_good', at('proposal-accepted', '.nx-ai-proposal-state'));
put('proposal_sure_good', at('proposal-accepted', '.nx-ai-proposal-head > :last-child'));
put('proposal_dismissed', at('proposal-dismissed', '.nx-ai-proposal'));
put('proposal_muted', at('proposal-dismissed', '.nx-ai-proposal-state'));

/* A value the assistant chose. */
put('chip', live(at('chips', '.nx-decision-chip[data-status=suggested]')));
put('chip_accepted', live(at('chips', '.nx-decision-chip[data-status=accepted]')));
put('chip_reverted', live(at('chips', '.nx-decision-chip[data-status=reverted]')));
put('chip_conf', at('chips', '.nx-decision-chip-conf'));
const CARD = '.nx-decision-popover';
put('choice', CARD);
for (const n of ['card-head', 'card-badges', 'field', 'card-body', 'reason-label', 'comparison', 'source', 'card-footer', 'status-note', 'card-actions'])
  put(`choice_${n.replace('card-', '')}`, `${CARD} .nx-decision-${n}`);
put('choice_reason', prose(`${CARD} .nx-decision-reason-copy`));
put('choice_from', `${CARD} .nx-ai-diff-from`);
put('choice_to', `${CARD} .nx-ai-diff-to`);

/* What it thought. */
const thought = (n: number, sel = '') => at('thinking', `.nx-ai-reasoning:nth-child(${n}) ${sel}`);
put('thinking', thought(1));
put('thinking_trigger', live(thought(1, '.nx-ai-reasoning-trigger')));
put('thinking_icon', thought(1, '.nx-ai-reasoning-icon'));
put('thought', thought(2));
put('thought_trigger', live(thought(2, '.nx-ai-reasoning-trigger')));
put('thought_chevron', thought(2, '.nx-ai-reasoning-chevron'));
put('thought_icon', thought(2, '.nx-ai-reasoning-icon'));
put('thought_label', thought(2, '.nx-ai-reasoning-label'));
put('thought_took', thought(3, '.nx-ai-reasoning-duration'));
put('thought_head', thought(4, '.nx-ai-reasoning-head'));
put('thought_wrap', thought(5, '.nx-ai-reasoning-body-wrap'));
put('thought_body', prose(thought(5, '.nx-ai-reasoning-body')));
put('thought_note', thought(5, '.nx-ai-reasoning-redacted-note'));

/* What it did. */
each('tools', 'thread', [
  'box=ai-tools', 'chevron=ai-tools-chevron', 'icon=ai-tools-icon', 'label=ai-tools-label', 'took=ai-tools-duration', 'list=ai-tools-list',
  'name=ai-tool-name', 'said=ai-tool-summary', 'time=ai-tool-duration', 'good=ai-tool-status',
]);
put('tools_head', live(at('thread', '.nx-ai-tools-summary')));
put('tools_row', at('thread', '.nx-ai-tool-item:nth-child(2) .nx-ai-tool-row'));
put('tools_row_live', live(at('thread', '.nx-ai-tool-row-expandable')));
put('tools_next', at('thread', '.nx-ai-tool-item:nth-child(2)'));
put('tools_toggle', live(at('thread', '.nx-ai-tool-toggle')));
each('tools', 'thread-tools', ['detail=ai-tool-detail']);
put('tools_code', prose(at('thread-tools', '.nx-ai-tool-code')));
put('tools_output', prose(at('thread-tools', '.nx-ai-tool-output')));
put('tools_bad', at('thread-live', '.nx-ai-tool-status[data-status=error]'));
put('tools_running', at('thread-live', '.nx-ai-tool-status[data-status=running]'));
put('tools_spinner', at('thread-live', '.nx-ai-tool-spinner'));

/* What is said. */
each('thread', 'thread', [
  'stream=ai-panel-stream', 'log=ai-thread', 'turn=ai-turn', 'bubble=ai-user-bubble', 'context=ai-user-context', 'pill=ai-user-context-pill',
  'time=ai-turn-time', 'meta=ai-assistant-meta', 'disc=ai-assistant-avatar', 'author=ai-assistant-author', 'model=ai-assistant-model',
  'ref=ai-inline-ref', 'cites=ai-citations', 'cite_num=ai-citation-num', 'proposals=ai-turn-proposals',
  'actions=ai-assistant-actions', 'thoughts=ai-reasoning-list',
]);
put('thread_said', prose(at('thread', '.nx-ai-user-bubble .nx-ai-turn-body')));
put('thread_body', prose(at('thread', '.nx-ai-assistant-body')));
put('thread_body_code', at('thread-bits', '.nx-ai-inline-code'));
put('thread_body_ref', at('thread-bits', '.nx-ai-inline-ref'));
put('thread_cite', live(at('thread', '.nx-ai-citation-pill')));
put('thread_act', live(at('thread', '.nx-ai-action-btn')));
put('thread_cursor', at('thread-live', '.nx-ai-cursor'));
put('thread_blocks', at('thread-live', '.nx-ai-turn-blocks'));

/* Where it is asked. */
each('composer', 'composer', [
  'context=ai-composer-context', 'chip=ai-context-chip', 'chip_icon=ai-context-chip-icon', 'bar=ai-composer-bar', 'hints=ai-composer-hints',
  'effort=ai-effort-picker', 'shortcut=ai-composer-shortcut', 'key=.nx-ai-composer-shortcut .nx-kbd', 'keys=.nx-ai-composer-shortcut .nx-kbd:nth-of-type(2)', 'dot=ai-dot-sep',
  'plus=.nx-ai-context-add svg', 'send_slot=.nx-ai-composer-bar > :last-child', 'send=.nx-ai-composer-bar > :last-child button',
]);
put('composer_box', { sel: at('composer', '.nx-ai-composer'), states: true, on: at('composer', '.nx-ai-composer-input'), within: true });
put('composer_input', prose(at('composer', '.nx-ai-composer-input')));
put('composer_ghost', prose(at('composer-plain', '.nx-ai-composer-input'), { pseudo: '::placeholder' as never }));
put('composer_effort_box', live(at('composer', '.nx-ai-effort-trigger')));
put('composer_stop_slot', at('composer-busy', '.nx-ai-composer-bar > :last-child'));
put('composer_stop', at('composer-busy', '.nx-ai-composer-bar > :last-child button'));
put('panel_effort', '.nx-ai-surface-sidebar .nx-ai-effort-picker');
put('panel_send_slot', '.nx-ai-surface-sidebar .nx-ai-composer-bar > :last-child');
put('panel_send', '.nx-ai-surface-sidebar .nx-ai-composer-bar > :last-child button');
put('proposal_hint', prose(at('proposal', '.nx-ai-proposal-hint')));
put('composer_drop', live(at('composer', '.nx-ai-context-chip-remove')));
put('composer_add', live(at('composer', '.nx-ai-context-add')));
put('composer_menu', '.nx-ai-context-popover');
put('composer_menu_list', '.nx-ai-context-menu');
put('composer_menu_title', '.nx-ai-context-menu-title');
put('composer_menu_none', '.nx-ai-context-menu-empty');
put('composer_option', live('.nx-ai-context-option'));
put('composer_option_icon', '.nx-ai-context-option-icon');
put('composer_option_label', '.nx-ai-context-option-label');
put('composer_option_detail', '.nx-ai-context-option-detail');

/* The panel around it. */
each('panel', 'panel', [
  'box=ai-panel', 'head=ai-panel-header', 'brand=ai-panel-brand', 'emblem=ai-panel-emblem', 'title=ai-panel-title',
  'controls=ai-panel-controls', 'model=ai-model-picker', 'stream=ai-panel-stream', 'foot=ai-panel-footer',
]);
put('panel_model_box', live(at('panel', '.nx-ai-model-trigger')));
put('panel_subtitle', prose(at('panel', '.nx-ai-panel-subtitle')));
put('panel_fill', at('thread', '.nx-ai-panel'));
each('empty', 'panel-empty', [
  'box=ai-empty', 'hero=ai-empty-hero', 'grid=ai-starters', 'top=ai-starter-top', 'category=ai-starter-category',
]);
put('empty_card', live(at('panel-empty', '.nx-ai-starter-card')));
put('empty_title', prose(at('panel-empty', '.nx-ai-starter-title')));
put('empty_prompt', at('panel-empty', '.nx-ai-starter-prompt'));
put('empty_arrow', { sel: at('panel-empty', '.nx-ai-starter-arrow'), states: true, on: at('panel-empty', '.nx-ai-starter-card') });

/* Where the panel stands. A drawer is drawn on the page and not in its cell. */
put('dock', '.nx-ai-surface-sidebar');
put('dock_time', '.nx-ai-surface-sidebar .nx-ai-turn-time');
put('dock_grip', '.nx-ai-surface-resize');
put('dock_line', { ...after('.nx-ai-surface-resize'), states: true, on: '.nx-ai-surface-resize' });
put('floating', '.nx-ai-surface-floating');
put('full', '.nx-ai-surface-fullscreen');
put('page', at('page', '.nx-ai-surface-page'));
put('page_rail', at('page', '.nx-ai-surface-rail'));
put('page_sheet', at('page-small', '.nx-ai-surface-rail-mobile'));
put('page_thread', at('page', '.nx-ai-thread'));
put('rail_title', at('page', '.rail-title'));
put('rail_row', at('page', '.rail-row'));
put('rail_title_full', '.nx-ai-surface-fullscreen .rail-title');
put('rail_row_full', '.nx-ai-surface-fullscreen .rail-row');
put('mode', '.nx-ai-surface-floating .nx-ai-mode-switcher');
put('mode_button', live('.nx-ai-surface-floating .nx-ai-mode-btn:nth-child(1)'));
put('mode_on', live('.nx-ai-surface-floating .nx-ai-mode-btn[aria-pressed=true]'));
put('mode_line', '.nx-ai-surface-floating .nx-ai-mode-sep');

/* A queue of things to decide. */
each('source', 'provenance', ['bar=provenance-bar', 'cell=provenance-cell', 'label=provenance-label', 'value=provenance-value', 'state=provenance-state']);
const queue = (kit: string, id: string) => {
  each(kit, id, [
    'shell=review-queue-inner', 'head=review-header', 'head_top=review-header-top', 'status=review-header-status', 'title=review-header-title',
    'sep=review-header-sep', 'counter=review-counter', 'progress=review-progress', 'track=review-progress-track', 'fill=review-progress-fill',
    'split=review-split', 'side=review-sidebar', 'side_head=review-sidebar-head', 'side_label=review-sidebar-label', 'tally=review-sidebar-tally',
    'list=review-queue-list', 'index=review-index-num', 'icon=review-queue-icon', 'dot=review-active-dot', 'copy=review-queue-copy', 'row_top=review-queue-top',
    'code=review-queue-code', 'row_title=review-queue-title', 'row_sub=review-queue-sub', 'stage=review-stage', 'card=review-card',
    'card_head=review-card-head', 'badges=review-card-badges', 'item_code=review-item-code', 'time=review-timestamp', 'asker=review-requester-bar',
    'body=review-card-body', 'section=review-section', 'section_title=review-section-title', 'table=review-diff-table-wrap',
    'field=review-diff-field', 'before=review-diff-before', 'none=review-diff-empty', 'arrow=review-diff-arrow', 'arrow_mark=.nx-review-diff-arrow svg', 'after=.nx-review-diff-after[data-change=modified]',
    'added=.nx-review-diff-after[data-change=added]', 'grid=review-meta-grid', 'cell=review-meta-cell', 'label=review-meta-label', 'value=review-meta-value',
    'note=review-note-box', 'foot=review-card-footer', 'verbs=review-footer-primary', 'th=.nx-review-diff-table th', 'th_arrow=.nx-review-diff-table th:nth-child(3)', 'td=.nx-review-diff-table tbody tr:nth-child(1) td',
    'td_last=.nx-review-diff-table tbody tr:last-child td', 'source=provenance-bar', 'active=.nx-review-queue-row[data-current] .nx-badge',
  ]);
  put(`${kit}_row_on`, live(at(id, '.nx-review-queue-row[data-current]')));
  put(`${kit}_row`, live(at(id, '.nx-review-queue-row:not([data-current])')));
  put(`${kit}_name`, prose(at(id, '.nx-review-item-title')));
  put(`${kit}_summary`, prose(at(id, '.nx-review-summary')));
  put(`${kit}_skip`, live(at(id, '.nx-review-skip-btn')));
  put(`${kit}_skip_off`, at('review-small', '.nx-review-skip-btn'));
  put(`${kit}_skip_key`, at(id, '.nx-review-skip-btn .nx-kbd'));
};
queue('review', 'review');
each('review', 'review', ['tabs_row=review-queue-tabs-row', 'tabs=review-queue-tabs', 'keys=review-shortcuts', 'key_item=review-shortcut-item', 'key_dot=review-shortcut-dot', 'key=.nx-review-shortcuts .nx-kbd']);
put('review_tab', live(at('review', '.nx-review-queue-tab:not([data-active])')));
put('review_tab_on', live(at('review', '.nx-review-queue-tab[data-active]')));
put('review_name_focus', { sel: at('review', '.nx-review-item-title'), states: true });
put('review_small_row', at('review-small', '.nx-review-diff-table tbody tr:nth-child(1)'));
put('review_small_row_last', at('review-small', '.nx-review-diff-table tbody tr:last-child'));
put('review_small_foot', at('review-small', '.nx-review-card-footer'));
put('review_small_side', at('review-small', '.nx-review-sidebar'));
put('review_unframed', at('review-mid', '.nx-review-queue-inner'));
put('review_done_row', at('review-mid', '.nx-review-queue-row[data-decision=approved]'));
put('review_good', at('review-mid', '.nx-review-icon-approved'));
put('review_warn', at('review-mid', '.nx-review-icon-changes'));
each('zero', 'review-log', [
  'box=review-zero', 'icon=empty-state-icon', 'title=empty-state-title', 'actions=empty-state-actions', 'stats=review-zero-stats', 'log=review-zero-log',
  'row=.nx-review-zero-log-row:nth-child(1)', 'row_last=.nx-review-zero-log-row:last-child', 'row_main=review-zero-log-main', 'row_title=review-zero-log-title', 'row_meta=review-zero-log-meta', 'time=review-zero-time',
]);
put('zero_note', at('review-note', '.nx-review-zero-log-note'));
put('zero_body', prose(at('review-log', '.nx-empty-state-description')));
put('discard_menu', '.nx-review-discard-menu');
put('discard_box', ':has(> .nx-review-discard-menu)');
put('discard_option', live('.nx-review-discard-option'));
put('discard_label', '.nx-review-discard-label');
put('discard_detail', prose('.nx-review-discard-detail'));

export default area({ name: 'ai', cells, parts });
