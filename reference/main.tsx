import { createRoot } from 'react-dom/client';
import 'mistri/packages/kit/src/client/style.css';
import 'mistri/packages/kit/src/client/features.css';
import 'mistri/packages/kit/src/client/page.css';
import 'mistri/packages/kit/src/client/visualThemes.css';
import 'mistri/packages/kit/src/client/themeFamilies.css';
import 'mistri/packages/kit/src/client/plexMono.css';
import 'mistri/packages/kit/src/client/customThemes.css';
import 'mistri/packages/kit/src/client/structure.css';
import 'mistri/packages/mistri/src/client/components/sdk/kit.css';
/* What a page loads when it first draws a primitive or a composite view, in the order the cascade needs. Without these a
   `.nx-*` part (a toggle, a toolbar, a stepper, a table) stands as the bare element. */
import 'mistri/packages/mistri/src/client/components/sdk/sheetPrimitives.ts';
import 'mistri/packages/mistri/src/client/components/sdk/surfaces-views.css';
import './chosen.css';
import { lookSheetReady } from 'mistri/packages/kit/src/client/visualTheme.ts';
import { setTheme } from 'mistri/packages/kit/src/client/theme.js';
import { applyAppTheme } from 'mistri/packages/mistri/src/client/appTheme.js';
import { registerIcons } from '@mistriwork/ui/Icon.js';
import { APP_ICON_GLYPHS } from 'mistri/packages/engine/src/shared/iconGlyphs.ts';
import { CHROME_ICON_GLYPHS } from 'mistri/packages/kit/src/client/components/chromeIcons.ts';
import { compileAppTheme } from 'mistri/packages/mistri/src/shared/themeSpec.ts';
import { visualPaletteOptions } from 'mistri/packages/kit/src/client/visualTheme.ts';
import type { Area } from './lib/area.ts';

registerIcons(APP_ICON_GLYPHS as never);
registerIcons(CHROME_ICON_GLYPHS as never);

const modules = import.meta.glob('./areas/*.tsx');
const query = new URLSearchParams(location.search);
const GAP = 24;
const COLUMN = 4000;

/* The themes of the file named by --theme, checked and compiled by mistri, and the font files it exports as `fonts`:
   { Georgia: { 400: './Georgia.ttf', 700: './Georgia-Bold.ttf' } }. */
let own: ReturnType<typeof compileAppTheme>[] = [];
let ownFonts: Record<string, Record<string, string>> = {};
async function ownThemes(file: string) {
  const { fonts = {}, ...rest } = await import(/* @vite-ignore */ `/@fs${file}`);
  const folder = file.slice(0, file.lastIndexOf('/'));
  ownFonts = fonts;
  for (const [family, files] of Object.entries(ownFonts))
    for (const [weight, path] of Object.entries(files)) {
      const face = new FontFace(family, `url("${new URL(path, `${location.origin}/@fs${folder}/`)}")`, { weight });
      document.fonts.add(await face.load());
    }
  for (const theme of Object.values(rest)) if ((theme as { kind?: string })?.kind === 'theme')
    own.push(compileAppTheme(theme, file.slice(folder.length + 1), new Set(own.map((t) => t.id))));
  if (!own.length) throw new Error(`${file} exports no theme.`);
}

/* Dressed by the App's own writer (appTheme.js applyAppTheme), so a specimen wears exactly what an App's page wears:
   the look's sheets and recipes, its palette, fonts, shape, type and part tokens. Density is compact, every look's own,
   which is the scale of 1; the other densities zoom the whole page. */
async function dress(look: string, palette: string | null, mode: 'light' | 'dark') {
  document.documentElement.dataset.theme = mode;
  document.documentElement.dataset.look = look;  // for chosen.css
  setTheme(mode);
  applyAppTheme(true, { id: 'rakt', name: 'Rakt', ui: { theme: { preset: look, ...(palette ? { palette } : {}) }, ...(own.length ? { customThemes: own } : {}) } } as never);
  await lookSheetReady();
  await document.fonts.ready;
  document.body.offsetWidth;
  await document.fonts.ready;
  window.dispatchEvent(new Event('dressed'));
  await new Promise((r) => requestAnimationFrame(r));
}

async function start() {
  localStorage.clear();
  localStorage.setItem('mistri.density', 'compact');
  document.body.classList.add('app-mode');
  if (query.get('theme')) await ownThemes(query.get('theme')!);
  const load = modules[`./areas/${query.get('area')}.tsx`];
  if (!load) throw new Error(`No area ${query.get('area')}`);
  const area = ((await load()) as { default: Area }).default;
  const only = query.get('cell');
  const cells = area.cells.filter((c) => (only ? c.id === only : !c.solo));
  /* Down the page and on to another column, the widest first, so that one wide cell does not make a column of narrow ones
     wide: a picture may be no larger than a graphics card draws, either way. The gallery (gallery/main.blood) lays its page
     out the same way. */
  let x = GAP, y = GAP, wide = 0, deep = 0;
  const at = new Map<string, { left: number; top: number }>();
  for (const c of [...cells].sort((a, b) => b.w - a.w)) {
    if (y > GAP && y + c.h + GAP > COLUMN) { x += wide + GAP; y = GAP; wide = 0; }
    at.set(c.id, only ? { left: 0, top: 0 } : { left: x, top: y });
    y += c.h + GAP;
    wide = Math.max(wide, c.w);
    deep = Math.max(deep, y);
  }
  await dress(query.get('look') ?? 'workshop', query.get('palette'), (query.get('mode') as 'light') ?? 'light');
  const page = only ? { minWidth: cells[0]?.w, height: cells[0]?.h } : { height: deep, minWidth: x + wide + GAP };
  createRoot(document.getElementById('root')!).render(
    <div className="rakt-page" style={{ position: 'relative', background: 'var(--ground)', color: 'var(--ink)', ...page }}>
      {cells.map((c) => (
        <div key={c.id} data-cell={c.id} style={{ position: 'absolute', ...at.get(c.id), width: c.w, height: c.h }}>
          {c.node}
        </div>
      ))}
    </div>,
  );
  /* Counted from when the page stands, not from when it was asked for: on a busy machine the first render takes longer than
     the wait, and what a cell does to itself after it (a hover, a press) would come too late for the picture. */
  while (!document.querySelector('.rakt-page')) await new Promise((r) => setTimeout(r, 20));
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 350)));
  await document.fonts.ready;
  Object.assign(window, {
    rakt: {
      dress,
      /* The looks of --theme with the palettes each has, its own colours first. */
      own: async () => {
        const themes: [string, string[]][] = [];
        for (const { id } of own) {
          await dress(id, null, 'light');
          themes.push([id, visualPaletteOptions().map((p) => p.value)]);
        }
        return { themes, fonts: ownFonts };
      },
      parts: area.parts,
      cells: area.cells.map(({ id, w, h, solo }) => ({ id, w, h, solo: !!solo })),
      ready: true,
    },
  });
}
start().catch((error) => {
  console.error(error);
  Object.assign(window, { rakt: { failed: String(error?.stack ?? error) } });
});
