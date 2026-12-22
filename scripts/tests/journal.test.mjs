import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstSentence, headline, introText, titleMarkup } from '../editorial.mjs';
import { renderJournal } from '../journal.mjs';
import { laneEntries } from '../lane-registry.mjs';
import { labKey } from '../labs.mjs';

const read = (path) => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const posts = JSON.parse(read('data/posts.json'));
const slugs = posts.map((post) => post.slug).sort();
const languages = ['ko', 'en', 'ja', 'zh'];
const links = (html) =>
  Array.from(html.matchAll(/href="\/posts\/([^"]+)\.html"/g), (match) => match[1]).sort();

test('new posts without editorial copy keep the original title, decimals and inline code', () => {
  const post = {
    slug: 'example',
    date: '2026-01-01',
    type: 'setup-tip',
    title: { ko: '설정 팁 — <main> & "local"' },
    body: { ko: [] },
    summary: { ko: '`sleep 0.3`을 썼다. 두 번째 문장이다.' },
  };
  assert.equal(firstSentence('Wait 0.3 seconds. Retry.', 'en'), 'Wait 0.3 seconds.');
  assert.equal(introText(post, 'ko'), 'sleep 0.3을 썼다.');
  assert.equal(introText({ ...post, listIntro: { ko: '별도 소개.' } }, 'ko'), '별도 소개.');
  assert.doesNotMatch(headline(post), /<main>|설정 팁/);
  assert.match(headline(post), /&lt;.*&gt; &amp; &quot;/);
  assert.match(titleMarkup('여섯 번 다 실패했다'), /class="bundle">여섯 번<\/span>/);
  assert.throws(() => renderJournal([{ ...post, date: '2026-02-29' }]), /Invalid publication date/);
});

test('home and delayed archive contain each post once, grouped by publication date', () => {
  const first = read('index.html');
  const rest = read('assets/journal-archive.html');
  const dates = [...new Set(posts.map((post) => post.date))].sort().reverse();
  const issues = (html) => [...html.matchAll(/data-date="([^"]+)" data-count="(\d+)"/g)];
  assert.equal(issues(first).length, Math.min(6, dates.length));
  const combined = first + rest;
  assert.deepEqual(links(combined), slugs);
  assert.deepEqual(
    issues(combined).map((match) => match[1]),
    dates,
  );
  for (const [, date, count] of issues(combined)) {
    assert.equal(Number(count), posts.filter((post) => post.date === date).length, date);
  }
});

test('archive, topics and four search indexes cover the same articles', () => {
  assert.deepEqual(links(read('archive.html')), slugs);
  for (const lane of laneEntries()) {
    const expected = posts
      .filter((post) => lane.taxonomies.includes(post.type))
      .map((post) => post.slug)
      .sort();
    assert.deepEqual(links(read(lane.outputPath)), expected);
  }
  for (const lang of languages) {
    const index = JSON.parse(read('assets/search/' + lang + '.json'));
    assert.deepEqual(Object.keys(index).sort(), slugs);
    for (const post of posts) {
      const text = index[post.slug];
      assert.ok(text.includes(introText(post, lang)), post.slug);
      const path = post.source?.path;
      if (path && !path.startsWith('https://')) assert.ok(!text.includes(path), post.slug);
    }
  }
});

test('readers retain canonical URLs, localized prose and dated return links', () => {
  const site = JSON.parse(read('data/site.json')).url.replace(/\/$/, '');
  for (const post of posts) {
    const route = '/posts/' + post.slug + '.html';
    const html = read(route.slice(1));
    assert.ok(html.includes('<link rel="canonical" href="' + site + route + '"'), post.slug);
    assert.ok(html.includes('href="/?date=' + post.date + '"'), post.slug);
    for (const lang of languages) {
      assert.ok(html.includes('class="lang-block prose" data-lang-block="' + lang + '"'), post.slug);
    }
    const path = post.source?.path;
    if (path && !path.startsWith('https://')) assert.ok(!html.includes(path), post.slug);
  }
});

test('every code lab points to its matching article and is only loaded there', () => {
  const labs = read('labs/index.html');
  const enabled = posts.filter(labKey);
  assert.ok(enabled.length >= 8);
  assert.deepEqual(links(labs), enabled.map((post) => post.slug).sort());
  for (const post of posts) {
    const html = read('posts/' + post.slug + '.html');
    const key = labKey(post);
    assert.equal(html.includes('src="/assets/labs.js?'), Boolean(key), post.slug);
    if (key) {
      assert.ok(labs.includes('data-lab="' + key + '"'), key);
      assert.ok(html.includes('data-lab="' + key + '"'), key);
    }
  }
});
