import { esc, headline, introText, detailSummary, local, readingTime, topics } from './editorial.mjs';

export function renderCatalog(posts, lane, version) {
  const all = { ko: '전체', en: 'All', zh: '全部', ja: 'すべて' };
  const months = { ko: '모든 달', en: 'All months', zh: '全部月份', ja: 'すべての月' };
  const placeholder = {
    ko: '제목과 본문 검색',
    en: 'Search titles and posts',
    zh: '搜索标题和正文',
    ja: 'タイトルと本文を検索',
  };
  const title = lane
    ? topics[lane.taxonomies[0]]
    : { ko: '전체 글', en: 'Archive', zh: '全部文章', ja: '記事一覧' };
  const groups = new Map();
  for (const post of posts) {
    const month = post.date.slice(0, 7);
    if (!groups.has(month)) groups.set(month, []);
    groups.get(month).push(post);
  }
  const entries = [...groups].map(([month, items]) => {
    const [year, m] = month.split('-');
    const heading = local({
      ko: `${year}년 ${+m}월`,
      en: `${year} / ${m}`,
      zh: `${year}年${+m}月`,
      ja: `${year}年${+m}月`,
    });
    return `<section data-month="${esc(month)}"><h2>${heading}</h2>
      ${items
        .map(
          (
            item,
          ) => `<a class="catalog-row" href="/posts/${esc(item.slug)}.html" data-type="${esc(item.type)}" data-slug="${esc(item.slug)}">
        <time datetime="${esc(item.date)}">${esc(item.date.slice(5).replace('-', '.'))}</time>
        <strong>${headline(item, false)}</strong>
        <span class="catalog-kind">${local(topics[item.type])}</span>
        <span class="catalog-time">${readingTime(item)}</span>
      </a>`,
        )
        .join('\n')}
    </section>`;
  });
  const types = lane
    ? `<a class="catalog-all" href="/archive.html">← ${local({ ko: '전체 글', en: 'All posts', zh: '全部文章', ja: '全記事' })}</a>`
    : Object.entries({ '': all, ...topics })
        .map(
          ([key, name]) =>
            `<button type="button" data-filter="${key}" aria-pressed="${!key}">${local(name)}</button>`,
        )
        .join('');
  return `<div id="catalog" data-version="${esc(version)}">
    <div class="catalog-title">
      <h1>${local(title)} <small id="total" role="status">${posts.length}</small></h1>
      <label class="catalog-search" hidden>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m16 16 6 6"/></svg>
        <span class="sr">${local(placeholder)}</span>
        <input type="search" id="search" autocomplete="off" data-placeholder="${esc(JSON.stringify(placeholder))}" placeholder="${placeholder.ko}">
      </label>
    </div>
    <div class="filters" hidden>
      <div>${types}</div>
      <label><span class="sr">${local(months)}</span>
        <select id="month"><option value="">${months.ko}</option>${[...groups.keys()].map((key) => `<option value="${esc(key)}">${esc(key.replace('-', '.'))}</option>`).join('')}</select>
      </label>
    </div>
    <p class="search-warning" role="status" hidden>${local({ ko: '본문을 불러올 수 없어 제목에서만 검색했어요.', en: 'Could not load posts. Showing title matches only.', zh: '正文加载失败，仅显示标题匹配项。', ja: '本文を取得できないためタイトルだけ検索しました。' })}</p>
    <p class="no-matches" hidden>${local({ ko: '조건에 맞는 글이 없어요.', en: 'No matches.', zh: '未找到文章。', ja: '該当する記事がありません。' })}
      <button type="button" id="reset-search">${local({ ko: '검색 초기화', en: 'Reset', zh: '重置', ja: 'リセット' })}</button>
    </p>
    ${entries.join('\n')}
  </div>`;
}

// Exclude internal source fields and untranslated markers from the public search index.
export function searchIndex(posts, lang) {
  return (
    JSON.stringify(
      Object.fromEntries(
        posts.map((post) => [
          post.slug,
          [
            post.title[lang],
            post.summary[lang],
            introText(post, lang),
            detailSummary(post)[lang],
            ...(post.localizedBody[lang] || []),
          ]
            .filter((value, index, fields) => value && fields.indexOf(value) === index)
            .join(' '),
        ]),
      ),
    ) + '\n'
  );
}
