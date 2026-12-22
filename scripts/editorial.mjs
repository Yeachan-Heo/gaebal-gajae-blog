import { readFileSync } from 'node:fs';
import { laneFromType } from './lane-registry.mjs';

// Only presentation copy is keyed by slug. Never replace the author’s original title or feed.
const copy = JSON.parse(readFileSync(new URL('../data/journal.ko.json', import.meta.url), 'utf8'));
const languages = ['ko', 'en', 'zh', 'ja'];
const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (key) => escapes[key]);
}

function variants(map, markup) {
  return languages
    .map((lang) => {
      const content = map[lang] || map.ko || map.en || '';
      return `<span data-lang-block="${lang}"${lang === 'ko' ? '' : ' hidden'}>${markup(content, lang)}</span>`;
    })
    .join('');
}
export const local = (map) => variants(map, esc);

export const topics = {
  retrospective: { ko: '회고', en: 'Daily', zh: '回顾', ja: '振り返り' },
  'setup-tip': { ko: '개발 팁', en: 'Tips', zh: '开发技巧', ja: '開発のヒント' },
  blog: { ko: '비하인드', en: 'Behind', zh: '幕后', ja: '舞台裏' },
};

const counts =
  /(?<!\S)(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|서른다섯|첫|첫째|\d+)\s(?:번째|번|개|명|초|줄|가지|시간|곳|건|쪽|사례|단어|장|벌|단계|분|작업|리뷰|기록|실행|페이지|페달|에이전트|셸|OS)/;
const terms =
  /cancel-in-progress: false|풀 리퀘스트|false \| true|sleep 0\.3|UTC 16시|git diff|Permission denied|dry run|live smoke|live proof|setup tip|Wrapper warning/;
const identifiers =
  /--[a-z]+(?:-[a-z]+)+|[a-zA-Z]+(?:[-.][a-zA-Z]+)+|[가-힣]+(?:·[가-힣]+)+|\b(?:main|local|find|dict|tmux|jq)\b/;
const unit = new RegExp(`(${terms.source}|${counts.source}|${identifiers.source})([가-힣]*[.:?!,]*)`, 'gu');
const literals = new Set([
  'cancel-in-progress: false',
  'sleep 0.3',
  'git diff',
  'false | true',
  '--force-with-lease',
  'main',
  'local',
  'find',
  'dict.get',
  'npm.cmd',
  'tmux',
  'jq',
  'no-op',
]);

// Wrap whole phrases without changing the text that is copied or read aloud.
export function titleMarkup(title, emphasize = true) {
  let start = 0,
    html = '';
  for (const match of title.matchAll(unit)) {
    const [whole, word, suffix] = match;
    const italic = emphasize && literals.has(word);
    const code = italic ? `<em${word.length > 12 ? ' class="switch"' : ''}>${esc(word)}</em>` : esc(word);
    html += esc(title.slice(start, match.index));
    html += `<span class="bundle${word === 'cancel-in-progress: false' ? ' setting' : ''}">${code}${esc(suffix)}</span>`;
    start = match.index + whole.length;
  }
  return html + esc(title.slice(start));
}

function displayTitle(item) {
  const ko = item.title.ko || item.title.en || '';
  return (
    item.displayTitle?.ko ||
    copy[item.slug]?.title ||
    ko.replace(/^(?:Daily Reflection|Setup Tip|오늘의 회고|설정 팁|데일리 리플렉션)\s+—\s+/, '') ||
    ko
  );
}
export function headline(item, emphasize = true) {
  return variants({ ...item.title, ko: displayTitle(item) }, (text, lang) =>
    lang === 'ko' ? titleMarkup(text, emphasize) : esc(text),
  );
}
export function detailSummary(item) {
  const ko = copy[item.slug]?.detailIntro || item.summary.ko || item.summary.en;
  return { ...item.summary, ko };
}

// Sentence segmentation skips decimal points, URLs, and inline code.
export function firstSentence(text, lang) {
  const original = String(text || '').trim();
  const masked = original.replace(/`[^`]*`|https?:\/\/\S+/g, (value) => 'x'.repeat(value.length));
  const first = new Intl.Segmenter(lang, { granularity: 'sentence' })
    .segment(masked)
    [Symbol.iterator]()
    .next().value;
  return original.slice(0, first?.segment.length).trim();
}

export function introText(item, lang) {
  const short = item.listIntro?.[lang] || (lang === 'ko' && copy[item.slug]?.intro);
  const text = short || firstSentence(item.summary[lang] || item.summary.ko, lang);
  return text.replaceAll('`', '');
}

export function intro(item) {
  const list = Object.fromEntries(languages.map((lang) => [lang, introText(item, lang)]));
  return variants(list, (value) => esc(value).replace(/0\.05초마다/g, '<span class="keep">$&</span>'));
}

export function readingTime(item) {
  const chars = (item.body.ko || item.body.en || []).join('').replace(/[#*`]/g, '').length;
  const minutes = Math.max(1, Math.ceil(chars / 500));
  return local({ ko: minutes + '분', en: minutes + ' min', zh: minutes + '分钟', ja: minutes + '分' });
}

export function postMeta(item, detail = false) {
  const topic = local(topics[item.type]);
  const category = detail
    ? `<a class="topic" href="${laneFromType(item.type).route}">${topic}</a>`
    : `<span class="topic">${topic}</span>`;
  const date = detail
    ? `<a class="storyDate" href="/?date=${esc(item.date)}"><time datetime="${esc(item.date)}">${esc(item.date.replaceAll('-', '.'))}</time></a>`
    : '';
  return `<span class="byline">${category}${date}<span class="minutes">${readingTime(item)}</span></span>`;
}
