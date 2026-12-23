import { useEffect, useRef, type ReactNode } from 'react';
import { TreeView, type TreeNode } from '@mistriwork/ui/views.js';
import { Button } from '@mistriwork/ui/primitives.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import './tree.css';
import { area, before, cell, live, type PartSpec } from '../lib/area.ts';

const none = () => {};
const parts: Record<string, string | PartSpec> = {};
const put = (name: string, part: string | PartSpec) => { parts[name.replaceAll('-', '_').toUpperCase()] = part; };
const at = (id: string, sel: string) => `[data-cell="${id}"] ${sel}`;

const SITES: TreeNode[] = [
  { id: 'yard', label: 'North yard', children: [
    { id: 'pumps', label: 'Pump house', badge: 3, tone: 'warning', children: [{ id: 'riser', label: 'Main riser' }, { id: 'valve', label: 'Valve over bay four', badge: 'Late', tone: 'critical' }] },
    { id: 'gate', label: 'Gate', disabled: true },
  ] },
  { id: 'lobby', label: 'Lobby', children: [{ id: 'sensor', label: 'Sensor' }] },
  { id: 'roof', label: 'Roof', hasChildren: true },
  { id: 'notes', label: 'Handover notes that go on for longer than the panel is wide', badge: 2 },
];
const TONES = ['neutral', 'info', 'good', 'warning', 'critical', 'accent'] as const;
type Props = Partial<Parameters<typeof TreeView>[0]>;
const tree = (p: Props = {}) => <TreeView nodes={SITES} defaultExpandedIds={['yard', 'pumps']} {...p} />;

/* Does `act` in the tree once it stands. */
function Acted({ act, children }: { act: (box: HTMLElement) => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = setTimeout(() => box.current && act(box.current), 60); return () => clearTimeout(timer); }, []);
  return <div ref={box}>{children}</div>;
}
const rename = (box: HTMLElement) => {
  box.querySelectorAll('.nx-tree-row')[2]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }));
  setTimeout(() => (document.activeElement as HTMLInputElement | null)?.setSelectionRange?.(10, 10), 40);
};

const row = (n: number) => `.nx-tree-item[data-value]`.replace('[data-value]', '') + `:nth-child(${n}) > .nx-tree-row`;
put('view', at('tree', '.nx-tree-view'));
put('header', at('tree-tools', '.nx-tree-header'));
put('search', live(at('tree', '.nx-tree-search'), { on: at('tree', '.nx-tree-search-input'), within: true }));
put('glass', at('tree', '.nx-tree-search-icon'));
put('words', at('tree-found', '.nx-tree-search-input'));
put('ghost', { sel: at('tree', '.nx-tree-search-input'), pseudo: '::placeholder' as never });
put('clear', live(at('tree-found', '.nx-tree-search-clear')));
put('tools', at('tree-tools', '.nx-tree-header-actions'));
put('root', at('tree', '.nx-tree-root'));
put('row', live(at('tree', `.nx-tree-root > ${row(1)}`), { on: at('tree', '.nx-tree-root > .nx-tree-item:nth-child(1)') }));
put('row-on', live(at('tree', '.nx-tree-row[data-selected]'), { on: at('tree', '.nx-tree-item:has(> .nx-tree-row[data-selected])') }));
put('row-off', at('tree', '.nx-tree-row[data-disabled]'));
put('row-deep', at('tree', '.nx-tree-group .nx-tree-row[data-branch]'));
put('chevron', at('tree', '.nx-tree-chevron'));
put('chevron-on', at('tree-on', '.nx-tree-row[data-selected] .nx-tree-chevron'));
put('pad', at('tree', '.nx-tree-leaf-pad'));
put('icon', at('tree', '.nx-tree-node-icon'));
put('icon-leaf', at('tree', '.nx-tree-row:not([data-branch]) .nx-tree-node-icon'));
put('icon-on', at('tree', '.nx-tree-row[data-selected] .nx-tree-node-icon'));
put('text', at('tree', '.nx-tree-node-text'));
put('text-on', at('tree', '.nx-tree-row[data-selected] .nx-tree-node-text'));
put('text-off', at('tree', '.nx-tree-row[data-disabled] .nx-tree-node-text'));
put('match', at('tree-found', '.nx-tree-match'));
put('box', live(at('tree-checks', '.nx-tree-checkbox:not([data-checked], [data-indeterminate])')));
put('box-on', live(at('tree-checks', '.nx-tree-checkbox[data-checked]')));
put('box-some', live(at('tree-checks', '.nx-tree-checkbox[data-indeterminate]')));
put('rename', at('tree-naming', '.nx-tree-rename-input'));
put('acts', at('tree-acts', '.nx-tree-node-actions'));
put('empty', at('tree-none', '.nx-tree-empty'));
TONES.forEach((tone, i) => {
  put(`badge-${tone}`, at('tree-tones', `.nx-tree-item:nth-child(${i + 1}) .nx-badge`));
  put(`badge-dot-${tone}`, before(at('tree-tones', `.nx-tree-item:nth-child(${i + 1}) .nx-badge`)));
  put(`badge-on-${tone}`, at('tree-picked', `.nx-tree-view:nth-child(${i + 1}) .nx-badge`));
});

const more = () => <Button size="xs" variant="ghost">Open</Button>;
export default area({
  name: 'tree',
  cells: [
    cell('tree', 360, 380, tree({ defaultSelectedId: 'riser' })),
    cell('tree-on', 360, 380, tree({ defaultSelectedId: 'pumps', searchable: false })),
    cell('tree-shut', 360, 240, tree({ defaultExpandedIds: [], searchable: false, defaultIcons: false })),
    cell('tree-found', 360, 300, tree({ defaultSearch: 'va', defaultSelectedId: 'valve' })),
    cell('tree-none', 360, 160, tree({ defaultSearch: 'crane' })),
    cell('tree-checks', 360, 380, tree({ checkable: true, defaultCheckedIds: ['valve', 'sensor'], defaultExpandedIds: ['yard', 'pumps', 'lobby'] })),
    cell('tree-tones', 360, 300, tree({ searchable: false, nodes: TONES.map((tone) => ({ id: tone, label: tone, badge: 'Mark', tone, icon: <Icon name="flag" size={14} /> })) })),
    /* A badge on a chosen row, of which a tree has one: each stands in a tree of its own. */
    cell('tree-picked', 360, 420, <>{TONES.map((tone) => <TreeView key={tone} searchable={false} nodes={[{ id: tone, label: tone, badge: 'Mark', tone }]} defaultSelectedId={tone} />)}</>),
    cell('tree-tools', 420, 380, tree({ headerActions: <Button size="sm">New site</Button>, renderNodeActions: undefined })),
    cell('tree-acts', 420, 380, tree({ renderNodeActions: more, searchable: false })),
    cell('tree-naming', 360, 380, <Acted act={rename}>{tree({ onRenameNode: none, onMoveNode: none, searchable: false })}</Acted>, true),
  ],
  parts,
});
