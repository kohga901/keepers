const test = require('node:test');
const assert = require('node:assert/strict');
const { createLoader, plain } = require('./helpers/load.cjs');

const setup = () => createLoader()('utils/accountSetup.ts');

test('only accounts made through the Terms of Service flow are asked to set up, and only once', () => {
  const { needsAccountSetup } = setup();
  assert.equal(needsAccountSetup({ tos_accepted_version: '2026-11-28' }), true);
  assert.equal(needsAccountSetup({ tos_accepted_version: '2026-11-28', account_setup_completed: true }), false);
  // Accounts from before the Terms of Service screen.
  assert.equal(needsAccountSetup({}), false);
  assert.equal(needsAccountSetup(null), false);
  assert.equal(needsAccountSetup(undefined), false);
});

test('the setup screen offers the style tags, sorted, or the fallback list when none load', () => {
  const { styleOptions, FALLBACK_STYLES } = setup();
  const tags = [
    { Tag: 'retro', Category: 'style' },
    { Tag: 'red', Category: 'color' },
    { Tag: 'boho', Category: 'Style' },
    { Tag: 'retro', Category: 'style' },
  ];
  assert.deepEqual(plain(styleOptions(tags)), ['boho', 'retro']);
  assert.deepEqual(plain(styleOptions([])), plain(FALLBACK_STYLES));
  assert.deepEqual(plain(styleOptions([{ Tag: 'red', Category: 'color' }])), plain(FALLBACK_STYLES));
});

test('style tags are labelled in title case', () => {
  const { styleLabel } = setup();
  assert.equal(styleLabel('streetwear'), 'Streetwear');
  assert.equal(styleLabel('y2k'), 'Y2K');
});

test('a saved tag selection reads back as a list of unique tag names', () => {
  const { parseTagFilter } = createLoader({ '@react-native-async-storage/async-storage': {} })('services/tagPreference.ts');
  assert.deepEqual(plain(parseTagFilter('["boho","retro","boho"]')), ['boho', 'retro']);
  for (const junk of [null, undefined, '', 'not json', '{"a":1}', '"boho"']) assert.deepEqual(plain(parseTagFilter(junk)), []);
  assert.deepEqual(plain(parseTagFilter('["boho", 3, "", null]')), ['boho']);
});
