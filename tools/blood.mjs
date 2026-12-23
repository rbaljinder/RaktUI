/* Our own palette, Blood: mistri's crimson turned to the red of blood-lang.org, #dc1f3a. Every colour keeps its
   lightness, so what was readable in crimson still is; the two shades for text have colours of their own. The extractor adds the column; run by itself, this file adds it
   to tables written before the palette, or writes it again. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { RAKT, PALETTES } from './lib.mjs';

const FROM = 'cf2a1e', TO = 'dc1f3a';

/** Crimson's shades for text, by day and by night. At the same lightness they turn wine and salmon, so Blood has its
    own: the nearest to its red that still reads (4.5 to 1) on the palette's tint. */
const TEXT = { b42318: 'd41b36', ff8f85: 'ff5c6c' };

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const curved = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Lightness, chroma and hue, in OKLCH. */
function lch(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(x, y), Math.atan2(y, x)];
}

/** The colour as hex, its chroma lowered to what a screen can show. */
function hex(L, C, h) {
  for (let c = C; ; c -= 0.002) {
    const x = Math.max(c, 0) * Math.cos(h), y = Math.max(c, 0) * Math.sin(h);
    const l = (L + 0.3963377774 * x + 0.2158037573 * y) ** 3, m = (L - 0.1055613458 * x - 0.0638541728 * y) ** 3, s = (L - 0.0894841775 * x - 1.291485548 * y) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c <= 0 || rgb.every((v) => v > -0.0005 && v < 1.0005))
      return rgb.map((v) => Math.round(255 * curved(Math.min(1, Math.max(0, v)))).toString(16).padStart(2, '0')).join('');
  }
}

const [, c0, h0] = lch(FROM), [, c1, h1] = lch(TO);

/** A crimson colour in Blood. A colour that is not a red, such as a chart's second series, stays. */
export function blood(crimson) {
  if (TEXT[crimson]) return TEXT[crimson];
  if (crimson === '-' || crimson === FROM) return crimson === FROM ? TO : crimson;
  const [L, C, h] = lch(crimson);
  return C < 0.006 || h < 0.2 || h > 0.8 ? crimson : hex(L, C * (c1 / c0), h + h1 - h0);
}

/** A `c` line's colours, one to a palette, with Blood's last. Colours every palette shares stay one. */
export const withBlood = (line) => {
  const all = line.split(' ').slice(0, PALETTES.length);
  return all.length === 1 ? line : [...all, blood(all[0])].join(' ');
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const themes = `${RAKT}/assets/themes`;
  for (const look of readdirSync(themes))
    for (const file of readdirSync(`${themes}/${look}`)) {
      const path = `${themes}/${look}/${file}`, was = readFileSync(path, 'utf8');
      const now = was.replace(/^c (.*)$/gm, (_, line) => `c ${withBlood(line)}`);
      if (now !== was) writeFileSync(path, now);
    }
}
