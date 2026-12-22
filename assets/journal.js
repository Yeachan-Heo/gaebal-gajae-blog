(() => {
  const journal = document.getElementById('journal');
  if (!journal) return;
  const find = selector => journal.querySelector(selector);
  const counts = new Map(JSON.parse(journal.dataset.days));
  const days = [...counts.keys()]; // Newest first, ISO publication dates.
  if (!days.length) return;
  const latest = days[0];
  const earliest = days.at(-1);
  const pageSize = Number(journal.dataset.pageSize);
  const issues = find('#issues');
  const flip = find('.flip');
  const prev = find('#prev');
  const next = find('#next');
  const more = find('#more');
  const message = find('#journal-message');
  const calendar = find('#calendar');
  const grid = find('#monthDays');
  const entries = new Map([...issues.children].map(el => [el.dataset.date, el]));
  let current = latest;
  let visible = pageSize;
  let month;
  let picked;
  let archive;
  let revision = 0;

  const strings = {
    ko: { choose: '날짜 선택', older: '이전 발행일', newer: '다음 발행일', before: '이전 달', after: '다음 달', close: '달력 닫기', posts: '글', error: '글을 불러오지 못했어요. 다시 시도하거나 전체 글을 열어 주세요.' },
    en: { choose: 'Choose date', older: 'Earlier date', newer: 'Later date', before: 'Previous month', after: 'Next month', close: 'Close calendar', posts: 'Posts', error: 'Could not load earlier posts. Retry or open All posts.' },
    zh: { choose: '选择日期', older: '上一发文日', newer: '下一发文日', before: '上个月', after: '下个月', close: '关闭日历', posts: '文章', error: '无法加载文章。请重试或查看全部文章。' },
    ja: { choose: '日付を選択', older: '前の投稿日', newer: '次の投稿日', before: '前の月', after: '次の月', close: 'カレンダーを閉じる', posts: '記事', error: '記事を読み込めませんでした。再試行するか、すべての記事を開いてください。' },
  };
  const lang = () => document.documentElement.lang;
  const labels = () => strings[lang()] || strings.ko;
  const pad = n => String(n).padStart(2, '0');
  const iso = date => date.toISOString().slice(0, 10);
  // Use UTC throughout so a reader's device never shifts a publication into the prior day.
  const formats = new Map();
  function format(key, options) {
    const name = lang() + JSON.stringify(options);
    if (!formats.has(name)) formats.set(name, new Intl.DateTimeFormat(lang(), { ...options, timeZone: 'UTC' }));
    return formats.get(name).format(new Date(key));
  }
  const fullDate = key => format(key, { dateStyle: 'full' });
  const dayLabel = key => `${fullDate(key)}, ${labels().posts} ${counts.get(key) || 0}`;
  const valid = key => key >= earliest && key <= latest &&
    /^\d{4}-\d\d-\d\d$/.test(key) && !Number.isNaN(Date.parse(key)) && iso(new Date(key)) === key;

  function refreshLabels() {
    const { choose, older, newer, before, after, close } = labels();
    prev.setAttribute('aria-label', older);
    next.setAttribute('aria-label', newer);
    find('#priorMonth').setAttribute('aria-label', before);
    find('#laterMonth').setAttribute('aria-label', after);
    find('#closeCalendar').setAttribute('aria-label', close);
    for (const section of issues.children) {
      const key = section.dataset.date;
      const button = section.querySelector('.datePick');
      const year = key.slice(0, 4) === latest.slice(0, 4) ? '' : key.slice(0, 4) + ' · ';
      const name = fullDate(key);
      section.setAttribute('aria-label', name);
      button.setAttribute('aria-label', `${choose}, ${name}`);
      button.disabled = false;
      section.querySelector('.weekday').textContent = year + format(key, { weekday: 'long' });
    }
    // Some entries may have been outside the document when the language changed.
    for (const block of issues.querySelectorAll('[data-lang-block]')) {
      block.hidden = block.dataset.langBlock !== lang();
    }
  }

  function emptyDay(key, previous, following) {
    const section = document.createElement('section');
    section.dataset.count = '0';
    section.dataset.date = key;
    const margin = entries.get(latest).querySelector('.dateMargin').cloneNode(true);
    margin.querySelector('.flip')?.remove();
    const time = margin.querySelector('time');
    time.dateTime = key;
    time.replaceChildren(key.slice(5, 7), Object.assign(document.createElement('span'), { textContent: '.' }), key.slice(8));
    section.append(margin, find('#empty-day').content.cloneNode(true));
    section.querySelector('[data-step="-1"]').textContent = '← ' + previous.slice(5).replace('-', '.');
    section.querySelector('[data-step="1"]').textContent = following.slice(5).replace('-', '.') + ' →';
    return section;
  }

  async function loadArchive() {
    const response = await fetch(journal.dataset.archive);
    if (!response.ok) throw new Error('Missing journal archive');
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    const sections = [...template.content.querySelectorAll('.issue')];
    if (sections.length !== days.length - pageSize ||
        sections.some((node, i) => node.dataset.date !== days[i + pageSize])) {
      throw new Error('Unexpected journal archive');
    }
    for (const node of sections) entries.set(node.dataset.date, node);
  }

  function remember(y = scrollY) {
    const url = new URL(location.href);
    if (current === latest) url.searchParams.delete('date');
    else url.searchParams.set('date', current);
    history.replaceState({ ...history.state, journal: { date: current, visible, y } }, '', url);
  }

  async function render(date, limit, action) {
    const request = ++revision;
    const older = days.filter(day => day < date);
    const following = days.findLast(day => day > date);
    const page = [date, ...older.slice(0, limit - 1)];
    if (page.some(key => counts.has(key) && !entries.has(key))) {
      journal.setAttribute('aria-busy', 'true');
      try {
        await (archive ??= loadArchive());
      } catch {
        archive = null;
        if (request === revision) {
          // A bookmarked older date may have failed on the first page load.
          // Keep the statically rendered feed and calendar usable.
          refreshLabels();
          flip.hidden = false;
          more.hidden = false;
          next.disabled = current === latest;
          message.classList.remove('journal-sr');
          message.textContent = labels().error;
        }
        return;
      } finally {
        journal.removeAttribute('aria-busy');
      }
    }
    if (request !== revision) return;
    const oldSize = issues.children.length;
    const sections = page.map((key, index) => {
      const node = entries.get(key) || emptyDay(key, older[0], following);
      node.className = index === 0 ? 'issue primary' : 'issue backNumber';
      return node;
    });
    sections[0].querySelector('.dateMargin > div').append(flip);
    prev.disabled = !older.length;
    next.disabled = !following;
    more.hidden = older.length < limit;
    flip.hidden = days.length < 2;
    issues.replaceChildren(...sections);
    current = date;
    visible = limit;
    refreshLabels();
    message.classList.add('journal-sr');
    message.textContent = dayLabel(date);
    if (action === 'restore') {
      const y = history.state?.journal?.y;
      if (y) document.fonts.ready.then(() => {
        if (request === revision) window.scrollTo({ top: y, behavior: 'instant' });
      });
      return;
    }
    if (action === 'more') {
      sections[oldSize]?.querySelector('a').focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const target = action === 'prev' ? prev : action === 'next' ? next : null;
      (target && !target.disabled ? target : sections[0].querySelector('.datePick')).focus({ preventScroll: true });
      if (!document.documentElement.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        issues.animate([{opacity: .45, transform: 'translateY(3px)'}, {opacity: 1, transform: 'none'}], 175);
      }
    }
    remember();
  }

  function move(step) {
    const key = step < 0 ? days.find(day => day < current) : days.findLast(day => day > current);
    if (key) render(key, pageSize, step < 0 ? 'prev' : 'next');
  }

  function drawMonth(key) {
    month = key.slice(0, 7);
    const start = new Date(month + '-01');
    const last = new Date(start);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    find('#monthTitle').textContent = format(start, { year: 'numeric', month: 'long' });
    find('#priorMonth').disabled = month === earliest.slice(0, 7);
    find('#laterMonth').disabled = month === latest.slice(0, 7);
    const weekdays = find('#weekdays');
    weekdays.replaceChildren();
    // January 1, 2023 was a Sunday, matching getUTCDay()'s first column.
    for (let n = 1; n <= 7; n++) {
      const label = document.createElement('span');
      label.textContent = format(`2023-01-0${n}`, { weekday: lang() === 'en' ? 'short' : 'narrow' });
      weekdays.append(label);
    }
    grid.replaceChildren();
    for (let n = 1; n <= last.getUTCDate(); n++) {
      const day = month + '-' + pad(n);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = n;
      button.disabled = day < earliest || day > latest;
      if (n === 1) button.style.gridColumnStart = start.getUTCDay() + 1;
      button.dataset.date = day;
      button.setAttribute('aria-label', dayLabel(day));
      button.setAttribute('aria-pressed', String(picked === day));
      const dots = document.createElement('span');
      for (let i = 0; i < (counts.get(day) || 0); i++) dots.append(document.createElement('i'));
      button.append(dots);
      grid.append(button);
    }
  }

  function turnMonth(step) {
    const first = new Date(month + '-01');
    first.setUTCMonth(first.getUTCMonth() + step);
    drawMonth(iso(first));
  }

  const query = new URLSearchParams(location.search).get('date');
  const date = valid(query) ? query : latest;
  const state = history.state?.journal;
  render(date, state?.date === date ? state.visible : pageSize, 'restore');
  document.addEventListener('gajae:language', refreshLabels);
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  more.onclick = () => render(current, visible + pageSize, 'more');
  journal.addEventListener('click', event => {
    if (event.target.closest('a')) remember();
    const step = event.target.closest('[data-step]');
    if (step) move(Number(step.dataset.step));
    const button = event.target.closest('.datePick');
    if (!button) return;
    picked = button.closest('.issue').dataset.date;
    drawMonth(picked);
    calendar.showModal();
    grid.querySelector('[aria-pressed="true"]').focus();
  });
  find('#priorMonth').onclick = () => turnMonth(-1);
  find('#laterMonth').onclick = () => turnMonth(1);
  find('#closeCalendar').onclick = () => calendar.close();
  find('#latestDay').onclick = () => { calendar.close(); render(latest, pageSize); };
  grid.onclick = event => {
    const button = event.target.closest('button[data-date]');
    if (!button || button.disabled) return;
    calendar.close();
    render(button.dataset.date, pageSize);
  };
  calendar.addEventListener('click', event => {
    if (event.target !== calendar) return;
    const r = calendar.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) calendar.close();
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step) return;
    if (calendar.open && grid.contains(event.target)) {
      event.preventDefault();
      const target = new Date(event.target.dataset.date);
      target.setUTCDate(target.getUTCDate() + step);
      const key = iso(target);
      if (key < earliest || key > latest) return;
      if (!key.startsWith(month)) drawMonth(key);
      grid.querySelector(`[data-date="${key}"]`).focus();
    } else if (Math.abs(step) === 1 && !document.querySelector('dialog[open], details[open]') &&
      !event.target.closest('input, textarea, select, [contenteditable]')) {
      event.preventDefault();
      move(step);
    }
  });
})();
