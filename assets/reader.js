(() => {
  const article = document.querySelector('.reader');
  if (!article) return;

  const body = article.querySelector('.reader-body');
  const toc = article.querySelector('.reader-toc');
  const list = toc.querySelector('div');
  const mobile = article.querySelector('.reader-index');
  const menu = mobile.querySelector('nav');
  const summary = mobile.querySelector('summary');
  const current = summary.querySelector(':scope > span');
  const progress = article.querySelector('.reader-progress');
  let headings = [];
  let active = -1;
  let frame;

  // A direct visit uses the dated home link. Returning to a real listing should
  // also restore its filters and scroll position via the browser's history.
  if (document.referrer) {
    const from = new URL(document.referrer);
    if (from.origin === location.origin && !from.pathname.startsWith('/posts/')) {
      for (const link of article.querySelectorAll('.reader-back')) {
        link.href = from.href;
        link.addEventListener('click', event => {
          if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || history.length < 2) return;
          event.preventDefault();
          history.back();
        });
      }
    }
  }

  function returnToTop(event) {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state, '', url);
    article.tabIndex = -1;
    article.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  article.querySelector('a[href="#article"]').addEventListener('click', returnToTop);
  document.querySelector('.foot a[href="#top"]')?.addEventListener('click', returnToTop);

  function followActiveLink(container) {
    const link = container.children[active];
    if (!link || !container.clientHeight) return;
    const offset = link.getBoundingClientRect().top - container.getBoundingClientRect().top;
    if (offset < 0 || offset + link.offsetHeight > container.clientHeight) {
      container.scrollTop += offset - container.clientHeight / 3;
    }
  }

  function syncPosition() {
    frame = null;
    const area = body.getBoundingClientRect();
    const headerHeight = progress.getBoundingClientRect().bottom + mobile.offsetHeight;
    const percent = (innerHeight - area.top) / Math.max(1, area.height);
    progress.style.transform = `scaleX(${scrollY < 5 ? 0 : Math.max(0, Math.min(1, percent))})`;
    if (toc.hidden) return;
    const lastPassed = headings.findLastIndex(node => node.getBoundingClientRect().top <= headerHeight + 32);
    const next = Math.max(0, lastPassed);
    if (next === active) return;
    for (const container of [list, menu]) {
      container.children[active]?.removeAttribute('aria-current');
      container.children[next].setAttribute('aria-current', 'location');
    }
    active = next;
    current.textContent = headings[active].textContent;
    if (!list.matches(':hover, :focus-within')) followActiveLink(list);
  }

  function queuePosition() {
    if (!frame) frame = requestAnimationFrame(syncPosition);
  }

  function sectionFromHash() {
    const target = document.getElementById(location.hash.slice(1));
    return headings.includes(target) ? target : null;
  }

  // The same fragment addresses the corresponding heading in the visible language.
  function indexArticle() {
    headings.forEach(node => node.removeAttribute('id'));
    const prose = body.querySelector('.prose:not([hidden])');
    headings = [...prose.querySelectorAll('h2, h3, h4, h5, h6')];
    const links = headings.map((node, i) => {
      node.id = 'section-' + (i + 1);
      node.tabIndex = -1;
      const link = document.createElement('a');
      link.href = '#' + node.id;
      link.textContent = node.textContent;
      return link;
    });
    list.replaceChildren(...links);
    menu.replaceChildren(...links.map(link => link.cloneNode(true)));
    mobile.open = false;
    mobile.hidden = toc.hidden = headings.length < 2;
    active = -1;
    sectionFromHash()?.scrollIntoView();
    queuePosition();
  }

  for (const container of [list, menu]) {
    container.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      mobile.open = false;
      history.replaceState(history.state, '', link.hash);
      const heading = sectionFromHash();
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView();
    });
  }
  mobile.addEventListener('toggle', () => {
    if (mobile.open) followActiveLink(menu);
  });
  function closeOutsideMenu(event) {
    if (mobile.open && !mobile.contains(event.target)) mobile.open = false;
  }
  document.addEventListener('click', closeOutsideMenu);
  document.addEventListener('focusin', closeOutsideMenu);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobile.open) {
      mobile.open = false;
      summary.focus();
    }
  });

  const copyLabels = {
    ko: ['복사', '복사됨', '직접 복사'],
    en: ['Copy', 'Copied', 'Select text'],
    zh: ['复制', '已复制', '手动复制'],
    ja: ['コピー', 'コピー済み', '手動でコピー'],
  };
  const confirmation = document.createElement('span');
  confirmation.className = 'reader-confirmation';
  confirmation.setAttribute('role', 'status');
  article.append(confirmation);
  let clearConfirmation;
  for (const code of body.querySelectorAll('p code, li code')) {
    const text = code.textContent;
    const standalone = text === code.parentElement.textContent;
    if (!standalone && text.length <= 55 && !text.startsWith('git worktree add ')) continue;
    const labels = copyLabels[code.closest('.prose').dataset.langBlock] || copyLabels.en;
    if (code.closest('a')) continue;
    if (text.startsWith('fatal:')) {
      code.classList.add('reader-error');
      continue;
    }
    // Inline commands can be followed by Korean particles. Keep them in the
    // sentence instead of splitting it into fragments around a block.
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'reader-copy';
    copy.title = labels[0];
    copy.setAttribute('aria-label', labels[0] + ' ' + text);
    if (standalone) {
      code.parentElement.classList.add('reader-snippet');
      copy.textContent = labels[0];
      code.after(copy);
    } else {
      code.replaceWith(copy);
      copy.append(code);
    }
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        confirmation.textContent = labels[1];
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        confirmation.textContent = labels[2];
      }
      clearTimeout(clearConfirmation);
      clearConfirmation = setTimeout(() => { confirmation.textContent = ''; }, 1800);
    });
  }

  indexArticle();
  document.addEventListener('gajae:language', indexArticle);
  window.addEventListener('scroll', queuePosition, { passive: true });
  new ResizeObserver(queuePosition).observe(body);
  document.fonts.ready.then(() => {
    sectionFromHash()?.scrollIntoView();
    queuePosition();
  });
})();
