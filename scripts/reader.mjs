import { detailSummary, esc, headline, local, postMeta } from './editorial.mjs';
import { renderLabButton } from './labs.mjs';
import { renderProofSignals, renderTranslationHonesty } from './shared-renderers.mjs';

function furtherReading(neighbors, related, ui, localizedBlock) {
  const entries = [];
  const included = new Set();
  function add(item, label) {
    if (!item || included.has(item.slug)) return;
    included.add(item.slug);
    const prefix = label ? local(label) : `<time datetime="${esc(item.date)}">${esc(item.date.slice(5).replace('-', '.'))}</time>`;
    entries.push(`<a href="/posts/${esc(item.slug)}.html">
      <small>${prefix}</small><strong>${headline(item, false)}</strong><span aria-hidden="true">→</span>
    </a>`);
  }
  add(neighbors.newer, ui.newerPost);
  add(neighbors.older, ui.olderPost);
  related.forEach(item => add(item));
  return entries.length ? `<nav class="reader-next" aria-labelledby="next-title">
    <h2 id="next-title">${localizedBlock(ui.relatedPosts)}</h2>${entries.join('')}
  </nav>` : '';
}

function sourceLink(post) {
  // The source field can also hold private working paths, never publish those.
  const path = post.source?.path;
  if (typeof path !== 'string' || !path.startsWith('https://')) return '';
  const label = local({ ko: '참고 문서', en: 'Reference', zh: '参考文档', ja: '参考資料' });
  return `<a class="reader-source" href="${esc(path)}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`;
}

export function renderReader({ post, neighbors, related, bodyList, localizedBlock, ui }) {
  const back = `<a class="reader-back" href="/?date=${esc(post.date)}">
    <span aria-hidden="true">←</span>${local({ ko: '글 목록', en: 'Posts', zh: '文章列表', ja: '記事一覧' })}
  </a>`;
  const contents = local({ ko: '목차', en: 'Contents', zh: '目录', ja: '目次' });
  const top = local({ ko: '글 처음으로', en: 'Back to top', zh: '回到开头', ja: '記事の先頭へ' });
  const notice = renderTranslationHonesty(post.translationStatus, { localizedBlock });
  const signals = renderProofSignals(post, { localizedBlock, limit: 3 });

  return `<article class="reader" id="article">
    <div class="reader-progress" aria-hidden="true"></div>
    <aside class="reader-rail">
      ${back}
      <nav class="reader-toc" aria-labelledby="toc-label" hidden>
        <h2 id="toc-label">${contents}</h2>
        <div></div>
      </nav>
    </aside>
    <div class="reader-column">
      <header class="reader-title">
        <div class="reader-meta">${postMeta(post, true)}${renderLabButton(post)}</div>
        <h1 class="headline">${headline(post)}</h1>
        <p>${localizedBlock(detailSummary(post))}</p>
        ${notice}
      </header>
      <details class="reader-index" hidden>
        <summary><b id="index-label">${contents}</b><span></span></summary>
        <nav aria-labelledby="index-label"></nav>
      </details>
      <div class="reader-body">${bodyList(post)}</div>
      <footer class="reader-footer">
        ${sourceLink(post)}
        ${signals ? `<details class="reader-notes"><summary>${local({
          ko: '핵심 내용', en: 'Key points', zh: '要点', ja: '要点',
        })}</summary>${signals}</details>` : ''}
        ${furtherReading(neighbors, related, ui, localizedBlock)}
        <div class="reader-end">${back}<a href="#article">${top} ↑</a></div>
      </footer>
    </div>
  </article>`;
}
