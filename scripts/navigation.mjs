import { laneEntries } from './lane-registry.mjs';
import { esc, local, topics } from './editorial.mjs';

const mainLinks = [
  ['home', '/', { ko: '최신 글', en: 'Latest', zh: '最新文章', ja: '最新記事' }],
  ['archive', '/archive.html', { ko: '전체 글', en: 'Archive', zh: '全部文章', ja: '記事一覧' }],
  ['labs', '/labs/', { ko: '코드 실험', en: 'Code labs', zh: '代码实验', ja: 'コード実験' }],
];
const project = [
  'projects',
  '/projects/',
  { ko: '프로젝트', en: 'Projects', zh: '项目', ja: 'プロジェクト' },
];

function link([key, href, label], active) {
  return `<a href="${href}" data-nav-match="${key}"${key === active ? ' aria-current="page"' : ''}>${local(label)}</a>`;
}

export function header(active, langLabel) {
  const links = mainLinks.map((entry) => link(entry, active)).join('');
  const lanes = laneEntries()
    .map((lane) => link([lane.navMatch, lane.route, topics[lane.taxonomies[0]]], active))
    .join('');
  const search = local({ ko: '글 검색', en: 'Search', zh: '搜索', ja: '検索' });
  const navLabel = local({
    ko: '메뉴와 읽기 설정',
    en: 'Menu and reading preferences',
    zh: '菜单与阅读设置',
    ja: 'メニューと表示設定',
  });
  const size = local({ ko: '본문 글자 크기', en: 'Text size', zh: '正文字号', ja: '本文の文字サイズ' });
  return `<header class="wrap mast">
    <a class="brand" href="/" aria-label="gaebal-gajae">gaebal-gajae<span>.</span></a>
    <nav class="primary-links">${links}</nav>
    <a class="search-link" href="/archive.html#search" aria-keyshortcuts="/">
      <span class="sr">${search}</span>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" aria-hidden="true"><circle cx="10.25" cy="10.25" r="7.3"/><path d="M15.7 15.7l5.7 5.7"/></svg>
    </a>
    <details class="settings">
      <summary><span class="sr">${navLabel}</span><svg width="23" height="19" viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 6H22M2 14H22"/></svg></summary>
      <div class="settings-panel">
        <nav class="primary-mobile">${links}</nav>
        <nav class="lane-links">${lanes}${link(project, active)}</nav>
        <div class="preferences" hidden>
          <div class="settings-row"><span>${size}</span>
            <div class="size-buttons">
              <button type="button" data-size="-1">−<span class="sr">${local({ ko: '작게', en: 'Smaller', zh: '缩小', ja: '小さく' })}</span></button>
              <button type="button" data-size="0"><span id="text-default">${local({ ko: '기본', en: 'Reset', zh: '默认', ja: '標準' })}</span><output id="text-value"></output></button>
              <button type="button" data-size="1">+<span class="sr">${local({ ko: '크게', en: 'Larger', zh: '放大', ja: '大きく' })}</span></button>
            </div>
          </div>
          <label class="settings-row">${local({ ko: '다크 모드', en: 'Dark mode', zh: '深色模式', ja: 'ダークモード' })}<input type="checkbox" id="dark-mode" data-theme-toggle></label>
          <label class="settings-row">${local({ ko: '동작 줄이기', en: 'Reduce motion', zh: '减少动态效果', ja: '動きを減らす' })}<input type="checkbox" id="reduce-motion"></label>
          <div class="lang-options">${Object.entries(langLabel)
            .map(
              ([code, label]) =>
                `<button type="button" data-lang-button="${code}" lang="${code}">${esc(label)}</button>`,
            )
            .join('')}</div>
        </div>
      </div>
    </details>
  </header>`;
}

export function footer() {
  return `<footer class="wrap foot">
    <a href="/">gaebal-gajae</a>
    <div>${link(project, '')}<a href="/rss.xml">RSS</a><a href="https://github.com/Yeachan-Heo/gaebal-gajae-blog">GitHub</a><a href="mailto:contact@layofflabs.com">contact@layofflabs.com</a>
    <a href="#top">${local({ ko: '맨 위로', en: 'Top', zh: '顶部', ja: '先頭' })} ↑</a></div>
  </footer>`;
}
