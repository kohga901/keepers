const test = require('node:test');
const assert = require('node:assert/strict');
const { createLoader } = require('./helpers/load.cjs');

const load = createLoader({});
const scroll = load('utils/termsScroll.ts');
const terms = load('constants/termsOfService.ts');

test('accept stays locked until the bottom of the terms is in view', () => {
  const metrics = { viewportHeight: 600, contentHeight: 3000 };
  assert.equal(scroll.hasReachedEnd({ ...metrics, offsetY: 0 }), false);
  assert.equal(scroll.hasReachedEnd({ ...metrics, offsetY: 2000 }), false);
  assert.equal(scroll.hasReachedEnd({ ...metrics, offsetY: 2400 - scroll.TERMS_END_THRESHOLD }), true);
  assert.equal(scroll.hasReachedEnd({ ...metrics, offsetY: 2400 }), true);
});

test('nothing counts as read before the scroll view has been measured', () => {
  assert.equal(scroll.hasReachedEnd({ offsetY: 0, viewportHeight: 0, contentHeight: 0 }), false);
  assert.equal(scroll.scrollProgress({ offsetY: 0, viewportHeight: 0, contentHeight: 0 }), 0);
});

test('terms that fit on one screen count as fully read', () => {
  const metrics = { offsetY: 0, viewportHeight: 800, contentHeight: 500 };
  assert.equal(scroll.hasReachedEnd(metrics), true);
  assert.equal(scroll.scrollProgress(metrics), 1);
});

test('progress is clamped between 0 and 1 during overscroll bounce', () => {
  const metrics = { viewportHeight: 500, contentHeight: 1500 };
  assert.equal(scroll.scrollProgress({ ...metrics, offsetY: -40 }), 0);
  assert.equal(scroll.scrollProgress({ ...metrics, offsetY: 500 }), 0.5);
  assert.equal(scroll.scrollProgress({ ...metrics, offsetY: 1100 }), 1);
});

test('terms cover the minimum age, AI providers, and Utah law', () => {
  const text = [terms.TERMS_INTRO, ...terms.TERMS_SECTIONS.flatMap((s) => [s.title, ...(s.paragraphs ?? []), ...(s.bullets ?? [])])].join(' ');
  assert.match(text, /at least 13 years old/);
  assert.match(text, /OpenAI and Google/);
  assert.match(text, /State of Utah/);
  assert.match(terms.TERMS_VERSION, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Set(terms.TERMS_SECTIONS.map((s) => s.title)).size, terms.TERMS_SECTIONS.length);
});
