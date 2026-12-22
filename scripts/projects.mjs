import { esc, local } from './editorial.mjs';

const title = local({ ko: '프로젝트', en: 'Projects', zh: '项目', ja: 'プロジェクト' });
const version = local({ ko: '버전', en: 'Version', zh: '版本', ja: 'バージョン' });
const release = local({ ko: '릴리스', en: 'Release', zh: '发布版本', ja: 'リリース' });

function byline(project) {
  const date = esc(project.date);
  return `<div class="byline">
    <span class="topic">${esc(project.name)}</span>
    <time datetime="${date}">${date}</time>
  </div>`;
}

function entry(project) {
  const image = project.previewImage || project.heroImage || project.characterImage;
  return `<article>
    <a class="project-entry" href="/projects/${esc(project.slug)}.html">
      <h2 class="headline">${local(project.title)}</h2>
      <p>${local(project.summary)}</p>
      ${byline(project)}
      ${image ? `<img loading="lazy" decoding="async" src="${esc(image)}" alt="">` : ''}
    </a>
  </article>`;
}

function external(url, text) {
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} <span aria-hidden="true">↗</span></a>`;
}

function repository(repo) {
  const latest = repo.latestRelease;
  const count = value => Number(value).toLocaleString('en-US');
  const tag = latest ? external(latest.url, latest.tag) : '';
  const current = esc(repo.version || 'n/a');
  // Show a distinct release only if its tag differs from the recorded version.
  const versionText = latest && latest.tag === repo.version ? tag : current;
  const separateRelease = latest && latest.tag !== repo.version
    ? `<div><dt>${release}</dt><dd>${tag}</dd></div>` : '';
  return `<li>
    <strong>${external(repo.url, repo.fullName || repo.label)}</strong>
    <dl>
      <div><dt>Stars</dt><dd>${count(repo.stars)}</dd></div>
      <div><dt>Forks</dt><dd>${count(repo.forks)}</dd></div>
      <div><dt>${version}</dt><dd>${versionText}</dd></div>
      ${separateRelease}
    </dl>
  </li>`;
}

function repositories(repos) {
  if (!repos.length) return '';
  return `<section class="project-repos">
    <h2>GitHub</h2>
    <ul>${repos.map(repository).join('\n')}</ul>
  </section>`;
}

export function renderProjects(projects, repos) {
  return `<section class="project-index">
    <h1 class="headline">${title}</h1>
    ${projects.map(entry).join('\n')}
  </section>
  ${repositories(repos)}`;
}

export function renderProject(project, repos, projectBodyList) {
  const image = project.detailImage || project.heroImage || project.characterImage;
  const repo = repos.find(item => item.fullName === project.repo);
  return `<article class="project-detail">
    <div class="reader-rail">
      <a class="reader-back" href="/projects/"><span aria-hidden="true">←</span>${title}</a>
    </div>
    <div class="reader-column">
      <header class="reader-title">
        <div class="reader-meta">${byline(project)}</div>
        <h1 class="headline">${local(project.title)}</h1>
        <p>${local(project.summary)}</p>
      </header>
      ${image ? `<img class="project-cover" src="${esc(image)}" alt="${esc(project.name)}">` : ''}
      <div class="reader-body">${projectBodyList(project)}</div>
      ${repo ? repositories([repo]) : ''}
    </div>
  </article>`;
}
