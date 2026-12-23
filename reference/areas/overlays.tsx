import { useEffect, useRef } from 'react';
import { Button } from '@mistriwork/ui/Button.js';
import { Drawer } from '@mistriwork/ui/Drawer.js';
import { HelpTip } from '@mistriwork/ui/FormParts.js';
import { Modal, type ModalProps } from '@mistriwork/ui/Modal.js';
import { Popover, type PopoverProps } from '@mistriwork/ui/Popover.js';
import { Tooltip, type TooltipProps } from '@mistriwork/ui/Tooltip.js';
import { AlertDialog, type AlertDialogProps } from 'mistri/packages/ui/src/primitives/overlays.tsx';
import { area, cell, live, prose, type Cell, type PartSpec } from '../lib/area.ts';

const none = () => {};
const at = (left: number, top: number, node: Cell['node']) => <div style={{ position: 'absolute', left, top }}>{node}</div>;
/* An open layer takes the focus, and a browser rings it when nobody has touched the page yet. The specimen is the layer at rest. */
function Still({ children }: { children: Cell['node'] }) {
  useEffect(() => {
    const timer = setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 120);
    return () => clearTimeout(timer);
  }, []);
  return <>{children}</>;
}
/* A help tip opens on a press and has no prop that says it is open. */
function Pressed({ children }: { children: Cell['node'] }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => box.current?.querySelector('button')?.click(), []);
  return <span ref={box}>{children}</span>;
}
const solo = (id: string, w: number, h: number, node: Cell['node']): Cell => cell(id, w, h, <Still>{node}</Still>, true);

const BODY = 'Changes apply to everyone in the workspace the next time they open it.';
const Box = (props: Partial<ModalProps>) => (
  <Modal closeLabel="Close" onClose={none} initialFocus={false} {...props}>
    <h2>Edit workspace</h2>
    <p>{BODY}</p>
    <div data-part="dialog-actions">
      <Button>Cancel</Button>
      <Button variant="primary">Save changes</Button>
    </div>
  </Modal>
);
const LONG = ['Rows', 'Views', 'Automations', 'Members', 'Files', 'Comments', 'Integrations', 'Exports', 'History'];

const Alert = (props: AlertDialogProps) => (
  <AlertDialog defaultOpen title="Publish these changes?" description="Everyone with the link sees them at once." confirmLabel="Publish" {...props} />
);
const Pop = ({ x = 300, y = 200, children, ...props }: Partial<PopoverProps> & { x?: number; y?: number }) =>
  at(x, y, (
    <Popover ariaLabel="Delivery" defaultOpen trigger={<Button>Delivery help</Button>} {...props}>
      {children ?? <p>Invoices arrive on the first working day of the month.</p>}
    </Popover>
  ));
const Tip = ({ x = 260, y = 130, children = 'Copies the link', ...props }: Partial<TooltipProps> & { x?: number; y?: number }) =>
  at(x, y, <Tooltip defaultOpen trigger={<Button>Share</Button>} {...props}>{children}</Tooltip>);

const SIDES = ['top', 'bottom', 'left', 'right'] as const;
const ALIGNS = ['start', 'end'] as const;
const DLG = '[data-slot=dialog-content]';
const ALERT = '[data-slot=alert-dialog-content]';
const SHEET = '[data-slot=drawer-content]';

const parts: Record<string, string | PartSpec> = {
  /* A blurred shadow is the one thing the tables keep the alpha of. */
  SCRIM: '[data-dye=scrim]',

  MODAL: DLG,
  ...Object.fromEntries((['sm', 'md', 'lg', 'xl', 'full'] as const).map((size) => [`MODAL_${size.toUpperCase()}`, `${DLG}[data-size=${size}]:not(.nx-dialog-content)`])),
  MODAL_TITLE: `${DLG} > h2`,
  MODAL_TEXT: prose(`${DLG} > p`),
  MODAL_ACTIONS: `${DLG} > [data-part=dialog-actions]`,
  CROSS: live(`${DLG} > [data-part=cross]`),
  CROSS_HELD: `${DLG} > [data-part=cross]:disabled`,

  DIALOG: '.nx-dialog-content',
  DIALOG_HEAD: '.nx-dialog-header',
  DIALOG_COPY: '.nx-dialog-header-copy',
  DIALOG_TITLE: '.nx-dialog-title',
  DIALOG_NOTE: prose('.nx-dialog-description'),
  DIALOG_BODY: prose('.nx-dialog-body'),
  DIALOG_FOOT: '.nx-dialog-footer',

  CONFIRM: `${DLG}.confirm`,
  CONFIRM_TITLE: '.confirm > h2',
  CONFIRM_TEXT: prose('.confirm > p'),
  CONFIRM_ACTIONS: '.confirm-actions',

  ALERT,
  ALERT_MAIN: `${ALERT} .nx-alert-dialog-main`,
  ALERT_COPY: `${ALERT} .nx-alert-dialog-copy`,
  ALERT_ICON_DANGER: `${ALERT}[data-tone=danger] .nx-alert-dialog-icon`,
  ALERT_ICON_WARNING: `${ALERT}[data-tone=warning] .nx-alert-dialog-icon`,
  ALERT_GLYPH: `${ALERT} .nx-alert-dialog-icon svg`,
  ALERT_TITLE: prose('[data-slot=alert-dialog-title]'),
  ALERT_NOTE: prose('[data-slot=alert-dialog-description]'),
  ALERT_FOOT: `${ALERT} .nx-alert-dialog-footer`,
  ALERT_STAY: live(`${ALERT} [data-variant=outline]`),
  ALERT_GO: live(`${ALERT} [data-variant=solid]`),
  ALERT_DANGER: live(`${ALERT} [data-variant=danger-solid]`),

  DRAWER: SHEET,
  DRAWER_DOCKED: `${SHEET}[data-docked]`,
  DRAWER_BESIDE: `${SHEET}[data-beside]`,
  DRAWER_HEAD: `${SHEET} [data-slot=sheet-head]`,
  DRAWER_TITLE: `${SHEET} [data-slot=drawer-title]`,
  DRAWER_TOOLS: `${SHEET} [data-slot=sheet-head-actions]`,
  DRAWER_CROSS: live(`${SHEET} [data-slot=drawer-close]`),
  /* A phone's window grows it to the size of a fingertip. */
  DRAWER_CROSS_NARROW: live('.narrow [data-slot=drawer-close]'),
  DRAWER_GLYPH: `${SHEET} [data-slot=drawer-close] svg`,
  DRAWER_BODY: `${SHEET} [data-slot=sheet-body]`,
  DRAWER_TEXT: prose(`${SHEET} [data-slot=sheet-body] p`),
  DRAWER_FOOT: `${SHEET} [data-slot=sheet-foot]`,

  POPOVER: '[data-slot=popover-content]',
  POPOVER_TITLE: '[data-slot=popover-content] h3',
  POPOVER_TEXT: prose('[data-slot=popover-content] p'),

  TRIGGER_OPEN: '[data-slot=button][aria-expanded=true]',
  TOOLTIP: prose('[data-slot=tooltip-content]:not([data-kind])'),
  HELP: live('button[data-kind=help-tip]'),
  HELP_OPEN: 'button[data-kind=help-tip][aria-expanded=true]',
  HELP_TIP: prose('[data-slot=tooltip-content][data-kind=help-tip][data-open]'),
};

export default area({
  name: 'overlays',
  cells: [
    solo('modal', 760, 420, <Box />),
    ...(['sm', 'md', 'lg'] as const).map((size) => solo(`modal-${size}`, 900, 420, <Box size={size} />)),
    solo('modal-xl', 1080, 420, <Box size="xl" />),
    solo('modal-full', 900, 420, <Box size="full" />),
    solo('modal-mobile', 390, 560, (
      <Modal onClose={none} closeLabel="Close" initialFocus={false}>
        <h2>Edit workspace</h2>
        <p>{BODY}</p>
      </Modal>
    )),
    solo('modal-plain', 760, 420, <Box closeLabel={undefined} />),
    solo('modal-held', 760, 420, <Box closeDisabled />),
    solo('modal-long', 760, 380, (
      <Modal onClose={none} closeLabel="Close" initialFocus={false}>
        <h2>What is deleted</h2>
        {LONG.map((word) => <p key={word}>{word}</p>)}
      </Modal>
    )),
    solo('modal-sections', 900, 480, (
      <Modal onClose={none} className="nx-dialog-content" size="md" closeLabel="Close" initialFocus={false}>
        <div className="nx-dialog-header">
          <div className="nx-dialog-header-copy">
            <h2 className="nx-dialog-title">Invite people</h2>
            <p className="nx-dialog-description">They get an email with a link to join.</p>
          </div>
        </div>
        <div className="nx-dialog-body">{BODY}</div>
        <div className="nx-dialog-footer">
          <Button size="sm">Cancel</Button>
          <Button size="sm" variant="primary">Send invites</Button>
        </div>
      </Modal>
    )),
    solo('confirm', 760, 420, (
      <Modal className="confirm" onClose={none} initialFocus={false}>
        <h2>Delete invoice INV-2041?</h2>
        <p>Nothing points at this row.</p>
        <div className="confirm-actions">
          <Button>Cancel</Button>
          <Button variant="danger">Delete</Button>
        </div>
      </Modal>
    )),
    solo('alert', 760, 420, <Alert />),
    solo('alert-danger', 760, 420, <Alert variant="danger" title="Delete this workspace?" description="Its 1,204 rows and 18 views go with it. This cannot be undone." confirmLabel="Delete workspace" />),
    solo('alert-warning', 760, 420, <Alert tone="warning" title="Leave without saving?" description="You have 3 unsaved edits." confirmLabel="Leave" cancelLabel="Stay" />),
    solo('alert-short', 760, 420, <Alert description={undefined} />),

    ...(['right', 'left'] as const).map((side) => solo(`drawer-${side}`, 900, 560, (
      <Drawer open side={side} title="Filters" initialFocus="none"><p style={{ margin: 0 }}>{BODY}</p></Drawer>
    ))),
    solo('drawer-docked', 900, 560, <Drawer open docked title="Filters" initialFocus="none"><p style={{ margin: 0 }}>{BODY}</p></Drawer>),
    solo('drawer-beside', 900, 560, <Drawer open beside title="Filters" initialFocus="none"><p style={{ margin: 0 }}>{BODY}</p></Drawer>),
    solo('drawer-actions', 900, 560, (
      <Drawer open title="Invoice INV-2041" headerActions={<Button size="sm">Share</Button>} initialFocus="none"><p style={{ margin: 0 }}>{BODY}</p></Drawer>
    )),
    solo('drawer-foot', 900, 560, (
      <Drawer open ariaLabel="Filters" hideHeader initialFocus="none">
        <div data-slot="sheet-body"><p style={{ margin: 0 }}>{BODY}</p></div>
        <div data-slot="sheet-foot"><Button>Reset</Button><Button variant="primary">Apply</Button></div>
      </Drawer>
    )),
    solo('drawer-narrow', 390, 560, <Drawer open className="narrow" title="Filters" initialFocus="none"><p style={{ margin: 0 }}>{BODY}</p></Drawer>),

    ...SIDES.map((side) => solo(`popover-${side}`, 800, 400, <Pop side={side} />)),
    ...ALIGNS.map((align) => solo(`popover-bottom-${align}`, 800, 400, <Pop align={align} />)),
    ...ALIGNS.map((align) => solo(`popover-right-${align}`, 800, 400, <Pop side="right" align={align} />)),
    solo('popover-arrow', 800, 400, <Pop side="top" arrow />),
    solo('popover-flip', 800, 260, <Pop y={200} side="bottom" />),
    solo('popover-shift', 800, 300, <Pop x={10} y={40} align="center" />),
    solo('popover-rich', 800, 400, (
      <Pop y={40}>
        <h3>Delivery</h3>
        <p>Invoices arrive on the first working day of the month.</p>
        <Button size="sm">Change day</Button>
      </Pop>
    )),
    ...SIDES.map((side) => solo(`tooltip-${side}`, 700, 280, <Tip side={side} />)),
    solo('tooltip-long', 700, 280, <Tip side="bottom">Copies a link that anyone in the workspace can open, even after the row moves to another table or view.</Tip>),
    cell('scrim', 40, 40, <div data-dye="scrim" style={{ width: 0, height: 0, boxShadow: '0 0 1px var(--scrim)' }} />),
    cell('help', 200, 40, <div style={{ display: 'flex' }}><HelpTip label="More information" text="Shown on every invoice." /></div>),
    solo('help-open', 700, 200, at(120, 60, <Pressed><div style={{ display: 'flex' }}><HelpTip label="More information" text="Shown on every invoice and in the customer portal, below the address." /></div></Pressed>)),
  ],
  parts,
});
