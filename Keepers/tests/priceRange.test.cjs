const test = require('node:test');
const assert = require('node:assert/strict');
const { createLoader, plain } = require('./helpers/load.cjs');

const price = () => createLoader()('utils/priceRange.ts');
const tagFilter = () => createLoader()('utils/tagFilter.ts');

test('only plain USD prices are read, so unreadable ones are outside every range', () => {
  const { parseItemPrice, matchesPrice } = price();
  const cases = [['$14.99', 14.99], ['40', 40], [' $40 ', 40], ['$1,250.00', 1250], ['USD 40', 40],
    ['', null], [null, null], [undefined, null], ['$20 - $30', null], ['€40', null], ['free', null]];
  for (const [stored, expected] of cases) assert.equal(parseItemPrice(stored), expected, String(stored));
  assert.equal(matchesPrice('', { min: 0, max: null }), false);
  assert.equal(matchesPrice('', null), true);
});

test('a range keeps prices between its ends, inclusive, and an open top means "and up"', () => {
  const { matchesPrice } = price();
  const prices = ['$9.99', '$30', '$30.01', '$75', '$1,250'];
  assert.deepEqual(prices.filter((p) => matchesPrice(p, { min: 0, max: 30 })), ['$9.99', '$30']);
  assert.deepEqual(prices.filter((p) => matchesPrice(p, { min: 30, max: 75 })), ['$30', '$30.01', '$75']);
  assert.deepEqual(prices.filter((p) => matchesPrice(p, { min: 75, max: null })), ['$75', '$1,250']);
});

test('slider stops turn into ranges and back, and both ends at once mean any price', () => {
  const { rangeFromStops, stopsFromRange, LAST_STOP, PRICE_STOPS } = price();
  assert.equal(rangeFromStops(0, LAST_STOP), null);
  assert.deepEqual(plain(rangeFromStops(0, 3)), { min: 0, max: 30 });
  assert.deepEqual(plain(rangeFromStops(4, LAST_STOP)), { min: 40, max: null });
  for (let low = 0; low < LAST_STOP; low++) {
    for (let high = low + 1; high <= LAST_STOP; high++) {
      assert.deepEqual(plain(stopsFromRange(rangeFromStops(low, high))), [low, high]);
    }
  }
  // A price between stops snaps to the closest one, and the knobs never land on the same stop.
  assert.deepEqual(plain(stopsFromRange({ min: 42, max: 140 })), [PRICE_STOPS.indexOf(40), PRICE_STOPS.indexOf(150)]);
  assert.deepEqual(plain(stopsFromRange({ min: 300, max: 300 })), [LAST_STOP - 1, LAST_STOP]);
  assert.deepEqual(plain(stopsFromRange(null)), [0, LAST_STOP]);
});

test('ranges read naturally in the slider summary', () => {
  const { formatPriceRange, formatStop, LAST_STOP } = price();
  assert.equal(formatPriceRange(null), 'Any price');
  assert.equal(formatPriceRange({ min: 0, max: 75 }), 'Up to $75');
  assert.equal(formatPriceRange({ min: 150, max: null }), '$150+');
  assert.equal(formatPriceRange({ min: 40, max: 150 }), '$40 – $150');
  assert.equal(formatStop(0), '$0');
  assert.equal(formatStop(LAST_STOP), '$300+');
});

test('every quick pick sits exactly on slider stops', () => {
  const { PRICE_PRESETS, rangeFromStops, stopsFromRange } = price();
  for (const { label, range } of PRICE_PRESETS) {
    assert.deepEqual(plain(rangeFromStops(...stopsFromRange(range))), plain(range), label);
  }
});

test('only a valid saved range is read back', () => {
  const { parsePriceRange, serializePriceRange } = price();
  assert.deepEqual(plain(parsePriceRange(serializePriceRange({ min: 30, max: 75 }))), { min: 30, max: 75 });
  assert.deepEqual(plain(parsePriceRange(serializePriceRange({ min: 150, max: null }))), { min: 150, max: null });
  assert.equal(serializePriceRange(null), null);
  for (const junk of [null, undefined, '', 'cheap', '{}', '{"min":-1,"max":5}', '{"min":50,"max":20}',
    '{"min":0,"max":null}', '{"min":"5","max":10}']) {
    assert.equal(parsePriceRange(junk), null, String(junk));
  }
});

test('a price range changes the filter, counts once on the badge, and missing means any price', () => {
  const { sameFilter, activeFilterCount } = tagFilter();
  const base = { tags: ['a'], gender: 'men' };
  assert.ok(sameFilter({ ...base, price: { min: 0, max: 30 } }, { ...base, price: { min: 0, max: 30 } }));
  assert.ok(!sameFilter({ ...base, price: { min: 0, max: 30 } }, { ...base, price: { min: 0, max: 40 } }));
  assert.ok(!sameFilter({ ...base, price: { min: 0, max: 30 } }, base));
  assert.ok(sameFilter({ ...base, price: null }, base));
  assert.equal(activeFilterCount({ ...base, price: { min: 30, max: null } }), 3);
  assert.equal(activeFilterCount({ ...base, price: null }), 2);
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

test('the price range is sent to the server only when one is chosen, without a max for "and up"', async () => {
  const bounded = api();
  await bounded.api.getRecommendationsFromServer(5, [], null, { min: 30, max: 75 });
  assert.deepEqual(bounded.calls[0], { user_id: 'alice', n: 5, categories: [], min_price: 30, max_price: 75 });
  const open = api();
  await open.api.getRecommendationsFromServer(5, [], 'men', { min: 150, max: null });
  assert.deepEqual(open.calls[0], { user_id: 'alice', n: 5, categories: [], gender: 'men', min_price: 150 });
  const none = api();
  await none.api.getRecommendationsFromServer(5, [], null, null);
  assert.deepEqual(none.calls[0], { user_id: 'alice', n: 5, categories: [] });
});

test('when the server fails, the catalog fallback still applies the price range with gender', async () => {
  const catalog = [{ item_id: 1, item_price: '$20', item_gender: 'men' }, { item_id: 2, item_price: '$60', item_gender: 'women' },
    { item_id: 3, item_price: '$25', item_gender: 'women' }, { item_id: 4, item_price: '', item_gender: null }];
  const failing = { ok: false, status: 503 };
  const cheap = await api({ response: failing, catalog }).api.getRecommendationsFromServer(10, [], null, { min: 0, max: 30 });
  assert.deepEqual(plain(cheap).map((i) => i.item_id), [1, 3]);
  const cheapWomen = await api({ response: failing, catalog }).api.getRecommendationsFromServer(10, [], 'women', { min: 0, max: 30 });
  assert.deepEqual(plain(cheapWomen).map((i) => i.item_id), [3]);
});

test('the price range is saved on the device, and any price removes it', async () => {
  const saved = new Map(), log = [];
  const storage = {
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => { log.push(['set', key, value]); saved.set(key, value); },
    removeItem: async (key) => { log.push(['remove', key]); saved.delete(key); },
  };
  const { loadPriceRange, savePriceRange } = createLoader({
    '@react-native-async-storage/async-storage': { default: storage, __esModule: true },
  })('services/pricePreference.ts');
  assert.equal(await loadPriceRange(), null);
  await savePriceRange({ min: 30, max: 75 });
  assert.deepEqual(plain(await loadPriceRange()), { min: 30, max: 75 });
  await savePriceRange(null);
  assert.equal(await loadPriceRange(), null);
  assert.deepEqual(log, [['set', 'settings:priceRange', '{"min":30,"max":75}'], ['remove', 'settings:priceRange']]);
});
