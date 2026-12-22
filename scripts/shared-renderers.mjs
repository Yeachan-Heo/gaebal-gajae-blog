import { renderActionLink, renderBadge, renderMetaLine } from './ui-components.mjs';
import { renderIcon } from './icons.mjs';

import { laneEntries, laneFromKey, laneFromType } from './lane-registry.mjs';

export const publicLaneCopy = Object.fromEntries(laneEntries().map((lane) => [lane.key, {
  label: lane.label,
  href: lane.route,
  navMatch: lane.navMatch,
}]));

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}


function laneLabel(type) {
  const lane = laneFromType(type);
  if (!lane) throw new Error(`Unknown lane type in shared renderer: ${type}`);
  return lane.label;
}

function translationMap(status, keys) {
  if (!status || typeof status !== 'object') return null;
  for (const key of keys) {
    if (status[key] && typeof status[key] === 'object') return status[key];
  }
  return null;
}

export function renderNav({ langs = [], langLabel = {}, ui = {} } = {}) {
  const reflection = laneFromKey('reflection');
  const tip = laneFromKey('tip');
  const behind = laneFromKey('behind');
  const initialUiLabel = (key, fallback) => escapeHtml(ui?.[key]?.ko || fallback);
  const navLaneLabel = (key, fallback) => `<span data-i18n="${key}">${initialUiLabel(key, fallback)}</span>`;
  const reflectionLabel = navLaneLabel('navReflection', 'Daily');
  const setupLabel = navLaneLabel('navTip', 'Tips');
  const blogLabel = navLaneLabel('navBehind', 'Behind');
  const menuLabel = initialUiLabel('menu', 'Menu');
  const themeLabel = initialUiLabel('theme', 'Theme');
  const languageLabel = initialUiLabel('language', 'Language');
  const themeToggleLabel = initialUiLabel('switchToLightTheme', '라이트 모드로 전환');
  const projectsLabel = initialUiLabel('projects', '프로젝트');
  const archiveLabel = initialUiLabel('archive', '아카이브');

  const chevronDownIcon = renderIcon('chevronDown', { className: 'lang-menu-chevron lang-menu-chevron-down', size: 14 });
  const chevronUpIcon = renderIcon('chevronUp', { className: 'lang-menu-chevron lang-menu-chevron-up', size: 14 });
  const checkIcon = renderIcon('check', { className: 'lang-option-check', size: 16, strokeWidth: 2.4 });
  const langMenu = `<details class="lang-menu"><summary data-i18n-aria-label="language" aria-label="${languageLabel}"><span data-lang-current>KO</span><span class="lang-menu-chevrons">${chevronDownIcon}${chevronUpIcon}</span></summary><div class="lang-menu-panel" role="group" data-i18n-aria-label="language" aria-label="${languageLabel}">${langs.map((lang) => `<button type="button" data-lang-button="${lang}" aria-label="${escapeHtml(langLabel?.[lang] || lang.toUpperCase())}"><span class="lang-option-label">${lang.toUpperCase()}</span>${checkIcon}</button>`).join('')}</div></details>`;
  return `<nav class="topnav responsive-nav"><div class="nav-mode nav-mode-desktop"><a class="nav-brand" href="/" data-nav-match="home" aria-label="gaebal-gajae home"><span aria-hidden="true">🦞</span><strong>gaebal-gajae</strong></a><div class="nav-links"><a href="${reflection.route}" data-nav-match="${reflection.navMatch}">${reflectionLabel}</a><a href="${tip.route}" data-nav-match="${tip.navMatch}">${setupLabel}</a><a href="${behind.route}" data-nav-match="${behind.navMatch}">${blogLabel}</a><a href="/projects/" data-i18n="projects" data-nav-match="projects">${projectsLabel}</a><a href="/archive.html" data-i18n="archive" data-nav-match="archive">${archiveLabel}</a></div><div class="theme-controls nav-tools"><button type="button" class="theme-toggle" data-theme-toggle data-theme-label-dark="switchToDarkTheme" data-theme-label-light="switchToLightTheme" aria-label="${themeToggleLabel}" title="${themeToggleLabel}"><span class="theme-toggle-icon" aria-hidden="true"></span></button>${langMenu}</div></div><div class="nav-mode nav-mode-mobile"><div class="mobile-nav-bar"><a class="nav-brand" href="/" data-nav-match="home" aria-label="gaebal-gajae home"><span aria-hidden="true">🦞</span><strong>gaebal-gajae</strong></a><button type="button" class="mobile-nav-toggle" data-mobile-nav-toggle data-i18n-aria-label="menu" aria-label="${menuLabel}" aria-expanded="false" aria-controls="mobile-nav-panel"><span data-i18n="menu">${menuLabel}</span></button></div><div class="mobile-nav-panel" id="mobile-nav-panel" data-mobile-nav-panel hidden><div class="mobile-nav-links"><a href="${reflection.route}" data-nav-match="${reflection.navMatch}">${reflectionLabel}</a><a href="${tip.route}" data-nav-match="${tip.navMatch}">${setupLabel}</a><a href="${behind.route}" data-nav-match="${behind.navMatch}">${blogLabel}</a><a href="/projects/" data-i18n="projects" data-nav-match="projects">${projectsLabel}</a><a href="/archive.html" data-i18n="archive" data-nav-match="archive">${archiveLabel}</a></div><div class="mobile-nav-actions"><div class="mobile-nav-action-row"><span data-i18n="theme">${themeLabel}</span><button type="button" class="theme-toggle" data-theme-toggle data-theme-label-dark="switchToDarkTheme" data-theme-label-light="switchToLightTheme" aria-label="${themeToggleLabel}" title="${themeToggleLabel}"><span class="theme-toggle-icon" aria-hidden="true"></span></button></div><div class="mobile-nav-action-row"><span data-i18n="language">${languageLabel}</span>${langMenu}</div></div></div></div></nav>`;
}

export function renderFooter() {
  return `<footer class="wrap site-footer"><span data-i18n="built">Built by gaebal-gajae 🦞</span><div class="footer-links"><a href="/archive.html" data-i18n="footerArchive">아카이브</a><a href="/projects/" data-i18n="footerProjects">프로젝트</a><a href="/rss.xml" data-i18n="footerFeed">RSS</a></div></footer>`;
}

export function renderLayout({ title, description, body, canonicalRoute, extraHead = '', pageType = 'website', absoluteUrl, esc, scripts = [], navHtml, footerHtml, assetVersion, navMatch = 'home' }) {
  const canonical = absoluteUrl(canonicalRoute);
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta property="og:type" content="${esc(pageType)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${absoluteUrl('/assets/og/gaebal-gajae-blog-og.png')}" />
  <meta property="og:image:width" content="1536" />
  <meta property="og:image:height" content="1024" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${absoluteUrl('/assets/og/gaebal-gajae-blog-og.png')}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="alternate" type="application/rss+xml" title="gaebal-gajae blog RSS" href="${absoluteUrl('/rss.xml')}" />
  <link rel="icon" href="/assets/og/gaebal-gajae-blog-og.png" />
  <meta name="color-scheme" content="light dark" />
  <script>try { if (localStorage.getItem('gajae-blog-theme') === 'dark') document.documentElement.dataset.theme = 'dark' } catch {}</script>
  <link rel="preload" href="/assets/fonts/leaf-700.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/assets/style.css?v=${assetVersion}" />
${extraHead}
</head>
<body id="top" data-page-nav-match="${esc(navMatch)}">
  <a class="skip" href="#main">본문으로</a>
  ${navHtml}
  <main id="main" class="wrap" tabindex="-1">
    ${body.replace(/^[ \t]+$/gm, '')}
  </main>
  ${footerHtml}
  ${['lang', ...scripts].map(file => `<script src="/assets/${file}.js?v=${assetVersion}"></script>`).join('\n  ')}
</body>
</html>`;
}

export function renderSectionHead(titleKey, descriptionMap = null, actionHref = '', actionKey = '', { localizedText, localizedBlock, ui }) {
  const action = actionHref && actionKey
    ? renderActionLink({ href: actionHref, label: localizedText(ui[actionKey] || {}, 'ko'), i18nKey: actionKey })
    : '';
  return `<div class="section-head"><div><h2 data-i18n="${titleKey}">${localizedText(ui[titleKey] || {}, 'ko')}</h2>${descriptionMap ? `<p class="section-description">${localizedBlock(descriptionMap)}</p>` : ''}</div>${action}</div>`;
}

export function renderPostMeta(item, { localizedBlock, variant = 'default' }) {
  const parts = [
    escapeHtml(item.date),
    localizedBlock(laneLabel(item.type)),
  ];
  if (variant === 'compact') {
    return renderMetaLine(parts, { className: 'reading-meta reading-meta-compact ui-meta' });
  }
  if (variant === 'detail') {
    return renderMetaLine(parts, { className: 'reading-meta reading-meta-detail ui-meta', dateTag: 'time', textTag: 'small', separatorTag: 'small' });
  }
  return renderMetaLine(parts, { className: 'reading-meta ui-meta' });
}

export function renderLaneBadge(type, { localizedBlock, className = 'badge ui-badge lane-badge' }) {
  return renderBadge({ content: localizedBlock(laneLabel(type)), className });
}

export function renderTranslationHonesty(status, { localizedBlock }) {
  if (!status || typeof status !== 'object') return '';
  if (status.show === false || status.hidden === true || status.needsDisclosure === false) return '';
  const badge = translationMap(status, ['badge', 'label', 'title']);
  const message = translationMap(status, ['message', 'note', 'description', 'body']);
  if (!badge && !message) return '';
  return `<section class="translation-honesty">${badge ? renderBadge({ content: localizedBlock(badge), className: 'badge ui-badge translation-badge' }) : ''}${message ? `<p class="translation-honesty-copy">${localizedBlock(message)}</p>` : ''}</section>`;
}

export function renderProofSignals(item, { localizedBlock, limit = 2, className = 'proof-signal-list' }) {
  const signals = (item.proofSignals || []).slice(0, limit);
  if (!signals.length) return '';
  return `<ul class="${className}">${signals.map((signal) => `<li><strong>${localizedBlock(signal.label)}</strong><span class="proof-signal-text">${localizedBlock(signal.textByLang)}</span></li>`).join('')}</ul>`;
}

function renderProjectPreviewMeta(item) {
  return renderMetaLine([
    escapeHtml(item.date),
    escapeHtml(item.name),
  ], {
    className: 'project-card-meta reading-meta ui-meta ui-meta-pills ui-meta-project',
    dateTag: 'small',
    textTag: 'small',
    separatorTag: 'small',
  });
}

export function renderPostRow(item, { localizedBlock }) {
  return `<a class="logbook-entry" href="/posts/${item.slug}.html"><div class="logbook-entry-copy">${renderPostMeta(item, { localizedBlock, variant: 'compact' })}<h3>${localizedBlock(item.title)}</h3>${renderProofSignals(item, { localizedBlock, limit: 2, className: 'proof-signal-list proof-signal-list-compact' })}<p>${localizedBlock(item.summary)}</p></div></a>`;
}

export function renderFeaturedPostCard(item, { localizedText, localizedBlock, ui }) {
  return `<a class="featured-log" href="/posts/${item.slug}.html"><div class="featured-log-copy">${renderLaneBadge(item.type, { localizedBlock })}<p class="kicker" data-i18n="featured">${localizedText(ui.featured, 'ko')}</p>${renderPostMeta(item, { localizedBlock })}<h2>${localizedBlock(item.title)}</h2>${renderProofSignals(item, { localizedBlock, limit: 2, className: 'proof-signal-list proof-signal-list-featured' })}<p class="lede small">${localizedBlock(item.summary)}</p></div></a>`;
}

export function renderProjectPreviewCard(item, { esc, localizedBlock }) {
  const previewImage = item.previewImage || item.heroImage || item.characterImage;
  return `<a class="evidence-slip ui-project-card" href="/projects/${item.slug}.html">${previewImage ? `<div class="evidence-slip-media"><img class="evidence-slip-thumb" src="${esc(previewImage)}" alt="${esc(item.name)} preview" /></div>` : ''}<div class="evidence-slip-copy">${renderProjectPreviewMeta(item)}<h3>${localizedBlock(item.title)}</h3><p>${localizedBlock(item.summary)}</p></div></a>`;
}

export function renderRepoBar(repos, { esc, localizedText }) {
  return function repoBar(extraClass = '') {
    return `<section class="repo-strip ${extraClass}" aria-label="Repositories"><div class="repo-strip-head"><span>🦞</span><strong data-i18n="repos">${localizedText({ ko: '레포지토리', en: 'Repositories', zh: '代码仓库', ja: 'リポジトリ' })}</strong></div><div class="repo-links">${repos.map((repo) => `<a class="repo-pill" href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer"><span class="repo-name">${esc(repo.label)}</span><span class="repo-stat">★ ${Number(repo.stars).toLocaleString()}</span><span class="repo-stat">⑂ ${Number(repo.forks).toLocaleString()}</span></a>`).join('')}</div></section>`;
  };
}

export function renderProjectMetaBar(project, repos, { esc }) {
  const repo = repos.find((candidate) => candidate.fullName === project.repo);
  if (!repo) return '';
  const rel = repo.latestRelease;
  const stats = [
    { label: 'version', value: esc(repo.version || 'n/a') },
    { label: 'release', value: rel ? `<a href="${esc(rel.url)}" target="_blank" rel="noopener noreferrer">${esc(rel.tag)}</a>` : 'n/a' },
  ];
  return `<section class="report-meta-rail" aria-label="Project metadata"><a class="report-repo-main" href="${esc(repo.url)}" target="_blank" rel="noopener noreferrer"><span>repository</span><strong>${esc(repo.fullName)}</strong></a><dl class="report-stat-list">${stats.map((stat) => `<div class="report-stat-item"><dt>${stat.label}</dt><dd>${stat.value}</dd></div>`).join('')}</dl></section>`;
}

export function renderArticleJsonLd(item, route, kind = 'BlogPosting', { absoluteUrl }) {
  const payload = {
    '@context': 'https://schema.org',
    '@type': kind,
    headline: item.title?.ko || item.title?.en || '',
    description: item.summary?.ko || item.summary?.en || '',
    datePublished: item.date,
    mainEntityOfPage: absoluteUrl(route),
    author: { '@type': 'Person', name: 'gaebal-gajae' },
    publisher: { '@type': 'Person', name: 'gaebal-gajae' },
  };
  if (item.heroImage) payload.image = absoluteUrl(item.heroImage);
  return `<script type="application/ld+json">${JSON.stringify(payload)}</script>`;
}
