// Run on the rewritten artifact, not the production HTML.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'parse5';

const base = process.argv[2] ?? '/msuvenirov2.0';
const dist = 'preview-dist';
const origin = 'https://preview.invalid';
assert.match(base, /^\/[a-z0-9._-]+$/i);
const pages = new Map();
const links = [];
const problems = new Set();

function visit(node, path, ids) {
  const attrs = Object.fromEntries((node.attrs ?? []).map(a => [a.name, a.value]));
  if (attrs.id) ids.add(attrs.id);
  if (node.tagName === 'a' && attrs.href) links.push([path, attrs.href]);
  for (const key of ['src', 'poster', 'component-url', 'renderer-url', 'data-fabric']) {
    if (attrs[key]?.startsWith('/')) links.push([path, attrs[key]]);
  }
  for (const key of ['srcset', 'imagesrcset']) {
    if (!attrs[key]) continue;
    for (const candidate of attrs[key].split(',')) {
      const url = candidate.trim().split(/\s/)[0];
      if (url.startsWith('/')) links.push([path, url]);
    }
  }
  for (const child of node.childNodes ?? []) visit(child, path, ids);
}

for (const name of readdirSync(dist).filter(n => n.endsWith('.html'))) {
  const path = base + '/' + (name === 'index.html' ? '' : name.slice(0, -5));
  const raw = readFileSync(join(dist, name), 'utf8');
  assert.match(raw, /<meta name="robots" content="noindex, nofollow">/, name);
  assert.equal((raw.match(/<meta name="robots"/g) ?? []).length, 1, name);
  assert((raw.match(/<h1(?:\s|>)/gi) ?? []).length <= 1, name + ' содержит несколько заголовков h1');
  const ids = new Set();
  pages.set(path, ids);
  visit(parse(raw), path, ids);
}
assert(pages.has(base + '/'));
assert.match(readFileSync(join(dist, 'robots.txt'), 'utf8'), /Disallow: \/\s*$/);
for (const name of ['CNAME', 'sitemap.xml', 'yandex-business.xml', 'llms.txt']) {
  assert(!existsSync(join(dist, name)), name + ' не должен попадать в демо');
}

for (const [source, href] of links) {
  const url = new URL(href, origin + source);
  if (url.origin !== origin) continue;
  const path = decodeURIComponent(url.pathname);
  if (!path.startsWith(base + '/')) {
    problems.add('Нет префикса проекта — ' + path);
    continue;
  }
  const ids = pages.get(path);
  if (!ids && !existsSync(join(dist, path.slice(base.length)))) {
    problems.add(source + ' → ' + path);
  }
  const hash = decodeURIComponent(url.hash.slice(1));
  if (ids && hash && !ids.has(hash) && !/^(?:zakaz|open-chat|kit=.+|v1\..+)$/.test(hash)) {
    problems.add('Нет якоря ' + path + '#' + hash);
  }
}
for (const problem of problems) console.error(problem);
assert.equal(problems.size, 0, 'Проверьте адреса и якоря GitHub Pages');
console.log('GitHub Pages — ' + pages.size + ' страниц, ' + links.length + ' ссылок и ресурсов.');
