// Opens the site as a visitor does and presses its buttons: `node tools/live.mjs [address] [folder for pictures] [chromium, firefox or webkit]`.
// It fails where a page has an error, an app does not draw, or an app does not answer a click. Needs Playwright with that browser.
// WebKit is what Safari is made of.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
const browsers = createRequire((process.env.NODE_PATH ?? process.cwd() + '/node_modules') + '/')('playwright');
const [site = 'https://raktui.dev', folder = '.artifacts/live', kind = 'chromium'] = process.argv.slice(2);
mkdirSync(folder, { recursive: true });
const { get } = await import(site.startsWith('https:') ? 'node:https' : 'node:http');
// Firefox keeps WebGL to graphics cards it knows, and a test machine has none.
const browser = await browsers[kind].launch(kind === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true } } : {}), faults = [];
console.log(`${kind} ${browser.version()}`);
const graphics = await browser.newPage();
console.log('WebGL 2:', await graphics.evaluate(() => {
  const canvas = document.createElement('canvas');
  let why = '';
  canvas.addEventListener('webglcontextcreationerror', e => { why = e.statusMessage; });
  const gl = canvas.getContext('webgl2');
  return gl ? gl.getParameter(gl.RENDERER) : `none, ${why}`;
}));
await graphics.close();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const scale = await context.newPage();
// How many colours a picture has, and which share of its dots differ from another's.
const look = (one, two = one) => scale.evaluate(async pictures => {
  const [a, b] = await Promise.all(pictures.map(async p => {
    const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + p)).blob());
    const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
    c.drawImage(image, 0, 0);
    return new Uint32Array(c.getImageData(0, 0, image.width, image.height).data.buffer);
  }));
  let moved = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) moved++;
  return { colours: new Set(a).size, moved: moved / a.length };
}, [one, two].map(p => p.toString('base64')));
const until = async (seconds, done) => {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await new Promise(r => setTimeout(r, 500))) if (await done()) return true;
  return false;
};
let panel;
const visit = async (button, name, click, least = 500) => {
  const page = await context.newPage(), began = Date.now();
  page.on('pageerror', e => faults.push(`${name}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') console.log(`${name} says: ${m.text().slice(0, 300)}`); });
  page.on('response', r => { if (r.status() >= 400) faults.push(`${name}: ${r.status()} ${r.url()}`); });
  await page.goto(site);
  await page.getByRole('link', { name: button }).first().click();
  await page.waitForURL(u => u.pathname !== '/'); // the host may leave out .html
  const shot = () => page.screenshot();
  let first;
  const drawn = await until(60, async () => (await look(first = await shot())).colours > least);
  const took = ((Date.now() - began) / 1000).toFixed(1);
  if (!drawn) faults.push(`${name}: nothing is drawn after a minute. The page says: ${(await page.innerText('body')).slice(0, 300)}`);
  await page.waitForTimeout(1500);
  first = await page.screenshot({ path: `${folder}/${name}-1.png` });
  await page.mouse.click(...click);
  const answered = await until(10, async () => (await look(first, await shot())).moved > 0.02);
  if (!answered) faults.push(`${name}: a click changes nothing`);
  await page.screenshot({ path: `${folder}/${name}-2.png` });
  console.log(`${name}: ${drawn ? 'drawn' : 'blank'} after ${took} s, ${answered ? 'answers' : 'does not answer'} a click, ${page.url()}`);
  if (name === 'bloodpanel') panel = page.url().split('#')[0];
};
for (const file of ['app/centre.wasm', 'app/showcase.wasm', 'app/ask.wasm']) {
  // The bytes as they come: fetch() would unpack them.
  const [status, kind, packed, size] = await new Promise((done, failed) => get(`${site}/${file}`, { headers: { 'accept-encoding': 'br, gzip' } }, r => {
    let n = 0;
    r.on('data', d => { n += d.length; }).on('error', failed).on('end', () => done([r.statusCode, r.headers['content-type'], r.headers['content-encoding'], n]));
  }).on('error', failed));
  console.log(`${file}: ${status} ${kind} ${packed ?? 'not compressed'}, ${(size / 1e6).toFixed(2)} MB`);
}
// What a link to the site shows where it is posted, and the looks to choose from.
const front = await context.newPage();
await front.goto(site);
const card = await front.getAttribute('meta[property="og:image"]', 'content'), picture = await fetch(card);
console.log(`card: ${card} ${picture.status} ${picture.headers.get('content-type')}`);
if (!picture.ok) faults.push('the picture of the card is not there');
// The sample of a look of one's own is a film: it has to arrive, and to move once it is on the screen.
const fire = front.locator('#fire');
await fire.scrollIntoViewIfNeeded();
const runs = await front.waitForFunction(() => document.getElementById('fire').currentTime > 0.3, null, { timeout: 20000 }).catch(() => null);
if (!runs) faults.push(`the film of Brimstone stands still: ${await fire.evaluate(f => f.error?.message || `state ${f.readyState}, ${f.currentSrc}`)}`);
else console.log(`the film of Brimstone runs: ${await fire.evaluate(f => `${f.videoWidth}x${f.videoHeight}, ${f.duration.toFixed(1)} s`)}`);
// The film with music waits for a press. Muted, since a browser plays nothing aloud that nobody pressed.
const film = front.locator('#film video');
await film.evaluate(f => { f.muted = true; f.play().catch(() => {}); });
const plays = await front.waitForFunction(() => document.querySelector('#film video').currentTime > 0.3, null, { timeout: 20000 }).catch(() => null);
// The browsers of a test machine cannot all read this kind of film, so elsewhere it is enough that it is there.
const address = await film.evaluate(f => f.querySelector('source').src);
const reel = await fetch(address, { method: 'HEAD' });
if (!reel.ok || !reel.headers.get('content-type')?.startsWith('video/')) faults.push(`the film is not there: ${reel.status} ${reel.headers.get('content-type')}`);
// And it is to be this film, not one that was kept from before.
const size = Number(reel.headers.get('content-length')) || (await (await fetch(address)).arrayBuffer()).byteLength, meant = statSync('site/pictures/film.mp4').size;
if (size !== meant) faults.push(`another film is there: ${size} bytes and not ${meant}, ${address}`);
if (!plays) (kind === 'chromium' ? faults : { push: console.log }).push(`the film does not play: ${await film.evaluate(f => f.error?.message || `state ${f.readyState}, ${f.currentSrc}`)}`);
else console.log(`the film plays: ${await film.evaluate(f => { f.pause(); return `${f.videoWidth}x${f.videoHeight}, ${f.duration.toFixed(1)} s`; })}`);

const looks = front.locator('#looks button');
await looks.first().waitFor();
console.log(`looks: ${(await looks.allTextContents()).join(', ')}`);
for (const name of ['Vein', 'Ichor', 'Brimstone']) {
  await looks.filter({ hasText: name }).click();
  await front.waitForTimeout(6000);
  await front.screenshot({ path: `${folder}/${name.toLowerCase()}.png` });
}
await visit('Open the sample app', 'sample-app', [75, 208]);
await visit('Open Bloodpanel', 'bloodpanel', [65, 159]);
await visit('Ask it something', 'assistant', [340, 385]);
await visit('Talk to it yourself', 'clinic', [340, 385], 100);
// The whiteboard: a line drawn by hand, and the board kept as a file.
{
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true })).newPage();
  page.on('pageerror', e => faults.push(`whiteboard: ${e.message}`));
  await page.goto(`${panel}#drawing/whiteboard?look=blood&view=full`);
  const shot = () => page.screenshot();
  let before;
  if (!await until(60, async () => (await look(before = await shot())).colours > 100)) faults.push('whiteboard: nothing is drawn after a minute');
  await page.waitForTimeout(2000);
  before = await shot();
  await page.mouse.click(640, 660);
  await page.keyboard.press('p');
  await page.mouse.move(160, 600);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(160 + i * 12, 600 + 30 * Math.sin(i / 3));
  await page.mouse.up();
  const drew = await until(10, async () => (await look(before, await shot())).moved > 0.0005);
  if (!drew) faults.push('whiteboard: the pen draws nothing');
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }).catch(() => null), page.mouse.click(1241, 85)]);
  const kept = file ? readFileSync(await file.path(), 'utf8') : '';
  if (!kept.includes('<svg') || !kept.includes('@font-face')) faults.push(`whiteboard: ${file ? 'what is kept is not the board' : 'nothing is kept'}`);
  // And as a picture: all of the board, two dots to a point.
  const [snap] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }).catch(() => null), page.mouse.click(1205, 85)]);
  const dots = snap ? readFileSync(await snap.path()) : Buffer.alloc(0), sharp = dots.toString('latin1', 1, 4) === 'PNG';
  if (!sharp || dots.readUInt32BE(16) < 1500 || (await look(dots)).colours < 100) faults.push(`whiteboard: ${snap ? 'the picture is not the board' : 'no picture is kept'}`);
  else console.log(`whiteboard: kept as ${snap.suggestedFilename()}, ${dots.readUInt32BE(16)} by ${dots.readUInt32BE(20)}`);
  await page.screenshot({ path: `${folder}/whiteboard.png` });
  console.log(`whiteboard: ${drew ? 'takes a line' : 'takes no line'}, ${file ? `kept as ${file.suggestedFilename()}, ${(kept.length / 1024).toFixed(0)} KB` : 'not kept'}`);
  await page.close();
}
// The pages beside the front one: whole, and with every picture there.
for (const [path, name, least] of [['looks', 'looks', 23], ['components', 'components', 190], ['components/tables/data-table', 'component', 1]]) {
  const page = await context.newPage();
  const answer = await page.goto(new URL(path, site).href);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
  // A picture is fetched as it comes near, so one still on its way is gone back to and given its time.
  await until(60, () => page.evaluate(() => { const next = [...document.images].find(i => i.offsetParent && !i.complete); next?.scrollIntoView({ block: 'center' }); return !next; }));
  await page.evaluate(() => scrollTo(0, 0));
  const seen = await page.evaluate(() => {
    const all = [...document.images].filter(i => i.offsetParent), name = i => i.currentSrc || i.src;
    return { all: all.length, broken: all.filter(i => i.complete && !i.naturalWidth).map(name), late: all.filter(i => !i.complete).map(name) };
  });
  console.log(`${path}: ${answer.status()}, ${seen.all} pictures in view, ${seen.broken.length} missing, ${seen.late.length} still not there after a minute`);
  if (!answer.ok() || seen.all < least) faults.push(`${path} is not whole`);
  for (const one of seen.broken) faults.push(`${path}: no picture ${one}`);
  for (const one of seen.late) faults.push(`${path}: a picture does not come, ${one}`);
  await page.screenshot({ path: `${folder}/${name}.png` });
  await page.close();
}
await browser.close();
for (const fault of faults) console.log('FAULT', fault);
process.exit(faults.length ? 1 : 0);
