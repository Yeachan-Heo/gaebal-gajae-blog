import { esc, headline, intro, postMeta, local } from './editorial.mjs';

const pageSize = 6; // A page ends between dates, never between two posts from the same day.
const order = ['retrospective', 'blog', 'setup-tip'];
const arrow = '<svg width="22" height="17" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M1 9h20M13 1l8 8-8 8"/></svg>';
const chevron = '<svg width="13" height="9" viewBox="0 0 14 9" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m1 1 6 6 6-6"/></svg>';

function story(item) {
  return `<article class="tease">
    <a href="/posts/${esc(item.slug)}.html">
      <h2 class="headline">${headline(item)}</h2>
      <p class="summary">${intro(item)}</p>
      ${postMeta(item)}
    </a>
  </article>`;
}

function issue(date, items, primary = false) {
  const [, month, day] = date.split('-');
  const weekday = '일월화수목금토'[new Date(date).getUTCDay()] + '요일';
  const flip = primary ? `<div class="flip" hidden>
    <button type="button" id="prev">${arrow}</button>
    <button type="button" id="next">${arrow}</button>
  </div>` : '';
  return `<section class="issue ${primary ? 'primary' : 'backNumber'}" data-date="${date}" data-count="${items.length}" aria-label="${date}">
    <div class="dateMargin"><div>
      <button type="button" class="datePick" aria-haspopup="dialog" aria-controls="calendar" disabled>
        <time datetime="${date}">${month}<span>.</span>${day}</time>${chevron}
      </button>
      <span class="weekday">${weekday}</span>${flip}
    </div></div>
    <div class="items">${items.map(story).join('\n')}</div>
  </section>`;
}

function calendar() {
  return `<dialog id="calendar" aria-labelledby="monthTitle">
    <div class="month-bar">
      <button type="button" id="priorMonth">←</button>
      <h2 id="monthTitle" aria-live="polite"></h2>
      <button type="button" id="laterMonth">→</button>
      <button type="button" id="closeCalendar">×</button>
    </div>
    <div id="weekdays" aria-hidden="true"></div>
    <div id="monthDays"></div>
    <div class="calBottom">
      <span>${local({ ko: '숫자 아래 점은 글 편수예요.', en: 'One dot per post.', zh: '每个点代表一篇文章。', ja: '点の数は記事の数です。' })}</span>
      <button type="button" id="latestDay">${local({ ko: '최신 글로', en: 'Latest', zh: '最新文章', ja: '最新記事' })}</button>
    </div>
  </dialog>`;
}

export function renderJournal(posts, writeFile, assetVersion) {
  const groups = new Map();
  for (const post of posts) {
    if (!/^\d{4}-\d\d-\d\d$/.test(post.date) || Number.isNaN(Date.parse(post.date)) ||
        new Date(post.date).toISOString().slice(0, 10) !== post.date) {
      throw new Error(`Invalid publication date: ${post.date}`);
    }
    if (!groups.has(post.date)) groups.set(post.date, []);
    groups.get(post.date).push(post);
  }
  const days = [...groups.keys()].sort().reverse();
  const counts = days.map(date => [date, groups.get(date).length]);
  const entries = days.map((date, index) => {
    const items = groups.get(date).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    return issue(date, items, index === 0);
  });
  const empty = local({ ko: '이날은 글이 없어요.', en: 'No posts on this day.', zh: '这天没有文章。', ja: 'この日の記事はありません。' });
  const archive = 'assets/journal-archive.html';
  // Only fetch older entries if the reader navigates past the first page.
  if (writeFile) writeFile(archive, entries.slice(pageSize).join('\n'));
  const first = writeFile ? entries.slice(0, pageSize) : entries;
  return `<div id="journal" data-days="${esc(JSON.stringify(counts))}" data-page-size="${pageSize}" data-archive="/${archive}?v=${esc(assetVersion || '')}">
    <h1 class="journal-sr">${local({ ko: '최신 글', en: 'Latest posts', zh: '最新文章', ja: '最新記事' })}</h1>
    <div id="issues">${first.join('\n') || `<p>${empty}</p>`}</div>
    <div id="older">
      <button type="button" id="more" hidden>${local({ ko: '이전 글 더 보기', en: 'More posts', zh: '更多文章', ja: '以前の記事' })} ↓</button>
      <a href="/archive.html">${local({ ko: '전체 글 보기', en: 'All posts', zh: '全部文章', ja: 'すべての記事' })} ${arrow}</a>
    </div>
    <p id="journal-message" class="journal-sr" role="status"></p>
    <template id="empty-day"><div class="day-gap"><h2>${empty}</h2><button type="button" data-step="-1"></button><button type="button" data-step="1"></button></div></template>
    ${calendar()}
  </div>`;
}
