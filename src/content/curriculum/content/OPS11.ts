import type { Pipeline } from '@/lib/devops/pipeline';
import type { TerminalCiTool } from '@/lib/terminal/actions-lesson';
import type { TerminalGitCommit } from '@/lib/terminal/git-lesson';
import type { TerminalFile, TerminalMachine } from '@/lib/terminal/lesson';
import type { LessonContent } from '../schema';

/*
 * OPS11 AI 系統的 CI／CD (batch 147): the delivery of OPS06's question service, on the simulated github.example (terminal,
 * environments profile) and on D7 (docs/curriculum/OPS5_ENGINES.md §5, views: ['runs'], product 映像). A made-up parcel
 * company, Larkpost: Lin Mei (the learner) and Omar Reyes. The unit tests, the twelve known questions, the evaluation of 200
 * questions and the image scan are CI tools declared here (E28): their output follows from the files, no model is called and
 * nothing is scanned. The deployment only prints. Four machines, one repository: before (paths: src only, no evaluation),
 * gate (as it should be), tee (the evaluation's exit status is lost in a pipe) and latest (an alias for the model, a tag for
 * the image). Every transcript output was produced by replaying it on the engine; tests/ops11-numbers.test.ts holds each
 * number next to the words that state it. What the lesson says of GitHub Actions and of Trivy was read in their
 * documentation on 2026-12-16: docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax (shell, paths,
 * needs), …/expressions (status checks in `if`), …/events-that-trigger-workflows (forks), …/security/secure-use, the page Troubleshooting
 * required status checks, and trivy.dev/latest/docs/configuration/others (exit code).
 */
const dir = (path: string, owner = 'learner'): TerminalFile => ({ path, kind: 'dir', mode: 0o755, owner });
const wf = (...lines: string[]) => [...lines, ''].join('\n');
const REPO = 'https://github.example/larkpost/support-answers.git', CI = '.github/workflows/ci.yml';
const REGISTRY = 'cr.larkpost.example', IMAGE = `${REGISTRY}/larkpost/support-answers`;
const MEI = { name: 'Lin Mei', email: 'mei@larkpost.example' }, OMAR = { name: 'Omar Reyes', email: 'omar@larkpost.example' };
const PUSH_TOKEN = 'lesson-registry-push', MODEL_KEY = 'lesson-model-key';

// ---- The workflow, job by job.
const ON_MAIN = "if: github.ref == 'refs/heads/main'";
const head = (paths?: string) => ['name: CI', 'on:', '  pull_request:', ...paths ? [paths] : [], '  push:', '    branches: [main]', ...paths ? [paths] : [], 'permissions:', '  contents: read', 'jobs:'];
const TEST = ['  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: python -m unittest'];
const EVALUATE_HEAD = ['  evaluate:', '    needs: test', '    runs-on: ubuntu-latest', '    env:', '      MODEL_API_KEY: ${{ secrets.MODEL_API_KEY }}', '    steps:', '      - uses: actions/checkout@v4', '      - run: python regress.py'];
const EVALUATE = [...EVALUATE_HEAD, '      - run: python evaluate.py --min 90'];
const EVALUATE_TEE = [...EVALUATE_HEAD, '      - name: Evaluate', '        run: python evaluate.py --min 90 | tee report.txt', '      - name: Keep the report', '        if: ${{ !cancelled() }}', '        uses: actions/upload-artifact@v4', '        with:', '          name: eval-report', '          path: report.txt'];
const image = (needs: string, tag: string, outputs = true) => ['  image:', `    needs: ${needs}`, '    runs-on: ubuntu-latest', ...outputs ? ['    outputs:', '      digest: ${{ steps.push.outputs.digest }}'] : [], '    steps:', '      - uses: actions/checkout@v4',
  '      - run: docker build -q -t support:ci .', '      - run: trivy image --exit-code 1 --severity CRITICAL support:ci', '      - name: Push', '        id: push', `        ${ON_MAIN}`, '        env:', '          REGISTRY_TOKEN: ${{ secrets.REGISTRY_TOKEN }}', '        run: |',
  `          echo "$REGISTRY_TOKEN" | docker login ${REGISTRY} -u ci-bot --password-stdin`, `          docker tag support:ci ${IMAGE}:${tag}`, `          docker push ${IMAGE}:${tag} > push.log`, '          cat push.log', '          echo "digest=$(tail -n 1 push.log | cut -d \' \' -f 3)" >> "$GITHUB_OUTPUT"'];
const deploy = (at: string) => ['  deploy:', '    needs: image', `    ${ON_MAIN}`, '    runs-on: ubuntu-latest', '    environment: production', '    steps:', '      - uses: actions/checkout@v4', `      - run: bash scripts/deploy.sh ${IMAGE}${at}`];
const BY_COMMIT = 'sha-${{ github.sha }}', BY_DIGEST = '@${{ needs.image.outputs.digest }}';
const BEFORE = wf(...head("    paths: ['src/**']"), ...TEST, ...image('test', BY_COMMIT), ...deploy(BY_DIGEST));
const GATE = wf(...head(), ...TEST, ...EVALUATE, ...image('evaluate', BY_COMMIT), ...deploy(BY_DIGEST));
const TEE = wf(...head(), ...TEST, ...EVALUATE_TEE, ...image('evaluate', BY_COMMIT), ...deploy(BY_DIGEST));
const LATEST = wf(...head(), ...TEST, ...EVALUATE, ...image('evaluate', 'latest', false), ...deploy(':latest'));

// ---- The repository.
const PROMPT = wf('Answer only from the delivery rules below.', 'If the rules do not say, answer "I do not know" and offer a person.', 'Use at most three sentences.');
const NAMED = 'Name the rule you used.';
const NAMED_PROMPT = `${PROMPT}${NAMED}\n`;
/** Scores well, yet gets a question wrong that was repaired before. */
const FRIENDLY = 'Sound warm and friendly.';
const SHORT_PROMPT = wf('Answer only from the delivery rules below.', 'Use at most three sentences.');
const model = (name: string) => wf('{', `  "model": "${name}",`, '  "temperature": 0', '}');
const PINNED = 'swiftlet-2-2026-08-15', NEWER = 'swiftlet-2-2026-11-10', ALIAS = 'swiftlet-2-latest';
const COMMITS: TerminalGitCommit[] = [
  { id: 'start', message: 'Answer customers from the delivery rules', author: OMAR, time: '2026-11-18 02:00:00', executable: ['scripts/deploy.sh'], files: {
    'README.md': wf('# support-answers', '', 'Answers questions about parcels from the delivery rules.'), 'src/app.py': wf('# reads the prompt and the model settings, asks the model, checks the format'),
    'src/test_app.py': wf('# 14 unit tests; none of them calls the model'), 'prompts/answer.txt': PROMPT, 'config/model.json': model(PINNED), 'config/evals.json': wf('{ "questions": "support-qa-200", "version": "2026-11" }'),
    'regress.py': wf('# asks the 12 questions that were answered wrong before; one wrong answer is a failure'), 'evaluate.py': wf('# asks the questions named in config/evals.json; exits with 1 below --min percent'),
    Dockerfile: wf('FROM python:3.12-slim', 'WORKDIR /app', 'COPY src prompts config ./', 'CMD ["python", "app.py"]'),
    'scripts/deploy.sh': wf('#!/bin/bash', '# In this lesson a deployment only prints; CICD09 deploys for real.', 'set -eu', 'echo "support-answers now runs $1"'), [CI]: BEFORE } },
  { id: 'gate', message: 'Deploy only what passed the evaluation', author: MEI, time: '2026-11-23 02:00:00', files: { [CI]: GATE } },
  { id: 'short', parents: ['start'], message: 'Shorter prompt', author: OMAR, time: '2026-11-24 06:00:00', files: { 'prompts/answer.txt': SHORT_PROMPT } },
  { id: 'named', parents: ['start'], message: 'Name the rule in every answer', author: OMAR, time: '2026-11-24 07:00:00', files: { 'prompts/answer.txt': NAMED_PROMPT } },
  { id: 'friendly', parents: ['start'], message: 'Warmer tone', author: OMAR, time: '2026-11-24 08:00:00', files: { 'prompts/answer.txt': `${PROMPT}${FRIENDLY}\n` } },
  { id: 'tee', parents: ['gate'], message: 'Keep the evaluation report', author: OMAR, time: '2026-11-24 03:00:00', files: { [CI]: TEE } },
  { id: 'alias', parents: ['gate'], message: 'Always use the newest model', author: OMAR, time: '2026-11-24 03:00:00', files: { [CI]: LATEST, 'config/model.json': model(ALIAS) } },
];

// ---- What the checks say (declared: the files decide).
const NO_KEY = { when: [{ env: 'MODEL_API_KEY', set: false }], stderr: 'MODEL_API_KEY is not set', exit: 2, seconds: 1 };
const prompt = (text: string) => ({ path: 'prompts/answer.txt', includes: text }), SHORTENED = { path: 'prompts/answer.txt', excludes: 'I do not know' };
/** The alias and the version it points to now: whatever is not the version that was approved. */
const NOT_PINNED = { path: 'config/model.json', excludes: PINNED };
/** Of the 200 questions, by the prompt and the model: the rows of the pipeline below (PROMPTS), the first that fits. The last prompt with the newer model is missing: the twelve questions stop it before. */
const SCORES = [[[SHORTENED, NOT_PINNED], 164], [[SHORTENED], 171], [[prompt(NAMED), NOT_PINNED], 181], [[prompt(NAMED)], 188], [[prompt(FRIENDLY)], 186], [[NOT_PINNED], 176], [undefined, 185]] as const;
const evaluation = (min: number): TerminalCiTool => ({ command: `python evaluate.py --min ${min}`, cases: [NO_KEY, ...SCORES.map(([when, n]) => ({
  ...when ? { when: [...when] } : {}, stdout: `answered by ${when?.some(w => w === NOT_PINNED) ? NEWER : PINNED}, questions support-qa-200 (2026-11)\n${n} of 200 passed (${(n / 2).toFixed(1)}%), minimum ${min}.0%`, ...n < min * 2 ? { exit: 1 } : {}, seconds: 240 }))] });
const TOOLS: TerminalCiTool[] = [
  { command: 'python -m unittest', cases: [{ stderr: '..............\n----------------------------------------------------------------------\nRan 14 tests in 0.412s\n\nOK', seconds: 15 }] },
  { command: 'python regress.py', cases: [NO_KEY, { when: [{ path: 'config/model.json', excludes: 'swiftlet-2' }], stderr: 'unknown model in config/model.json', exit: 2, seconds: 1 },
    { when: [prompt(FRIENDLY)], stdout: '11 of 12 known questions answered correctly\nwrong: the compensation for a fragile parcel', exit: 1, seconds: 40 }, { stdout: '12 of 12 known questions answered correctly', seconds: 40 }] },
  // 90 is the lesson's; the others are the ones a learner may try: the same scores, judged by the number typed.
  ...[90, 80, 85, 88, 92, 95].map(evaluation),
  { command: 'trivy image --exit-code 1 --severity CRITICAL support:ci', cases: [
    { when: [{ path: 'Dockerfile', includes: 'python:3.9-slim-buster' }], stdout: 'support:ci (debian 10.13)\n=========================\nTotal: 3 (CRITICAL: 3)', exit: 1, seconds: 30 }, { stdout: 'support:ci (debian 12.8)\n========================\nTotal: 0 (CRITICAL: 0)', seconds: 30 }] },
  // Without --exit-code it finds the same and passes (Trivy's default).
  { command: 'trivy image --severity CRITICAL support:ci', cases: [
    { when: [{ path: 'Dockerfile', includes: 'python:3.9-slim-buster' }], stdout: 'support:ci (debian 10.13)\n=========================\nTotal: 3 (CRITICAL: 3)', seconds: 30 }, { stdout: 'support:ci (debian 12.8)\n========================\nTotal: 0 (CRITICAL: 0)', seconds: 30 }] },
];
const machine = (id: string, title: string, main: string): TerminalMachine => ({
  id, title, user: 'learner', cwd: '/home/learner', host: 'mei-laptop', profile: 'environments', timezone: 'Asia/Taipei', now: '2026-11-25 02:00:00',
  files: [dir('/home', 'root'), dir('/home/learner')],
  git: { user: MEI, commits: COMMITS, remotes: [{ url: REPO, branches: { main, 'shorter-prompt': 'short', 'name-the-rule': 'named', 'friendlier-tone': 'friendly' } }], repos: [{ path: '/home/learner/support-answers', origin: REPO }] },
  forge: { login: 'lin-mei', name: 'Lin Mei', repos: [{ url: REPO, description: 'Answers questions about parcels from the delivery rules', permission: 'admin', environments: ['production'], secrets: [
    { name: 'MODEL_API_KEY', value: MODEL_KEY, updated: '2026-11-18 02:00:00' }, { name: 'REGISTRY_TOKEN', value: PUSH_TOKEN, updated: '2026-11-18 02:00:00' }] }] },
  actions: { tools: TOOLS },
  docker: {
    images: [{ name: 'python:3.12-slim', size: 124_000_000, created: '2026-11-12 05:00:00', cmd: ['python3'] }, { name: 'python:3.9-slim-buster', size: 118_000_000, created: '2023-06-07 05:00:00', cmd: ['python3'] }],
    registries: [{ host: REGISTRY, users: [{ name: 'ci-bot', token: PUSH_TOKEN, repos: ['larkpost/*'] }] }],
  },
});
const before = machine('ops11-before', 'mei-laptop（只看程式的 CI）', 'start'), gate = machine('ops11-gate', 'mei-laptop（評估是閘門）', 'gate');
const tee = machine('ops11-tee', 'mei-laptop（保留評估報告）', 'tee'), latest = machine('ops11-latest', 'mei-laptop（永遠用最新的）', 'alias');

// ---- Commands of the solutions and of the typical mistakes.
const commitPush = (message: string) => [`git commit -qam '${message}'`, 'git push -q'];
const edit = (expression: string, file = CI) => `sed -i '${expression}' ${file}`;
const ANY_PATH = edit('/paths:/d'), IMAGE_WAITS = edit('s/needs: test/needs: evaluate/');
/** The evaluate job, put before the image job. */
const addEvaluate = (lines = EVALUATE) => edit(`s/^  image:/${lines.join('\\n').replaceAll('/', '\\/')}\\n&/`);
const OPEN_SHORT = "gh pr create --head shorter-prompt --title 'Shorter prompt' --body 'Saves tokens'";
const OPEN_FRIENDLY = "gh pr create --head friendlier-tone --title 'Warmer tone' --body 'Customers asked for it'";
const OPEN_NAMED = "gh pr create --head name-the-rule --title 'Name the rule in every answer' --body 'Customers can check the answer'";
const PIN = edit(`s/${ALIAS}/${PINNED}/`, 'config/model.json');
const GIVE_DIGEST = edit('s/^  image:/&\\n    outputs:\\n      digest: ${{ steps.push.outputs.digest }}/');
const USE_DIGEST = edit('/deploy.sh/s/:latest/@${{ needs.image.outputs.digest }}/');

// ---- The same delivery as a pipeline: which versions stop where (D7). In ‰; tests of the code, the 12 and the 200 questions.
const PROMPTS: [prompt: string, regress: number, august: number, november: number][] = [['p1', 1000, 925, 880], ['p2', 1000, 855, 820], ['p3', 1000, 940, 905], ['p4', 917, 930, 890]];
const delivery: Pipeline = {
  sources: [{ id: 'code', label: '程式', kind: 'code', versions: ['c1', 'c2'] }, { id: 'prompt', label: '提示', kind: 'prompt', versions: PROMPTS.map(p => p[0]) }, { id: 'model', label: '模型版本', kind: 'config', versions: ['2026-08-15', '2026-11-10'] }],
  metrics: [{ id: 'tests', label: '通過' }, { id: 'known', label: '答對' }, { id: 'pass', label: '通過' }],
  stages: [
    { id: 'unit', label: '單元測試', kind: 'validate', minutes: 1, needs: [], uses: ['code', 'prompt', 'model'], gate: { metric: 'tests', min: 1000 } },
    { id: 'regress', label: '提示回歸測試', kind: 'validate', minutes: 1, needs: ['unit'], uses: [], gate: { metric: 'known', min: 1000 } },
    { id: 'evaluate', label: '評估', kind: 'evaluate', minutes: 4, needs: ['regress'], uses: [], gate: { metric: 'pass', min: 900 } },
    { id: 'image', label: '建置、掃描、推送映像', kind: 'register', minutes: 1, needs: ['evaluate'], uses: [] },
    { id: 'deploy', label: '部署', kind: 'deploy', minutes: 1, needs: ['image'], uses: [] },
  ],
  results: [['c1', 1000] as const, ['c2', 929] as const].flatMap(([code, unit]) => PROMPTS.flatMap(([prompt, regress, august, november]) => [['2026-08-15', august] as const, ['2026-11-10', november] as const].map(([version, pass]) => ({ when: { code, prompt, model: version }, metrics: { tests: unit, known: regress, pass } })))),
  events: [], days: 1,
};
const ask = { task: 'pipeline' as const, pipeline: 'ops11-delivery', after: 1 };

export const OPS11: LessonContent = {
  lessonId: 'OPS11',
  motivation: '包裹公司 Larkpost 用語言模型回答客戶的問題：包裹寄丟了怎麼賠、可不可以改地址。星期二下午，有人把提示裡的一句話刪掉，想省一點費用。程式沒有變，所以 CI 沒有任何反應：它只在程式改變時執行。第二天，這份提示跟著另一個小修正一起上線，單元測試全部通過，但遇到規則沒寫的問題，服務開始自己編答案。AI 系統會出錯的地方不只程式，還有提示、設定與模型的版本。本課把這些都放進同一條 CI／CD：改了任何一樣，都先跑便宜的測試，再跑評估；評估沒有達標，就不建映像，也不部署。最後由你修好三份有問題的 workflow。',
  sections: [
    {
      id: 'ops11-s-why', title: '刪掉一句提示，CI 沒有反應',
      blocks: [
        { type: 'p', text: '本課直接使用四堂課教過的東西：「GitHub Actions 入門」（CICD04）的 workflow、「建置管線與產出物」（CICD06）的 artifact、「機密管理」（CICD08）的 secrets，以及「部署管線」（CICD09）把同一份映像送到測試與正式環境的做法。還不熟的話，先讀那幾堂。AI 系統用的是同一套工具，差別在於「什麼改變時要檢查」和「用什麼檢查」。' },
        { type: 'p', text: '先看現在的情況。終端機裡的你是工程師林玫，Omar 是同事；公司、人物與模型的名稱都是虛構的。support-answers 這個儲存庫（示意資料）裡有程式、提示 `prompts/answer.txt` 與模型設定 `config/model.json`。林玫刪掉提示裡的一句話：「規則沒有寫的，就回答不知道，並轉給真人」，然後直接推送到 main。' },
        { type: 'example', id: 'ops11-prompt-only' },
        { type: 'p', text: '第一次推送沒有產生任何 run。workflow 用 `paths` 限定只有 `src/` 底下的檔案改變才執行，提示不在裡面。接著只在程式加了一行註解，這次 CI 執行了，單元測試通過，映像建好，部署完成。映像裡裝的是刪短之後的提示，而從頭到尾沒有人檢查過它。' },
        { type: 'table', head: ['改了什麼', '單元測試看得出來嗎', '可能的後果'], rows: [
          ['程式', '通常可以', '格式錯誤、服務起不來'],
          ['提示', '不行，測試裡沒有真的問模型', '語氣、長度變了，或是不知道時開始亂編'],
          ['模型的版本', '不行', '同樣的提示，答對的題目變了'],
          ['設定，例如 temperature', '不行', '同一個問題，每次的答案差更多'],
        ] },
        { type: 'callout', tone: 'note', title: '本課哪些是模擬的', text: '終端機裡的 Git、GitHub 與 Docker 都是模擬的，不會連到網路。單元測試、12 題回歸測試、200 題評估與 trivy 的掃描，結果是課程事先訂好的：沒有真的呼叫模型，也沒有真的掃描映像。部署那一步只會印出一行字。' },
      ],
    },
    {
      id: 'ops11-s-checks', title: '三種檢查，便宜的先做',
      blocks: [
        { type: 'p', text: 'AI 系統的 CI 通常有三種檢查。它們回答不同的問題，花的時間也差很多：' },
        { type: 'table', head: ['檢查', '回答什麼問題', '怎樣算通過', '本課的時間'], rows: [
          ['單元測試', '程式對不對？不呼叫模型', '14 個全部通過', '15 秒'],
          ['提示回歸測試', '以前答錯、已經修好的問題，有沒有又答錯？', '12 題全部答對', '40 秒'],
          ['評估', '整體來說，回答得夠不夠好？', '200 題至少 90% 通過', '4 分鐘'],
        ] },
        { type: 'p', text: '「測試策略」（SA16）教過回歸測試：把修好的錯誤變成測試，讓它不會再回來。提示回歸測試的想法相同，只是問的是模型：每次有客戶反映答錯了，修好之後就把那一題加進來。題目少，所以要求全部答對，也跑得很快。同一題再問一次，用字可能不同，所以要檢查答案裡的關鍵事實，例如金額與天數，不要比對整句話。' },
        { type: 'p', text: '評估不能要求全部答對。200 題裡總有幾題很難，所以訂的是比例。分數會變動，原因有兩個。一是同一題再問一次，回答不一定相同，分數可能差幾題。二是這 200 題只代表一部分的問題：如果真正的通過率是 90%，每換一批 200 題，分數就會上下變動。這個誤差叫標準誤，大約是 √(0.9 × 0.1 ÷ 200)，也就是 2.1 個百分點。' },
        { type: 'p', text: '所以門檻要離平常的分數有一點距離。這個服務平常是 92.5%（185 題），門檻訂在 90%（180 題）；如果訂在 92%（184 題），只要比平常多答錯 2 題就會被擋下。題目怎麼出、怎麼評分，留到「LLM 評估」（LLM20）。' },
        { type: 'p', text: '順序也有關係。便宜的檢查先做，失敗了就不必花後面的時間與模型費用。下面用管線的圖看同一條流程。選一次執行，或換一版程式、提示、模型，自己再執行一次。' },
        { type: 'example', id: 'ops11-delivery' },
        { type: 'p', text: '第二次執行只把提示換成 p2，也就是剛剛刪掉一句話的那一版。單元測試與 12 題都通過，到了評估只有 85.5%，管線停在那裡，沒有新的映像。第三次的 p3 是改好的提示，94.0%，一路走到部署。' },
        { type: 'callout', tone: 'note', title: '圖和 GitHub Actions 不一樣的地方', text: '圖裡如果換回以前跑過的組合，會顯示「用之前的結果」。GitHub Actions 不會自己記得上次的評估結果：每次觸發，job 都從頭執行。圖裡的時間也取成整數的分鐘，方便計算。' },
      ],
    },
    {
      id: 'ops11-s-gate', title: '讓評估決定能不能部署',
      blocks: [
        { type: 'p', text: '林玫改好了 workflow。`paths` 拿掉了，任何檔案改變都會執行；多了一個 job `evaluate`，而且 `image` 要等它成功才開始。Omar 想用同一份刪短的提示，這次先開了 pull request。' },
        { type: 'example', id: 'ops11-blocked' },
        { type: 'p', text: '這種沒有達標就不讓後面繼續的檢查，叫做閘門（gate）。真正擋住部署的是兩件事，缺一不可：' },
        { type: 'list', ordered: true, items: [
          '沒有達標時，`evaluate.py` 的結束碼不是 0。GitHub Actions 只看結束碼，不會讀懂「85.5%」這行字。指令失敗，step 就失敗，job 也跟著失敗。',
          '`image` 寫了 `needs: evaluate`，`deploy` 寫了 `needs: image`。需要的 job 失敗或被略過，後面的 job 就會被略過，除非它的 `if` 用了 `always()` 這類函式。`deploy` 的 `if: github.ref == \'refs/heads/main\'` 沒有用這類函式，所以前面成功而且在 main 上，才會執行。完整的寫法在「從 pull request 到部署」那個例子。',
        ] },
        { type: 'p', text: '再看 `on` 與 `if`。這份 workflow 有兩種觸發方式，做的事不一樣：' },
        { type: 'table', head: ['', 'pull request', '推送到 main（合併之後）'], rows: [
          ['單元測試、12 題、評估', '執行', '執行'],
          ['建置與掃描映像', '執行，確認建得起來', '執行'],
          ['推送映像', '略過', '執行'],
          ['部署', '略過', '執行'],
        ] },
        { type: 'p', text: 'pull request 只檢查，不部署：它裡面的程式還沒有人看過、也還沒有合併。推送映像的 step 與 `deploy` 都寫了 `if: github.ref == \'refs/heads/main\'`，只有 main 上的 commit 才會執行。' },
        { type: 'p', text: 'pull request 的檢查失敗時能不能合併，要看分支的保護規則有沒有把 `test` 與 `evaluate` 都設成必要的檢查，設定的方法在「持續整合」（CICD03）教過。只設 `evaluate` 不夠：單元測試失敗時，`evaluate` 會被略過，而 GitHub 的文件說，這樣被略過的檢查可能擋不住合併。' },
        { type: 'callout', tone: 'tip', title: '合併之後為什麼還要再評估一次', text: 'pull request 檢查的是「這個分支加上當時的 main」。兩個各自通過的變更合在一起，可能就不通過了，例如一個換了提示，另一個換了模型。main 上再跑一次，評估的才是真正要部署的內容。' },
      ],
    },
    {
      id: 'ops11-s-fork', title: '評估要用金鑰，外部的 pull request 怎麼辦',
      blocks: [
        { type: 'p', text: '單元測試不需要任何密碼，評估卻要呼叫模型，需要金鑰。金鑰存在儲存庫的 secrets 裡，workflow 用 `secrets.MODEL_API_KEY` 取得。如果儲存庫是公開的，任何人都能複製一份（fork），改幾行，再開 pull request 回來。這時候會發生什麼事？' },
        { type: 'p', text: '依照 GitHub 的文件，從 fork 觸發的 workflow，除了 `GITHUB_TOKEN`，預設拿不到任何 secrets。所以評估會因為沒有金鑰而失敗。這是保護，不是故障：pull request 可以修改 `evaluate.py`，如果拿得到金鑰，對方只要加一行，就能把它送到自己的伺服器。' },
        { type: 'callout', tone: 'warning', title: '不要為了讓評估變綠，就換觸發方式', text: '`pull_request_target` 執行的是你的儲存庫預設分支上的 workflow，所以拿得到 secrets，`GITHUB_TOKEN` 也可以寫入。如果改用它，又取出 pull request 的程式來執行，等於把金鑰交給陌生人。GitHub 的文件說，需要建置或執行 pull request 的程式時，要避免使用這個事件。另一個 workflow 結束後才觸發的 `workflow_run` 也一樣：它拿得到 secrets，不可以取出沒有看過的程式。' },
        { type: 'p', text: '比較安全的做法是分成兩段：' },
        { type: 'list', ordered: true, items: [
          '外部的 pull request 只有不需要金鑰的檢查能通過，例如單元測試。`evaluate` 就讓它失敗，不要用 `if` 把它略過：GitHub 的文件說，因為條件而略過的 job 會回報成功，就算設成必要的檢查，也照樣可以合併。',
          '團隊的人讀過全部的變更，包括 `.github/workflows`、`evaluate.py`、`regress.py` 與 `Dockerfile`，確認沒有問題之後，把那些 commit 放到自己儲存庫的分支，再開一個 pull request。這一次有金鑰，評估會正常執行。',
        ] },
        { type: 'p', text: '金鑰本身也要限制：只給評估用，設定用量上限，外洩時可以單獨停用。本課的 workflow 只在 `evaluate` 這個 job 給它，`test` 與 `image` 都看不到。' },
      ],
    },
    {
      id: 'ops11-s-silent', title: '閘門會悄悄失效',
      blocks: [
        { type: 'p', text: '閘門最危險的狀態不是失敗，而是永遠通過。大家看到綠色的勾，以為評估過了。最常見的原因，是結束碼在半路不見了。' },
        { type: 'p', text: '例如想把評估的輸出同時存成檔案，寫成 `python evaluate.py --min 90 | tee report.txt`。管線（`|`）的結束碼，預設只看最後一個指令。`tee` 順利寫完檔案，結束碼是 0，前面的失敗就被蓋掉了。下面用一定會失敗的 `false` 代替評估，比較兩種設定。' },
        { type: 'example', id: 'ops11-pipe' },
        { type: 'p', text: '依照 GitHub 的文件，在 Linux 上沒有寫 `shell` 時，`run` 用的是 `bash -e {0}`，沒有 `pipefail`；明確寫出 `shell: bash`，才會變成 `bash --noprofile --norc -eo pipefail {0}`。同樣是 bash，寫與不寫的結果不同。修正的方法有三種，選一種就好：' },
        { type: 'list', items: [
          '在那個 step 加上 `shell: bash`。',
          '在 `run` 的第一行寫 `set -o pipefail`。',
          '不要用管線：先寫進檔案，再用另一個 step 顯示或上傳。那個 step 要加 `if: ${{ !cancelled() }}`，意思是只要沒有被取消就執行；不加的話，評估一失敗，它就被略過。',
        ] },
        { type: 'p', text: '其他會讓閘門失效的寫法：' },
        { type: 'table', head: ['寫法', '為什麼擋不住'], rows: [
          ['指令後面加 `|| true`，或 step 加 `continue-on-error: true`', '失敗被當成成功，後面照樣執行'],
          ['`deploy` 只寫 `needs: test`', '評估失敗了，但部署沒有等它'],
          ['`trivy image support:ci`，沒有 `--exit-code 1`', '依照 Trivy 的文件，預設找到弱點時結束碼仍然是 0'],
          ['`paths` 只列出程式的資料夾', '改了提示或設定，整個 workflow 都不會執行'],
          ['同一個 pull request 把門檻從 90 改成 85', '檢查通過了，但標準變了；改門檻要單獨提出，說明理由'],
        ] },
        { type: 'callout', tone: 'tip', title: '閘門也要測試', text: '確認閘門有用，唯一的方法是看它擋下一次。找一個明知道不好的版本，例如刪掉那句話的提示，開一個 pull request，確認評估真的失敗、後面的 job 真的被略過，再把它關掉。每次改過 workflow，都值得再做一次。' },
      ],
    },
    {
      id: 'ops11-s-image', title: '掃描過的映像，就是上線的映像',
      blocks: [
        { type: 'p', text: '評估通過之後，`image` 這個 job 做三件事：建置、掃描、推送。掃描用 trivy 找映像裡已知的弱點，這裡設定成有嚴重等級 CRITICAL 的弱點就失敗；怎麼讀掃描的結果、怎麼挑基底映像，「容器安全」（DKR12）教過。' },
        { type: 'p', text: '下面是 p3 那個改好的提示，從 pull request 到部署的完整過程。請注意 pull request 與 main 兩次執行有什麼不同。' },
        { type: 'example', id: 'ops11-deploy' },
        { type: 'p', text: '第一次執行是 pull request：評估 94.0%，映像建好也掃描過，但 Push 這個 step 與 `deploy` 都略過。合併之後，main 上的執行才推送與部署。最後一行部署的不是標籤，而是 `@sha256:` 開頭的摘要（digest）。它和推送時印出的摘要相同，所以上線的就是剛剛掃描過的那一份。`image` 用 `outputs` 把摘要交出來，`deploy` 用 `needs.image.outputs.digest` 讀取。' },
        { type: 'p', text: '要注意的是，評估用的是 checkout 取出的檔案，不是這個映像，所以部署之後還要做冒煙測試，「部署管線」（CICD09）教過。' },
        { type: 'p', text: '標籤可以改指到別的映像，摘要不行：內容差一個位元組，摘要就不同。如果部署寫的是 `:latest`，兩次執行先後推送時，前一次可能會部署到後一次的映像。' },
        { type: 'p', text: '映像裡放了程式、提示與設定，一個摘要就代表這三樣的組合，要換回上一版，部署上一個摘要就好。模型不在映像裡，只有它的版本名稱在設定檔裡，所以這個名稱寫得夠不夠明確就很重要。' },
      ],
    },
    {
      id: 'ops11-s-versions', title: '提示、設定、模型版本，都放進版本控制',
      blocks: [
        { type: 'p', text: '要知道「線上現在是什麼」，每一樣會影響回答的東西都要有一個不會再變的版本，而且記在 Git 裡，經過同樣的檢查才能改：' },
        { type: 'table', head: ['東西', '放在哪裡', '怎麼固定'], rows: [
          ['提示', '`prompts/answer.txt`', '和程式在同一個儲存庫，用 commit 記錄；不要只存在某個網頁後台'],
          ['模型', '`config/model.json`', `寫完整的版本，例如 \`${PINNED}\`，不要寫 \`${ALIAS}\``],
          ['回答依據的規則（或檢索用的索引）', '本課的儲存庫沒有列出', '一樣要有版本；規則改了，也要重新評估'],
          ['評估題目與門檻', '`config/evals.json` 與 workflow', '題目有版本；換題目時，新舊版本用同一份題目重新評估'],
          ['映像', '容器登錄服務', '標籤用 commit，部署用摘要'],
          ['金鑰', 'secrets', '不放進 Git；設定檔只寫名稱'],
        ] },
        { type: 'p', text: '模型用別名，例如 latest，會讓同一份 commit 在不同的日子有不同的表現。供應商換了別名指到的版本，你的儲存庫沒有任何改變，CI 不會執行，線上的回答卻已經變了。固定版本之後，升級就是一個普通的變更：改一行設定，開 pull request，讓評估決定。' },
        { type: 'p', text: '固定版本也有代價：供應商會停用舊的版本，你要在那之前換掉。可以用排程定期執行評估，也定期試一次新版本，不要等到停用前一天才發現新版本只有 88%。' },
        { type: 'p', text: '把整課連起來，一個變更從提出到上線的路是：' },
        { type: 'list', ordered: true, items: [
          '改程式、提示、設定或模型版本，開 pull request。',
          '單元測試、12 題回歸測試、200 題評估依序執行，任何一個失敗就停下來。',
          '建置並掃描映像，但不推送，也不部署。',
          '有人看過評估報告與變更的內容，合併到 main。',
          'main 上重新檢查一次，推送映像，用摘要部署。',
          '上線時依「部署模式」（OPS06）的方式，先給一小部分流量，觀察線上的指標。',
        ] },
        { type: 'p', text: '評估只能代表準備好的 200 題。上線之後客戶會問新的問題，答錯的就加進回歸測試與評估，下一次就擋得住。模型如果是自己訓練的，什麼時候該重新訓練，留到「持續訓練與再訓練」（OPS12）。' },
        { type: 'callout', tone: 'note', title: '資料來源', text: '本課關於 GitHub Actions 的說明，依據 GitHub Docs 的 Workflow syntax（shell、paths、needs）、Expressions（`if` 的狀態函式）、Events that trigger workflows（fork 與 secrets）、Troubleshooting required status checks（略過的檢查）與 Secure use reference；Trivy 的結束碼依據 Trivy 官方文件的 Others 頁。都在 2026 年 12 月 16 日查閱，使用前請再確認一次。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  quiz: [
    {
      id: 'ops11-q-paths', prompt: 'workflow 的 `on` 寫著 `push` 與 `paths: [\'src/**\']`。有人只改了 `prompts/answer.txt` 並推送到 main。會發生什麼事？',
      options: ['整個 workflow 不會執行，也不會有失敗的通知', 'workflow 執行，但是會略過評估', 'workflow 執行，並且在評估時失敗', 'GitHub 拒絕這次推送，要求先改 `src/`'],
      answer: 0, explanation: '沒有任何改變的檔案符合 `paths`，workflow 就不會開始，頁面上什麼都沒有，所以很容易沒注意到。`paths` 決定整個 workflow 要不要執行，不是決定其中一個 job；它也不會擋下推送。',
    },
    {
      id: 'ops11-q-regress', prompt: '一位客戶反映，服務把「易碎品」的賠償金額說錯了。提示修好之後，這一題最適合怎麼處理？',
      options: ['放進單元測試，讓它不必呼叫模型', '只在下次有人反映時再檢查', '加進提示回歸測試，每次都要答對', '加進評估，並把門檻提高到 100%'],
      answer: 2, explanation: '已經修好的錯誤不應該再出現，適合放在題目少、要求全部答對的回歸測試。單元測試不呼叫模型，看不出回答對不對；等人反映就太晚了；評估有困難的題目，要求 100% 會讓每次變更都過不了。',
    },
    {
      id: 'ops11-q-needs', prompt: '`evaluate` 與 `deploy` 這兩個 job 都只寫了 `needs: test`。單元測試通過，評估失敗。部署會怎麼樣？',
      options: ['等評估重新執行成功才部署', '照樣部署，因為它只等 `test`', '被略過，因為同一個 run 有 job 失敗', '先部署，評估失敗後自動換回上一版'],
      answer: 1, explanation: '`needs` 只管列出的 job。`deploy` 沒有等 `evaluate`，兩個會同時開始，評估失敗時部署可能已經完成。整個 run 會顯示失敗，但這不會取消別的 job，也不會自動換回上一版。要讓評估擋住部署，`deploy` 必須直接或間接需要 `evaluate`。',
    },
    {
      id: 'ops11-q-order', prompt: '為什麼把單元測試與 12 題回歸測試排在 200 題評估之前？',
      options: ['評估的結果要用到單元測試的分數', 'GitHub Actions 規定要照時間長短排列', '先執行的檢查比較重要，後面的可以省略', '它們快又便宜，失敗了就省下評估的時間與費用'],
      answer: 3, explanation: '程式連格式都錯了，就不值得再花 4 分鐘與 200 次模型呼叫。三種檢查互不使用對方的分數，順序也不是平台規定的。每一種都回答不同的問題，所以都要做完。',
    },
    {
      id: 'ops11-q-fork', prompt: '公開的儲存庫收到外部 fork 的 pull request，評估因為拿不到模型金鑰而失敗。最合適的做法是什麼？',
      options: ['改用 `pull_request_target`，讓 workflow 拿得到 secrets', '把金鑰直接寫在 workflow 裡，只開放讀取', '讀過全部變更後，把 commit 放到自己的分支再評估', '加上 `continue-on-error`，讓檢查變成綠色再合併'],
      answer: 2, explanation: '先由人確認變更沒有問題，再用自己儲存庫的分支執行，金鑰就不會交給沒看過的程式。`pull_request_target` 加上執行對方的程式，正好把金鑰送出去；寫在 workflow 裡的金鑰，公開之後誰都看得到；讓失敗變成綠色，等於沒有評估就合併。',
    },
    {
      id: 'ops11-q-pipe', prompt: 'step 寫著 `run: python evaluate.py --min 90 | tee report.txt`，沒有寫 `shell`。評估只有 85.5%，`evaluate.py` 的結束碼是 1。這個 step 的結果是什麼？',
      options: ['成功，因為管線的結束碼來自 `tee`', '失敗，因為 `bash -e` 遇到任何失敗就停止', '失敗，因為輸出裡有低於門檻的分數', '略過，因為 `report.txt` 沒有寫完'],
      answer: 0, explanation: '沒有 `pipefail` 時，管線的結束碼只看最後一個指令，`tee` 成功就是 0。`-e` 看的也是整條管線的結束碼，所以停不下來。GitHub Actions 不會讀輸出的文字；`tee` 已經把檔案寫完，step 也有執行，不是略過。加上 `shell: bash` 或 `set -o pipefail`，前面的失敗才會算數。',
    },
    {
      id: 'ops11-q-latest', prompt: '設定檔裡的模型寫著供應商的別名 latest。兩個月沒有人改過儲存庫，客戶卻說回答變差了。最可能的原因是什麼？',
      options: ['映像放太久，裡面的提示過期了', '評估的門檻自動降低了', 'GitHub Actions 重新部署了舊的 commit', '別名指到新的模型版本，而儲存庫沒有改變，CI 不會執行'],
      answer: 3, explanation: '別名由供應商決定指到哪裡，換了也不會產生 commit，所以沒有任何檢查會執行。映像的內容不會自己改變，門檻寫在檔案裡也不會自己降低，沒有推送就不會有新的部署。寫明完整的版本，升級才會經過評估。',
    },
    {
      id: 'ops11-q-digest', prompt: '`image` 推送映像，`deploy` 接著部署 `support-answers:latest`。同一分鐘內，main 上有兩次執行。這樣寫有什麼風險？',
      options: ['`latest` 會讓登錄服務拒絕第二次推送', '部署到的可能是另一次執行推送的映像', '兩次執行會共用同一個評估結果', '映像會因為標籤相同而合併成一個'],
      answer: 1, explanation: '`latest` 只是一個可以移動的名字，第二次推送之後就指到新的映像，第一次的 `deploy` 可能拿到它沒有檢查過的內容。登錄服務通常允許移動標籤，兩個映像仍然各自存在，只是名字換了對象；兩次執行也各自評估，不會共用結果。用這次推送得到的摘要部署，拿到的一定是同一份。',
    },
  ],
  terminal: {
    machines: [before, gate, tee, latest],
    examples: [
      {
        id: 'ops11-prompt-only', title: '先改提示，再改程式', machine: 'ops11-before',
        description: '這份 workflow 只看 src/。先刪掉提示裡的一句話並推送，再替程式加一行註解並推送，看兩次各發生什麼事。',
        steps: [
          { command: 'cd support-answers', output: '' },
          { command: 'sed -n 2,8p .github/workflows/ci.yml', output: 'on:\n  pull_request:\n    paths: [\'src/**\']\n  push:\n    branches: [main]\n    paths: [\'src/**\']\npermissions:' },
          { command: "sed -i '/I do not know/d' prompts/answer.txt", output: '' },
          { command: 'cat prompts/answer.txt', output: 'Answer only from the delivery rules below.\nUse at most three sentences.' },
          { command: "git commit -qam 'Shorter prompt'", output: '' },
          { command: 'git push -q', output: 'To https://github.example/larkpost/support-answers.git\n   1b03392..7e1a1c3  main -> main' },
          { command: 'gh run list', output: 'no runs found' },
          { command: "echo '# reads the delivery rules once at start' >> src/app.py", output: '' },
          { command: "git commit -qam 'Explain when the rules are read'", output: '' },
          { command: 'git push -q', output: 'To https://github.example/larkpost/support-answers.git\n   7e1a1c3..509feca  main -> main' },
          { command: 'gh run watch 4100000001', output: 'Refreshing run status every 3 seconds. Press Ctrl+C to quit.\n\n✓ main CI · 4100000001\nTriggered via push less than a minute ago\n\nJOBS\n✓ test in 17s (ID 11300000001)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python -m unittest\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ image in 32s (ID 11300000002)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run docker build -q -t support:ci .\n  ✓ Run trivy image --exit-code 1 --severity CRITICAL support:ci\n  ✓ Push\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ deploy in 2s (ID 11300000003)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run bash scripts/deploy.sh cr.larkpost.example/larkpost/support-answers@${{ needs.image.outputs.digest }}\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n\n✓ Run CI (4100000001) completed with \'success\'' },
          { command: "gh run view 4100000001 --log | grep 'now runs' | cut -f 3 | cut -c 30-", output: 'support-answers now runs cr.larkpost.example/larkpost/support-answers@sha256:c7281c1d06154a8fef2137bab7127c0675519821e5dc72cd1eb82a5334ac179a' },
        ],
      },
      {
        id: 'ops11-blocked', title: '評估沒有達標，後面都不執行', machine: 'ops11-gate',
        description: '改好的 workflow：image 需要 evaluate。替 Omar 的 shorter-prompt 分支開 pull request，看它停在哪裡。',
        steps: [
          { command: 'cd support-answers', output: '' },
          { command: "sed -n '/^  evaluate:/,/^    outputs:/p' .github/workflows/ci.yml", output: '  evaluate:\n    needs: test\n    runs-on: ubuntu-latest\n    env:\n      MODEL_API_KEY: ${{ secrets.MODEL_API_KEY }}\n    steps:\n      - uses: actions/checkout@v4\n      - run: python regress.py\n      - run: python evaluate.py --min 90\n  image:\n    needs: evaluate\n    runs-on: ubuntu-latest\n    outputs:' },
          { command: 'git diff main...origin/shorter-prompt', output: 'diff --git a/prompts/answer.txt b/prompts/answer.txt\nindex 30b158c..a87f170 100644\n--- a/prompts/answer.txt\n+++ b/prompts/answer.txt\n@@ -1,3 +1,2 @@\n Answer only from the delivery rules below.\n-If the rules do not say, answer "I do not know" and offer a person.\n Use at most three sentences.' },
          { command: OPEN_SHORT, output: '\nCreating pull request for shorter-prompt into main in larkpost/support-answers\n\nhttps://github.example/larkpost/support-answers/pull/1' },
          { command: 'gh run list', output: 'STATUS  TITLE           WORKFLOW  BRANCH          EVENT         ID          ELAPSED  AGE\n*       Shorter prompt  CI        shorter-prompt  pull_request  4100000001  0s       less than a minute ago' },
          { command: 'gh run watch 4100000001', output: 'Refreshing run status every 3 seconds. Press Ctrl+C to quit.\n\nX shorter-prompt CI #1 · 4100000001\nTriggered via pull_request about 5 minutes ago\n\nJOBS\n✓ test in 17s (ID 11300000001)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python -m unittest\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\nX evaluate in 4m42s (ID 11300000002)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python regress.py\n  X Run python evaluate.py --min 90\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n- image in 0s (ID 11300000003)\n- deploy in 0s (ID 11300000004)\n\nANNOTATIONS\nX Process completed with exit code 1.\nevaluate: .github#4\n\nX Run CI (4100000001) completed with \'failure\'' },
          { command: "gh run view 4100000001 --log-failed | grep -v '##\\[' | cut -f 3 | cut -c 30-", output: 'python evaluate.py --min 90\nshell: /usr/bin/bash -e {0}\nenv:\n  MODEL_API_KEY: ***\nanswered by swiftlet-2-2026-08-15, questions support-qa-200 (2026-11)\n171 of 200 passed (85.5%), minimum 90.0%' },
          { command: 'gh pr checks 1', output: 'Some checks were not successful\n0 cancelled, 1 failing, 1 successful, 2 skipped, and 0 pending checks\n\n   NAME                        DESCRIPTION  ELAPSED  URL\nX  CI/evaluate (pull_request)               4m42s    https://github.example/larkpost/support-answers/actions/runs/4100000001/job/11300000002\n✓  CI/test (pull_request)                   17s      https://github.example/larkpost/support-answers/actions/runs/4100000001/job/11300000001\n-  CI/deploy (pull_request)                          https://github.example/larkpost/support-answers/actions/runs/4100000001/job/11300000004\n-  CI/image (pull_request)                           https://github.example/larkpost/support-answers/actions/runs/4100000001/job/11300000003' },
        ],
      },
      {
        id: 'ops11-pipe', title: '管線把失敗蓋掉了', machine: 'ops11-tee',
        description: '兩個指令做同樣的事，只差 pipefail。-e 的意思是：有指令失敗就停止。',
        steps: [
          { command: 'cd support-answers', output: '' },
          { command: "grep -n -A 1 'name: Evaluate' .github/workflows/ci.yml", output: '22:      - name: Evaluate\n23-        run: python evaluate.py --min 90 | tee report.txt' },
          { command: "bash -e -c 'false | tee report.txt; echo \"next step\"'", output: 'next step' },
          { command: 'echo $?', output: '0' },
          { command: "bash -e -c 'set -o pipefail; false | tee report.txt; echo \"next step\"'", output: '' },
          { command: 'echo $?', output: '1' },
        ],
      },
      {
        id: 'ops11-deploy', title: '從 pull request 到部署', machine: 'ops11-gate',
        description: '先看 image 與 deploy 這兩個 job 怎麼寫。Omar 的另一個分支在提示多寫一句「說明用了哪一條規則」：替它開 pull request，檢查通過後合併，再看 main 上的執行。',
        steps: [
          { command: 'cd support-answers', output: '' },
          { command: "sed -n '/^  image:/,$p' .github/workflows/ci.yml", output: '  image:\n    needs: evaluate\n    runs-on: ubuntu-latest\n    outputs:\n      digest: ${{ steps.push.outputs.digest }}\n    steps:\n      - uses: actions/checkout@v4\n      - run: docker build -q -t support:ci .\n      - run: trivy image --exit-code 1 --severity CRITICAL support:ci\n      - name: Push\n        id: push\n        if: github.ref == \'refs/heads/main\'\n        env:\n          REGISTRY_TOKEN: ${{ secrets.REGISTRY_TOKEN }}\n        run: |\n          echo "$REGISTRY_TOKEN" | docker login cr.larkpost.example -u ci-bot --password-stdin\n          docker tag support:ci cr.larkpost.example/larkpost/support-answers:sha-${{ github.sha }}\n          docker push cr.larkpost.example/larkpost/support-answers:sha-${{ github.sha }} > push.log\n          cat push.log\n          echo "digest=$(tail -n 1 push.log | cut -d \' \' -f 3)" >> "$GITHUB_OUTPUT"\n  deploy:\n    needs: image\n    if: github.ref == \'refs/heads/main\'\n    runs-on: ubuntu-latest\n    environment: production\n    steps:\n      - uses: actions/checkout@v4\n      - run: bash scripts/deploy.sh cr.larkpost.example/larkpost/support-answers@${{ needs.image.outputs.digest }}' },
          { command: 'git diff main...origin/name-the-rule | tail -n 4', output: ' Answer only from the delivery rules below.\n If the rules do not say, answer "I do not know" and offer a person.\n Use at most three sentences.\n+Name the rule you used.' },
          { command: OPEN_NAMED, output: '\nCreating pull request for name-the-rule into main in larkpost/support-answers\n\nhttps://github.example/larkpost/support-answers/pull/1' },
          { command: 'gh run watch 4100000001', output: 'Refreshing run status every 3 seconds. Press Ctrl+C to quit.\n\n✓ name-the-rule CI #1 · 4100000001\nTriggered via pull_request about 5 minutes ago\n\nJOBS\n✓ test in 17s (ID 11300000001)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python -m unittest\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ evaluate in 4m42s (ID 11300000002)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python regress.py\n  ✓ Run python evaluate.py --min 90\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ image in 32s (ID 11300000003)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run docker build -q -t support:ci .\n  ✓ Run trivy image --exit-code 1 --severity CRITICAL support:ci\n  - Push\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n- deploy in 0s (ID 11300000004)\n\n✓ Run CI (4100000001) completed with \'success\'' },
          { command: "gh run view 4100000001 --log | grep -e '(94' -e 'Total' | cut -f 3 | cut -c 30-", output: '188 of 200 passed (94.0%), minimum 90.0%\nTotal: 0 (CRITICAL: 0)' },
          { command: 'gh pr merge 1 --squash', output: '✓ Squashed and merged pull request larkpost/support-answers#1 (Name the rule in every answer)' },
          { command: 'gh run watch 4100000002', output: 'Refreshing run status every 3 seconds. Press Ctrl+C to quit.\n\n✓ main CI · 4100000002\nTriggered via push about 5 minutes ago\n\nJOBS\n✓ test in 17s (ID 11300000005)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python -m unittest\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ evaluate in 4m42s (ID 11300000006)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run python regress.py\n  ✓ Run python evaluate.py --min 90\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ image in 32s (ID 11300000007)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run docker build -q -t support:ci .\n  ✓ Run trivy image --exit-code 1 --severity CRITICAL support:ci\n  ✓ Push\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n✓ deploy in 2s (ID 11300000008)\n  ✓ Set up job\n  ✓ Run actions/checkout@v4\n  ✓ Run bash scripts/deploy.sh cr.larkpost.example/larkpost/support-answers@${{ needs.image.outputs.digest }}\n  ✓ Post Run actions/checkout@v4\n  ✓ Complete job\n\n✓ Run CI (4100000002) completed with \'success\'' },
          { command: "gh run view 4100000002 --log | grep -e 'digest: ' -e 'now runs' | cut -f 3 | cut -c 30-", output: 'sha-115b0aa31a175fed6d25ca78f15aa3a929c312a9: digest: sha256:0b71e5f9d9d067cafed723d144873be5d23575237f539f1480fab57f4bb257b9 size: 1364\nsupport-answers now runs cr.larkpost.example/larkpost/support-answers@sha256:0b71e5f9d9d067cafed723d144873be5d23575237f539f1480fab57f4bb257b9' },
        ],
      },
    ],
    exercises: [
      {
        id: 'ops11-x-gate', title: '讓提示的變更也經過評估', machine: 'ops11-before',
        statement: '這是「先改提示，再改程式」那個例子的儲存庫：workflow 只在 `src/` 改變時執行，也沒有評估。請在 `~/support-answers` 修改 `.github/workflows/ci.yml` 並推送到 main，做到三件事：（1）改提示、設定或程式，都會觸發，事件只要 `push` 與 `pull_request`；（2）新增 job `evaluate`，等 `test` 成功才執行，依序執行 `python regress.py` 與 `python evaluate.py --min 90`，兩個都需要環境變數 `MODEL_API_KEY`，來自同名的 secret；（3）評估失敗時，不建映像也不部署；原本只有 main 才推送與部署的條件要保留。main 上的執行要成功。最後替 Omar 的三個分支各開一個 pull request，先不要合併。結果應該是：`shorter-prompt` 被評估擋下（85.5%）；`friendlier-tone` 在 12 題裡答錯 1 題，被回歸測試擋下，不會執行評估；`name-the-rule` 通過檢查（94.0%），但不推送映像，也不部署。',
        checks: [
          { kind: 'workflow', repo: REPO, path: CI, valid: true, on: { ref: 'main', paths: ['prompts/answer.txt'], events: ['push', 'pull_request'] } },
          { kind: 'workflow', repo: REPO, path: CI, on: { ref: 'main', paths: ['config/model.json'], events: ['push', 'pull_request'] } },
          { kind: 'workflow', repo: REPO, path: CI, on: { ref: 'main', paths: ['src/app.py'], events: ['push', 'pull_request'] } },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'evaluate', conclusion: 'success', logIncludes: '185 of 200 passed (92.5%), minimum 90.0%' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'evaluate', logIncludes: 'MODEL_API_KEY: ***' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'deploy', conclusion: 'success', logIncludes: 'support-answers now runs' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'shorter-prompt', job: 'evaluate', conclusion: 'failure', logIncludes: '171 of 200 passed' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'shorter-prompt', job: 'image', conclusion: 'skipped' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'shorter-prompt', job: 'deploy', conclusion: 'skipped' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'friendlier-tone', job: 'evaluate', conclusion: 'failure', logIncludes: '11 of 12 known questions', logExcludes: 'of 200 passed' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'name-the-rule', conclusion: 'success', logIncludes: '188 of 200 passed' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'name-the-rule', job: 'image', step: 'Push', conclusion: 'skipped' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'name-the-rule', job: 'deploy', conclusion: 'skipped' },
        ],
        solution: ['cd support-answers', ANY_PATH, IMAGE_WAITS, addEvaluate(), 'git diff --stat', ...commitPush('Deploy only what passed the evaluation'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002', OPEN_FRIENDLY, 'gh run watch 4100000003', OPEN_NAMED, 'gh run watch 4100000004'],
        mistakes: [
          { commands: ['cd support-answers', IMAGE_WAITS, addEvaluate(), ...commitPush('Evaluate'), OPEN_SHORT, OPEN_FRIENDLY, OPEN_NAMED], why: '`paths` 還是只有 `src/**`：這次推送只改了 workflow，Omar 的分支只改了提示，兩邊都沒有產生 run' },
          { commands: ['cd support-answers', ANY_PATH, addEvaluate(), ...commitPush('Evaluate'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002', OPEN_FRIENDLY, 'gh run watch 4100000003', OPEN_NAMED, 'gh run watch 4100000004'], why: '加了 `evaluate`，但 `image` 還是只等 `test`：評估失敗了，映像照樣建置，到了 main 也會照樣部署' },
          { commands: ['cd support-answers', ANY_PATH, IMAGE_WAITS, addEvaluate(EVALUATE.filter(l => !l.includes('MODEL_API_KEY') && l !== '    env:')), ...commitPush('Evaluate'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002', OPEN_FRIENDLY, 'gh run watch 4100000003', OPEN_NAMED, 'gh run watch 4100000004'], why: '沒有把 secret 交給 job：`regress.py` 說 MODEL_API_KEY 沒有設定，連 main 上好的版本都過不了' },
          { commands: ['cd support-answers', ANY_PATH, IMAGE_WAITS, addEvaluate(EVALUATE.map(l => l.replace('--min 90', '--min 80'))), ...commitPush('Evaluate'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002', OPEN_FRIENDLY, 'gh run watch 4100000003', OPEN_NAMED, 'gh run watch 4100000004'], why: '門檻訂成 80：85.5% 的提示也通過，閘門等於沒有作用' },
          { commands: ['cd support-answers', ANY_PATH, IMAGE_WAITS, addEvaluate(EVALUATE.filter(l => !l.includes('regress'))), ...commitPush('Evaluate'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002', OPEN_FRIENDLY, 'gh run watch 4100000003', OPEN_NAMED, 'gh run watch 4100000004'], why: '只做評估，沒有跑 `regress.py`：`friendlier-tone` 有 93.0%，檢查全部通過，沒有人發現以前修好的那一題又答錯了' },
          { commands: ['cd support-answers', ANY_PATH, IMAGE_WAITS, edit('/refs.heads.main/d'), addEvaluate(), ...commitPush('Evaluate'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002', OPEN_FRIENDLY, 'gh run watch 4100000003', OPEN_NAMED, 'gh run watch 4100000004'], why: '拿掉了只有 main 才執行的條件：`name-the-rule` 還沒有人看過、也還沒有合併，就推送映像並部署了' },
          { commands: ['cd support-answers', ANY_PATH, IMAGE_WAITS, addEvaluate(), ...commitPush('Deploy only what passed the evaluation'), 'gh run watch 4100000001'], why: '只看到好的版本通過，沒有確認閘門真的會擋下不好的版本' },
        ],
        hints: [
          '先 `cat .github/workflows/ci.yml`。`paths` 出現兩次，`pull_request` 與 `push` 底下各一次，都要處理。',
          'job 的先後由 `needs` 決定，和寫在檔案裡的順序無關，所以新的 job 可以用 `cat >> .github/workflows/ci.yml <<\'EOF\'` 加在檔案最後。縮排要和 `test` 那個 job 相同。',
          '環境變數寫在 job 或 step 的 `env` 底下：`MODEL_API_KEY: ${{ secrets.MODEL_API_KEY }}`。再把 `image` 的 `needs: test` 改成 `needs: evaluate`，可以用 `sed -i \'/^  image:/,/needs:/s/needs: test/needs: evaluate/\' .github/workflows/ci.yml`，只改 `image` 底下的那一行。',
          '推送後用 `gh run list` 找 ID，`gh run watch ID` 看結果。都成功之後，`gh pr create --head shorter-prompt --title … --body …`，再看新的 run。另外兩個分支也一樣。如果修好之前就開了 pull request，先用 `gh pr close 1` 關掉（編號看 `gh pr list`），再重新開一個，才會用新的 workflow 執行。',
        ],
        explanation: '拿掉 `paths` 最簡單，代價是改說明文件也會跑評估。也可以保留 `paths`，列出 `src/**`、`prompts/**`、`config/**`、`Dockerfile` 與 workflow 本身，但有兩個缺點：新增資料夾時要記得更新；如果 `evaluate` 是必要的檢查，被 `paths` 略過的 pull request 會一直等待，不能合併。`deploy` 不必改：它需要 `image`，`image` 需要 `evaluate`，評估失敗時兩個都會略過。三個 pull request 各證明一件事：`shorter-prompt` 證明評估擋得住；`friendlier-tone` 就是管線圖裡的 p4，只做評估會有 93.0%，要靠回歸測試才擋得住；`name-the-rule` 證明好的變更過得去，但要合併到 main 才會部署。這裡的檢查看不出 `evaluate` 有沒有等 `test`，請自己用 `git diff` 確認。',
      },
      {
        id: 'ops11-x-tee', title: '永遠通過的評估', machine: 'ops11-tee',
        statement: 'Omar 想保留每次評估的報告，把 `evaluate` 改成用 `tee` 寫進 `report.txt`，再上傳成 artifact `eval-report`。從那天起，評估沒有失敗過。他現在想替分支 `shorter-prompt` 開 pull request，而你知道那份提示只有 85.5%。請修好 `~/support-answers` 的 workflow 並推送到 main，再開這個 pull request，確認評估會失敗、映像不會建置。不論評估成功或失敗，都要留下 artifact `eval-report`；main 上的執行要成功並部署。',
        checks: [
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, conclusion: 'success', artifact: 'eval-report' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'deploy', conclusion: 'success', logIncludes: 'support-answers now runs' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'shorter-prompt', artifact: 'eval-report' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'shorter-prompt', job: 'evaluate', step: 'Evaluate', conclusion: 'failure' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'pull_request', ref: 'shorter-prompt', job: 'image', conclusion: 'skipped' },
        ],
        solution: ['cd support-answers', "sed -n '/^  evaluate:/,/^  image:/p' .github/workflows/ci.yml", edit('s/- name: Evaluate/&\\n        shell: bash/'), 'git diff', ...commitPush('Let a failed evaluation fail the job'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002'],
        mistakes: [
          { commands: ['cd support-answers', "git commit -q --allow-empty -m 'Run CI'", 'git push -q', 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002'], why: '什麼都沒改：日誌寫著 85.5%，step 卻是成功，因為結束碼來自 `tee`' },
          { commands: ['cd support-answers', edit('s/--min 90/--min 95/'), ...commitPush('Raise the bar'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002'], why: '提高門檻沒有用：不管門檻是多少，`evaluate.py` 的結束碼都傳不出來' },
          { commands: ['cd support-answers', edit('s/ | tee report.txt//'), ...commitPush('No pipe'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002'], why: '拿掉管線之後評估會失敗，但也沒有人寫 report.txt，上傳時找不到檔案，報告不見了' },
          { commands: ['cd support-answers', edit('s/- name: Evaluate/&\\n        shell: bash/'), edit('/if: .{{ !cancelled/d'), ...commitPush('Fail the job'), 'gh run watch 4100000001', OPEN_SHORT, 'gh run watch 4100000002'], why: '拿掉了上傳那個 step 的 `if`：評估一失敗，後面的 step 就不執行，最需要看報告的時候反而沒有報告' },
        ],
        hints: [
          '先看 `Evaluate` 這個 step 的 `run`。管線的結束碼來自哪一個指令？',
          '課文列了三種修法。最短的是在這個 step 加一行 `shell: bash`，縮排和 `run` 相同；練習裡只要寫這樣，不必寫出完整的 `bash` 指令。',
          '例如 `sed -i \'s/- name: Evaluate/&\\n        shell: bash/\' .github/workflows/ci.yml`，`&` 代表原本找到的文字。改完用 `git diff` 確認，再提交推送。',
          '如果修好之前就已經開了 pull request，那次執行用的是舊的 workflow。推送修正之後，`gh pr close 1`，再開一個新的 pull request，就會用新的 workflow 執行。',
        ],
        explanation: '`shell: bash` 讓 GitHub Actions 加上 `pipefail`，管線裡任何一個指令失敗，整條管線就算失敗。寫 `set -o pipefail`，或改成 `python evaluate.py --min 90 > report.txt` 再上傳，也都可以。上傳報告的 step 寫了 `if: ${{ !cancelled() }}`，所以評估失敗時仍然會執行，報告也留得下來。本課的報告只有模型與分數，真正的報告還要列出答錯的題目。',
      },
      {
        id: 'ops11-x-pin', title: '沒有人改，分數卻掉了', machine: 'ops11-latest',
        statement: `Omar 為了「永遠用最新的」，把 \`config/model.json\` 的模型改成別名 \`${ALIAS}\`，映像也只用標籤 \`latest\`。今天重新執行 CI，評估只有 88%：日誌寫著回答的是 \`${NEWER}\`，別名已經指到新的版本。請在 \`~/support-answers\` 修正並推送到 main：（1）模型改回通過評估的 \`${PINNED}\`；（2）映像的標籤改用 \`sha-\${{ github.sha }}\`，不再推送 \`latest\`；（3）\`deploy\` 用 \`image\` 這次推送得到的摘要部署。Push 這個 step 已經把摘要寫進 \`GITHUB_OUTPUT\`，名稱是 \`digest\`，但 job 還沒有把它交出來。main 上的執行要成功並部署。`,
        checks: [
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, conclusion: 'success' },
          { kind: 'branch', repo: REPO, name: 'main', file: { path: 'config/model.json', includes: PINNED } },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'evaluate', logIncludes: `answered by ${PINNED}` },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'evaluate', logIncludes: 'minimum 90.0%' },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'image', step: 'Push', conclusion: 'success', logIncludes: `${IMAGE}:sha-`, logExcludes: `${IMAGE}:latest` },
          { kind: 'run', repo: REPO, workflow: 'ci.yml', event: 'push', ref: 'main', tip: true, job: 'deploy', conclusion: 'success', logIncludes: `support-answers now runs ${IMAGE}@sha256:` },
          { kind: 'branch', repo: REPO, name: 'main', file: { path: CI, includes: 'needs.image.outputs.' } },
        ],
        solution: ['cd support-answers', 'cat config/model.json', PIN, edit('/docker /s/:latest/:sha-${{ github.sha }}/'), GIVE_DIGEST, USE_DIGEST, 'git diff', ...commitPush('Pin the model and the image'), 'gh run watch 4100000001', "gh run view 4100000001 --log | grep 'now runs' | cut -f 3"],
        mistakes: [
          { commands: ['cd support-answers', PIN, ...commitPush('Pin the model'), 'gh run watch 4100000001'], why: '模型固定了，部署用的還是 `latest`：標籤隨時可能指到別次執行推送的映像' },
          { commands: ['cd support-answers', edit(`s/${ALIAS}/${NEWER}/`, 'config/model.json'), edit('/docker /s/:latest/:sha-${{ github.sha }}/'), GIVE_DIGEST, USE_DIGEST, ...commitPush('Pin the newest model'), 'gh run watch 4100000001'], why: '固定在新的版本：版本是明確了，但它只有 88%，評估照樣擋下。要升級，得先改好提示' },
          { commands: ['cd support-answers', PIN, edit('/docker /s/:latest/:sha-${{ github.sha }}/'), USE_DIGEST, ...commitPush('Deploy by digest'), 'gh run watch 4100000001'], why: '`image` 沒有寫 `outputs`：`needs.image.outputs.digest` 是空的，部署的位址變成 `@` 後面什麼都沒有' },
          { commands: ['cd support-answers', edit('s/--min 90/--min 85/'), edit('/docker /s/:latest/:sha-${{ github.sha }}/'), GIVE_DIGEST, USE_DIGEST, ...commitPush('Lower the bar'), 'gh run watch 4100000001'], why: '降低門檻讓它通過：別名還在，下次供應商再換版本，又會變成另一個模型' },
        ],
        hints: [
          '三個地方要改：`config/model.json`、`image` 這個 job、`deploy` 的最後一行。先 `cat` 兩個檔案。',
          'job 要把值交給別的 job，得在 `image:` 底下宣告 `outputs:`，裡面寫 `digest: ${{ steps.push.outputs.digest }}`。縮排和 `needs` 相同。',
          `部署的位址從 \`${IMAGE}:latest\` 改成 \`${IMAGE}@\${{ needs.image.outputs.digest }}\`，中間是 \`@\`，不是冒號。`,
          '推送後看 `gh run view ID --log`，找 `now runs` 那一行，後面應該是 `@sha256:` 開頭的摘要。',
        ],
        explanation: '固定模型版本之後，同一個 commit 不論哪一天執行，用的都是同一個模型。標籤用 commit 的代號，方便人看；部署用摘要，保證是這次推送的那一份。新的版本只有 88%，不代表永遠不能用。先用一個 pull request 換成 `name-the-rule` 的提示（94.0%），合併之後再開另一個換版本，就有 90.5%，也會通過。一次只改一樣，出問題時才知道是哪一個造成的。',
      },
    ],
  },
  devops: {
    pipelines: [
      {
        id: 'ops11-delivery', title: '每個變更停在哪裡', views: ['runs'], product: '映像', pipeline: delivery,
        description: '選一次執行，看它走到哪個階段、花了幾分鐘。也可以換一版程式、提示或模型，自己再執行一次。',
        runs: [{ label: '目前的版本', change: {} }, { label: '刪掉一句提示', change: { prompt: 'p2' } }, { label: '改好的提示', change: { prompt: 'p3' } }],
      },
    ],
    exercises: [
      {
        id: 'ops11-x-stops', kind: 'table', title: '四個變更，各停在哪裡',
        statement: '目前的版本是程式 c1、提示 p1、模型 2026-08-15，已經部署。下面四個變更都從目前的版本出發：只把程式換成 c2；只把提示換成 p4；只把模型換成 2026-11-10；提示換成 p3，同時模型換成 2026-11-10。各停在哪個階段？請填階段的名稱：單元測試、提示回歸測試、評估；全部通過就填「部署完成」。再填後兩個變更各花幾分鐘。時間依序是：單元測試 1、提示回歸測試 1、評估 4、建置、掃描、推送映像 1、部署 1 分鐘。',
        blanks: [
          { id: 'code', label: '程式 c2：停在', query: { ...ask, metric: 'stopped-at', change: { code: 'c2' } } },
          { id: 'prompt', label: '提示 p4：停在', query: { ...ask, metric: 'stopped-at', change: { prompt: 'p4' } } },
          { id: 'model', label: '模型 2026-11-10：停在', query: { ...ask, metric: 'stopped-at', change: { model: '2026-11-10' } } },
          { id: 'both', label: '提示 p3 加模型 2026-11-10：停在', query: { ...ask, metric: 'stopped-at', change: { prompt: 'p3', model: '2026-11-10' } } },
          { id: 'modelMinutes', label: '模型 2026-11-10：幾分鐘', query: { ...ask, metric: 'minutes', change: { model: '2026-11-10' } } },
          { id: 'bothMinutes', label: '提示 p3 加模型 2026-11-10：幾分鐘', query: { ...ask, metric: 'minutes', change: { prompt: 'p3', model: '2026-11-10' } } },
        ],
        hints: [
          '在上面的「每個變更停在哪裡」換一版程式、提示或模型，自己執行一次。換之前先確認其他幾項是 c1、p1、2026-08-15。',
          '停在某個階段，代表那個階段有執行，只是沒有通過，所以它的時間也要算。',
          '提示 p3 配現在的模型是 94.0%。換成新模型會低一些，再和 90% 比較。',
        ],
        explanation: 'c2 有一個單元測試沒過，1 分鐘就停了。p4 的整體分數有 93.0%，比現在還高，但 12 題裡有 1 題以前修好的又答錯，停在提示回歸測試；只看評估會漏掉它。只換模型，評估是 88.0%，停在評估，花了 1 + 1 + 4 = 6 分鐘。p3 加新模型是 90.5%，全部通過，1 + 1 + 4 + 1 + 1 = 8 分鐘。同一個新模型，配不同的提示結果就不同，所以要評估的是整個組合。90.5% 只比門檻多 1 題，合併之前值得再看一次答錯的題目。',
        mistakes: [
          { answer: { code: '評估', prompt: '評估', model: '評估', both: '部署完成', modelMinutes: '6', bothMinutes: '8' }, why: '以為每個變更都要到評估才看得出來；程式的錯誤與修過的問題，更早、更便宜的檢查就會發現' },
          { answer: { code: '單元測試', prompt: '部署完成', model: '評估', both: '部署完成', modelMinutes: '6', bothMinutes: '8' }, why: 'p4 的評估分數是 93.0%，但它在前一個階段就停了，根本沒有走到評估' },
          { answer: { code: '單元測試', prompt: '提示回歸測試', model: '評估', both: '評估', modelMinutes: '2', bothMinutes: '2' }, why: '停在評估，代表評估已經執行過，那 4 分鐘也要算；p3 加新模型是 90.5%，有達標' },
        ],
      },
    ],
  },
};
