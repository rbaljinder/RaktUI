import { useEffect, useRef, type ReactNode } from 'react';
import { AccountSettingsView, type AccountSettingsViewProps } from '@mistriwork/ui/views.js';
import { area, before, cell, live, prose, type PartSpec } from '../lib/area.ts';

/** Types into fields and presses buttons once the view stands: for what it only shows after someone has done something. */
const Used = ({ type = {}, press, children }: { type?: Record<string, string>; press: string | string[]; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const [sel, text] of Object.entries(type)) {
      const field = box.current!.querySelector<HTMLInputElement>(sel)!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field, text);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    requestAnimationFrame(() => [press].flat().forEach((sel) => box.current?.querySelector<HTMLElement>(sel)?.click()));
    // Once: the view answers a second press differently.
  }, []);
  return <div ref={box}>{children}</div>;
};

const refuse = () => { throw new Error('no'); };
const data: AccountSettingsViewProps = {
  profile: { name: 'Nadia Alvarez', email: 'nadia@example.com', role: 'Admin', workspaceName: 'Northstar Ops', twoFactorEnabled: true, passkeyRegistered: true, passkeyLabel: 'MacBook Touch ID' },
  sessions: [
    { id: 's1', deviceType: 'laptop', client: 'Chrome on macOS', ip: '198.51.100.12', location: 'Seattle, US', lastActive: 'Just now', current: true },
    { id: 's2', deviceType: 'mobile', client: 'Safari on iPhone', ip: '203.0.113.40', location: 'Portland, US', lastActive: '3 hours ago' },
    { id: 's3', deviceType: 'desktop', client: 'Firefox on Windows', ip: '192.0.2.77', location: 'Denver, US', lastActive: 'Yesterday' },
  ],
  tokens: [
    { id: 't1', name: 'Nightly invoice sync', prefix: 'token_3f9a1c', scopes: ['invoices:read', 'customers:read'], createdAt: 'Mar 2', expiresAt: 'In 62 days', lastUsed: '2 hours ago' },
    { id: 't2', name: 'Warehouse export', prefix: 'token_b07e42', scopes: ['orders:read'], createdAt: 'Jan 18', expiresAt: 'Never', lastUsed: 'Never used' },
  ],
  availableScopes: ['invoices:read', 'invoices:write', 'customers:read', 'orders:read'].map((value) => ({ value, label: value })),
  members: [
    { id: 'm1', name: 'Nadia Alvarez', email: 'nadia@example.com', role: 'Owner' },
    { id: 'm2', name: 'Priya Shah', email: 'priya@example.com', role: 'Admin' },
    { id: 'm3', name: 'Tomas Berg', email: 'tomas@example.com', role: 'Viewer', status: 'invited' },
  ],
  domains: [
    { id: 'd1', domain: 'app.northstar.example.com', cnameTarget: 'cname.example.com', verified: true, tlsStatus: 'active', primary: true },
    { id: 'd2', domain: 'orders.northstar.example.com', cnameTarget: 'cname.example.com', verified: false, tlsStatus: 'pending' },
  ],
};
const fresh: AccountSettingsViewProps = { profile: { name: '', email: '', role: 'Viewer', twoFactorEnabled: false, passkeyRegistered: false } };

const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const nth = (n: number, sel = '') => `.nx-account-card:nth-of-type(${n}) ${sel}`.trim();
const own: Record<string, PartSpec> = {
  STACKED: { sel: at('stacked', '.nx-account-settings') },
  STACK: { sel: at('profile', '.nx-account-panel-stack') },
  CARD: { sel: at('profile', '.nx-account-card') },
  CARD_BARE: { sel: at('bare', '.nx-account-card') },
  CARD_BARE_NEXT: { sel: at('bare', '.nx-account-card + .nx-account-card') },
  HEAD: { sel: at('profile', '.nx-account-card-head') },
  TITLE: prose(at('profile', '.nx-account-card-title')),
  DESC: prose(at('profile', '.nx-account-card-desc')),
  HERO: { sel: at('profile', '.nx-account-profile-hero') },
  HERO_COPY: { sel: at('profile', '.nx-account-profile-meta') },
  HERO_NAME: { sel: at('profile', '.nx-account-profile-name') },
  HERO_SUB: { sel: at('profile', '.nx-account-profile-sub') },
  GRID: { sel: at('profile', '.nx-account-form-grid') },
  LABEL: { sel: at('profile', '.nx-account-form-grid label') },
  STAR: { sel: at('profile', '.nx-account-form-grid label + span') },
  STATUS: { sel: at('profile', '.nx-account-card:last-child .nx-account-card-head > :last-child') },
  STATUS_LED: before(at('profile', '.nx-account-card:last-child .nx-account-card-head > :last-child')),
  FOOT: { sel: at('profile', '.nx-account-card-foot') },
  FOOT_HINT: { sel: at('profile', '.nx-account-foot-hint') },
  ERROR: { sel: at('sessions-refused', '.nx-account-error') },
  ERROR_GLYPH: { sel: at('sessions-refused', '.nx-account-error svg') },
  ERROR_TEXT: prose(at('sessions-refused', '.nx-account-error span')),
  SECURITY: { sel: at('profile', '.nx-account-security-rows') },
  SECURITY_ROW: { sel: at('profile', '.nx-account-security-row:first-child') },
  SECURITY_LAST: { sel: at('profile', '.nx-account-security-row:last-child') },
  SECURITY_ICON: { sel: at('profile', '.nx-account-security-icon') },
  SECURITY_GLYPH: { sel: at('profile', '.nx-account-security-icon svg') },
  SECURITY_COPY: { sel: at('profile', '.nx-account-security-copy') },
  SECURITY_TITLES: { sel: at('profile', '.nx-account-security-title-line') },
  SECURITY_TITLE: { sel: at('profile', '.nx-account-security-title') },
  SECURITY_SUB: prose(at('profile', '.nx-account-security-sub')),
  LIST: { sel: at('sessions', '.nx-account-list') },
  ROW: { sel: at('sessions', '.nx-account-list-row:first-child') },
  ROW_LAST: { sel: at('sessions', '.nx-account-list-row:last-child') },
  ROW_ICON: { sel: at('sessions', '.nx-account-row-icon') },
  ROW_GLYPH: { sel: at('sessions', '.nx-account-row-icon svg') },
  KEY_GLYPH: { sel: at('tokens', '.nx-account-row-icon svg') },
  ROW_COPY: { sel: at('sessions', '.nx-account-row-copy') },
  ROW_TITLES: { sel: at('sessions', '.nx-account-row-title-line') },
  ROW_TITLE: { sel: at('sessions', '.nx-account-row-title') },
  ROW_META: { sel: at('sessions', '.nx-account-row-meta') },
  ROW_MONO: { sel: at('sessions', '.nx-account-row-meta .nx-account-mono') },
  EMPTY: prose(at('fresh-sessions', '.nx-account-empty')),
  SCOPES: { sel: at('tokens', '.nx-account-scopes-block') },
  SCOPES_LABEL: { sel: at('tokens', '.nx-account-scopes-label') },
  SCOPES_GRID: { sel: at('tokens', '.nx-account-scopes-grid') },
  SCOPE_ON: live(at('tokens', '.nx-account-scope-chip[data-checked]')),
  SCOPE: live(at('tokens', '.nx-account-scope-chip:not([data-checked])')),
  SCOPE_ON_WORDS: { sel: at('tokens', '.nx-account-scope-chip[data-checked] .nx-account-mono') },
  SCOPE_WORDS: { sel: at('tokens', '.nx-account-scope-chip:not([data-checked]) .nx-account-mono') },
  SCOPE_BOX: { sel: at('tokens', '.nx-account-scope-chip button') },
  TOKEN_SCOPES: { sel: at('tokens', '.nx-account-token-scopes') },
  SECRET: { sel: at('tokens-secret', '.nx-account-secret-banner') },
  SECRET_TOP: { sel: at('tokens-secret', '.nx-account-secret-top') },
  SECRET_HEAD: { sel: at('tokens-secret', '.nx-account-secret-heading') },
  SECRET_GLYPH: { sel: at('tokens-secret', '.nx-account-secret-heading svg') },
  SECRET_SAID: prose(at('tokens-secret', '.nx-account-secret-heading span')),
  SECRET_NAME: prose(at('tokens-secret', '.nx-account-secret-heading strong')),
  SECRET_WARNING: prose(at('tokens-secret', '.nx-account-secret-warning')),
  SECRET_BOX: { sel: at('tokens-secret', '.nx-account-secret-box') },
  SECRET_CODE: { sel: at('tokens-secret', '.nx-account-secret-code') },
  COPY_GLYPH: { sel: at('tokens-secret', '.nx-account-secret-box svg') },
  BAR: { sel: at('team', '.nx-account-invite-bar') },
  BAR_ROLE: { sel: at('team', '.nx-account-invite-role') },
  MEMBER: { sel: at('team', '.nx-account-member-info') },
  CONTROLS: { sel: at('team', '.nx-account-member-controls') },
  ROLE: { sel: at('team', '.nx-account-role-select') },
  TRASH_GLYPH: { sel: at('team', '.nx-account-member-controls button:last-child svg') },
  HOST: { sel: at('team', '.nx-account-domain-host') },
  TLS_GLYPH: { sel: at('team', nth(2, '[data-slot=badge] svg')) },
};

/* Under one another the sections stand in the page's own text, which is larger than a tab panel's, and most of their words
   take their size or their line from it: every part once more, as it is there. */
const SECTION: Record<string, string> = { profile: 'stacked] .nx-account-settings > :nth-child(1)', sessions: 'stacked] .nx-account-settings > :nth-child(2)', tokens: 'stacked] .nx-account-settings > :nth-child(3)', team: 'stacked] .nx-account-settings > :nth-child(4)', 'sessions-refused': 'stacked-fresh] .nx-account-settings > :nth-child(1)', 'tokens-secret': 'stacked-fresh] .nx-account-settings > :nth-child(3)', 'fresh-sessions': 'stacked-fresh] .nx-account-settings > :nth-child(2)' };
const high = (spec: PartSpec): PartSpec => ({ ...spec, sel: spec.sel.replace(/^\[data-cell=([a-z-]+)\] (.*)$/, (all, cellId: string, sel: string) => (SECTION[cellId] && sel !== '.nx-account-panel-stack' ? `[data-cell=${SECTION[cellId]} ${sel}` : all)) });
const parts: Record<string, PartSpec> = { ...own, ...Object.fromEntries(Object.entries(own).map(([name, spec]) => [`HIGH_${name}`, high(spec)])) };

export default area({
  name: 'settings',
  cells: [
    cell('profile', 760, 660, <AccountSettingsView {...data} />),
    cell('sessions', 760, 460, <AccountSettingsView {...data} defaultTab="sessions" />),
    cell('sessions-refused', 760, 520, <Used press=".nx-account-list-row:nth-child(2) button"><AccountSettingsView {...data} defaultTab="sessions" onRevokeSession={refuse} /></Used>),
    cell('tokens', 760, 720, <AccountSettingsView {...data} defaultTab="tokens" />),
    cell('tokens-secret', 760, 980, (
      <Used type={{ 'input[placeholder="token_..."]': 'Month end close' }} press=".nx-account-card button[type=submit]">
        <AccountSettingsView {...data} defaultTab="tokens" onCreateToken={() => 'token_9d41c7be02f6a853e17c'} />
      </Used>
    )),
    cell('team', 760, 860, <AccountSettingsView {...data} defaultTab="team" />),
    cell('fresh', 760, 660, <AccountSettingsView {...fresh} />),
    cell('fresh-sessions', 760, 260, <AccountSettingsView {...fresh} defaultTab="sessions" />),
    cell('fresh-team', 760, 520, <AccountSettingsView {...fresh} defaultTab="team" />),
    cell('bare', 760, 640, <AccountSettingsView {...data} framed={false} />),
    cell('narrow', 480, 860, <AccountSettingsView {...data} />),
    cell('narrow-team', 480, 1000, <AccountSettingsView {...data} defaultTab="team" />),
    cell('stacked', 760, 2700, <AccountSettingsView {...data} layout="stacked" />),
    cell('stacked-fresh', 760, 1900, (
      <Used type={{ 'input[placeholder="token_..."]': 'Month end close' }} press={['.nx-account-card:first-child button[type=submit]', '.nx-account-settings > :nth-child(3) button[type=submit]']}>
        <AccountSettingsView profile={data.profile} layout="stacked" onSaveProfile={refuse} onCreateToken={() => 'token_9d41c7be02f6a853e17c'} />
      </Used>
    )),
  ],
  parts,
});
