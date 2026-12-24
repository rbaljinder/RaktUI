#!/usr/bin/env node
/* Asks mistri for the accent and the first chart colour of every palette in every look, by day and by night, and writes
   raktui/core/accents.blood.
   A brand colour is worked out from them (raktui/core/brand.blood). */
import { writeFileSync } from 'node:fs';
import { browser, RAKT, LOOKS, MODES, open, PALETTES, serve } from './lib.mjs';

const server = await serve();
const b = await browser();
const page = await b.newPage();
await open(page, server.origin, 'button');
const tables = ['--accent', '--chart-1'].map((name) => ({ name, rows: [] }));
for (const look of LOOKS)
  for (const mode of MODES)
    for (const { name, rows } of tables) {
      const row = [];
      for (const palette of PALETTES)
        row.push(await page.evaluate(async ([l, p, m, v]) => {
          await window.rakt.dress(l, p, m);
          const c = new OffscreenCanvas(1, 1).getContext('2d');
          c.fillStyle = getComputedStyle(document.body).getPropertyValue(v).trim();
          c.fillRect(0, 0, 1, 1);
          return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('');
        }, [look, palette, mode, name]));
      rows.push(`    [${row.map((c) => `0x${c}`).join(', ')}], // ${look} ${mode}`);
    }
const list = (name, rows) => `const ${name}: [[u32; ${PALETTES.length}]; ${rows.length}] = [\n${rows.join('\n')}\n]\n`;
writeFileSync(`${RAKT}/raktui/core/accents.blood`, `/// The accent of each of mistri's palettes in each look, by day and by night, and the first colour of its charts. Written by
/// tools/accents.mjs; do not edit.
namespace raktui

${list('ACCENTS', tables[0].rows)}
${list('CHARTS', tables[1].rows)}`);
await b.close();
await server.close();
process.exit(0);
