(() => {
  const catalog = document.querySelector('#catalog');
  const input = catalog.querySelector('#search');
  const select = catalog.querySelector('#month');
  const buttons = [...catalog.querySelectorAll('[data-filter]')];
  const sections = [...catalog.querySelectorAll('[data-month]')];
  const count = catalog.querySelector('#total');
  const failure = catalog.querySelector('.search-warning');
  const empty = catalog.querySelector('.no-matches');
  const lang = () => document.documentElement.lang;
  const cache = new Map();
  const normalize = (value) => value.normalize('NFC').toLowerCase().replace(/\s+/g, '');
  const rows = [...catalog.querySelectorAll('.catalog-row')].map((link) => ({
    link,
    month: link.closest('[data-month]').dataset.month,
    title: normalize(link.dataset.slug + ' ' + link.textContent),
  }));
  const url = new URL(location.href);
  let filter =
    buttons.find((button) => button.dataset.filter === url.searchParams.get('type'))?.dataset.filter || '';
  input.value = url.searchParams.get('q') || '';
  select.value = url.searchParams.get('month') || '';
  if (select.selectedIndex < 0) select.selectedIndex = 0;
  let revision = 0;

  async function search(updateURL = true) {
    const request = ++revision;
    const q = input.value.trim();
    const code = lang();
    const terms = q.split(/\s+/).filter(Boolean).map(normalize);
    if (updateURL) {
      const next = new URL(location.href);
      for (const [key, value] of Object.entries({ q, type: filter, month: select.value })) {
        if (value) next.searchParams.set(key, value);
        else next.searchParams.delete(key);
      }
      next.hash = '';
      history.replaceState(history.state, '', next);
    }
    select.options[0].text = { ko: '모든 달', en: 'All months', zh: '全部月份', ja: 'すべての月' }[code];
    buttons.forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter)),
    );
    let body = null;
    failure.hidden = true;
    if (terms.length) {
      if (!cache.has(code)) {
        const path = '/assets/search/' + code + '.json?v=' + catalog.dataset.version;
        cache.set(
          code,
          fetch(path)
            .then((response) => {
              if (!response.ok) throw new Error('Search index unavailable');
              return response.json();
            })
            .then((data) => new Map(Object.entries(data).map(([slug, text]) => [slug, normalize(text)]))),
        );
      }
      catalog.setAttribute('aria-busy', 'true');
      try {
        body = await cache.get(code);
      } catch {
        if (request !== revision) return;
        cache.delete(code);
        failure.hidden = false;
      }
      if (request !== revision) return;
    }
    catalog.removeAttribute('aria-busy');
    let total = 0;
    for (const { link, title, month } of rows) {
      const { slug, type } = link.dataset;
      const visible =
        (!filter || type === filter) &&
        (!select.value || month === select.value) &&
        terms.every((term) => title.includes(term) || body?.get(slug)?.includes(term));
      link.hidden = !visible;
      if (visible) total++;
    }
    sections.forEach((section) => (section.hidden = !section.querySelector('.catalog-row:not([hidden])')));
    count.textContent = total + { ko: '편', en: '', ja: '件', zh: '篇' }[code];
    empty.hidden = total > 0;
  }

  catalog.querySelector('.filters').hidden = false;
  catalog.querySelector('.catalog-search').hidden = false;
  buttons.forEach(
    (button) =>
      (button.onclick = () => {
        filter = button.dataset.filter;
        search();
      }),
  );
  select.onchange = () => search();
  input.oninput = () => search();
  document.addEventListener('gajae:language', () => search(false));
  catalog.querySelector('#reset-search').onclick = () => {
    input.value = '';
    select.value = '';
    filter = '';
    search();
    input.focus();
  };
  search(false).then(() => {
    if (location.hash === '#search') input.focus();
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#search') input.focus();
  });
})();
