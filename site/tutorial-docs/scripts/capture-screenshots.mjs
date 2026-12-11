import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Run against the local capture preview and a headless Chrome debugging port.
const origin = process.env.CAPTURE_ORIGIN ?? 'http://127.0.0.1:8081';
const debug = process.env.CHROME_DEBUG_URL ?? 'http://127.0.0.1:9222';
const output = fileURLToPath(new URL('../../public/images/tutorial/', import.meta.url));
const target = await (await fetch(`${debug}/json/new?about:blank`, { method: 'PUT' })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let sequence = 0;
const pending = new Map();
const errors = [];
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const promise = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) promise.reject(new Error(message.error.message));
    else promise.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function waitFor(expression) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(expression)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Preview did not become ready: ${expression}`);
}
async function open(screen, text) {
  const url = `${origin}/?screen=${screen}&capture=${Date.now()}`;
  await send('Page.navigate', { url });
  await waitFor(`location.href === ${JSON.stringify(url)} && document.body.innerText.includes(${JSON.stringify(text)})`);
  await evaluate('document.fonts.ready.then(() => true)');
  await waitFor('[...document.images].every(image => image.complete && image.naturalWidth > 0)');
}
async function click(selector) {
  assert.ok(await evaluate(`(() => { const element = document.querySelector(${JSON.stringify(selector)}); if (!element) return false; element.click(); return true; })()`), `Missing ${selector}`);
}
async function clickText(text) {
  assert.ok(await evaluate(`(() => { const element = [...document.querySelectorAll('[role="button"], [role="tab"], button')].find(element => element.textContent.trim() === ${JSON.stringify(text)}); if (!element) return false; element.click(); return true; })()`), `Missing control: ${text}`);
}
async function scrollToText(text) {
  await evaluate(`(() => { const element = [...document.querySelectorAll('div')].find(element => element.childElementCount === 0 && element.textContent === ${JSON.stringify(text)}); if (!element) throw Error('Missing scroll target'); element.style.scrollMarginTop = '84px'; element.scrollIntoView({block:'start'}); })()`);
}
async function capture(name, format) {
  await evaluate('document.activeElement?.blur()');
  await new Promise(resolve => setTimeout(resolve, 700));
  assert.equal(errors.length, 0, JSON.stringify(errors));
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  const buffer = await sharp(Buffer.from(data, 'base64')).webp({ quality: 92, effort: 6 }).toBuffer();
  await writeFile(`${output}/${name}-${format}.webp`, buffer);
  console.log(`${name}-${format}.webp · ${Math.round(buffer.length / 1024)} KB`);
}

await mkdir(output, { recursive: true });
await send('Runtime.enable');
await send('Page.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
try {
  for (const [format, width, height] of [['desktop', 1280, 900], ['mobile', 390, 844]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false });
    for (const [name, screen, text] of [
      ['account', 'auth', 'Create account'], ['setup', 'setup', 'Start swiping'],
      ['swiper', 'swiper', 'Olive Canvas Work Jacket'], ['history', 'history', 'Liked'],
      ['graph', 'graph', 'My taste'], ['style-wrap', 'stylewraps', 'Your signature styles'],
      ['settings', 'settings', 'Price alert emails'], ['notifications', 'alerts', 'Price dropped'],
    ]) {
      await open(screen, text);
      if (name === 'graph') await new Promise(resolve => setTimeout(resolve, 1500));
      await capture(name, format);
    }
    await clickText('Watching');
    await waitFor('document.body.innerText.includes("Current price")');
    await capture('watching', format);

    await open('swiper', 'Olive Canvas Work Jacket');
    await click('[aria-label="Filter items"]');
    await waitFor('document.body.innerText.includes("Done")');
    await clickText('casual');
    await capture('filters', format);

    await open('swiper', 'Olive Canvas Work Jacket');
    await click('[aria-label="Find Olive Canvas Work Jacket with AI"]');
    await waitFor('document.body.innerText.includes("Search other markets")');
    await scrollToText('Search other markets');
    await capture('shopping', format);

    await open('history', 'Liked');
    await click('[aria-label="View Olive Canvas Work Jacket details"]');
    await waitFor('document.body.innerText.includes("Target price (USD)")');
    await scrollToText('Price alert');
    await capture('alert-editor', format);

    await open('settings', 'Replay App Tutorial');
    await clickText('Request an item');
    await scrollToText('Request an Item');
    await capture('request', format);
  }
} finally {
  socket.close();
  await fetch(`${debug}/json/close/${target.id}`);
}
