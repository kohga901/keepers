/* global __dirname */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../../site/public/background.js'), 'utf8');

function background({ left = 400, copies = 1, reduced = true, storage = new Map(), now = 1000 } = {}) {
  const strokes = [];
  const events = new Map();
  const callbacks = new Map();
  let nextFrame = 0;
  let center = null;
  const context = {
    clearRect() { strokes.length = 0; }, save() {}, restore() {},
    translate(x, y) { center ??= { x, y }; }, rotate() {}, scale() {}, setTransform() {},
    stroke() { strokes.push({ opacity: this.globalAlpha, ...center }); center = null; },
    set globalCompositeOperation(value) { assert.notEqual(value, 'destination-out', 'Outlines must remain whole'); },
  };
  const element = () => ({ style: {}, dataset: {}, append() {}, setAttribute() {}, addEventListener() {} });
  const canvas = { ...element(), getContext: () => context };
  const button = element();
  button.addEventListener = (name, callback) => events.set(`button:${name}`, callback);
  vm.runInNewContext(source, {
    document: {
      createElement: tag => tag === 'canvas' ? canvas : tag === 'button' ? button : element(),
      body: { ...element(), prepend() {} }, documentElement: { clientWidth: 1440 },
      querySelector: element,
      querySelectorAll: () => Array.from({ length: copies }, () => ({ getBoundingClientRect: () => ({ left, top: 0, width: 200, height: 300 }) })),
      addEventListener() {},
    },
    window: { innerHeight: 1000, scrollY: 0, devicePixelRatio: 1,
      sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
      addEventListener: (name, callback) => events.set(name, callback),
      matchMedia: () => ({ matches: reduced, addEventListener() {} }) },
    Date: { now: () => now },
    Path2D: class {}, ResizeObserver: class { observe() {} },
    requestAnimationFrame(callback) { callbacks.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { callbacks.delete(id); },
  });
  return { strokes, events, callbacks,
    advance(time) {
      const [id, callback] = callbacks.entries().next().value;
      callbacks.delete(id);
      callback(time);
    },
  };
}

test('background outlines fade smoothly as whole shapes and remain visible near overlapping text', () => {
  const firstOutlineOpacity = (left, copies = 1) => background({ left, copies }).strokes[0].opacity;
  const near = firstOutlineOpacity(0);
  const transition = firstOutlineOpacity(125);
  const far = firstOutlineOpacity(400);
  assert.ok(near >= .175 && near < transition && transition < far);
  assert.equal(far, .32);
  assert.equal(firstOutlineOpacity(0, 3), near, 'Overlapping text areas must not multiply the fade');
  assert.ok(Math.abs(firstOutlineOpacity(125.25) - transition) < .005, 'Small movements must not cause abrupt opacity changes');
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
});
