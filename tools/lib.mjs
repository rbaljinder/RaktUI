/* What the tools share: the reference server, the browser, and the looks. */
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const RAKT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const LOOKS = ['workshop', 'lumen', 'mono', 'ledger', 'atelier', 'graphite', 'gallery', 'parlor', 'signal', 'porcelain', 'storefront'];
export const PALETTES = ['crimson', 'safety', 'amber', 'moss', 'fern', 'emerald', 'teal', 'sky', 'cobalt', 'violet', 'plum', 'rose', 'slate', 'ink'];
export const MODES = ['light', 'dark'];

export async function serve(port = 0) {
  const { default: config, MISTRI } = await import(pathToFileURL(`${RAKT}/reference/vite.config.mjs`).href);
  const vite = await import(pathToFileURL(`${MISTRI}/node_modules/vite/dist/node/index.js`).href);
  const server = await vite.createServer({ ...config, server: { ...config.server, port, host: '127.0.0.1' } });
  await server.listen();
  return { origin: `http://127.0.0.1:${server.httpServer.address().port}`, close: () => server.close() };
}

export async function browser() {
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  /* Text as a Mac or a 2x screen sets it: no hinting, letters at fractions of a pixel. Headless Chromium on Linux would
     otherwise round every letter's advance to a pixel, and mistri would not be measured as it is seen. */
  return chromium.launch({ args: ['--font-render-hinting=none', '--enable-font-subpixel-positioning', '--force-device-scale-factor=2', '--disable-lcd-text', '--force-color-profile=srgb'] });
}

/** The file of --theme: themes of your own, written as mistri's `defineTheme` takes them. */
export const themeFile = process.argv.includes('--theme') ? resolve(process.argv[process.argv.indexOf('--theme') + 1]) : undefined;

export async function open(page, origin, area, { cell, look = 'workshop', palette, mode = 'light' } = {}) {
  const q = new URLSearchParams({ area, look, mode, ...(themeFile ? { theme: themeFile } : {}), ...(cell ? { cell } : {}), ...(palette ? { palette } : {}) });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let failed;
  /* Vite bundles a dependency the first time it meets one, and the page that met it fails once. */
  for (let i = 0; i < 3; i++) {
    await page.goto(`${origin}/?${q}`, { timeout: 120000 });
    await page.waitForFunction(() => window.rakt?.ready || window.rakt?.failed, undefined, { timeout: 120000 });
    failed = await page.evaluate(() => window.rakt.failed);
    if (!failed || !/dynamically imported|Outdated/.test(failed)) break;
    await page.waitForTimeout(1500);
  }
  if (failed) throw new Error(`${area}: ${failed}`);
  if (errors.length) console.error(`${area}: page errors: ${errors.slice(0, 4).join(' | ')}`);
}

export const args = (argv = process.argv.slice(2)) => {
  const flags = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) flags[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
    else rest.push(argv[i]);
  }
  return { flags, rest };
};

/* The pseudo-classes each state forces. A part marked `within` holds the control, so focus is inside it, not on it. */
const FORCED = { hover: ['hover'], press: ['hover', 'active'], focus: ['focus', 'focus-visible'] };
export const STATES = Object.keys(FORCED);
export const forced = (state, within) => (within && state === 'focus' ? ['focus-within'] : (FORCED[state] ?? []));
/* The elements to force, each once: [selector, within]. */
export const forcedOn = (parts) => [...new Map(Object.values(parts).filter((p) => p.states).map((p) => [p.on ?? p.sel, !!p.within]))];
