import { esc, headline, local } from './editorial.mjs';

// The article slug is the durable identifier. Feed position changes with every new post.
const examples = new Map([
  [
    '2026-12-22-setup-tip-a-branch-can-only-be-checked-out-in-one-worktree',
    {
      key: 'worktree',
      tech: 'Git',
      question: '기존 폴더는 그대로 두고 같은 커밋을 다른 폴더에서 열 수 있을까?',
    },
  ],
  [
    '2026-12-21-setup-tip-poll-for-a-condition-instead-of-sleeping',
    {
      key: 'wait',
      tech: 'Shell',
      question: '파일 생성 시각을 바꾸면 고정 대기와 조건 확인은 각각 언제 끝날까?',
    },
  ],
  [
    '2026-12-20-setup-tip-local-declaration-hides-exit-status',
    {
      key: 'local',
      tech: 'Bash',
      question: 'false가 실패했는데 다음 줄이 실행된다. 선언과 대입을 나누면 무슨 차이가 날까?',
    },
  ],
  [
    '2026-12-19-setup-tip-find-print0-xargs-0',
    {
      key: 'xargs',
      tech: 'Shell',
      question: '공백이 들어간 파일명 하나가 몇 개의 인자로 넘어갈까?',
    },
  ],
  [
    '2026-12-18-setup-tip-bash-pipefail',
    {
      key: 'pipefail',
      tech: 'Bash',
      question: '앞의 명령이 실패하고 마지막 명령이 성공하면 파이프라인의 종료 코드는?',
    },
  ],
  [
    '2026-12-17-setup-tip-git-diff-three-dots',
    {
      key: 'diff',
      tech: 'Git',
      question: 'main과 feature가 서로 다른 파일을 고쳤다. 비교의 출발점은 어느 커밋일까?',
    },
  ],
  [
    '2026-12-16-setup-tip-dict-get-eager-default',
    {
      key: 'cache',
      tech: 'Python',
      question: '캐시에 값이 있어도 기본값을 만드는 함수가 호출될까?',
    },
  ],
  [
    '2026-12-15-setup-tip-sqlite-foreign-keys-before-begin',
    {
      key: 'sqlite',
      tech: 'SQLite',
      question: '같은 연결에서 외래 키 검사를 켰다. BEGIN 순서를 바꾸면 조회값은?',
    },
  ],
]);

export function labKey(post) {
  return examples.get(post.slug)?.key;
}

export function renderLabButton(post, variant) {
  const example = examples.get(post.slug);
  if (!example) return '';
  const { key, tech, question } = example;
  const label = local({
    ko: tech + ' 실험 열기',
    en: tech + ' demo (KO)',
    zh: tech + ' 演示（韩语）',
    ja: tech + ' 実験（韓国語）',
  });
  const preset = Number.isInteger(variant) ? ` data-variant="${variant}"` : '';
  // The article remains readable even when the optional simulation cannot load.
  return `<button type="button" class="lab-launch" hidden aria-haspopup="dialog"
    data-lab="${key}" data-tech="${esc(tech)}" data-question="${esc(question)}"${preset}>
    ${label}<span aria-hidden="true">→</span>
  </button>`;
}

export function renderLabIndex(posts) {
  const articles = new Map(posts.map((post) => [post.slug, post]));
  const title = local({ ko: '코드 실험', en: 'Code labs', zh: '代码实验', ja: 'コード実験' });
  const intro = local({
    ko: '글에서 다룬 코드의 조건을 바꿔 결과를 비교해 보세요. 명령은 실제로 실행되지 않습니다.',
    en: 'Change an example’s inputs to compare simulated results. The demos are in Korean. No commands are executed.',
    zh: '更改示例条件，比较模拟结果。演示使用韩语，不会执行实际命令。',
    ja: '条件を変えてシミュレーション結果を比較できます。実験は韓国語で、コマンドは実行されません。',
  });
  const rows = [];
  for (const [slug, example] of examples) {
    const post = articles.get(slug);
    if (!post) continue;
    rows.push(`<article>
      <a href="/posts/${slug}.html">
        <span class="lab-tech">${esc(example.tech)}</span>
        <div>
          <h2 class="headline">${headline(post)}</h2>
          <p lang="ko">${esc(example.question)}</p>
        </div>
      </a>
      ${renderLabButton(post)}
    </article>`);
  }
  return `<section class="lab-index">
    <h1>${title}</h1>
    <p>${intro}</p>
    ${rows.join('\n')}
  </section>`;
}
