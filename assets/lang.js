(() => {
  const root = document.documentElement;
  const params = new URL(location.href).searchParams;
  function read(key) {
    try {
      return localStorage.getItem('gajae-blog-' + key);
    } catch {
      return null;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem('gajae-blog-' + key, value);
    } catch {
      /* preferences stay in this tab */
    }
  }
  function language(code) {
    const short = String(code).toLowerCase().split('-')[0];
    return ['ko', 'en', 'zh', 'ja'].includes(short) ? short : null;
  }
  const settings = document.querySelector('.settings');
  const dark = document.querySelector('#dark-mode');
  const reduce = document.querySelector('#reduce-motion');
  const motionPref = matchMedia('(prefers-reduced-motion: reduce)');

  function applyTheme(theme) {
    dark.checked = theme === 'dark';
    root.dataset.theme = dark.checked ? 'dark' : 'light';
    save('theme', root.dataset.theme);
  }
  function applyLanguage(value) {
    const lang = language(value) || 'ko';
    root.lang = lang;
    document.querySelectorAll('[data-i18n-text]').forEach((el) => {
      const translations = JSON.parse(el.getAttribute('data-i18n-text'));
      el.textContent = translations[lang] || translations.ko || translations.en || '';
    });
    document
      .querySelectorAll('[data-lang-block]')
      .forEach((el) => (el.hidden = el.dataset.langBlock !== lang));
    document
      .querySelectorAll('[data-lang-button]')
      .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.langButton === lang)));
    document.querySelectorAll('[data-placeholder]').forEach((el) => {
      const labels = JSON.parse(el.dataset.placeholder);
      el.placeholder = labels[lang] || labels.ko;
    });
    save('lang', lang);
    const url = new URL(location.href);
    if (url.searchParams.has('lang') && url.searchParams.get('lang') !== lang) {
      url.searchParams.set('lang', lang);
      history.replaceState(history.state, '', url);
    }
    document.dispatchEvent(new CustomEvent('gajae:language', { detail: lang }));
  }
  let size = 0;
  function adjustSize(target) {
    const heading = [...document.querySelectorAll('.reader-body .prose:not([hidden]) > *')].find(
      (el) => el.getBoundingClientRect().bottom > innerHeight * 0.25,
    );
    const top = heading?.getBoundingClientRect().top;
    size = Math.max(-2, Math.min(3, Number(target) || 0));
    root.style.setProperty('--delta', size + 'px');
    document.querySelector('#text-default').hidden = size !== 0;
    document.querySelector('#text-value').value = size ? (size > 0 ? '+' : '') + size : '';
    document.querySelector('[data-size="-1"]').disabled = size === -2;
    document.querySelector('[data-size="1"]').disabled = size === 3;
    if (heading && scrollY && top < innerHeight) scrollBy(0, heading.getBoundingClientRect().top - top);
    save('size', String(size));
  }
  window.gajaeBlogSetLang = applyLanguage;
  window.gajaeBlogSetTheme = applyTheme;
  applyTheme(read('theme'));
  applyLanguage(language(params.get('lang')) || read('lang'));
  adjustSize(read('size'));
  reduce.checked = read('reduced-motion') === 'true' || motionPref.matches;
  root.classList.toggle('still', reduce.checked);
  dark.addEventListener('change', () => applyTheme(dark.checked ? 'dark' : 'light'));
  reduce.addEventListener('change', () => {
    root.classList.toggle('still', reduce.checked);
    save('reduced-motion', String(reduce.checked));
  });
  settings.querySelector('.preferences').hidden = false;
  document.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-lang-button]');
    if (choice) applyLanguage(choice.dataset.langButton);
    const scale = event.target.closest('[data-size]');
    if (scale) adjustSize(scale.dataset.size === '0' ? 0 : size + Number(scale.dataset.size));
    if (choice || !settings.contains(event.target) || event.target.closest('a')) settings.open = false;
  });
  document.addEventListener('focusin', (event) => {
    if (!settings.contains(event.target)) settings.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && settings.open) {
      settings.open = false;
      settings.querySelector('summary').focus();
    }
    if (
      event.key !== '/' ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.target.closest('input,textarea,select,[contenteditable]') ||
      document.querySelector('dialog[open]')
    )
      return;
    event.preventDefault();
    const field = document.querySelector('#search');
    if (field) {
      field.focus();
      field.select();
    } else document.querySelector('.search-link').click();
  });
})();
