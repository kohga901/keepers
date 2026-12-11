import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const site = fileURLToPath(new URL('../../public/', import.meta.url));
const docs = path.join(site, 'tutorial');
const content = fileURLToPath(new URL('../src/content/docs/', import.meta.url));

async function files(directory, extension) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = await Promise.all(entries.map(entry => {
    const filename = path.join(directory, entry.name);
    return entry.isDirectory() ? files(filename, extension) : filename.endsWith(extension) ? [filename] : [];
  }));
  return result.flat();
}

const topics = await files(content, '.mdx');
assert.equal(topics.length, 9, 'Keep nine focused pages, grouping setup and related account tasks');
for (const topic of topics) {
  const relative = path.relative(content, topic).replace(/\.mdx$/, '');
  const page = path.join(docs, relative === 'index' ? 'index.html' : path.join(relative, 'index.html'));
  const html = await readFile(page, 'utf8');
  for (const [, attribute] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
    if (!attribute.startsWith('/')) continue;
    const url = new URL(attribute, 'https://capstone.keepers.fashion');
    const target = path.join(site, decodeURIComponent(url.pathname));
    const info = await stat(target).catch(() => null);
    assert.ok(info, `Missing local link or asset ${attribute} from ${relative}`);
    if (info.isDirectory()) await stat(path.join(target, 'index.html'));
  }
  assert.match(html, /dataset\.theme\s*=\s*['"]light['"]/, 'All tutorial pages must use light mode');
  assert.doesNotMatch(html, /class="kudos|class="right-sidebar-container/, 'Avoid the framework credit and empty third column');
  assert.doesNotMatch(html, /<a\b[^>]*href="\/images\/tutorial\//, 'Screenshots should not have full-size image links');
  if (relative === 'help') assert.doesNotMatch(html, /class="guide-screenshot"/, 'Common questions should not have a screenshot');
  const source = await readFile(topic, 'utf8');
  const screenshots = [...source.matchAll(/<GuideScreenshot name="([^"]+)"/g)];
  for (const [, name] of screenshots) {
    assert.ok(html.includes(`srcset="/images/tutorial/${name}-mobile.webp?v=2"`), `Missing responsive mobile screenshot for ${name}`);
    assert.ok(html.includes(`src="/images/tutorial/${name}-desktop.webp?v=2"`), `Missing desktop screenshot for ${name}`);
    for (const format of ['desktop', 'mobile']) {
      const image = await stat(path.join(site, 'images/tutorial', `${name}-${format}.webp`));
      assert.ok(image.size > 1000, `Empty screenshot: ${name}-${format}`);
    }
  }
  if (!['index', 'walkthroughs', 'help'].includes(relative)) {
    const sections = source.split(/(?=^## |^<h2\b)/m).slice(1);
    assert.ok(sections.length > 0, `Expected written sections in ${relative}`);
    for (const section of sections) assert.match(section, /<GuideScreenshot /, `Missing section screenshot in ${relative}`);
  }
}
const legacyLinks = JSON.parse(await readFile(new URL('../src/data/legacy-links.json', import.meta.url), 'utf8'));
const sectionRedirects = JSON.parse(await readFile(new URL('../src/data/section-redirects.json', import.meta.url), 'utf8'));
for (const route of [...Object.values(legacyLinks), ...Object.values(sectionRedirects)]) {
  const url = new URL(route, 'https://capstone.keepers.fashion');
  const html = await readFile(path.join(site, url.pathname, 'index.html'), 'utf8');
  if (url.hash) assert.ok(html.includes(`id="${url.hash.slice(1)}"`), `Missing section ${route}`);
}
const redirects = JSON.parse(await readFile(new URL('../redirects.json', import.meta.url), 'utf8'));
for (const [oldRoute, destination] of Object.entries(redirects)) {
  const html = await readFile(path.join(docs, oldRoute, 'index.html'), 'utf8');
  assert.ok(html.includes(destination), `Missing redirect for ${oldRoute}`);
}
await stat(path.join(docs, 'player/index.html'));
await stat(path.join(docs, 'pagefind/pagefind.js'));
console.log('Checked nine guide pages, responsive screenshots in task guides without full-size links, screenshot-free Common questions, all former routes and section links, local assets, search, and the preserved Expo player.');
