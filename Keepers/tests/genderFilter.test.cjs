const test = require('node:test');
const assert = require('node:assert/strict');
const { createLoader, plain } = require('./helpers/load.cjs');

const gender = () => createLoader()('utils/genderFilter.ts');
const tagFilter = () => createLoader()('utils/tagFilter.ts');

test('stored genders normalize to one gender, or to both for unisex and unknown items', () => {
  const { normalizeGender } = gender();
  const cases = [['men', 'men'], ['MEN', 'men'], ["Men's", 'men'], ['male', 'men'], [' women ', 'women'],
    ["Women's", 'women'], ['female', 'women'], ['ladies', 'women'], ['unisex', null], ['unknown', null],
    ['', null], [null, null], [undefined, null], ['kids', null]];
  for (const [stored, expected] of cases) assert.equal(normalizeGender(stored), expected, String(stored));
});

test('gender is strict, but unisex and unknown items show under either gender', () => {
  const { matchesGender } = gender();
  const items = ['men', 'women', 'unisex', 'unknown', null, ''];
  assert.deepEqual(items.filter((g) => matchesGender(g, 'men')), ['men', 'unisex', 'unknown', null, '']);
  assert.deepEqual(items.filter((g) => matchesGender(g, 'women')), ['women', 'unisex', 'unknown', null, '']);
  assert.deepEqual(items.filter((g) => matchesGender(g, null)), items);
});

test('only a known gender is read back from storage', () => {
  const { parseGenderFilter, GENDER_OPTIONS } = gender();
  assert.equal(parseGenderFilter('men'), 'men');
  assert.equal(parseGenderFilter('women'), 'women');
  for (const junk of [null, undefined, '', 'unisex', 'MEN', 'male']) assert.equal(parseGenderFilter(junk), null);
  assert.deepEqual(plain(GENDER_OPTIONS.map((o) => o.label)), ['Any', 'Men', 'Women']);
});

test('a filter is the same regardless of tag order, and a gender counts once on the badge', () => {
  const { sameFilter, activeFilterCount, NO_FILTER } = tagFilter();
  assert.ok(sameFilter({ tags: ['a', 'b'], gender: 'men' }, { tags: ['b', 'a'], gender: 'men' }));
  assert.ok(!sameFilter({ tags: ['a'], gender: 'men' }, { tags: ['a'], gender: 'women' }));
  assert.ok(!sameFilter({ tags: ['a'], gender: null }, { tags: [], gender: null }));
  assert.equal(activeFilterCount(NO_FILTER), 0);
  assert.equal(activeFilterCount({ tags: [], gender: 'women' }), 1);
  assert.equal(activeFilterCount({ tags: ['a', 'b'], gender: 'men' }), 3);
});

function api({ response, catalog = [] } = {}) {
  const calls = [];
  const load = createLoader({
    '../utils/supabase': { supabase: { auth: { getUser: async () => ({ data: { user: { id: 'alice' } }, error: null }) } } },
    './dataServices': { getClothing: async () => catalog },
  }, {
    process: { env: { EXPO_PUBLIC_SERVER_URL: 'https://keepers.test' } },
    fetch: async (url, options) => {
      calls.push(JSON.parse(options.body));
      return { ok: true, json: async () => ({ recommendations: [{ item_id: 7 }] }), ...response };
    },
  });
  return { api: load('services/serverApi.ts'), calls };
}

test('the gender filter is sent to the server only when one is chosen', async () => {
  const chosen = api();
  await chosen.api.getRecommendationsFromServer(5, ['black'], 'women');
  assert.deepEqual(chosen.calls[0], { user_id: 'alice', n: 5, categories: ['black'], gender: 'women' });
  const none = api();
  await none.api.getRecommendationsFromServer(5, [], null);
  assert.deepEqual(none.calls[0], { user_id: 'alice', n: 5, categories: [] });
});

test('when the server fails, the catalog fallback still applies the gender filter', async () => {
  const catalog = [{ item_id: 1, item_gender: 'men' }, { item_id: 2, item_gender: 'women' },
    { item_id: 3, item_gender: 'unisex' }, { item_id: 4, item_gender: null }];
  const failing = { ok: false, status: 503 };
  const men = await api({ response: failing, catalog }).api.getRecommendationsFromServer(10, [], 'men');
  assert.deepEqual(plain(men).map((i) => i.item_id), [1, 3, 4]);
  const women = await api({ response: failing, catalog }).api.getRecommendationsFromServer(10, [], 'women');
  assert.deepEqual(plain(women).map((i) => i.item_id), [2, 3, 4]);
  // A tag filter still means nothing rather than unfiltered items.
  assert.deepEqual(plain(await api({ response: failing, catalog }).api.getRecommendationsFromServer(10, ['black'], 'men')), []);
});

function preference(storage) {
  return createLoader({ '@react-native-async-storage/async-storage': { default: storage, __esModule: true } })(
    'services/genderPreference.ts');
}

test('the gender choice is saved on the device, and Any removes it', async () => {
  const saved = new Map(), log = [];
  const storage = {
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => { log.push(['set', key, value]); saved.set(key, value); },
    removeItem: async (key) => { log.push(['remove', key]); saved.delete(key); },
  };
  const { loadGenderFilter, saveGenderFilter } = preference(storage);
  assert.equal(await loadGenderFilter(), null);
  await saveGenderFilter('women');
  assert.equal(await loadGenderFilter(), 'women');
  await saveGenderFilter(null);
  assert.equal(await loadGenderFilter(), null);
  assert.deepEqual(log, [['set', 'settings:genderFilter', 'women'], ['remove', 'settings:genderFilter']]);
});

test('unreadable or unknown saved values fall back to no gender filter', async () => {
  const broken = preference({ getItem: async () => { throw new Error('storage unavailable'); },
    setItem: async () => { throw new Error('storage unavailable'); }, removeItem: async () => {} });
  assert.equal(await broken.loadGenderFilter(), null);
  await broken.saveGenderFilter('men'); // must not throw
  assert.equal(await preference({ getItem: async () => 'unisex' }).loadGenderFilter(), null);
});

// Renders the filter sheet with real component code and a minimal hook runtime.
function sheet({ filter = { tags: [], gender: null }, tags = [{ Tag: 'black', Category: 'color' }] } = {}) {
  const slots = [], changes = [];
  let cursor = 0, tree;
  const hooks = { useState(initial) { const i = cursor++; slots[i] ??= { value: initial,
    set(value) { slots[i].value = typeof value === 'function' ? value(slots[i].value) : value; } };
    return [slots[i].value, slots[i].set]; } };
  const jsx = (type, props) => ({ type, props: props ?? {} });
  const load = createLoader({
    react: { __esModule: true, default: hooks, ...hooks }, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-native': { Modal: 'Modal', Pressable: 'Pressable', ScrollView: 'ScrollView', View: 'View',
      StyleSheet: { create: (styles) => styles } },
    '@expo/vector-icons/Ionicons': 'Icon', '../hooks/useAppTheme': { useAppTheme: () => ({ theme: { primary: '#6D9773' } }) },
    './Text': { Text: 'Text' }, './PriceRangeSlider': { PriceRangeSlider: 'PriceRangeSlider' },
  });
  const { TagFilter } = load('components/TagFilter.tsx');
  const render = () => { cursor = 0; tree = TagFilter({ tags, filter, onChange: (next) => changes.push(next) }); };
  const walk = (node) => !node || typeof node !== 'object' ? [] : Array.isArray(node)
    ? node.flatMap(walk) : [node, ...walk(node.props?.children)];
  const nodes = () => walk(tree);
  const label = (node) => walk(node).filter((n) => n.type === 'Text').flatMap((n) => n.props.children).join('');
  const press = (text) => { nodes().find((n) => n.type === 'Pressable' && label(n) === text).props.onPress(); render(); };
  render();
  return { changes, press,
    // Tag chips on screen (folded groups draw none), and each group header with whether it is open.
    chips: () => nodes().filter((n) => n.type === 'Pressable' && n.props.accessibilityState
      && 'selected' in n.props.accessibilityState).map((n) => label(n)),
    headers: () => nodes().filter((n) => n.type === 'Pressable' && n.props.accessibilityState
      && 'expanded' in n.props.accessibilityState)
      .map((n) => [label(n).replace(/\d+$/, ''), n.props.accessibilityState.expanded]),
    // Section titles in the order they appear in the sheet.
    sections: () => nodes().filter((n) => n.type === 'Text' && n.props.style?.[0]?.textTransform === 'uppercase')
      .map((n) => label(n)),
    open: () => { tree.props.children[0].props.onPress(); render(); },
    radios: () => nodes().filter((n) => n.props.accessibilityRole === 'radio')
      .map((n) => [label(n), n.props.accessibilityState.checked]),
    badge: () => label(tree.props.children[0]) };
}

test('the filter sheet picks one gender at the top and reports it with the tags when closed', () => {
  const ui = sheet({ filter: { tags: ['black'], gender: null } });
  assert.equal(ui.badge(), '1');
  ui.open();
  assert.deepEqual(ui.radios(), [['Any', true], ['Men', false], ['Women', false]]);
  ui.press('Women');
  assert.deepEqual(ui.radios(), [['Any', false], ['Men', false], ['Women', true]]);
  ui.press('Men');
  assert.deepEqual(ui.radios(), [['Any', false], ['Men', true], ['Women', false]]);
  // Nothing is reported until the sheet closes, so one reload covers every change.
  assert.equal(ui.changes.length, 0);
  ui.press('Done');
  assert.deepEqual(plain(ui.changes), [{ tags: ['black'], gender: 'men' }]);
});

test('Clear in the filter sheet resets the gender as well as the tags', () => {
  const ui = sheet({ filter: { tags: ['black'], gender: 'women' } });
  assert.equal(ui.badge(), '2');
  ui.open();
  ui.press('Clear');
  assert.deepEqual(ui.radios(), [['Any', true], ['Men', false], ['Women', false]]);
  ui.press('Done');
  assert.deepEqual(plain(ui.changes), [{ tags: [], gender: null, price: null }]);
});

test('style is pinned to the top of the tag groups and the rest stay in name order', () => {
  const { groupByCategory, pinCategories } = tagFilter();
  const tags = [{ Tag: 'red', Category: 'color' }, { Tag: 'slim', Category: 'fit' },
    { Tag: 'preppy', Category: 'style' }, { Tag: 'boho', Category: 'style' }, { Tag: 'wool', Category: 'material' }];
  const groups = pinCategories(groupByCategory(tags));
  assert.deepEqual(plain(groups.map((g) => g.category)), ['style', 'color', 'fit', 'material']);
  assert.deepEqual(plain(groups[0].tags.map((t) => t.Tag)), ['boho', 'preppy']);
  // Matching ignores case, and a catalog without a style category is left as it was.
  assert.deepEqual(plain(pinCategories(groupByCategory([{ Tag: 'x', Category: 'Style' }, { Tag: 'y', Category: 'color' }]))
    .map((g) => g.category)), ['Style', 'color']);
  assert.deepEqual(plain(pinCategories(groupByCategory(tags.filter((t) => t.Category !== 'style'))).map((g) => g.category)),
    ['color', 'fit', 'material']);
});

test('the filter sheet reads Gender, then Price, then Style, then the other tag groups', () => {
  const ui = sheet({ tags: [{ Tag: 'red', Category: 'color' }, { Tag: 'preppy', Category: 'style' },
    { Tag: 'slim', Category: 'fit' }] });
  ui.open();
  assert.deepEqual(ui.sections(), ['Gender', 'Price', 'style', 'color', 'fit']);
});

test('only Style and groups with a picked tag start open, and a folded group counts its picks', () => {
  const { groupByCategory, pinCategories, initiallyOpenCategories, selectedInGroup } = tagFilter();
  const groups = pinCategories(groupByCategory([{ Tag: 'red', Category: 'color' }, { Tag: 'blue', Category: 'color' },
    { Tag: 'slim', Category: 'fit' }, { Tag: 'boho', Category: 'style' }]));
  assert.deepEqual(plain(initiallyOpenCategories(groups, [])), ['style']);
  assert.deepEqual(plain(initiallyOpenCategories(groups, ['slim'])), ['style', 'fit']);
  assert.equal(selectedInGroup(groups.find((g) => g.category === 'color'), ['red', 'blue', 'slim']), 2);
});

test('tag groups fold and unfold from their header, and folding keeps the picked tags', () => {
  const tagList = [{ Tag: 'red', Category: 'color' }, { Tag: 'boho', Category: 'style' }, { Tag: 'slim', Category: 'fit' }];
  const ui = sheet({ tags: tagList });
  ui.open();
  // Only Style is open, so only its chip is on screen.
  assert.deepEqual(ui.chips(), ['boho']);
  assert.deepEqual(ui.headers(), [['style', true], ['color', false], ['fit', false]]);

  ui.press('color');
  assert.deepEqual(ui.chips(), ['boho', 'red']);
  ui.press('red');
  ui.press('color1'); // the header now reads "color" plus its pick count
  assert.deepEqual(ui.chips(), ['boho']);
  assert.deepEqual(ui.headers(), [['style', true], ['color', false], ['fit', false]]);

  ui.press('Done');
  assert.deepEqual(plain(ui.changes), [{ tags: ['red'], gender: null }]);
});

test('reopening the sheet unfolds the groups that hold picked tags', () => {
  const ui = sheet({ filter: { tags: ['slim'], gender: null },
    tags: [{ Tag: 'red', Category: 'color' }, { Tag: 'boho', Category: 'style' }, { Tag: 'slim', Category: 'fit' }] });
  ui.open();
  assert.deepEqual(ui.headers(), [['style', true], ['color', false], ['fit', true]]);
  assert.deepEqual(ui.chips(), ['boho', 'slim']);
});
