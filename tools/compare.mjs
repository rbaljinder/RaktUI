#!/usr/bin/env node
/* Draws an area with mistri in Chromium and with Blood, both at 2x, and measures every cell.

     node tools/compare.mjs button                                 workshop, light
     node tools/compare.mjs button --look all --mode light,dark    every look in both modes
     node tools/compare.mjs button --cell size-md,pill --show      also writes ours | theirs | difference pictures
     node tools/compare.mjs button --palette ink
     node tools/compare.mjs button --state hover                   every control hovered (or press, focus)
     node tools/compare.mjs choices --state hover --on "button"    and these too, where the area's parts name only some

   Build the gallery first (tools/build.sh). `off` is the share of pixels visibly different from mistri's, and `ink` the
   same as a share of what the cell draws at all. `wrong` leaves out what antialiasing explains, so it is the number to
   bring to nothing; `move` the shift that lines the two up best, in half points, where something is wrong at all. Pictures
   land in .artifacts/compare. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { args, browser, forced, forcedOn, RAKT, LOOKS, open, serve } from './lib.mjs';

const { flags, rest: areas } = args();
const looks = flags.look === 'all' ? LOOKS : (flags.look ?? 'workshop').split(',');
const modes = (flags.mode ?? 'light').split(',');
const palette = flags.palette ?? 'cobalt';
const only = flags.cell?.split(',');
const dir = `${RAKT}/.artifacts/compare`;
mkdirSync(dir, { recursive: true });
if (!existsSync(`${RAKT}/.artifacts/gallery`)) throw new Error('build the gallery first: tools/build.sh');

const server = await serve();
const b = await browser();
const jobs = [], checks = [];
async function pose(page) {
  if (!flags.state) return;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  /* Ours poses every control, the parts name a few: `--on` names the rest. */
  const rest = typeof flags.on === 'string' ? [[flags.on, false]] : [];
  for (const [selector, within] of [...rest, ...forcedOn(await page.evaluate(() => window.rakt.parts))]) {
    const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
    for (const nodeId of nodeIds) await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: forced(flags.state, within) });
  }
}
for (const area of areas) {
  const sheet = await b.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
  await open(sheet, server.origin, area, { look: looks[0], palette });
  const cells = (await sheet.evaluate(() => window.rakt.cells)).filter((c) => !only || only.includes(c.id));
  const flat = cells.filter((c) => !c.solo), solo = cells.filter((c) => c.solo);
  const pages = flat.length ? [[sheet, '-', flat]] : [];
  for (const c of solo) {
    const p = await b.newPage({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 2 });
    await open(p, server.origin, area, { cell: c.id, look: looks[0], palette });
    pages.push([p, c.id, [c]]);
  }
  for (const [page] of pages) await pose(page);
  for (const look of looks) for (const mode of modes) for (const [page, id, drawn] of pages) {
    await page.evaluate(([l, p, m]) => window.rakt.dress(l, p, m), [look, palette, mode]);
    const name = `${area}.${id === '-' ? 'sheet' : id}.${look}-${mode}${flags.state ? `.${flags.state}` : ''}`;
    await page.screenshot({ path: `${dir}/${name}.theirs.png`, fullPage: id === '-' });
    const boxes = id === '-'
      ? await page.evaluate(() => [...document.querySelectorAll('[data-cell]')].map((e) => { const r = e.getBoundingClientRect(); return [e.dataset.cell, r.x + scrollX, r.y + scrollY, r.width, r.height]; }))
      : [[id, 0, 0, drawn[0].w, drawn[0].h]];
    jobs.push(`${area} ${id} ${look} ${palette} ${mode} ${dir}/${name}.ours.png ${flags.state ?? ''}`.trim());
    checks.push({ name, look, mode, area, solo: id !== '-', boxes: boxes.filter(([c]) => !only || only.includes(c)) });
  }
}
await b.close();
await server.close();
writeFileSync(`${dir}/jobs`, jobs.join('\n') + '\n');
execFileSync(`${RAKT}/.artifacts/gallery`, ['--assets', `${RAKT}/assets`, '--jobs', `${dir}/jobs`], { stdio: 'inherit' });
writeFileSync(`${dir}/checks.json`, JSON.stringify({ dir, checks, show: !!flags.show }));
execFileSync('python3', [`${RAKT}/tools/measure.py`, `${dir}/checks.json`], { stdio: 'inherit' });
process.exit(0);
