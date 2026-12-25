// Draws site/pictures/share.png, the card a link to the site shows where it is shared: `node site/share.mjs`, after site/build.py.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const data = (path, type) => `data:${type};base64,${readFileSync(root + path).toString('base64')}`;
const mark = readFileSync(root + 'site/brand/raktui-white.svg', 'utf8').replace('<svg ', '<svg height="64" ');
execFileSync('python3', [`${root}tools/cuts.py`, 'barlowsc_600_-_0_0_-', 'barlow_500_-_0_0_-']);
const face = (name, weight) => `@font-face{font-family:Barlow${weight};src:url(${data(`assets/fonts/${name}.ttf`, 'font/ttf')})}`;
const window = name => `<img src="${data(`site/out/pictures/window/${name}.webp`, 'image/webp')}">`;
const page = `<style>${face('barlowsc_600_-_0_0_-', 700)}${face('barlow_500_-_0_0_-', 500)}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#dc1f3a;color:#fff;position:relative}
header{position:absolute;left:64px;top:56px;width:430px}h1{font:64px/1.02 Barlow700;margin:52px 0 22px}p{font:27px/1.35 Barlow500}
b{position:absolute;left:64px;bottom:52px;font:30px Barlow500}
img{position:absolute;width:880px;border-radius:12px;box-shadow:0 24px 60px #3d020eb0}
img:nth-of-type(1){left:620px;top:-90px}img:nth-of-type(2){left:556px;top:236px}
</style><header>${mark}<h1>Native apps, written in Blood</h1><p>One set of components, dressed in any look. In a window or in your browser.</p></header>
${window('graphite-blood-dark')}${window('lumen-blood-light')}<b>raktui.dev</b>`;
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await tab.setContent(page);
await tab.evaluate(() => document.fonts.ready);
await tab.screenshot({ path: root + 'site/pictures/share.png' });
await browser.close();
