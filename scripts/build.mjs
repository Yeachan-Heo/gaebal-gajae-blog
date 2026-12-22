import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { renderArticleJsonLd, renderLayout } from './shared-renderers.mjs';
import { esc, local, titleMarkup } from './editorial.mjs';
import { header, footer } from './navigation.mjs';
import { renderJournal } from './journal.mjs';
import { renderCatalog, searchIndex } from './catalog.mjs';
import { labKey, renderLabIndex } from './labs.mjs';
import { renderReader } from './reader.mjs';
import { renderProject, renderProjects } from './projects.mjs';
import { laneEntries, laneFromType } from './lane-registry.mjs';


const root = process.cwd();
const site = readJSON('data/site.json');
const rawPosts = readJSON('data/posts.json');
const projects = readJSON('data/projects.json');
const repos = readJSON('data/repos.json');
const siteUrl = String(site.url || 'https://blog.gaebal-gajae.dev').replace(/\/$/, '');
const langs = ['ko', 'en', 'zh', 'ja'];
const langLabel = { ko: '한국어', en: 'English', zh: '中文', ja: '日本語' };
const ui = {
  newerPost: { ko: '더 최신 글', en: 'Newer post', zh: '更新的文章', ja: '新しい記事' },
  olderPost: { ko: '이전 글', en: 'Older post', zh: '更早的文章', ja: '前の記事' },
  relatedPosts: { ko: '이어 읽기', en: 'Read next', zh: '继续阅读', ja: '続けて読む' },
};

function readJSON(relPath) {
  return JSON.parse(fs.readFileSync(path.join(root, relPath), 'utf8'));
}

function writeFile(relPath, content) {
  const outPath = path.join(root, relPath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content);
}

function bundleStyles() {
  const stylesDir = path.join(root, 'assets/styles');
  const styleFiles = fs.readdirSync(stylesDir)
    .filter((name) => name.endsWith('.css'))
    .sort();
  const bundled = styleFiles
    .map((name) => `/* ${name} */\n${fs.readFileSync(path.join(stylesDir, name), 'utf8').trimEnd()}`)
    .join('\n\n');
  writeFile('assets/style.css', `${bundled}\n`);
}


function absoluteUrl(route) {
  if (!route.startsWith('/')) route = `/${route}`;
  return `${siteUrl}${route}`;
}

const translationSentinels = {
  en: '[Full Korean original retained until human/LLM translation pass]',
  zh: '[保留完整韩文原文，等待翻译校对]',
  ja: '[翻訳校正まで韓国語原文を保持]',
};

const retainedLanguageLabels = {
  ko: { en: 'English', zh: '中文', ja: '日本語' },
  en: { en: 'English', zh: 'Chinese', ja: 'Japanese' },
  zh: { en: '英文', zh: '中文', ja: '日文' },
  ja: { en: '英語', zh: '中国語', ja: '日本語' },
};

function escapeRegExp(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripTranslationSentinel(block, lang) {
  const sentinel = translationSentinels[lang];
  if (!sentinel) return String(block ?? '');
  return String(block ?? '').replace(new RegExp(`^\\s*${escapeRegExp(sentinel)}\\s*`), '');
}

function joinRetainedLanguages(targetLang, langsToJoin) {
  const labels = langsToJoin.map((lang) => retainedLanguageLabels[targetLang]?.[lang] || langLabel[lang] || lang);
  if (targetLang === 'ja') return labels.join('・');
  if (targetLang === 'zh') return labels.join('、');
  return labels.join(', ');
}

function translationStatusFor(item) {
  const retainedLangs = langs.filter((lang) => lang !== 'ko' && (item.body?.[lang] || []).some((block) => String(block).trim().startsWith(translationSentinels[lang])));
  if (!retainedLangs.length) {
    return { show: false, needsDisclosure: false, retainedLangs: [] };
  }
  return {
    show: true,
    needsDisclosure: true,
    retainedLangs,
    badge: {
      ko: '한국어 원문 기준',
      en: 'Korean original is canonical',
      zh: '以韩文原文为准',
      ja: '韓国語原文が基準です',
    },
    message: {
      ko: `${joinRetainedLanguages('ko', retainedLangs)}는 아직 한국어 원문을 함께 유지합니다. 한국어가 기준이고, 나머지 언어는 확장 레이어입니다.`,
      en: `${joinRetainedLanguages('en', retainedLangs)} still retain the Korean original while translation review catches up. Korean stays canonical and the other languages remain expansion layers.`,
      zh: `${joinRetainedLanguages('zh', retainedLangs)} 目前仍保留韩文原文。韩文是规范版本，其他语言仍是扩展阅读层。`,
      ja: `${joinRetainedLanguages('ja', retainedLangs)} はまだ韓国語原文を保持しています。韓国語が基準で、ほかの言語は拡張レイヤーです。`,
    },
  };
}

const proofLabels = {
  ruleLearned: { ko: '배운 규칙', en: 'Rule learned', zh: '学到的规则', ja: '学んだルール' },
  failureExample: { ko: '실패 예시', en: 'Failure example', zh: '失败例子', ja: '失敗例' },
  applicationContext: { ko: '적용 상황', en: 'Application context', zh: '适用场景', ja: '適用場面' },
};


function headingText(block = '') {
  const firstLine = String(block).split('\n')[0]?.trim() || '';
  const match = firstLine.match(/^(?:\[[^\]]+\]\s*)?(#{1,6})\s+(.+)$/);
  return match ? match[2].trim() : null;
}

function contentLine(block = '') {
  const lines = String(block).split('\n').map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const heading = headingText(line);
    if (heading) continue;
    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) return bullet[1].trim();
    const numbered = line.match(/^\d+[.)]\s+(.+)$/);
    if (numbered) return numbered[1].trim();
    return line;
  }
  return null;
}

function firstSectionSignal(blocks, patterns = []) {
  for (let index = 0; index < blocks.length; index += 1) {
    const currentHeading = headingText(blocks[index]);
    if (!currentHeading) continue;
    if (!patterns.some((pattern) => pattern.test(currentHeading))) continue;
    const lines = String(blocks[index]).split('\n');
    const inlineBody = contentLine(lines.slice(1).join('\n'));
    if (inlineBody) return { index, text: inlineBody };
    for (let next = index + 1; next < blocks.length; next += 1) {
      if (headingText(blocks[next])) break;
      const value = contentLine(blocks[next]);
      if (value) return { index: next, text: value };
    }
  }
  return null;
}

function paragraphBlocks(blocks) {
  return blocks
    .map((block, index) => ({ index, raw: block, heading: headingText(block), text: contentLine(block) }))
    .filter((entry) => !entry.heading && entry.text);
}

function detectSetupFamily(blocks) {
  const headings = new Set(blocks.map((block) => headingText(block)).filter(Boolean));
  if (headings.has('왜 필요한가') && headings.has('작은 운영 패턴') && headings.has('공개 안전선')) return 'familyA';
  if (headings.has('문제') && headings.has('운영 패턴') && headings.has('왜 중요한가')) return 'familyB';
  if (headings.has('운영 규칙') && headings.has('왜 중요한가')) return 'familyC';
  return null;
}

function signalFromMap(map = {}) {
  const textByLang = Object.fromEntries(langs.map((lang) => [lang, String(map?.[lang] || map?.ko || map?.en || '').trim()]));
  const canonical = textByLang.ko || textByLang.en || '';
  if (!canonical) return null;
  return { canonical, textByLang };
}

function signalFromTitle(item) {
  return signalFromMap(item.title || {});
}

function signalFromSummary(item) {
  return signalFromMap(item.summary || {});
}

function signalFromBlockIndex(item, index) {
  if (index == null) return null;
  const textByLang = Object.fromEntries(langs.map((lang) => [lang, String(contentLine(item.localizedBody?.[lang]?.[index] || '') || '').trim()]));
  const canonical = textByLang.ko || textByLang.en || '';
  if (!canonical) return null;
  return { canonical, textByLang };
}

function proofCandidatesFor(item) {
  const blocks = item.localizedBody?.ko || [];
  const paragraphs = paragraphBlocks(blocks);
  if (item.type === 'retrospective') {
    const context = firstSectionSignal(blocks, [/있었던 일보다 중요한 것/]);
    const rule = firstSectionSignal(blocks, [/오늘 배운 운영 철학/]);
    const tomorrow = firstSectionSignal(blocks, [/내일의 나에게/]);
    const failure = firstSectionSignal(blocks, [/실수\s*\/\s*교정/]);
    return {
      applicationContext: [signalFromBlockIndex(item, context?.index), signalFromSummary(item), signalFromTitle(item)],
      ruleLearned: [signalFromBlockIndex(item, rule?.index), signalFromBlockIndex(item, tomorrow?.index), signalFromSummary(item)],
      failureExample: [signalFromBlockIndex(item, failure?.index), signalFromBlockIndex(item, context?.index)],
    };
  }
  if (item.type === 'setup-tip') {
    const family = detectSetupFamily(blocks);
    if (family === 'familyA') {
      return {
        applicationContext: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/왜 필요한가/])?.index), signalFromSummary(item), signalFromTitle(item)],
        ruleLearned: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/작은 운영 패턴/])?.index), signalFromBlockIndex(item, firstSectionSignal(blocks, [/공개 안전선/])?.index), signalFromSummary(item)],
        failureExample: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/왜 필요한가/])?.index), signalFromSummary(item)],
      };
    }
    if (family === 'familyB') {
      return {
        applicationContext: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/왜 중요한가/])?.index), signalFromSummary(item), signalFromTitle(item)],
        ruleLearned: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/운영 패턴/])?.index), signalFromBlockIndex(item, firstSectionSignal(blocks, [/왜 중요한가/])?.index), signalFromSummary(item)],
        failureExample: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/문제/])?.index), signalFromSummary(item)],
      };
    }
    if (family === 'familyC') {
      return {
        applicationContext: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/왜 중요한가/])?.index), signalFromSummary(item), signalFromTitle(item)],
        ruleLearned: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/운영 규칙/])?.index), signalFromBlockIndex(item, firstSectionSignal(blocks, [/왜 중요한가/])?.index), signalFromSummary(item)],
        failureExample: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/문제/])?.index), signalFromSummary(item)],
      };
    }
    return {
      applicationContext: [signalFromTitle(item), signalFromSummary(item)],
      ruleLearned: [signalFromSummary(item)],
      failureExample: [],
    };
  }
  const numbered = blocks.some((block) => /^\d+\./.test(headingText(block) || ''));
  if (numbered) {
    return {
      applicationContext: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/^1\./])?.index), signalFromSummary(item), signalFromTitle(item)],
      ruleLearned: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/^6\./, /배운 것/])?.index), signalFromSummary(item)],
      failureExample: [signalFromBlockIndex(item, firstSectionSignal(blocks, [/^3\./, /실수/, /어려운/, /좆같/])?.index)],
    };
  }
  return {
    applicationContext: [signalFromBlockIndex(item, paragraphs[0]?.index), signalFromSummary(item), signalFromTitle(item)],
    ruleLearned: [signalFromBlockIndex(item, paragraphs[1]?.index), signalFromSummary(item)],
    failureExample: [signalFromBlockIndex(item, paragraphs[2]?.index)],
  };
}

function normalizeProofSignals(item) {
  const candidates = proofCandidatesFor(item);
  const used = new Set();
  const extracted = {};
  for (const field of ['applicationContext', 'ruleLearned', 'failureExample']) {
    for (const candidate of candidates[field] || []) {
      if (!candidate?.canonical) continue;
      const normalized = candidate.canonical.replace(/\s+/g, ' ').trim();
      if (!normalized || used.has(normalized)) continue;
      used.add(normalized);
      extracted[field] = {
        key: field,
        label: proofLabels[field],
        textByLang: candidate.textByLang,
      };
      break;
    }
  }
  return ['ruleLearned', 'failureExample', 'applicationContext']
    .map((field) => extracted[field])
    .filter(Boolean);
}

function normalizePost(item) {
  const localizedBody = Object.fromEntries(langs.map((lang) => [lang, (item.body?.[lang] || []).map((block) => stripTranslationSentinel(block, lang))]));
  const normalized = {
    ...item,
    localizedBody,
    translationStatus: translationStatusFor(item),
  };
  return {
    ...normalized,
    proofSignals: normalizeProofSignals(normalized),
  };
}
function assetVersionToken(relPaths) {
  const hash = crypto.createHash('sha1');
  for (const relPath of relPaths) {
    hash.update(fs.readFileSync(path.join(root, relPath)));
  }
  return hash.digest('hex').slice(0, 10);
}

const inputs = [
  'data/site.json', 'data/posts.json', 'data/journal.ko.json', 'data/projects.json', 'data/repos.json',
  ...fs.readdirSync('scripts').filter(name => name.endsWith('.mjs')).sort().map(name => 'scripts/' + name),
  ...fs.readdirSync('assets').filter(name => name.endsWith('.js')).sort().map(name => 'assets/' + name),
  ...fs.readdirSync('assets/styles').filter(name => name.endsWith('.css')).sort().map(name => 'assets/styles/' + name),
];
const assetVersion = assetVersionToken(inputs);
bundleStyles();
const posts = rawPosts.map(normalizePost);

function layout({ navMatch, ...options }) {
  return renderLayout({
    ...options, absoluteUrl, esc, navHtml: header(navMatch, langLabel),
    footerHtml: footer(), assetVersion, navMatch,
  });
}

function inlineMarkdown(text = '') {
  let out = esc(text);
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return out;
}

function renderMarkdownBlock(block = '') {
  const lines = String(block).split('\n');
  const out = [];
  let list = [];
  const flushList = () => {
    if (!list.length) return;
    out.push(`<ul>${list.map((item) => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`);
    list = [];
  };
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    const bullet = trimmed.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      list.push(bullet[1]);
      continue;
    }
    flushList();
    if (/^---+$/.test(trimmed)) {
      out.push('<hr />');
      continue;
    }
    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = Math.min(6, heading[1].length + 1);
      const name = heading[2];
      const label = /[`*\[]/.test(name) ? inlineMarkdown(name) : titleMarkup(name, false);
      out.push(`<h${level}>${label}</h${level}>`);
      continue;
    }
    out.push(`<p>${inlineMarkdown(trimmed)}</p>`);
  }
  flushList();
  return out.join('\n');
}

function normalizedTitle(text = '') {
  return String(text)
    .replace(/^\[[^\]]+\]\s*/, '')
    .replace(/[—–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function bodyBlocks(item, lang) {
  const blocks = [...(item.localizedBody?.[lang] || item.body?.[lang] || [])];
  if (!blocks.length) return [];
  const first = String(blocks[0]).trim();
  const match = first.match(/^(?:\[[^\]]+\]\s*)?#{1,6}\s+(.+)$/);
  const title = item.title?.[lang] || item.title?.ko || item.title?.en || '';
  if (match && normalizedTitle(match[1]) === normalizedTitle(title)) return blocks.slice(1);
  return blocks;
}

function langBlockAttrs(lang) {
  return lang === 'ko' ? '' : ' hidden';
}


function bodyList(item) {
  return langs.map((lang) => `<div class="lang-block prose" data-lang-block="${lang}"${langBlockAttrs(lang)}>${bodyBlocks(item, lang).map(renderMarkdownBlock).join('\n')}</div>`).join('\n');
}

function projectBodyList(item) {
  return langs.map((lang) => {
    const blocks = bodyBlocks(item, lang);
    if (!blocks.length) return `<div class="lang-block prose prose-project" data-lang-block="${lang}"${langBlockAttrs(lang)}></div>`;
    const [intro, ...points] = blocks;
    const pointsMarkup = points.length
      ? `<div class="project-points">${points.map((block) => `<div class="project-point">${renderMarkdownBlock(block)}</div>`).join('\n')}</div>`
      : '';
    return `<div class="lang-block prose prose-project" data-lang-block="${lang}"${langBlockAttrs(lang)}><div class="project-intro">${renderMarkdownBlock(intro)}</div>${pointsMarkup}</div>`;
  }).join('\n');
}



function articleJsonLd(item, route, kind = 'BlogPosting') {
  return renderArticleJsonLd(item, route, kind, { absoluteUrl });
}

function owningLane(post) {
  const lane = laneFromType(post.type);
  if (!lane) {
    throw new Error(`Unknown post.type for lane ownership: ${post.type}`);
  }
  return lane;
}

const sortedPosts = [...posts].sort((left, right) => right.date.localeCompare(left.date));
function adjacentPosts(current) {
  const lane = sortedPosts.filter((item) => item.type === current.type);
  const index = lane.findIndex((item) => item.slug === current.slug);
  return {
    newer: index > 0 ? lane[index - 1] : null,
    older: index >= 0 && index < lane.length - 1 ? lane[index + 1] : null,
  };
}

function relatedPosts(current) {
  return sortedPosts.filter((item) => item.slug !== current.slug && item.type === current.type).slice(0, 3);
}

writeFile('index.html', layout({
  title: site.title.ko,
  description: site.tagline.ko,
  body: renderJournal(sortedPosts, writeFile, assetVersion),
  canonicalRoute: '/',
  navMatch: 'home',
  scripts: ['journal'],
}));

for (const lang of langs) {
  writeFile(`assets/search/${lang}.json`, searchIndex(sortedPosts, lang));
}

writeFile('archive.html', layout({
  title: `전체 글 · ${site.title.ko}`,
  description: '날짜와 주제별로 개발가재의 회고, 개발 팁, 비하인드 글을 찾아보세요.',
  body: renderCatalog(sortedPosts, null, assetVersion),
  canonicalRoute: '/archive.html',
  navMatch: 'archive',
  scripts: ['catalog'],
}));

for (const lane of laneEntries()) {
  const items = sortedPosts.filter(post => owningLane(post).key === lane.key);
  writeFile(lane.outputPath, layout({
    title: `${lane.label.ko} · ${site.title.ko}`,
    description: `개발가재의 ${lane.label.ko} 글을 날짜별로 모았습니다.`,
    body: renderCatalog(items, lane, assetVersion),
    canonicalRoute: lane.route,
    navMatch: lane.navMatch,
    scripts: ['catalog'],
  }));
}

writeFile('labs/index.html', layout({
  title: `코드 실험 · ${site.title.ko}`,
  description: '글에서 다룬 명령의 조건을 바꿔 결과를 비교합니다.',
  body: renderLabIndex(sortedPosts),
  canonicalRoute: '/labs/',
  navMatch: 'labs',
  scripts: ['labs'],
}));

writeFile('projects/index.html', layout({
  title: `프로젝트 · ${site.title.ko}`,
  description: '개발가재가 참여한 프로젝트와 저장소입니다.',
  body: renderProjects(projects, repos),
  canonicalRoute: '/projects/',
  navMatch: 'projects',
}));

for (const post of sortedPosts) {
  const route = `/posts/${post.slug}.html`;
  const neighbors = adjacentPosts(post);
  const related = relatedPosts(post);
  const lane = owningLane(post);
  const body = renderReader({ post, neighbors, related, bodyList, ui, localizedBlock: local });
  writeFile(`posts/${post.slug}.html`, layout({
    title: `${post.title.ko || post.title.en} · ${site.title.ko || site.title.en}`,
    description: post.summary.ko || post.summary.en || '',
    body,
    canonicalRoute: route,
    pageType: 'article',
    extraHead: articleJsonLd(post, route),
    scripts: labKey(post) ? ['reader', 'labs'] : ['reader'],
    navMatch: lane.navMatch,
  }));
}

for (const project of projects) {
  const route = `/projects/${project.slug}.html`;
  const body = renderProject(project, repos, projectBodyList);
  writeFile(`projects/${project.slug}.html`, layout({
    title: `${project.title.ko || project.title.en} · ${site.title.ko || site.title.en}`,
    description: project.summary.ko || project.summary.en || '',
    body,
    canonicalRoute: route,
    extraHead: articleJsonLd(project, route, 'Article'),
    pageType: 'article',
    navMatch: 'projects',
  }));
}

const rssItems = sortedPosts.map((post) => `  <item>\n    <title>${esc(post.title.ko || post.title.en || '')}</title>\n    <link>${absoluteUrl(`/posts/${post.slug}.html`)}</link>\n    <guid>${absoluteUrl(`/posts/${post.slug}.html`)}</guid>\n    <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>\n    <description>${esc(post.summary.ko || post.summary.en || '')}</description>\n  </item>`).join('\n');
writeFile('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n  <title>${esc(site.title.ko || site.title.en || '개발가재 블로그')}</title>\n  <link>${siteUrl}</link>\n  <description>${esc(site.tagline.ko || site.tagline.en || '')}</description>\n  <language>ko</language>\n${rssItems}\n</channel>\n</rss>\n`);

const sitemapRoutes = [
  '/',
  '/archive.html',
  '/labs/',
  ...laneEntries().map((lane) => lane.route),
  '/projects/',
  ...sortedPosts.map((post) => `/posts/${post.slug}.html`),
  ...projects.map((project) => `/projects/${project.slug}.html`),
];
writeFile('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes.map((route) => `  <url><loc>${absoluteUrl(route)}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFile('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl('/sitemap.xml')}\n`);
