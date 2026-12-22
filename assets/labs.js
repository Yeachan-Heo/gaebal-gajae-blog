// Each example is a deterministic model. Commands are strings for display and copying only.
(() => {
  const options = {
    worktree: { choices: ['main 재사용', '브랜치 없이', '새 브랜치'], ink: '#00432e', paper: '#c3f4d8' },
    wait: { choices: ['0.3초 기다리기', '0.05초마다 확인'], ink: '#1d306b', paper: '#cfddff' },
    local: { choices: ['한 줄로 선언', '두 줄로 분리'], ink: '#5a2010', paper: '#ffc8af' },
    xargs: { choices: ['기본 구분', 'NUL로 구분'], ink: '#41225c', paper: '#e5d6fc' },
    pipefail: { choices: ['pipefail 끄기', 'pipefail 켜기'], ink: '#471936', paper: '#ffd2e3' },
    diff: { choices: ['두 점 ..', '세 점 ...'], ink: '#212f0c', paper: '#e5f697' },
    cache: { choices: ['dict.get', '키 먼저 확인'], ink: '#452a04', paper: '#ffe093' },
    sqlite: { choices: ['BEGIN 뒤에 켜기', 'BEGIN 전에 켜기'], ink: '#05374b', paper: '#b9edf4' },
  };

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const esc = (value) =>
    String(value).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const defaults = { variant: 0, alternate: false, delay: 600 };

  // Delay in milliseconds. For polling, a file created exactly on a tick is visible on that tick.
  function checkTime(variant, delay) {
    return variant ? Math.min(1000, Math.ceil(delay / 50) * 50) : 300;
  }

  const graph = (body, caption) =>
    `<svg viewBox="0 0 520 356" aria-hidden="true">${body}</svg><figcaption>${esc(caption)}</figcaption>`;
  const title = (x, y, s, size = 18, col = 'currentColor', cls = '') =>
    `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle" font-weight="600" font-size="${size}" fill="${col}">${esc(s)}</text>`;
  const path = (d, w = 4, c = 'currentColor', dash = false, cls = '') =>
    `<path class="${cls}" d="${d}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" fill="none" ${dash ? 'stroke-dasharray="7 8"' : ''}/>`;
  const dot = (x, y, r = 9, c = 'currentColor', cls = '') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" class="${cls}"/>`;
  const block = (x, y, w, h, c, rx = 0) =>
    `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
  const chip = (x, y, t, w = 130, c = 'currentColor') =>
    block(x, y, w, 46, c, 23) + title(x, y + 7, t, 19, 'var(--lab-paper)', 'mono');
  const branchNode = (x, y, c, n) => dot(x, y, 23, c) + title(x, y + 7, n, 21, 'var(--lab-paper)', 'mono');
  const errorInk = '#b72711',
    bg = 'var(--lab-paper)',
    ink = 'currentColor';
  function folder(x, txt, fail = false) {
    return `<g transform="translate(${x},266)"><path d="M-52 0H-9L1 10H52V66H-52Z" stroke="${fail ? errorInk : ink}" stroke-width="3" fill="${fail ? bg : ink}" ${fail ? 'stroke-dasharray="6 6"' : ''}/>${title(0, 44, txt, 19, fail ? errorInk : bg, 'mono')}</g>`;
  }
  function worktreeGraph(variant, alternate) {
    const fail = variant === 0,
      c = fail ? errorInk : ink;
    const bridge = alternate
      ? 'M390 266V70'
      : fail
        ? 'M390 266V133 Q390 77 314 77H297'
        : 'M390 266V150Q390 77 317 77H260';
    const a = alternate ? 130 : 260;
    const graphic =
      path(alternate ? 'M130 266V77H390' : 'M130 266V150Q130 77 203 77H260') +
      path(bridge, 4, c, fail, 'trace') +
      '<g class="oldTip">' +
      title(a, 34, '커밋 A', 17) +
      branchNode(a, 77, ink, 'A') +
      '</g>' +
      (alternate
        ? '<g class="newTip">' +
          title(390, 34, '커밋 B', 17) +
          branchNode(390, 77, ink, 'B') +
          '</g>' +
          path('M240 69L230 77L240 85', 3)
        : '') +
      chip(130, 176, 'main') +
      chip(390, 176, ['main', 'HEAD', 'fix/thing'][variant], 156, c) +
      folder(130, 'repo') +
      folder(390, '../next', fail) +
      (fail ? dot(390, 230, 18, c) + path('M383 223l14 14m0-14l-14 14', 3, bg) : '');
    return graph(
      graphic,
      fail
        ? '이미 사용 중인 main은 기본 설정에서 거부된다'
        : alternate
          ? variant === 1
            ? 'main은 A에 남고 HEAD만 B를 가리킨다'
            : 'main은 A에 남고 fix/thing은 B로 이동한다'
          : variant === 1
            ? 'HEAD가 브랜치를 거치지 않고 A를 가리킨다'
            : '두 브랜치 모두 같은 커밋 A에서 시작한다',
    );
  }
  function diffGraph(variant, alternate) {
    const l = alternate ? 391 : 129,
      r = alternate ? 129 : 391,
      src = alternate ? 'feature' : 'main',
      dst = alternate ? 'main' : 'feature';
    const full = 'M' + l + ' 222V191Q' + l + ' 132 260 85 Q' + r + ' 132 ' + r + ' 191V222';
    const partial = 'M260 85Q' + r + ' 132 ' + r + ' 191V222';
    return graph(
      title(260, 41, '공통 조상') +
        path(full, 3, ink, true) +
        path(variant ? partial : full, 9, ink, false, 'trace') +
        branchNode(260, 85, ink, 'A') +
        branchNode(l, 222, variant ? '#7a8453' : ink, alternate ? 'C' : 'B') +
        branchNode(r, 222, ink, alternate ? 'B' : 'C') +
        title(l, 277, src, 22, ink, 'mono') +
        title(r, 277, dst, 22, ink, 'mono') +
        title(l, 315, variant ? '비교 제외' : '출발', 17) +
        title(r, 315, '도착', 17),
      (variant ? 'A' : alternate ? 'C' : 'B') +
        ' → ' +
        (alternate ? 'B' : 'C') +
        '　' +
        (variant ? '공통 조상에서 비교' : '브랜치 끝끼리 비교'),
    );
  }
  function sleepGraph(variant, delay) {
    const stop = checkTime(variant, delay),
      good = delay <= stop;
    const x = (n) => 54 + (n / 1400) * 412;
    let body =
      title(260, 58, good ? '파일 발견' : '파일 없음', 34, good ? ink : errorInk) + path('M54 184H466', 2);
    body += path('M54 184 H' + x(stop), 8, ink, false, 'trace');
    for (let i = 0; i <= 1400; i += 50) {
      if (i % 100 === 0) body += path('M' + x(i) + ' 196v' + (i % 500 === 0 ? 16 : 6), 1.7);
      if (variant && i && i <= stop) body += dot(x(i), 184, 4, bg);
    }
    body +=
      path('M' + x(delay) + ' 124V202', 2, ink, true) +
      dot(x(delay), 184, 15, bg) +
      dot(x(delay), 184, 11, ink) +
      dot(x(delay), 184, 4, bg) +
      title(clamp(x(delay), 87, 435), 113, (delay / 1000).toFixed(2) + '초 생성', 17) +
      path('M' + x(stop) + ' 185v64', 3, good ? ink : errorInk) +
      title(x(stop), 279, (stop / 1000).toFixed(2) + '초 확인', 21, good ? ink : errorInk) +
      title(260, 330, '점을 좌우로 끌어 생성 시각 변경', 15);
    return graph(body, variant ? '파일을 찾거나 1초가 지나면 종료' : '0.3초에 한 번만 확인');
  }
  function exitGraph(variant, pipe) {
    const s = pipe ? ['false', 'true', '전체'] : ['false', 'local', '다음 줄'];
    if (variant && !pipe) s[1] = '대입';
    const y = 163;
    return graph(
      [95, 260, 425].map((x, i) => title(x, 80, s[i], 22, ink, 'mono')).join('') +
        path('M95 163H425', 3, ink, true) +
        [95, 260, 425]
          .map((x, i) => {
            const status = i === 0 ? 1 : i === 1 ? +!!(variant && !pipe) : variant;
            return (
              dot(x, y, 58, status ? errorInk : ink) +
              title(x, y + 17, i === 2 && !pipe ? (variant ? '×' : '→') : String(status), 51, bg)
            );
          })
          .join('') +
        title(260, 279, variant ? '종료 1  ·  실행 중단' : '종료 0  ·  NEXT 출력', 25),
      pipe
        ? variant
          ? '앞의 실패가 파이프라인 결과에 반영된다'
          : '마지막 명령이 성공했다'
        : variant
          ? '대입문의 종료 상태는 1이다'
          : 'local 자체는 성공했다',
    );
  }
  function argumentsGraph(variant) {
    const names = variant ? ['alpha beta.txt', 'gamma.txt'] : ['alpha', 'beta.txt', 'gamma.txt'];
    let content = chip(260, 56, 'alpha beta.txt', 230) + chip(260, 118, 'gamma.txt', 230);
    for (let i = 0; i < names.length; i++) {
      const x = variant ? [139, 381][i] : [97, 259, 421][i],
        y = 244;
      content +=
        path('M260 154Q260 189 ' + x + ' 216', 3, ink, false, 'trace') +
        chip(x, y, names[i], variant ? 213 : 145) +
        title(x, 302, '인자 ' + (i + 1), 17);
    }
    return graph(
      content,
      variant ? '파일 2개가 인자 2개로 전달된다' : '공백에서 이름이 갈라져 인자가 3개가 된다',
    );
  }
  function cacheGraph(variant, alternate) {
    const fired = !variant || alternate;
    let g = title(260, 57, 'build_fallback()', 25, ink, 'mono');
    for (let i = 0; i < 3; i++) {
      const x = 112 + i * 148;
      g +=
        dot(x, 170, 54, ink) +
        title(x, 182, fired ? '1' : '0', 38, bg) +
        title(x, 267, i + 1 + '번째 조회', 18);
    }
    return graph(g, '세 번 조회하는 동안 기본값 함수가 ' + (fired ? '3회' : '0회') + ' 호출된다');
  }
  function sqlGraph(variant) {
    return graph(
      path('M136 72V250', 3, ink, true) +
        dot(136, 72) +
        dot(136, 161) +
        dot(136, 250) +
        title(273, 80, variant ? '설정 ON' : 'BEGIN', 23) +
        title(273, 169, variant ? 'BEGIN' : '설정 ON', 23) +
        title(265, 257, '조회 결과', 19) +
        dot(402, 249, 49, variant ? ink : errorInk) +
        title(402, 265, String(variant), 48, bg),
      variant ? '트랜잭션 시작 전에 켜면 1이 유지된다' : '트랜잭션 안에서 바꾼 설정은 무시된다',
    );
  }
  function simulate(key, state) {
    const { variant, alternate, delay } = state;
    let svg,
      cmd,
      output,
      desc,
      extra = '',
      hint = '각 설정은 같은 초기 조건에서 비교합니다.';
    if (key === 'worktree') {
      svg = worktreeGraph(variant, alternate);
      cmd =
        'git worktree add ' +
        ['../next main', '--detach ../next main', '-b fix/thing ../next main'][variant];
      if (alternate) cmd += ' &&\ngit -C ../next commit --allow-empty -m B';
      output = variant
        ? alternate
          ? variant === 1
            ? 'HEAD → B　/　main → A'
            : 'fix/thing → B　/　main → A'
          : '생성 성공 · ' + (variant === 1 ? '## HEAD (no branch)' : '## fix/thing')
        : '생성 거부 · 종료 코드 128';
      desc = !variant
        ? 'repo가 이미 main을 사용 중이라 ../next가 만들어지지 않는다. 다른 두 옵션을 골라 보자.'
        : alternate
          ? variant === 1
            ? '브랜치 없이도 커밋할 수 있다. B를 계속 쓰려면 다른 커밋으로 옮기기 전에 여기서 새 브랜치를 만들자.'
            : '새 커밋 B는 fix/thing에서 이어진다. 기존 폴더의 main은 그대로 A에 있다.'
          : variant === 1
            ? '같은 커밋을 브랜치 없이 열었다. 이 상태에서 한 번 커밋하면 어떤 포인터가 이동할까?'
            : '같은 커밋에서 새 브랜치 fix/thing을 만들었다. 이 폴더에서 커밋해도 main은 움직이지 않는다.';
      extra = variant ? (alternate ? '커밋 전으로' : '한 번 커밋하기') : '';
      hint =
        '각 예제는 ../next가 없는 상태에서 시작합니다. 새 폴더의 상태는 git -C ../next status -sb로 확인합니다.';
    } else if (key === 'wait') {
      const stop = checkTime(variant, delay);
      svg = sleepGraph(variant, delay);
      output = (delay <= stop ? '통과' : '실패') + ' · ' + (stop / 1000).toFixed(2) + '초에 확인 종료';
      desc =
        delay <= stop
          ? stop === delay
            ? '이 모형에서는 같은 시각에 파일 생성이 먼저 끝났다고 가정한다.'
            : '파일이 생긴 뒤 ' + ((stop - delay) / 1000).toFixed(2) + '초를 더 기다렸다.'
          : variant
            ? '1초 안에 파일이 준비되지 않아 확인을 멈췄다.'
            : '파일이 만들어지기 전에 확인이 끝났다.';
      cmd = variant
        ? 'for i in {1..20}; do\n  sleep 0.05\n  [[ -f result ]] && break\ndone\n[[ -f result ]]'
        : 'sleep 0.3\n[[ -f result ]]';
      hint =
        'Bash로 파일 result를 기다리는 모형입니다. 실제 스케줄링 오차는 제외했으며 1초 상한은 예시입니다.';
    } else if (key === 'local' || key === 'pipefail') {
      const pipe = key === 'pipefail';
      svg = exitGraph(variant, pipe);
      cmd = pipe
        ? 'set -e\nset ' + (variant ? '-' : '+') + 'o pipefail\nfalse | true\necho NEXT'
        : 'set -euo pipefail\nf() {\n  local value' +
          (variant ? '\n  value' : '') +
          '=$(false)\n  echo NEXT\n}\nf';
      output = variant ? '출력 없음 · 종료 코드 1' : 'NEXT · 종료 코드 0';
      desc = pipe
        ? variant
          ? '오른쪽에서 처음 만나는 0이 아닌 종료 상태는 false의 1이다. set -e 때문에 다음 줄로 넘어가지 않는다.'
          : '마지막 명령 true가 0을 반환해 파이프라인이 성공한다. 앞의 실패가 가려진다.'
        : variant
          ? '대입문이 false의 종료 상태 1을 그대로 반환한다. set -e가 스크립트를 중단한다.'
          : 'false는 1로 끝났지만 local이 0을 반환한다. set -e가 보는 값은 0이라 다음 줄이 실행된다.';
      hint =
        '최상위에서 실행하는 독립 Bash 스크립트 예제입니다. 각 코드는 새 Bash 프로세스에서 비교하세요.';
    } else if (key === 'xargs') {
      svg = argumentsGraph(variant);
      cmd =
        "find 'alpha beta.txt' gamma.txt -print" +
        (variant ? '0' : '') +
        ' |\n  xargs ' +
        (variant ? '-0 ' : '') +
        "-n1 printf '<%s>\\n'";
      output = variant ? '<alpha beta.txt>\n<gamma.txt>' : '<alpha>\n<beta.txt>\n<gamma.txt>';
      desc = variant
        ? 'find가 이름 끝에 NUL 문자를 붙이고 xargs가 그 문자만 구분자로 사용한다. 공백이 파일명 안에 남는다.'
        : 'xargs는 공백도 경계로 해석한다. 파일 두 개를 넘겼는데 명령은 세 번 실행된다.';
      hint =
        '예시 파일 두 개가 있는 디렉터리를 가정합니다. 명령을 실행할 때마다 인자를 한 줄씩 표시합니다.';
    } else if (key === 'diff') {
      const left = alternate ? 'feature' : 'main',
        right = alternate ? 'main' : 'feature';
      svg = diffGraph(variant, alternate);
      cmd = 'git diff --name-status ' + left + (variant ? '...' : '..') + right;
      output = variant ? 'M  ' + right + '.txt' : 'M  feature.txt\nM  main.txt';
      desc = variant
        ? '공통 조상 A에서 ' + right + '까지의 변경만 표시한다. 비교 순서를 뒤집으면 다른 파일이 나온다.'
        : '두 브랜치의 끝을 직접 비교한다. ' + left + '에서만 바꾼 내용은 거꾸로 보인다.';
      extra = '비교 방향 뒤집기';
      hint =
        'A에서 갈라진 두 브랜치가 각자 기존 파일 하나를 고친 예시입니다. git log와는 표기 의미가 다릅니다.';
    } else if (key === 'cache') {
      svg = cacheGraph(variant, alternate);
      cmd =
        'cache = ' +
        (alternate ? '{}' : "{'report': 7}") +
        "\ndef build_fallback():\n    print('called')\n    return 0\nfor _ in range(3):\n    x = " +
        (variant
          ? "(cache['report'] if 'report' in cache\n         else build_fallback())"
          : "cache.get('report', build_fallback())");
      output =
        '최종 값 ' + (alternate ? 0 : 7) + ' · 함수 호출 ' + (!variant || alternate ? '3' : '0') + '회';
      desc = alternate
        ? '키가 없어서 기본값이 필요하다. 이 예시는 결과를 캐시에 저장하지 않아 세 번 모두 호출한다.'
        : variant
          ? '키가 있으므로 조건식의 첫 번째 값만 평가한다. 기본값 함수는 한 번도 호출되지 않는다.'
          : 'get을 부르기 전에 인자가 먼저 계산된다. 캐시에 값이 있어도 기본값을 만드는 비용은 그대로 든다.';
      extra = alternate ? '키 있는 캐시로' : '빈 캐시로';
      hint =
        'Python 3에서 report를 세 번 조회합니다. 각 원은 한 번 조회할 때 기본값 함수가 호출된 횟수입니다.';
    } else if (key === 'sqlite') {
      svg = sqlGraph(variant);
      cmd =
        'PRAGMA foreign_keys = OFF;\n' +
        (variant ? 'PRAGMA foreign_keys = ON;\nBEGIN;' : 'BEGIN;\nPRAGMA foreign_keys = ON;') +
        '\nPRAGMA foreign_keys;\nROLLBACK;';
      output = 'foreign_keys = ' + variant;
      desc = variant
        ? '같은 연결에서 BEGIN 전에 설정을 마쳤다. 트랜잭션 안에서 조회해도 1이 나온다.'
        : 'BEGIN 뒤에 설정을 보내면 오류 없이 무시된다. 트랜잭션을 마친 후 다시 켜야 한다.';
      hint = '새 메모리 DB에서만 실행하는 예시입니다. 실제 앱에서는 연결을 열 때 외래 키 검사를 켜세요.';
    }
    return { svg, cmd, output, desc, extra, hint };
  }
  const launches = [...document.querySelectorAll('button.lab-launch[data-lab]')].filter((button) =>
    Object.hasOwn(options, button.dataset.lab),
  );
  const dialog = document.createElement('dialog');
  if (!launches.length || typeof dialog.showModal !== 'function') return;
  dialog.id = 'code-lab';
  dialog.lang = 'ko';
  dialog.setAttribute('aria-labelledby', 'lab-question');
  document.body.append(dialog);

  const saved = new Map();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const get = (selector) => dialog.querySelector(selector);

  function animate(node, frames, duration) {
    if (!node?.animate || reduced.matches || document.documentElement.classList.contains('still')) return;
    node.animate(frames, { duration, easing: 'ease-out' });
  }

  function illustrate(figure, output, key, state) {
    const traces = figure.querySelectorAll('.trace:not([stroke-dasharray])');
    for (const line of traces) {
      const length = line.getTotalLength();
      animate(
        line,
        [
          { strokeDasharray: length, strokeDashoffset: length },
          { strokeDasharray: length, strokeDashoffset: 0 },
        ],
        405,
      );
    }
    if (!traces.length) animate(figure.firstElementChild, [{ opacity: 0.4 }, { opacity: 1 }], 230);
    if (key === 'worktree' && state.alternate) {
      animate(get('.oldTip'), [{ transform: 'translateX(130px)' }, { transform: 'none' }], 350);
      animate(
        get('.newTip'),
        [
          { opacity: 0, transform: 'translateX(-130px)' },
          { opacity: 1, transform: 'none' },
        ],
        385,
      );
    }
    animate(output, [{ opacity: 0.55 }, { opacity: 1 }], 180);
  }

  async function copyCommand(button, command) {
    const value = command.textContent;
    try {
      await navigator.clipboard.writeText(value);
      if (command.textContent === value) button.textContent = '복사됨';
    } catch {
      // Keep copying possible on insecure local previews without clipboard permissions.
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.textContent = '선택됨 · 직접 복사';
    }
  }

  // Allow the chart's time marker and the keyboard-accessible range input to drive one model.
  function connectTimeMarker(figure, slider) {
    let pointer = null;
    function scrub(event) {
      if (event.pointerId !== pointer) return;
      const rect = figure.firstElementChild.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 520;
      const value = clamp(Math.round(((x - 54) / 412) * 140) * 10, 100, 1400);
      if (slider.valueAsNumber !== value) {
        slider.valueAsNumber = value;
        slider.dispatchEvent(new Event('input'));
      }
    }
    figure.onpointerdown = (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      const rect = figure.firstElementChild.getBoundingClientRect();
      if (Math.abs((event.clientY - rect.top) / rect.height - 0.52) > 0.27) return;
      pointer = event.pointerId;
      figure.setPointerCapture(pointer);
      scrub(event);
    };
    figure.onpointermove = scrub;
    figure.onlostpointercapture = () => {
      pointer = null;
      slider.dispatchEvent(new Event('change'));
    };
  }

  // Keep the page's language, fragment and reading history intact while changing settings.
  function reflectUrl(key, state) {
    const url = new URL(location.href);
    const query = url.searchParams;
    for (const name of ['lab', 'v', 'b', 't']) query.delete(name);
    if (key) {
      query.set('lab', key);
      if (state.variant) query.set('v', state.variant);
      if (state.alternate) query.set('b', '1');
      if (key === 'wait' && state.delay !== defaults.delay) query.set('t', state.delay);
    }
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function openLab(button, query) {
    const { lab: key, tech, question, variant } = button.dataset;
    const { choices, ink, paper } = options[key];
    const state = query
      ? {
          variant: clamp(Math.trunc(Number(query.get('v'))) || 0, 0, choices.length - 1),
          alternate: query.get('b') === '1',
          delay: clamp(Math.round((Number(query.get('t')) || defaults.delay) / 10) * 10, 100, 1400),
        }
      : { ...(saved.get(key) || defaults) };
    if (!query && choices[Number(variant)]) {
      if (key === 'worktree' && state.variant !== Number(variant)) state.alternate = false;
      state.variant = Number(variant);
    }
    if (!['diff', 'cache'].includes(key) && !(key === 'worktree' && state.variant)) state.alternate = false;
    saved.set(key, state);

    dialog.dataset.lab = key;
    dialog.innerHTML = `
      <div class="lab-bar">
        <strong></strong>
        <button type="button" class="lab-reset">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4v7h7M4.6 10a8 8 0 1 1 2 8"/></svg>
          초기화
        </button>
        <button type="button" class="lab-dismiss" aria-label="실험 닫기" autofocus>
          <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
        </button>
      </div>
      <h2 id="lab-question"></h2>
      <div class="lab-grid">
        <div class="lab-left">
          <figure></figure>
          ${key === 'wait' ? '<div class="lab-slide"><label for="lab-delay">파일 생성 시각</label><input type="range" id="lab-delay" min="100" max="1400" step="10"><output for="lab-delay"></output></div>' : ''}
          <div class="lab-choice" role="group" aria-label="실험 조건">
            ${choices.map((label, index) => `<button type="button" data-choice="${index}">${esc(label)}</button>`).join('')}
          </div>
          <button type="button" class="lab-extra" hidden></button>
        </div>
        <div>
          <div aria-live="polite" aria-atomic="true"><strong class="lab-out"></strong><p class="lab-detail"></p></div>
          <div class="lab-source">
            <div class="lab-label">예제 코드<button type="button" class="lab-copy" aria-label="예제 코드 복사" aria-live="polite">복사</button></div>
            <pre></pre>
          </div>
          <p class="lab-hint"></p>
        </div>
      </div>`;
    get('.lab-bar strong').textContent = tech + ' 모의 실험';
    get('#lab-question').textContent = question;
    const fig = get('figure'),
      slider = get('input'),
      extra = get('.lab-extra');
    const command = get('pre'),
      result = get('.lab-out'),
      copy = get('.lab-copy');
    fig.style.setProperty('--lab-paper', paper);
    fig.style.color = ink;

    function render(animateChange = true) {
      const model = simulate(key, state);
      dialog.querySelectorAll('[data-choice]').forEach((choice) => {
        choice.setAttribute('aria-pressed', Number(choice.dataset.choice) === state.variant);
      });
      if (slider) {
        slider.value = state.delay;
        const time = (state.delay / 1000).toFixed(2) + '초';
        slider.setAttribute('aria-valuetext', time);
        get('output').textContent = time;
      }
      extra.hidden = !model.extra;
      extra.textContent = model.extra;
      if (command.textContent !== model.cmd) {
        command.textContent = model.cmd;
        copy.textContent = '복사';
      }
      result.classList.toggle(
        'adverse',
        (key === 'worktree' && !state.variant) ||
          (key === 'wait' && state.delay > checkTime(state.variant, state.delay)),
      );
      result.textContent = model.output;
      get('.lab-detail').textContent = model.desc;
      get('.lab-hint').textContent = model.hint;
      fig.innerHTML = model.svg;
      if (animateChange) {
        illustrate(fig, result, key, state);
        reflectUrl(key, state);
      }
    }

    get('.lab-dismiss').onclick = () => dialog.close();
    get('.lab-reset').onclick = () => {
      Object.assign(state, defaults);
      render();
    };
    get('.lab-choice').onclick = (event) => {
      const choice = event.target.closest('[data-choice]');
      if (!choice || Number(choice.dataset.choice) === state.variant) return;
      state.variant = Number(choice.dataset.choice);
      if (key === 'worktree') state.alternate = false;
      render();
    };
    extra.onclick = () => {
      state.alternate = !state.alternate;
      render();
    };
    copy.onclick = () => copyCommand(copy, command);
    if (slider) {
      slider.oninput = () => {
        state.delay = slider.valueAsNumber;
        render(false);
      };
      // Don't write to browser history on every frame of a continuous drag.
      slider.onchange = () => {
        if (dialog.open) reflectUrl(key, state);
      };
      connectTimeMarker(fig, slider);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    render(false);
    reflectUrl(key, state);
  }

  dialog.addEventListener('close', () => {
    if (!dialog.open) reflectUrl();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const { left, top, right, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
      dialog.close();
  });
  launches.forEach((button) => {
    button.hidden = false;
    button.addEventListener('click', () => openLab(button));
  });

  const query = new URLSearchParams(location.search);
  const linked = launches.find((button) => button.dataset.lab === query.get('lab'));
  if (linked) openLab(linked, query);
})();
