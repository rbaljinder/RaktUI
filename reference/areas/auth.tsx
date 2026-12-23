import { useEffect, useRef, type ReactNode } from 'react';
import { InviteAcceptCard, OAuthConsentCard, SignInCard, type AuthProviderOption, type OAuthScopeItem, type SignInMode } from '@mistriwork/ui/views.js';
import { Icon } from '@mistriwork/ui/Icon.js';
import { area, cell, live, prose, type PartSpec } from '../lib/area.ts';

/** Presses what `sel` finds once the card stands: for the states a card only reaches by itself. */
const Pressed = ({ sel, children }: { sel: string; children: ReactNode }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector<HTMLElement>(sel)?.click(), [sel]);
  return <div ref={box}>{children}</div>;
};

const providers: AuthProviderOption[] = [
  { id: 'github', label: 'Continue with GitHub', kind: 'github' },
  { id: 'google', label: 'Continue with Google', kind: 'google' },
  { id: 'okta', label: 'Continue with Okta', kind: 'saml' },
];
const Plain = ({ mode, ...more }: { mode?: SignInMode; defaultEmail?: string; error?: string; securityNote?: string; onResendCode?: () => void; onForgotPassword?: () => void }) => (
  <SignInCard title="Welcome back" defaultMode={mode} {...more} />
);
const NOTE = 'Shared devices sign out after 12 hours. Contact your workspace owner if you lost access.';
const members = ['Priya Shah', 'Tomas Berg', 'Ines Duarte', 'Omar Haddad'].map((name) => ({ name }));
const scopes: OAuthScopeItem[] = [
  { id: 'read', label: 'Read records', description: 'View customers, invoices and their history.' },
  { id: 'write', label: 'Update invoices', description: 'Create drafts and change the status of open invoices.', risk: 'elevated', required: false },
  { id: 'export', label: 'Export reports', required: false, defaultGranted: false },
];
const Invite = (more: { status?: 'accepted' | 'declined' }) => (
  <InviteAcceptCard
    workspaceName="Northstar Ops" workspaceSlug="northstar.example.com" workspacePlan="Business"
    inviterName="Nadia Alvarez" inviterEmail="nadia@example.com" role="Builder" memberCount={1284} teamMembers={members}
    expiresIn="Expires in 6 days" note="Joining us for the billing migration. Start with the open invoices board." {...more}
  />
);
const Consent = (more: { status?: 'authorized' | 'denied' }) => (
  <OAuthConsentCard
    appName="Ledger Sync" appVendor="Lantern Labs" clientType="MCP client" verified userName="Nadia Alvarez" userEmail="nadia@example.com"
    workspaceName="Northstar Ops" scopes={scopes} redirectUri="https://ledger.example.com/oauth"
    securityNote="Northstar Ops never shares your password. Revoke access at any time in settings." {...more}
  />
);

const at = (id: string, sel: string) => `[data-cell=${id}] ${sel}`;
const parts: Record<string, PartSpec> = {
  CARD: { sel: at('signin', '.nx-auth-card') },
  HEADER: { sel: at('signin', '.nx-auth-header') },
  BRAND: { sel: at('signin', '.nx-auth-brand-mark') },
  BRAND_GLYPH: { sel: at('signin', '.nx-auth-brand-mark svg') },
  TITLE: prose(at('signin', '.nx-auth-title')),
  SUBTITLE: prose(at('signin', '.nx-auth-subtitle')),
  PROVIDERS: { sel: at('signin', '.nx-auth-providers') },
  PROVIDER: { sel: at('signin', '.nx-auth-provider-btn') },
  PROVIDER_GLYPH: { sel: at('signin', '.nx-auth-provider-btn svg') },
  SWITCH: { sel: at('signin', '[data-slot=segmented-control]') },
  SWITCH_ITEM: { sel: at('signin', '[data-slot=segmented-control-item]') },
  BANNER_CRITICAL: { sel: at('signin-error', '.nx-auth-banner') },
  BANNER_INFO: { sel: at('signin-reset', '.nx-auth-banner') },
  BANNER_GOOD: { sel: at('signin-done', '.nx-auth-banner') },
  BANNER_GLYPH: { sel: at('signin-error', '.nx-auth-banner svg') },
  BANNER_TEXT: prose(at('signin-error', '.nx-auth-banner span')),
  FORM: { sel: at('signin', '.nx-auth-form') },
  LINK: live(at('signin', '.nx-auth-inline-link')),
  LINK_PLACE: { sel: at('signin', '[data-slot=field]:nth-child(2) [data-slot=field-head] > div:last-child') },
  FIELD_GLYPH: { sel: at('signin', '.nx-auth-form svg') },
  SUBMIT_GLYPH: { sel: at('signin', '.nx-auth-form button[type=submit] svg') },
  STATE: { sel: at('signin-sent', '.nx-auth-state-box') },
  STATE_ICON: { sel: at('signin-sent', '.nx-auth-state-icon') },
  STATE_GLYPH: { sel: at('signin-sent', '.nx-auth-state-icon svg') },
  STATE_TITLE: prose(at('signin-sent', '.nx-auth-state-title')),
  STATE_COPY: prose(at('signin-sent', '.nx-auth-state-copy')),
  STATE_STRONG: prose(at('signin-sent', '.nx-auth-state-copy strong')),
  STATE_ACTIONS: { sel: at('signin-sent', '.nx-auth-state-actions') },
  PASSKEY: { sel: at('signin-passkey', '.nx-auth-passkey-box') },
  PASSKEY_ICON: { sel: at('signin-passkey', '.nx-auth-passkey-icon') },
  PASSKEY_GLYPH: { sel: at('signin-passkey', '.nx-auth-passkey-icon svg') },
  PASSKEY_TITLE: prose(at('signin-passkey', '.nx-auth-passkey-title')),
  PASSKEY_DESC: prose(at('signin-passkey', '.nx-auth-passkey-desc')),
  PASSKEY_SUBMIT_GLYPH: { sel: at('signin-passkey', '.nx-auth-form button[type=submit] svg') },
  OTP_INTRO: { sel: at('signin-otp', '.nx-auth-otp-intro') },
  OTP_TITLE: prose(at('signin-otp', '.nx-auth-otp-title')),
  OTP_DESC: prose(at('signin-otp', '.nx-auth-otp-desc')),
  OTP_CENTER: { sel: at('signin-otp', '.nx-auth-otp-center') },
  OTP_LINK: { sel: at('signin-otp', '.nx-auth-otp-links .nx-auth-inline-link') },
  OTP_LINK_GLYPH: { sel: at('signin-otp', '.nx-auth-otp-links svg') },
  FOOTER: { sel: at('signin', '.nx-auth-footer') },
  FOOTER_NOTE: prose(at('signin', '.nx-auth-footer-note')),
  INVITE_HEAD: { sel: at('invite', '.nx-invite-workspace-head') },
  INVITE_MONOGRAM: { sel: at('invite', '.nx-invite-monogram') },
  INVITE_COPY: { sel: at('invite', '.nx-invite-workspace-copy') },
  INVITE_ROW: { sel: at('invite', '.nx-invite-workspace-row') },
  INVITE_NAME: { sel: at('invite', '.nx-invite-workspace-name') },
  INVITE_SLUG: { sel: at('invite', '.nx-invite-slug') },
  INVITER: { sel: at('invite', '.nx-invite-inviter') },
  INVITER_COPY: { sel: at('invite', '.nx-invite-inviter-copy') },
  INVITER_LINE: prose(at('invite', '.nx-invite-inviter-line')),
  INVITER_STRONG: prose(at('invite', '.nx-invite-inviter-line strong')),
  INVITER_EMAIL: { sel: at('invite', '.nx-invite-inviter-email') },
  INVITE_NOTE: prose(at('invite', '.nx-invite-note')),
  FACTS: { sel: at('invite', '.nx-invite-facts') },
  FACT: { sel: at('invite', '.nx-invite-fact') },
  FACT_MEMBERS: { sel: at('invite', '.nx-invite-fact:nth-child(2)') },
  FACT_LABEL: { sel: at('invite', '.nx-invite-fact-label') },
  MEMBERS: { sel: at('invite', '.nx-invite-members') },
  MEMBER_COUNT: { sel: at('invite', '.nx-invite-member-count') },
  MEMBER_GLYPH: { sel: at('invite-bare', '.nx-invite-fact-icon') },
  EXPIRY: { sel: at('invite', '.nx-invite-expiry') },
  EXPIRY_GLYPH: { sel: at('invite', '.nx-invite-expiry svg') },
  INVITE_ACTIONS: { sel: at('invite', '.nx-invite-actions') },
  ACCEPT_GLYPH: { sel: at('invite', '.nx-invite-accept-btn svg') },
  RESULT_GOOD: { sel: at('invite-accepted', '.nx-invite-result') },
  RESULT_MUTED: { sel: at('invite-declined', '.nx-invite-result') },
  RESULT_GLYPH: { sel: at('invite-accepted', '.nx-invite-result svg') },
  RESULT_CROSS: { sel: at('invite-declined', '.nx-invite-result svg') },
  RESULT_TEXT: prose(at('invite-accepted', '.nx-invite-result span')),
  RESULT_STRONG: prose(at('invite-accepted', '.nx-invite-result strong')),
  RESULT_MUTED_TEXT: prose(at('invite-declined', '.nx-invite-result span')),
  CONSENT_CARD: { sel: at('consent', '.nx-consent-card') },
  BRIDGE: { sel: at('consent', '.nx-consent-bridge') },
  NODE: { sel: at('consent', '.nx-consent-node') },
  NODE_GLYPH: { sel: at('consent', '.nx-consent-node svg') },
  NODE_BRAND: { sel: at('consent', '.nx-consent-node-brand') },
  CONNECTOR: { sel: at('consent', '.nx-consent-connector') },
  CONNECTOR_LINE: { sel: at('consent', '.nx-consent-line') },
  LINK_PILL: { sel: at('consent', '.nx-consent-link-pill') },
  LINK_GLYPH: { sel: at('consent', '.nx-consent-link-pill svg') },
  HEADING: { sel: at('consent', '.nx-consent-heading') },
  BADGES: { sel: at('consent', '.nx-consent-badges') },
  CONSENT_TITLE: prose(at('consent', '.nx-auth-title')),
  CONSENT_SAID: prose(at('consent', '.nx-auth-subtitle')),
  CONSENT_STRONG: prose(at('consent', '.nx-auth-subtitle strong')),
  ACCOUNT: { sel: at('consent', '.nx-consent-account') },
  ACCOUNT_NAME: { sel: at('consent', '.nx-consent-account-name') },
  ACCOUNT_EMAIL: { sel: at('consent', '.nx-consent-account-email') },
  SCOPES: { sel: at('consent', '.nx-consent-scopes') },
  SCOPES_HEAD: { sel: at('consent', '.nx-consent-scopes-header') },
  SCOPE: { sel: at('consent', '.nx-consent-scope-row:nth-of-type(2)') },
  SCOPE_NEXT: { sel: at('consent', '.nx-consent-scope-row:nth-of-type(3)') },
  SCOPE_ICON: { sel: at('consent', '.nx-consent-scope-icon') },
  SCOPE_GLYPH: { sel: at('consent', '.nx-consent-scope-icon svg') },
  SCOPE_COPY: { sel: at('consent', '.nx-consent-scope-copy') },
  SCOPE_TITLES: { sel: at('consent', '.nx-consent-scope-title-row') },
  SCOPE_LABEL: { sel: at('consent', '.nx-consent-scope-label') },
  SCOPE_REQ: { sel: at('consent', '.nx-consent-scope-req') },
  SCOPE_DESC: prose(at('consent', '.nx-consent-scope-desc')),
  SCOPE_LOCK: { sel: at('consent', '.nx-consent-scope-lock') },
  SCOPE_LOCK_GLYPH: { sel: at('consent', '.nx-consent-scope-lock svg') },
  SECURITY: { sel: at('consent', '.nx-consent-security') },
  SECURITY_GLYPH: { sel: at('consent', '.nx-consent-security-icon') },
  SECURITY_COPY: { sel: at('consent', '.nx-consent-security-copy') },
  SECURITY_NOTE: prose(at('consent', '.nx-consent-security-note')),
  REDIRECT: { sel: at('consent', '.nx-consent-redirect') },
  REDIRECT_CODE: { sel: at('consent', '.nx-consent-redirect code') },
  AUTHORIZE_GLYPH: { sel: at('consent', '.nx-consent-authorize-btn svg') },
};

const logo = <Icon name="cube" size={20} weight="bold" />;
export default area({
  name: 'auth',
  cells: [
    cell('signin', 424, 780, <SignInCard logo={logo} title="Sign in to Northstar" subtitle="Use your work account to reach orders, invoices and reports." providers={providers} securityNote={NOTE} defaultEmail="nadia@example.com" />),
    cell('signin-error', 424, 480, <Plain error="Sign-in failed. Check your email address and password, then try again." />),
    cell('signin-reset', 424, 480, <Pressed sel=".nx-auth-form .nx-auth-inline-link"><Plain defaultEmail="nadia@example.com" onForgotPassword={() => {}} /></Pressed>),
    cell('signin-done', 424, 480, (
      <Pressed sel=".nx-auth-otp-links .nx-auth-inline-link:last-child">
        <SignInCard title="Welcome back" defaultMode="otp" onResendCode={() => ({ ok: true })} />
      </Pressed>
    )),
    cell('signin-magic', 424, 360, <Plain mode="magic-link" />),
    cell('signin-sent', 424, 420, <Pressed sel=".nx-auth-form button[type=submit]"><Plain mode="magic-link" defaultEmail="nadia@example.com" /></Pressed>),
    cell('signin-passkey', 424, 460, <Plain mode="passkey" />),
    cell('signin-otp', 424, 480, <Plain mode="otp" defaultEmail="nadia@example.com" onResendCode={() => {}} />),
    cell('invite', 424, 560, <Invite />),
    cell('invite-bare', 424, 320, <InviteAcceptCard workspaceName="Compass" inviterName="Tomas Berg" memberCount={1} />),
    cell('invite-accepted', 424, 560, <Invite status="accepted" />),
    cell('invite-declined', 424, 560, <Invite status="declined" />),
    cell('consent', 448, 760, <Consent />),
    cell('consent-alone', 448, 420, <OAuthConsentCard appName="Ledger Sync" userName="Nadia Alvarez" userEmail="nadia@example.com" onSwitchAccount={() => {}} />),
    cell('consent-granted', 448, 760, <Consent status="authorized" />),
    cell('consent-denied', 448, 760, <Consent status="denied" />),
  ],
  parts,
});
