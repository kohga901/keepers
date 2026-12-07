/* global __dirname */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Buffer } = require('node:buffer');
const { execFileSync } = require('node:child_process');
const { preparePagesAssets } = require('../scripts/prepare-pages-assets.cjs');

test('Pages export retains binary assets and resolves rewritten bundle URLs without node_modules directories', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'keepers-pages-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const fonts = path.join(root, 'assets/node_modules/fonts');
  fs.mkdirSync(fonts, { recursive: true });
  const bytes = Buffer.from([0, 1, 0, 0, 255]);
  fs.writeFileSync(path.join(fonts, 'test.ttf'), bytes);
  fs.writeFileSync(path.join(root, 'index.html'), '<script src="app.js"></script>');
  fs.writeFileSync(path.join(root, 'app.js'), 'const font="/assets/node_modules/fonts/test.ttf";');
  preparePagesAssets(root);
  assert.equal(fs.existsSync(path.join(root, 'assets/node_modules')), false);
  assert.deepEqual(fs.readFileSync(path.join(root, 'assets/vendor/fonts/test.ttf')), bytes);
  assert.equal(fs.existsSync(path.join(root, 'app.js')), false);
  assert.equal(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), '<script src="app.pages.js"></script>');
  const bundle = fs.readFileSync(path.join(root, 'app.pages.js'), 'utf8');
  assert.equal(bundle, 'const font="/assets/vendor/fonts/test.ttf";');
  preparePagesAssets(root);
  assert.equal(fs.readFileSync(path.join(root, 'app.pages.js'), 'utf8'), bundle);
});

test('Pages preparation rejects an unexported directory before changing it', () => {
  assert.throws(() => preparePagesAssets(path.join(os.tmpdir(), 'keepers-no-export-here')), /Expected an exported web directory/);
});

test('the published tutorial icon fonts are valid files included by Git', () => {
  const repo = path.resolve(__dirname, '../..');
  const site = path.join(repo, 'site/public');
  const html = fs.readFileSync(path.join(site, 'tutorial/player/index.html'), 'utf8');
  const script = html.match(/<script[^>]+src="([^"]+)"/)[1];
  const bundle = fs.readFileSync(path.join(site, script), 'utf8');
  const fonts = [...new Set([...bundle.matchAll(/"([^"\s]+\/(?:Ionicons|MaterialCommunityIcons)\.[^"\s]+\.ttf)"/g)].map(match => match[1]))];
  assert.equal(fonts.length, 2, 'Expected both icon libraries in the exported player');
  for (const url of fonts) {
    const filename = path.join(site, url);
    assert.equal(fs.readFileSync(filename).readUInt32BE(0), 0x00010000, `Invalid font at ${url}`);
    const relative = path.relative(repo, filename).replaceAll(path.sep, '/');
    const included = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', relative], { cwd: repo, encoding: 'utf8' });
    assert.ok(included.trim().split(/\r?\n/).includes(relative), `Git excludes ${relative} from deployment`);
  }
});
