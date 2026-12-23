import { useEffect, useRef, type ReactNode } from 'react';
import { ActivityTimeline, CommentComposer, CsvImportWizard, OnboardingChecklist, SpotlightTour } from '@mistriwork/ui/views.js';
import type { ActivityItem, CsvSchemaField } from '@mistriwork/ui/views.js';
import { Icon } from '@mistriwork/ui';
import { Badge } from '@mistriwork/ui/primitives.js';
import { Select } from '@mistriwork/ui/Select.js';
import { after, area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

/** Presses the elements named, one after another, each once the last press has been drawn. */
const Pressed = ({ sels, children }: { sels: string[]; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let i = 0;
    const next = () => {
      // An open layer takes the focus and is ringed for it; the picture is of the layer at rest.
      if (i >= sels.length) return (document.activeElement as HTMLElement | null)?.blur();
      box.current?.querySelector<HTMLElement>(sels[i++]!)?.click();
      setTimeout(next, 30);
    };
    setTimeout(next, 30);
    // Once: a second run would press through to the next step.
  }, []);
  return <div ref={box}>{children}</div>;
};

/** Writes into the composer once it stands. */
const Typed = ({ words, children }: { words: string; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const field = box.current!.querySelector('textarea')!;
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, words);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }, []);
  return <div ref={box}>{children}</div>;
};

/** Types as a person does, which is what opens the list of mentions. */
const Keyed = ({ words, children }: { words: string; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current!.querySelector('textarea')!.focus();
    // One at a time, as a hand would: the list looks for its trigger after each.
    [...words].forEach((letter, i) => setTimeout(() => document.execCommand('insertText', false, letter), 20 * (i + 1)));
  }, []);
  return <div ref={box}>{children}</div>;
};

const steps = [
  { id: 'brand', title: 'Add your workspace name and logo', completed: true },
  { id: 'team', title: 'Invite your operations team', completed: true },
  { id: 'data', title: 'Import open invoices', description: 'Upload a CSV of the invoices you still have to collect. Columns are matched to fields for you.', estimatedTime: '3 min', actionLabel: 'Import a CSV', detailNote: 'You can undo an import for 30 days.' },
  { id: 'rules', title: 'Set approval rules', description: 'Choose who signs off on large refunds.', estimatedTime: '5 min', actionLabel: 'Open rules' },
];
const all = steps.map((s) => s.id);
const tour = [
  { id: 'views', title: 'Save the views you use', description: 'Filters, columns and sorting are kept together under one name, for you or for the whole team.', badge: 'New', targetLabel: 'orders.views', shortcut: 'V' },
  { id: 'bulk', title: 'Change many orders at once', description: 'Select rows with Shift, then choose what to do from the bar below the table.', badge: 'Orders' },
  { id: 'done', title: 'You are set up', description: 'Open this tour again from the help menu.' },
];
const who = { name: 'Nadia Alvarez', role: 'Operations' };
const items: ActivityItem[] = [
  { id: 'a', kind: 'event', author: { name: 'Priya Shah' }, timestamp: '9:02', action: 'created invoice', target: 'INV-1042' },
  { id: 'b', kind: 'event', author: { name: 'Tomas Berg' }, timestamp: '9:40', action: 'changed the status to', target: 'Overdue', tone: 'critical', icon: <Icon name="warning" size={13} weight="bold" /> },
  { id: 'c', kind: 'comment', author: who, timestamp: '10:15', body: 'Called the customer. @priya can you resend the statement with the March credit on it?', attachments: [{ id: 'f', name: 'statement-march.pdf', size: '182 KB' }], reactions: [{ emoji: '👍', count: 2, reacted: true }, { emoji: '👀', count: 1 }] },
  { id: 'd', kind: 'event', author: { name: 'Priya Shah' }, timestamp: '10:31', action: 'marked as', target: 'Paid', tone: 'good', icon: <Icon name="check" size={13} weight="bold" /> },
  { id: 'e', kind: 'comment', author: { name: 'Priya Shah' }, timestamp: '10:32', body: 'Sent, and paid.' },
];
const mates = [
  { id: 'p', name: 'Priya Shah', handle: 'priya', role: 'Finance' },
  { id: 't', name: 'Tomas Berg', handle: 'tomas', role: 'Support' },
];
const fields: CsvSchemaField[] = [
  { key: 'number', label: 'Invoice #', required: true },
  { key: 'email', label: 'Email', type: 'email', required: true },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'due', label: 'Due date', type: 'date' },
  { key: 'tier', label: 'Plan tier', type: 'enum', options: ['free', 'pro', 'enterprise'] },
];
const csv = 'Invoice #,Email,Amount,Due date,Notes\nINV-1042,ada@example.com,"$1,250.00",2026-03-14,first\nINV-1043,ben.example.com,980.5,2026-03-20,\nINV-1044,cy@example.com,"1,234",soon,call';
const next = '.nx-csv-step-footer > button:last-child, .nx-csv-footer-end > button:last-child';
const Csv = (p: Partial<Parameters<typeof CsvImportWizard>[0]>) => <CsvImportWizard schemaFields={fields} {...p} />;

const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const list = (sel: string) => at('checklist', sel);
const parts: Record<string, PartSpec> = {
  CHECKLIST: { sel: list('.nx-checklist-card') },
  CHECKLIST_HEAD: { sel: list('.nx-checklist-header') },
  CHECKLIST_MAIN: live(list('.nx-checklist-header-main')),
  RING: { sel: list('.nx-checklist-ring-wrap') },
  RING_TRACK: { sel: list('.nx-checklist-ring-track') },
  RING_FILL: { sel: list('.nx-checklist-ring-fill') },
  RING_FULL: { sel: at('checklist-done', '.nx-checklist-ring-fill') },
  RING_WORDS: { sel: list('.nx-checklist-ring-center') },
  TITLES: { sel: list('.nx-checklist-titles') },
  TITLE_ROW: { sel: list('.nx-checklist-title-row') },
  TITLE: { sel: list('.nx-checklist-title') },
  PROGRESS: { sel: list('.nx-checklist-progress-pill') },
  SUBTITLE: prose(list('.nx-checklist-subtitle')),
  CHEVRON: { sel: list('.nx-checklist-chevron') },
  STEPS: { sel: list('.nx-checklist-steps') },
  STEP_FIRST: { sel: list('.nx-checklist-step:first-child') },
  STEP_NEXT: { sel: list('.nx-checklist-step:nth-child(2)') },
  STEP_ROW: live(list('.nx-checklist-step:nth-child(4) .nx-checklist-step-row')),
  CHECK: live(list('.nx-checklist-step:nth-child(4) .nx-checklist-check')),
  CHECK_ON: live(list('.nx-checklist-step:first-child .nx-checklist-check')),
  TRIGGER: live(list('.nx-checklist-step:nth-child(4) .nx-checklist-step-trigger')),
  STEP_TITLE: { sel: list('.nx-checklist-step:nth-child(4) .nx-checklist-step-title') },
  STEP_TITLE_ON: { sel: list('.nx-checklist-step:first-child .nx-checklist-step-title') },
  STEP_TIME: { sel: list('.nx-checklist-step-time') },
  STEP_CARET: { sel: list('.nx-checklist-step-caret') },
  STEP_BODY: { sel: list('.nx-checklist-step-body') },
  STEP_DESC: prose(list('.nx-checklist-step-desc')),
  STEP_CTA: { sel: list('.nx-checklist-step-cta') },
  STEP_NOTE: prose(list('.nx-checklist-step-note')),
  TOUR: { sel: at('tour', '.nx-tour-card') },
  TOUR_TOP: { sel: at('tour', '.nx-tour-top') },
  TOUR_BADGES: { sel: at('tour', '.nx-tour-badges') },
  BEACON: { sel: at('tour', '.nx-tour-beacon') },
  TARGET: { sel: at('tour', '.nx-tour-target') },
  SKIP: live(at('tour', '.nx-tour-skip')),
  TOUR_BODY: { sel: at('tour', '.nx-tour-body') },
  TOUR_TITLE: prose(at('tour', '.nx-tour-title')),
  TOUR_TEXT: prose(at('tour', '.nx-tour-description')),
  TOUR_FOOT: { sel: at('tour', '.nx-tour-footer') },
  TOUR_PROGRESS: { sel: at('tour', '.nx-tour-progress') },
  DOTS: { sel: at('tour', '.nx-tour-dots') },
  DOT_NOW: live(at('tour', '.nx-tour-dot[data-active]')),
  DOT: live(at('tour', '.nx-tour-dot:last-child')),
  DOT_SEEN: live(at('tour-last', '.nx-tour-dot[data-visited]')),
  COUNTER: { sel: at('tour', '.nx-tour-counter') },
  TOUR_ACTIONS: { sel: at('tour', '.nx-tour-actions') },
  RESTART: { sel: at('tour-over', '.nx-tour-restart-bar') },
  FEED: { sel: at('timeline', '.nx-activity-wrap') },
  FEED_ITEM: { sel: at('timeline', '.nx-activity-item') },
  RAIL: { sel: at('timeline', '.nx-activity-rail') },
  MARK_NEUTRAL: { sel: at('timeline-tones', '.nx-activity-item:nth-child(1) .nx-activity-marker-event') },
  MARK_ACCENT: { sel: at('timeline-tones', '.nx-activity-item:nth-child(2) .nx-activity-marker-event') },
  MARK_INFO: { sel: at('timeline-tones', '.nx-activity-item:nth-child(3) .nx-activity-marker-event') },
  MARK_GOOD: { sel: at('timeline-tones', '.nx-activity-item:nth-child(4) .nx-activity-marker-event') },
  MARK_WARNING: { sel: at('timeline-tones', '.nx-activity-item:nth-child(5) .nx-activity-marker-event') },
  MARK_CRITICAL: { sel: at('timeline-tones', '.nx-activity-item:nth-child(6) .nx-activity-marker-event') },
  TAG_NEUTRAL: { sel: at('timeline-tones', '.nx-activity-item:nth-child(1) .nx-badge') },
  TAG_DOT_NEUTRAL: before(at('timeline-tones', '.nx-activity-item:nth-child(1) .nx-badge')),
  TAG_ACCENT: { sel: at('timeline-tones', '.nx-activity-item:nth-child(2) .nx-badge') },
  TAG_DOT_ACCENT: before(at('timeline-tones', '.nx-activity-item:nth-child(2) .nx-badge')),
  TAG_INFO: { sel: at('timeline-tones', '.nx-activity-item:nth-child(3) .nx-badge') },
  TAG_DOT_INFO: before(at('timeline-tones', '.nx-activity-item:nth-child(3) .nx-badge')),
  TAG_GOOD: { sel: at('timeline-tones', '.nx-activity-item:nth-child(4) .nx-badge') },
  TAG_DOT_GOOD: before(at('timeline-tones', '.nx-activity-item:nth-child(4) .nx-badge')),
  TAG_WARNING: { sel: at('timeline-tones', '.nx-activity-item:nth-child(5) .nx-badge') },
  TAG_DOT_WARNING: before(at('timeline-tones', '.nx-activity-item:nth-child(5) .nx-badge')),
  TAG_CRITICAL: { sel: at('timeline-tones', '.nx-activity-item:nth-child(6) .nx-badge') },
  TAG_DOT_CRITICAL: before(at('timeline-tones', '.nx-activity-item:nth-child(6) .nx-badge')),
  FACE: { sel: at('timeline', '.nx-activity-avatar') },
  FACE_WORDS: { sel: at('timeline', '.nx-activity-avatar-fallback') },
  CONNECTOR: { sel: at('timeline', '.nx-activity-connector') },
  EVENT: live(at('timeline', '.nx-activity-event-row')),
  EVENT_TITLE: { sel: at('timeline', '.nx-activity-event-title') },
  EVENT_WHO: { sel: at('timeline', '.nx-activity-author-inline') },
  DOTTED_TITLE: { sel: at('timeline-tones', '.nx-activity-item:nth-child(4) .nx-activity-event-title') },
  DOTTED_WHO: { sel: at('timeline-tones', '.nx-activity-item:nth-child(4) .nx-activity-author-inline') },
  EVENT_DID: { sel: at('timeline', '.nx-activity-action-text') },
  TIME: { sel: at('timeline', '.nx-activity-time') },
  COMMENT: { sel: at('timeline', '.nx-activity-comment-card') },
  COMMENT_HEAD: { sel: at('timeline', '.nx-activity-comment-head') },
  COMMENT_WHO: { sel: at('timeline', '.nx-activity-comment-author') },
  COMMENT_ROLE: { sel: at('timeline', '.nx-activity-author-role') },
  COMMENT_BODY: prose(at('timeline', '.nx-activity-comment-body')),
  MENTION: { sel: at('timeline', '.nx-activity-mention') },
  FILES: { sel: at('timeline', '.nx-activity-attachments') },
  FILE: live(at('timeline', '.nx-activity-attachment')),
  FILE_NAME: { sel: at('timeline', '.nx-activity-attachment-name') },
  FILE_SIZE: { sel: at('timeline', '.nx-activity-attachment-size') },
  REACTIONS: { sel: at('timeline', '.nx-activity-reactions') },
  REACTED: live(at('timeline', '.nx-reaction-pill[data-reacted]')),
  REACTION: live(at('timeline', '.nx-reaction-pill:not([data-reacted])')),
  REACTED_COUNT: { sel: at('timeline', '.nx-reaction-pill[data-reacted] .nx-reaction-count') },
  REACTION_COUNT: { sel: at('timeline', '.nx-reaction-pill:not([data-reacted]) .nx-reaction-count') },
  REACT: live(at('timeline', '.nx-reaction-add-btn')),
  REACT_GLYPH: { sel: at('timeline', '.nx-reaction-add-btn svg') },
  MARK_GLYPH: { sel: at('timeline', '.nx-activity-marker-event svg') },
  FILE_GLYPH: { sel: at('timeline', '.nx-activity-attachment svg') },
  TOOL_GLYPH: { sel: at('composer', '.nx-comment-tool-btn svg') },
  PICKER: { sel: '.nx-reaction-picker' },
  EMOJI: live('.nx-reaction-emoji-btn'),
  MATES: { sel: '.nx-mention-popup' },
  MATE_ON: { sel: '.nx-mention-item:first-child' },
  MATE: { sel: '.nx-mention-item:last-child' },
  MATE_FACE: { sel: '.nx-mention-avatar' },
  MATE_WORDS: { sel: '.nx-mention-avatar-fallback' },
  MATE_NAME: { sel: '.nx-mention-name' },
  MATE_HANDLE: { sel: '.nx-mention-handle' },
  MATE_ROLE: { sel: '.nx-mention-role' },
  EMPTY_ITEM: { sel: at('timeline-empty', '.nx-activity-empty-item') },
  EMPTY_MARK: { sel: at('timeline-empty', '.nx-activity-marker') },
  EMPTY_TEXT: { sel: at('timeline-empty', '.nx-activity-empty-text') },
  COMPOSER: live(at('composer', '.nx-comment-composer'), { within: true }),
  COMPOSER_AREA: live(at('composer', '.nx-comment-textarea'), { prose: true }),
  COMPOSER_BAR: { sel: at('composer', '.nx-comment-composer-bar') },
  COMPOSER_TOOLS: { sel: at('composer', '.nx-comment-composer-tools') },
  TOOL: live(at('composer', '.nx-comment-tool-btn')),
  KEYS: { sel: at('composer', '.nx-comment-shortcut-hint') },
  SEND: live(at('composer-typed', '.nx-comment-composer-bar > button')),
  SEND_OFF: { sel: at('composer', '.nx-comment-composer-bar > button') },
  SEND_GLYPH: { sel: at('composer', '.nx-comment-composer-bar > button svg') },
  WIZARD: { sel: at('csv', '.nx-csv-wizard') },
  WIZARD_HEAD: { sel: at('csv', '.nx-csv-wizard-head') },
  STEP_PRESS: live(at('csv', '.nx-stepper-trigger')),
  STEPS_ROW: { sel: at('csv', '.nx-stepper') },
  STEP_ITEM: { sel: at('csv', '.nx-stepper-item') },
  STEP_COPY: { sel: at('csv', '.nx-stepper-copy') },
  STEP_TOLD: { sel: at('csv', '.nx-stepper-description') },
  WIZ_DOT_DONE: { sel: at('csv-map', '.nx-stepper-item:nth-child(1) .nx-stepper-badge') },
  WIZ_TITLE_DONE: { sel: at('csv-map', '.nx-stepper-item:nth-child(1) .nx-stepper-title') },
  WIZ_RAIL_DONE: after(at('csv-map', '.nx-stepper-item:nth-child(1)')),
  WIZ_DOT_NOW: { sel: at('csv', '.nx-stepper-item:nth-child(1) .nx-stepper-badge') },
  WIZ_TITLE_NOW: { sel: at('csv', '.nx-stepper-item:nth-child(1) .nx-stepper-title') },
  WIZ_RAIL_NOW: after(at('csv', '.nx-stepper-item:nth-child(1)')),
  WIZ_DOT_NEXT: { sel: at('csv', '.nx-stepper-item:nth-child(2) .nx-stepper-badge') },
  WIZ_TITLE_NEXT: { sel: at('csv', '.nx-stepper-item:nth-child(2) .nx-stepper-title') },
  WIZ_RAIL_NEXT: after(at('csv', '.nx-stepper-item:nth-child(2)')),
  WIZARD_STEP: { sel: at('csv', '.nx-csv-step') },
  TOOLBAR: { sel: at('csv', '.nx-csv-source-toolbar') },
  COPY: { sel: at('csv', '.nx-csv-source-copy') },
  CSV_TITLE: prose(at('csv', '.nx-csv-step-title')),
  CSV_DESC: prose(at('csv', '.nx-csv-step-desc')),
  CSV_CODE: { sel: at('csv', '.nx-csv-step-desc code') },
  SOURCE_ACTIONS: { sel: at('csv', '.nx-csv-source-actions') },
  DROP: live(at('csv', '.nx-csv-dropzone')),
  DROP_ICON: { sel: at('csv', '.nx-csv-dropzone-icon') },
  DROP_GLYPH: { sel: at('csv', '.nx-csv-dropzone-icon svg') },
  DROP_GLYPH_FILE: { sel: at('csv-loaded', '.nx-csv-dropzone-icon svg') },
  DROP_COPY: { sel: at('csv', '.nx-csv-dropzone-text') },
  DROP_FIRST: { sel: at('csv', '.nx-csv-dropzone-primary') },
  DROP_SECOND: { sel: at('csv', '.nx-csv-dropzone-sub') },
  CSV_FOOT: { sel: at('csv', '.nx-csv-step-footer') },
  FOOT_START: { sel: at('csv-loaded', '.nx-csv-parse-status') },
  FOOT_END: { sel: at('csv-map', '.nx-csv-footer-end') },
  NOTE: prose(at('csv', '.nx-csv-muted-note')),
  MISSING: { sel: at('csv-map-short', '.nx-csv-unmapped-hint') },
  SCHEMA: { sel: at('csv-map', '.nx-csv-schema-bar') },
  SCHEMA_ROW: { sel: at('csv-map', '.nx-csv-schema-summary') },
  SCHEMA_LABEL: { sel: at('csv-map', '.nx-csv-schema-label') },
  SCHEMA_TALLY: { sel: at('csv-map', '.nx-csv-schema-tally') },
  SCHEMA_PILLS: { sel: at('csv-map', '.nx-csv-schema-pills') },
  TABLE: { sel: at('csv-map', '.nx-csv-mapping-table-wrap') },
  TH: { sel: at('csv-map', '.nx-csv-mapping-table th') },
  TD: { sel: at('csv-map', '.nx-csv-mapping-table tbody td') },
  TD_LAST: { sel: at('csv-map', '.nx-csv-mapping-table tbody tr:last-child td') },
  COLUMN: { sel: at('csv-map', '.nx-csv-col-name') },
  COLUMN_NTH: { sel: at('csv-map', '.nx-csv-col-index') },
  SAMPLES: { sel: at('csv-map', '.nx-csv-samples') },
  ARROW_GLYPH: { sel: at('csv-map', '.nx-csv-map-arrow svg') },
  ARROW: { sel: at('csv-map', '.nx-csv-map-arrow') },
  MAP_CELL: { sel: at('csv-map', '.nx-csv-map-select-cell') },
  MAP_ROW: { sel: at('csv-map', '.nx-csv-map-select-row') },
  STATS: { sel: at('csv-dry', '.nx-csv-dryrun-stats') },
  STAT: { sel: at('csv-dry', '.nx-csv-stat-pill:nth-child(1)') },
  STAT_GOOD: { sel: at('csv-dry', '.nx-csv-stat-pill:nth-child(2)') },
  STAT_WARNING: { sel: at('csv-dry', '.nx-csv-stat-pill:nth-child(3)') },
  STAT_LABEL: { sel: at('csv-dry', '.nx-csv-stat-label') },
  STAT_VALUE: { sel: at('csv-dry', '.nx-csv-stat-pill:nth-child(1) .nx-csv-stat-val') },
  STAT_VALUE_GOOD: { sel: at('csv-dry', '.nx-csv-stat-pill:nth-child(2) .nx-csv-stat-val') },
  STAT_VALUE_WARNING: { sel: at('csv-dry', '.nx-csv-stat-pill:nth-child(3) .nx-csv-stat-val') },
  CONTROLS: { sel: at('csv-dry', '.nx-csv-dryrun-controls') },
  FILTER: { sel: at('csv-dry', '.nx-csv-filter-tabs') },
  PREVIEW: { sel: at('csv-dry', '.nx-csv-preview-wrap') },
  PREVIEW_TH: { sel: at('csv-dry', '.nx-csv-preview-table th') },
  PREVIEW_NAME: { sel: at('csv-dry', '.nx-csv-preview-table th:nth-child(3) > span:first-child') },
  PREVIEW_KIND: { sel: at('csv-dry', '.nx-csv-th-type') },
  PREVIEW_TD: { sel: at('csv-dry', 'tbody tr:first-child .nx-csv-preview-cell') },
  PREVIEW_TD_LAST: { sel: at('csv-dry', 'tbody tr:last-child td:nth-child(3)') },
  PREVIEW_WRONG: { sel: at('csv-dry', '.nx-csv-preview-cell[data-issue=critical]') },
  PREVIEW_ODD: { sel: at('csv-dry', '.nx-csv-preview-cell[data-issue=warning]') },
  ROW_NUM: { sel: at('csv-dry', '.nx-csv-row-num') },
  NUM: { sel: at('csv-dry', '.nx-csv-row-num > span:first-child') },
  PLAN_TD: { sel: at('csv-plan', 'tbody tr:first-child .nx-csv-row-num') },
  PLAN_NUM: { sel: at('csv-plan', '.nx-csv-row-num > span:first-child') },
  EXT_LED: before(at('csv-plan', '.nx-csv-ext-ref .nx-badge')),
  EXT_WORDS: { sel: at('csv-plan', '.nx-csv-ext-ref .nx-badge > span') },
  EXT_BADGE: { sel: at('csv-plan', '.nx-csv-ext-ref .nx-badge') },
  SHEETS: { sel: at('csv-sheets', '.nx-csv-sheet-bar') },
  CELL: { sel: at('csv-dry', '.nx-csv-cell-inner') },
  CELL_VALUE: { sel: at('csv-dry', 'tbody tr:first-child .nx-csv-cell-value') },
  CELL_EMPTY: { sel: at('csv-map-dry', '.nx-csv-cell-empty') },
  CELL_SAID: prose(at('csv-dry', '.nx-csv-cell-issue-msg')),
  STATUS: { sel: at('csv-dry', '.nx-csv-status-cell') },
  EXT_REF: { sel: at('csv-plan', '.nx-csv-ext-ref') },
  REASON: prose(at('csv-plan', '.nx-csv-plan-reason')),
};

export default area({
  name: 'workflows',
  cells: [
    cell('checklist', 560, 400, <OnboardingChecklist title="Set up Northstar Ops" subtitle="Four steps to your first collected invoice." steps={steps} />),
    cell('checklist-done', 560, 320, <OnboardingChecklist steps={steps} completedIds={all} />),
    cell('checklist-folded', 560, 100, <OnboardingChecklist title="Set up Northstar Ops" subtitle="Four steps to your first collected invoice." steps={steps} defaultCollapsed />),
    cell('tour', 424, 260, <SpotlightTour steps={tour} />),
    cell('tour-last', 424, 220, <SpotlightTour steps={tour} defaultStep={2} />),
    cell('tour-over', 424, 60, <SpotlightTour steps={tour} defaultOpen={false} allowRestart />),
    cell('timeline', 560, 640, <ActivityTimeline items={items} showComposer={false} />),
    cell('timeline-tones', 560, 330, <ActivityTimeline showComposer={false} items={(['neutral', 'accent', 'info', 'good', 'warning', 'critical'] as const).map((tone, i) => ({ id: tone, kind: 'event', author: { name: 'Priya Shah' }, timestamp: `9:0${i}`, action: 'moved it to', target: 'Review', tone }))} />),
    cell('timeline-empty', 560, 60, <ActivityTimeline items={[]} showComposer={false} />),
    cell('composer', 560, 160, <CommentComposer mentionUsers={mates} onAttachClick={() => {}} />),
    cell('composer-typed', 560, 160, <Typed words={'Thanks @priya, that settles it.\nClosing this one.'}><CommentComposer /></Typed>),
    cell('react', 560, 380, <div style={{ paddingTop: 220 }}><Pressed sels={['.nx-reaction-add-btn']}><ActivityTimeline items={items.slice(4)} showComposer={false} /></Pressed></div>, true),
    cell('mention', 560, 280, <div style={{ paddingTop: 120 }}><Keyed words="Thanks @"><CommentComposer mentionUsers={mates} /></Keyed></div>, true),
    cell('csv', 860, 640, <Csv sampleCsv={csv} />),
    cell('csv-loaded', 860, 680, <Pressed sels={['.nx-csv-source-actions button']}><Csv sampleCsv={csv} /></Pressed>),
    cell('csv-broken', 860, 720, <Csv initialCsv={'name;amount\nAna;1,5\nBen;"2'} />),
    cell('csv-map', 860, 760, <Pressed sels={[next]}><Csv initialCsv={csv} /></Pressed>),
    cell('csv-map-short', 860, 640, <Pressed sels={[next]}><Csv initialCsv={'Invoice #,Total\nINV-1042,12'} /></Pressed>),
    cell('csv-dry', 860, 680, <Pressed sels={[next, next]}><Csv initialCsv={csv} /></Pressed>),
    cell('csv-map-dry', 860, 560, <Pressed sels={[next, next]}><Csv initialCsv={'Invoice #,Email,Amount\nINV-1042,ada@example.com,\nINV-1043,ben@example.com,12'} /></Pressed>),
    // Shown for a workbook of several sheets, which only a real file brings.
    cell('csv-sheets', 860, 60, (
      <div className="nx-csv-wizard">
        <div className="nx-csv-sheet-bar">
          <span className="nx-csv-schema-label">Worksheet</span>
          <Badge tone="neutral" pill>2 sheets</Badge>
          <Select size="sm" ariaLabel="Select worksheet" value="0" options={[{ value: '0', label: 'Invoices (12 rows)' }]} onValueChange={() => {}} />
        </div>
      </div>
    )),
    cell('csv-plan', 860, 680, (
      <Pressed sels={[next, next, next]}>
        <Csv initialCsv={csv} externalRefField="number" onPlanImport={() => ({ rows: [{ rowNumber: 1, action: 'update' }, { rowNumber: 2, action: 'error', errorReason: 'The address has no host.' }, { rowNumber: 3, action: 'skip', skipReason: 'Nothing has changed.' }] })} />
      </Pressed>
    )),
    cell('csv-done', 860, 480, <Pressed sels={[next, next, next]}><Csv initialCsv={csv} /></Pressed>),
  ],
  parts,
});
