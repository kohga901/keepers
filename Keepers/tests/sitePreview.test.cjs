/* global __dirname */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createLoader } = require('./helpers/load.cjs');

test('site samples use distinct clothing photos and every photo is available locally', async () => {
  const preview = createLoader()('tutorial-site/preview-data.ts');
  const feed = await preview.getRecommendationsFromServer();
  assert.ok(feed.length >= 9, 'Keep a varied sample wardrobe');
  assert.equal(new Set(feed.map(item => item.item_img)).size, feed.length, 'A feed batch must not repeat photos');
  for (const item of feed) {
    const filename = path.join(__dirname, '../../site/public', new URL(item.item_img).pathname);
    assert.ok(fs.statSync(filename).size > 1000, `Missing sample photo for ${item.item_name}`);
  }
  const history = await preview.getLikedItems();
  assert.equal(new Set(history.map(item => item.Clothing.item_img)).size, history.length, 'History should show different garments');
});

test('map previews show different garments for nearby IDs and keep each item stable', async () => {
  const preview = createLoader()('tutorial-site/preview-data.ts');
  const ids = [901, 910, 919, 928, 937, 946, 955, 964];
  const first = await preview.getGraphItems(ids);
  assert.equal(new Set(first.map(item => item.item_img)).size, ids.length, 'Nearby IDs must not cycle through the same few photos');
  const reordered = await preview.getGraphItems([...ids].reverse());
  for (const item of first) {
    assert.ok(ids.includes(Number(item.item_id)), 'Keep the requested graph item IDs');
    assert.equal(reordered.find(other => other.item_id === item.item_id).item_img, item.item_img, 'Panning must not change an item’s photo');
  }
});
