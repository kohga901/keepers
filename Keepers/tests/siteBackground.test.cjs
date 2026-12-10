/* global __dirname */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../../site/public/background.js'), 'utf8');

function background({ left = 400, copies = 1, reduced = true, storage = new Map(), now = 1000, fonts = true } = {}) {
  const canvases = [];
  const events = new Map();
  const callbacks = new Map();
  const fontCallbacks = [];
  let nextFrame = 0;
  const element = () => ({ style: {}, dataset: {}, append() {}, setAttribute() {}, addEventListener() {} });
  const textNodes = Array.from({ length: copies }, () => ({
    textContent: 'Sample guide text',
    parentElement: { closest: selector => selector.startsWith('[aria-hidden') ? null : element() },
    rect: { left, top: 0, width: 200, height: 300 },
  }));
  function canvas() {
    let center = null;
    let scale = 1;
    const context = {
      strokes: [], images: [], rectangles: [], fills: [],
      globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none',
      clearRect() { this.strokes.length = this.images.length = this.rectangles.length = this.fills.length = 0; },
      save() {}, restore() { scale = 1; },
      translate(x, y) { center ??= { x, y }; }, rotate() {},
      scale(value) { scale *= value; }, setTransform() {},
      stroke() { this.strokes.push({ opacity: this.globalAlpha, weight: this.lineWidth * scale, ...center }); center = null; },
      beginPath() {},
      roundRect(x, y, width, height, radius) { this.rectangles.push({ x, y, width, height, radius }); },
      fill() { this.fills.push({ filter: this.filter }); },
      drawImage(image) { this.images.push({ image, operation: this.globalCompositeOperation, filter: this.filter, opacity: this.globalAlpha }); },
    };
    const result = { ...element(), context, getContext: () => context };
    canvases.push(result);
    return result;
  }
  const button = element();
  button.addEventListener = (name, callback) => events.set(`button:${name}`, callback);
  vm.runInNewContext(source, {
    document: {
      createElement: tag => tag === 'canvas' ? canvas() : tag === 'button' ? button : element(),
      body: { ...element(), prepend() {} }, documentElement: { clientWidth: 1440 },
      querySelector: element,
      createTreeWalker() {
        let index = 0;
        return { nextNode: () => textNodes[index++] ?? null };
      },
      createRange() {
        let selected;
        return { selectNodeContents(node) { selected = node; }, getClientRects: () => [selected.rect] };
      },
      fonts: fonts ? { ready: { then: callback => fontCallbacks.push(callback) } } : undefined,
      addEventListener: (name, callback) => events.set(`document:${name}`, callback),
    },
    window: { innerHeight: 1000, scrollY: 0, devicePixelRatio: 1,
      sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
      addEventListener: (name, callback) => events.set(name, callback),
      matchMedia: () => ({ matches: reduced, addEventListener() {} }) },
    Date: { now: () => now },
    NodeFilter: { SHOW_TEXT: 4 }, Path2D: class {}, ResizeObserver: class { observe() {} },
    requestAnimationFrame(callback) { callbacks.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { callbacks.delete(id); },
  });
  return { strokes: canvases[1].context.strokes, canvases, textNodes, events, callbacks, fontCallbacks,
    advance(time) {
      const [id, callback] = callbacks.entries().next().value;
      callbacks.delete(id);
      callback(time);
    },
  };
}

test('background keeps consistent outlines and softens only their backdrop behind text', () => {
  const animation = background({ left: 0, copies: 3 });
  const [output, outlines, softened, mask] = animation.canvases;
  assert.ok(animation.strokes.length > 0);
  for (const stroke of animation.strokes) {
    assert.equal(stroke.opacity, .32, 'Text must not fade the entire icon');
    assert.ok(Math.abs(stroke.weight - 1.3) < .001, 'Icon size must not change the visible stroke weight');
  }
  assert.equal(mask.context.rectangles.length, 3);
  assert.equal(mask.context.fills.length, 1, 'Overlapping text areas should share a single feathered mask');
  assert.equal(mask.context.fills[0].filter, 'blur(8px)');
  const blur = softened.context.images.find(draw => draw.image === outlines);
  assert.equal(blur.filter, 'blur(6px)');
  assert.ok(blur.opacity > 0 && blur.opacity < 1, 'The blurred backdrop should stay faint');
  assert.ok(softened.context.images.some(draw => draw.image === mask && draw.operation === 'destination-in'), 'Blur must be limited to the text mask');
  assert.ok(output.context.images.some(draw => draw.image === mask && draw.operation === 'destination-out'), 'Sharp outlines must be removed behind text');
  assert.equal(output.context.images.at(-1).image, softened, 'The softened backdrop should replace the masked part');
});

test('text protection updates when fonts load, the page scrolls, or content expands', () => {
  const animation = background();
  const mask = animation.canvases[3].context;
  const updates = [animation.fontCallbacks[0], animation.events.get('scroll'), animation.events.get('document:toggle')];
  for (const [index, update] of updates.entries()) {
    const left = 50 + index * 100;
    animation.textNodes[0].rect.left = left;
    update();
    assert.equal(mask.rectangles[0].x, left - 8, 'The mask must follow the current text bounds');
  }
});

test('background phase and pause state survive navigation, including history restoration', () => {
  const storage = new Map();
  const first = background({ storage, reduced: false });
  first.advance(100);
  first.advance(15100);
  const position = first.strokes[0].x;
  first.events.get('pagehide')();
  assert.equal(first.callbacks.size, 0);
  const next = background({ storage, reduced: false });
  assert.equal(next.strokes[0].x, position);
  assert.notEqual(background().strokes[0].x, position, 'Navigation must not reset to the starting pose');
  const afterLoading = background({ storage, reduced: false, now: 2000 });
  const expected = .04 * 1440 + Math.sin(16000 / 7600) * 30;
  assert.ok(Math.abs(afterLoading.strokes[0].x - expected) < .001, 'Phase must account for time spent loading the next page');
  next.events.get('button:click')();
  const paused = background({ storage, reduced: false, now: 10000 });
  assert.equal(paused.callbacks.size, 0);
  assert.equal(paused.strokes[0].x, position);
  first.events.get('pageshow')({ persisted: true });
  assert.equal(first.callbacks.size, 0, 'Back navigation must restore the latest pause choice');
  assert.equal(first.strokes[0].x, position);
});

test('background draws on every refresh and tolerates unavailable storage', () => {
  const animation = background({ reduced: false });
  animation.advance(100);
  const start = animation.strokes[0].x;
  animation.advance(116);
  assert.notEqual(animation.strokes[0].x, start, 'A 60 Hz frame must not be skipped');
  assert.doesNotThrow(() => background({ storage: { get() { throw new Error('Storage blocked'); } } }));
  assert.ok(background({ fonts: false }).strokes.length > 0, 'The background must render without the Font Loading API');
});
