import type { Pipeline, PipelineStage } from '@/lib/devops/pipeline';
import type { PipelineExplorer } from '@/lib/devops/types';
import type { LessonContent } from '../schema';

/*
 * GEN18 生成式創作工作流程. A devops-explorer lesson (activity pipeline-diagram) on D7 exactly as it is: views ['runs'], product 成品圖 (the field that
 * OPS11 uses for an image), no promotion rule, so that the approve stage waits for a person and every run ends at 「等待核准」. No file of src/lib/devops or
 * of the pipeline components is changed. The poster and sticker set of a made-up community theatre (河堤小劇場) are 示意資料: no picture is generated, and the
 * counts, minutes and versions are the course's own. tests/gen18-facts.test.ts holds every number of the prose to the engine.
 *
 * Sources, read with curl on 2026-12-21:
 * - https://huggingface.co/docs/diffusers/using-diffusers/reusing_seeds (Diffusers, "Reproducibility", v0.43.0): diffusion gives a different output each time; the
 *   initial noise comes from a generator; a CPU generator is the more stable across machines; deterministic algorithms may be slower; not guaranteed even with an identical seed.
 * - https://huggingface.co/docs/diffusers/main/en/using-diffusers/reproducibility (Diffusers, main): results are expected to be reproducible across releases and platforms only
 *   within a tolerance; PyTorch does not guarantee reproducibility across releases, commits or platforms, nor between CPU and GPU.
 * - https://huggingface.co/docs/diffusers/using-diffusers/conditional_image_generation (Diffusers): negative_prompt, guidance_scale (a higher value follows the prompt more
 *   closely, too high can give artifacts), a Generator with a manual seed, and each model has its own default image size (its example: SDXL is 1024x1024, lower values may give lower quality).
 * - https://docs.comfy.org/development/core-concepts/workflow (ComfyUI): a workflow is a graph of nodes joined by links; node properties such as steps, guidance scale,
 *   sampling method and image size; it can be saved as JSON, and a saved output can store the workflow inside the file.
 * - https://docs.comfy.org/custom-nodes/backend/server_overview (ComfyUI): outputs are cached and only nodes that might give a different result run again; a node counts as
 *   changed when an input or a widget changed; a node that uses a random number should have a seed input, so that the user controls reproducibility and avoids needless execution.
 * - https://docs.comfy.org/development/api-development/workflow-metadata (ComfyUI): the workflow is written into the output file (no sidecar file); an application that
 *   re-encodes the file may remove it; it is not a digital signature; it does not include the model files or input assets.
 * - https://arxiv.org/abs/1809.00219 (ESRGAN, abstract): super-resolution GANs generate realistic textures, but the hallucinated details often come with unpleasant artifacts.
 *   https://arxiv.org/abs/1609.04802 (SRGAN, abstract): infers photo-realistic textures at 4x upscaling.
 * Not read, so not written: what any particular tool does by default, and any figure of speed or quality of a real model.
 *
 * D7 was enough. What would say something wrong for pictures stays out of the lesson's reach: the views lineage and compare (模型、挑戰者、正式環境), the
 * promotion-rule exercise box (RuleFields and PromotionFields: 模型、晉升) and the sentence about evaluating the model in production again (`again` in pipeline-runs.tsx).
 */
const PROMPTS = ['p1', 'p2', 'p3'], SEEDS = ['101', '202'], MODELS = ['v1.0', 'v1.1'], MASKS = ['f1', 'f2'], SCALES = ['x2', 'x4'];
/** Of the 8 pictures of a batch, how many have no flaw that is easy to see: [prompt][seed][model]. */
export const CLEAN: Record<string, Record<string, Record<string, number>>> = {
  p1: { '101': { 'v1.0': 5, 'v1.1': 6 }, '202': { 'v1.0': 3, 'v1.1': 5 } },
  p2: { '101': { 'v1.0': 6, 'v1.1': 7 }, '202': { 'v1.0': 4, 'v1.1': 6 } },
  p3: { '101': { 'v1.0': 6, 'v1.1': 7 }, '202': { 'v1.0': 5, 'v1.1': 6 } },
};
/** Of the 8 places that are checked (the title, the date, the place and five faces), how many are right, by prompt and model: +1 with the new mask f2, -2 with x4. */
export const LEGIBLE: Record<string, Record<string, number>> = { p1: { 'v1.0': 6, 'v1.1': 7 }, p2: { 'v1.0': 7, 'v1.1': 7 }, p3: { 'v1.0': 7, 'v1.1': 8 } };
export const legible = (prompt: string, model: string, mask: string, scale: string) => Math.max(0, Math.min(8, LEGIBLE[prompt][model] + (mask === 'f2' ? 1 : 0) - (scale === 'x4' ? 2 : 0)));
/** The least of each, as a count of 8 (a gate says it in thousandths). */
export const GATES = { clean: 4, legible: 6 } as const;
const PER_EIGHTH = 125;

const sources = (...ids: string[]): Pipeline['sources'] => [
  { id: 'prompt', label: '提示', kind: 'prompt' as const, versions: PROMPTS }, { id: 'seed', label: '種子', kind: 'config' as const, versions: SEEDS }, { id: 'model', label: '模型版本', kind: 'config' as const, versions: MODELS },
  { id: 'mask', label: '修補遮罩', kind: 'config' as const, versions: MASKS }, { id: 'scale', label: '放大設定', kind: 'config' as const, versions: SCALES },
].filter(s => ids.includes(s.id));
const metrics = [{ id: 'clean', label: '沒有明顯瑕疵的比例' }, { id: 'legible', label: '字與臉通過檢查的比例' }];
const stage = (id: string, label: string, kind: PipelineStage['kind'], minutes: number, needs: string[], uses: string[] = [], gate?: PipelineStage['gate']): PipelineStage => ({ id, label, kind, minutes, needs, uses, ...gate ? { gate } : {} });
const gateOf = (metric: keyof typeof GATES) => ({ metric, min: GATES[metric] * PER_EIGHTH });

/** The poster: a person picks before the picture is repaired and enlarged. The metric of an early gate does not depend on a later input. */
export const flow: Pipeline = {
  sources: sources('prompt', 'seed', 'model', 'mask', 'scale'), metrics,
  stages: [
    stage('sketch', '草圖與構圖', 'task', 10, []),
    stage('batch', '批次生成 8 張', 'task', 6, ['sketch'], ['prompt', 'seed', 'model']),
    stage('screen', '自動初篩', 'validate', 1, ['batch'], [], gateOf('clean')),
    stage('pick', '人工挑選', 'task', 5, ['screen']),
    stage('inpaint', '局部修補', 'task', 4, ['pick'], ['mask']),
    stage('upscale', '放大', 'task', 2, ['inpaint'], ['scale']),
    stage('check', '文字與人臉檢查', 'validate', 1, ['upscale'], [], gateOf('legible')),
    stage('save', '存成定稿', 'register', 1, ['check']),
    stage('review', '主辦人最後審查', 'approve', 0, ['save']),
    stage('deliver', '送印', 'deploy', 2, ['review']),
  ],
  results: PROMPTS.flatMap(prompt => SEEDS.flatMap(seed => MODELS.flatMap(model => MASKS.flatMap(mask => SCALES.map(scale => ({
    when: { prompt, seed, model, mask, scale }, metrics: { clean: CLEAN[prompt][seed][model] * PER_EIGHTH, legible: legible(prompt, model, mask, scale) * PER_EIGHTH },
  })))))),
  events: [], days: 1,
};
/** The same poster without the repair, and enlarged before anyone picks: all 8 pictures. */
export const late: Pipeline = {
  sources: sources('prompt', 'seed', 'model', 'scale'), metrics,
  stages: [
    stage('sketch', '草圖與構圖', 'task', 10, []),
    stage('batch', '批次生成 8 張', 'task', 6, ['sketch'], ['prompt', 'seed', 'model']),
    stage('screen', '自動初篩', 'validate', 1, ['batch'], [], gateOf('clean')),
    stage('upscale', '8 張全部放大', 'task', 16, ['screen'], ['scale']),
    stage('pick', '人工挑選', 'task', 5, ['upscale']),
    stage('check', '文字與人臉檢查', 'validate', 1, ['pick'], [], gateOf('legible')),
    stage('save', '存成定稿', 'register', 1, ['check']),
    stage('review', '主辦人最後審查', 'approve', 0, ['save']),
    stage('deliver', '送印', 'deploy', 2, ['review']),
  ],
  results: PROMPTS.flatMap(prompt => SEEDS.flatMap(seed => MODELS.flatMap(model => SCALES.map(scale => ({
    when: { prompt, seed, model, scale }, metrics: { clean: CLEAN[prompt][seed][model] * PER_EIGHTH, legible: legible(prompt, model, 'f1', scale) * PER_EIGHTH },
  }))))),
  events: [], days: 1,
};

export const PIPELINES: PipelineExplorer[] = [
  {
    id: 'gen18-repeat', title: '換種子或模型，結果就不一樣', views: ['runs'], product: '成品圖', pipeline: flow,
    description: '選一次執行，看它走到哪個階段、花了幾分鐘，最後存成哪一張成品圖。也可以換一版提示、種子或模型，自己再執行一次。',
    runs: [{ label: '第一版', change: {} }, { label: '換種子 202', change: { seed: '202' } }, { label: '種子 202，模型換成 v1.1', change: { model: 'v1.1' } }, { label: '種子改回 101', change: { seed: '101' } }, { label: '模型退回 v1.0', change: { model: 'v1.0' } }],
  },
  {
    id: 'gen18-cache', title: '晚改的設定，早的階段不重做', views: ['runs'], product: '成品圖', pipeline: flow,
    description: '選一次執行，看哪些階段真的做了、哪些用之前的結果。也可以換一版提示、遮罩或放大設定，自己再執行一次。',
    runs: [{ label: '第一版', change: {} }, { label: '放大改成 x4', change: { scale: 'x4' } }, { label: '放大改回 x2，遮罩換新版', change: { scale: 'x2', mask: 'f2' } }, { label: '提示換成 p2', change: { prompt: 'p2' } }, { label: '提示改回 p1', change: { prompt: 'p1' } }],
  },
  {
    id: 'gen18-order', title: '把人工挑選放在放大之後', views: ['runs'], product: '成品圖', pipeline: late,
    description: '同樣的海報，沒有修補這一步，而且 8 張全部放大之後，才讓人挑。換一版放大設定，看哪些階段要重做。',
    runs: [{ label: '第一版', change: {} }, { label: '放大改成 x4', change: { scale: 'x4' } }, { label: '放大改回 x2', change: { scale: 'x2' } }, { label: '種子 202，模型換成 v1.1', change: { seed: '202', model: 'v1.1' } }],
  },
];
const ask = (pipeline: string) => ({ task: 'pipeline' as const, pipeline });

export const GEN18: LessonContent = {
  lessonId: 'GEN18',
  motivation: '河堤小劇場是社區劇團，秋天要演《河堤上的燈》。志工小葉用生圖工具做了一張海報，還有一套 8 款的貼紙，主辦人阿文很滿意。兩週後場地改了，海報要重印，副標也要換。小葉打開資料夾，只找到一個叫 final2.png 的檔案：提示不見了，種子不記得，工具中間又升級過。她重新生成，出來的是另一張，連燈籠的位置都不一樣。更糟的是，貼紙當初放大到能印的尺寸，日期裡的 9 變得像 3，那時沒有人逐字檢查。這些問題都不是畫得好不好看，而是流程：每一步輸入什麼、輸出什麼、記了什麼、誰看過。這一課把創作拆成階段，用管線圖看哪些階段要重做、哪些可以用之前的結果，並決定人要在哪裡看。最後你要能設計一條別人也追得回來的素材流程。',
  sections: [
    {
      id: 'gen18-why', title: '海報重做一次，卻不一樣了',
      blocks: [
        { type: 'p', text: '先把問題說清楚。一張圖從想法到印出來，中間有很多步：想法、草圖、生成、挑選、修補、放大、檢查、核准。每一步都可能有人動過手，也可能換過設定。只留下最後那個檔案，等於把整個過程丟掉。' },
        { type: 'p', text: '這一課接在前面幾課之後。怎麼寫提示，GEN09 教過；用草圖控制構圖，是 GEN11；只重畫一部分的修補，是 GEN12；怎麼評估一批圖，是 GEN17。本課不重教它們，只問：把它們串成一條流程時，要記什麼、哪裡要有人看、改了一處要重做多少。法律、授權與標示，留給 GEN19。' },
        { type: 'p', text: '全課用同一個例子：河堤小劇場的一張海報，加上一套 8 款貼紙。劇團、人物、張數與分鐘數都是課程設定的示意資料。這一課不會生成任何圖，管線圖也沒有連到任何生圖工具。' },
        { type: 'callout', tone: 'note', title: '這一課怎麼查資料', text: '提到工具或程式庫怎麼做的地方，都是讀過公開文件才寫的，查閱日期 2026-12-21。沒有讀到的事，這一課就不寫。' },
      ],
    },
    {
      id: 'gen18-stages', title: '從想法到定稿：每個階段交出什麼',
      blocks: [
        { type: 'p', text: '創作流程可以畫成一串節點。ComfyUI 的文件（查閱日期 2026-12-21）把工作流程說成一張節點的圖：每個節點做一件事，連線把一個節點的輸出送到另一個節點的輸入。節點上有設定，例如步數、引導強度、取樣方法與圖的大小。整張圖可以存成 JSON 檔，和生成的圖分開保存。' },
        { type: 'p', text: '本課的管線圖是同一個想法，差別是節點不只有機器，還有人。河堤小劇場的流程是這樣：' },
        { type: 'table', head: ['階段', '輸入', '輸出', '誰做', '要記什麼'], rows: [
          ['構想', '公演主題、場地、尺寸', '一頁簡述', '主辦人與志工', '簡述的版本與日期'],
          ['草圖', '簡述', '構圖草圖，也可以當控制圖（GEN11）', '志工', '草圖檔與版本'],
          ['批次生成', '提示、種子、模型版本、草圖', '一批圖，本課每次 8 張', '生圖工具', '提示、反向提示、種子、模型、取樣器、步數、引導強度、尺寸'],
          ['挑選', '一批圖', '1 張入選，其他留存', '機器先初篩，人再挑', '誰選的、為什麼'],
          ['修補', '入選的圖、遮罩', '修過的圖（GEN12）', '志工', '遮罩檔、強度、修補用的提示'],
          ['放大', '修過的圖', '印刷尺寸的圖', '放大工具', '工具、倍數'],
          ['檢查', '放大後的圖', '通過或退回', '機器加人', '檢查表與結果'],
          ['最後審查', '定稿候選', '核准或退回', '主辦人', '誰核准、哪一天'],
        ] },
        { type: 'p', text: '有兩種階段要分開看。機器的階段，輸入一樣就可以重做，花的是運算時間。人的階段，像草圖、挑選與審查，花的是人的時間，也最不該白做。後面幾節都在處理這個差別。' },
        { type: 'p', text: '流程裡還有兩種特別的節點。檢查是閘門：沒有通過就停，後面的階段略過。最後審查是核准：要有人按下去才繼續。管線圖裡沒有人按核准，所以每次執行走完之後，都停在「等待核准」，這是故意的。' },
      ],
    },
    {
      id: 'gen18-batch', title: '一次生成一批，再由人挑',
      blocks: [
        { type: 'p', text: '同樣的提示，換一個種子，就會得到不同的圖（GEN05、GEN09）。所以創作的做法不是生一張就用，而是一次生一批，再從裡面挑。本課每一批是 8 張。' },
        { type: 'p', text: '一批圖的品質會晃。換了種子或模型，沒有明顯瑕疵的張數就跟著變。所以批次生成之後，先讓機器做一次初篩，把多一隻手、字糊成一團的擋掉。這裡的初篩是一道閘門：8 張裡至少 4 張沒有明顯瑕疵，也就是 50.0%，不到就整批放棄，後面的人不必白挑。GEN17 說過，自動的指標會漏掉很多事，所以初篩只負責擋，選哪一張，還是由人決定。' },
        { type: 'example', id: 'gen18-repeat' },
        { type: 'p', text: '第 1 次的版本是提示 p1、種子 101、模型 v1.0，8 張裡有 5 張沒有明顯瑕疵，62.5%，過了初篩。第 2 次只把種子換成 202，剩 3 張，37.5%，低於 50.0%，管線停在自動初篩，花了批次生成 6 分鐘加初篩 1 分鐘，共 7 分鐘，沒有人白挑。' },
        { type: 'p', text: '第 3 次同時換成新版模型 v1.1，5 張，62.5%，這次走到最後存成成品圖 2，花 20 分鐘。第 4 次種子改回 101，成品圖 3。第 5 次把模型退回 v1.0：組合又變成第 1 次的樣子，所有階段都「用之前的結果」，0 分鐘，成品圖還是 1 號。' },
        { type: 'callout', tone: 'warning', title: '「用之前的結果」不是重新生一次', text: '圖裡的第 5 次，是把以前存下的檔案拿來用。它沒有重新生成，所以和第 1 次一模一樣。真的重新生成一次，不一定得到同樣的圖：下一節說原因。' },
      ],
    },
    {
      id: 'gen18-record', title: '要記下什麼，才做得出同一張',
      blocks: [
        { type: 'p', text: 'Diffusers 的文件（查閱日期 2026-12-21）一開頭就說：擴散是隨機的過程，每次的輸出都不同。生成的起點是一團雜訊，雜訊由隨機數產生，所以要重現，先要控制隨機數：用生成器（Generator）並設定種子。這是 GEN05 說過的種子，這裡要記下它。' },
        { type: 'p', text: '但是記下種子還不夠。同一份文件說，不要期待在不同平台得到完全相同的結果，只能期待在一定的誤差範圍內相近。它還引用 PyTorch 的說明：不同版本、不同平台，甚至 CPU 與 GPU 之間，都不保證完全重現，即使種子相同。文件建議，在乎重現時用 CPU 的生成器，因為它在不同機器之間比較穩定；也可以開確定性演算法，但可能比較慢。' },
        { type: 'p', text: '所以「做得出同一張」要分兩層。第一層是把能控制的都記下來，讓別人可以在同樣的環境做出很接近的結果。第二層是承認重做不保證一樣，所以定稿的檔案本身一定要留著，不能只留紀錄。下面是要記的東西：' },
        { type: 'table', head: ['要記什麼', '為什麼', '河堤小劇場的例子'], rows: [
          ['提示與反向提示', '反向提示是「不要什麼」，Diffusers 的 `negative_prompt` 就是這個參數', '提示 p1；反向提示：多餘的文字、多出來的手指'],
          ['種子', '決定起點的雜訊', '101'],
          ['模型與版本', '模型換了版本，同一個種子也會畫出不同的圖', '模型版本 v1.0 與 v1.1（示意名稱）'],
          ['取樣器、步數、引導強度', '引導強度越高越照提示走，太高會出現破綻（Diffusers 文件，查閱日期 2026-12-21）', '步數與引導強度各有一個固定的值'],
          ['尺寸', '每個模型有自己的預設尺寸；Diffusers 文件舉的例子是 SDXL，寬高設得比 1024×1024 小，品質可能變差（查閱日期 2026-12-21）', '直式海報的寬與高'],
          ['控制圖與參考圖', '少了它，構圖就不一樣（GEN11）', '草圖檔與它的版本'],
          ['每一個編修步驟', '遮罩、強度、放大工具與倍數都會改變結果（GEN12）', '遮罩 f1、放大 x2'],
          ['工具、程式庫與硬體的版本', '上面說過，換了它們結果可能不同', '寫在紀錄檔裡'],
        ] },
        { type: 'p', text: '工具可以幫忙記。ComfyUI 的文件（查閱日期 2026-12-21）說，存圖時可以把流程寫進輸出檔，之後把檔案拖回畫布就能找回流程。可是同一份文件也提醒：這種資料寫在檔案裡面，不是另一個檔案；圖片編輯軟體重新編碼時，可能把它拿掉；它不是數位簽章，不能證明是誰做的；它也不包含模型檔本身。所以另外存一份文字的紀錄檔更可靠。' },
        { type: 'p', text: '檔名也是紀錄的一部分。可以用「作品、階段、種子、模型版本、序號」排成一個固定的樣子，例如 `lamp-poster_batch_s101_v1-0_01.png`，修補後的叫 `lamp-poster_inpaint_s101_v1-0_02.png`。規則只有兩條：每一步都另存新檔，不覆蓋上一步；紀錄檔和圖同名，只差副檔名。這樣小葉兩週後打開資料夾，不用猜哪一個是 final2。' },
        { type: 'callout', tone: 'note', title: '出處與標示是另一件事', text: '誰做的、用了什麼工具、要不要標示是 AI 生成，牽涉法律與平台的規定，GEN19 才談。這一課只管一件事：流程能不能被追回來。' },
      ],
    },
    {
      id: 'gen18-s-cache', title: '改了後面，不必從頭重做',
      blocks: [
        { type: 'p', text: '主辦人看過海報說：遮罩再修一下，或是放大改成 4 倍。如果每次都從草圖重來，連已經挑好的圖都重新生成，不但花時間，還會換掉原本滿意的圖。快取就是處理這件事：一個階段如果用到的輸入與以前一樣，就拿以前存下的結果。' },
        { type: 'p', text: '管線圖的規則是這樣：一個階段，依賴它自己用的輸入，加上它前面每一個階段用的輸入。這個組合以前做過，就用以前的結果；有一個是新的，這個階段就重做，後面每一個階段也跟著重做。ComfyUI 的文件（查閱日期 2026-12-21）說的是同一個想法：輸出會留著，只有可能產生不同結果的節點才再執行；輸入或設定改了，就算這個節點變了。文件還說，節點如果用到隨機數，最好有一個種子的輸入，使用者才能控制重現，也避免多做。' },
        { type: 'example', id: 'gen18-cache' },
        { type: 'p', text: '第 1 次要把每個階段都做一遍：10 + 6 + 1 + 5 + 4 + 2 + 1 + 1 = 30 分鐘，存成成品圖 1。第 2 次只把放大從 x2 改成 x4，草圖到修補都用之前的結果，只有放大 2 分鐘、檢查 1 分鐘，共 3 分鐘。字與臉通過檢查的比例只有 50.0%，門檻是 75.0%，管線停在檢查，後面略過。如果沒有快取，這一次要從草圖做到檢查，29 分鐘。' },
        { type: 'p', text: '第 3 次把放大改回 x2，遮罩換成新版 f2：修補、放大、檢查、存檔重做，4 + 2 + 1 + 1 = 8 分鐘，成品圖 2。第 4 次把提示換成 p2：從批次生成開始都要重做，共 20 分鐘。草圖沒有用到提示，所以草圖仍然用之前的結果。第 5 次提示改回 p1：組合和第 3 次一樣，0 分鐘。五次加起來 61 分鐘。' },
        { type: 'p', text: '注意人的階段。「人工挑選」排在生成之後、修補之前，只要批次沒變，挑選的結果就一直有效。改放大設定，不需要請人再挑一次。' },
        { type: 'callout', tone: 'warning', title: '快取要看得出「真的變了沒有」', text: '沒有固定種子，每次都是新的結果，快取就沒有意義，也不能重現。檔案也一樣：內容換了、檔名沒換，只看檔名的快取會誤用舊的結果。ComfyUI 的文件（查閱日期 2026-12-21）提到，載入的輸入可能在外面被改掉，這種節點要自己告訴系統「變了」。所以輸入檔也要有版本。' },
      ],
    },
    {
      id: 'gen18-review', title: '人在哪裡看、看什麼',
      blocks: [
        { type: 'p', text: '人的時間最貴，也最容易白費。原則有三個：人看的步驟，放在花錢、不好反悔的步驟之前；機器能算的先由閘門擋掉；人每看一次，就把結果記下來。' },
        { type: 'p', text: '看看反過來的做法。下面這條管線沒有修補這一步，而且 8 張全部放大之後，才請人挑。' },
        { type: 'example', id: 'gen18-order' },
        { type: 'p', text: '第 1 次要先把 8 張全部放大，16 分鐘，才開始挑。第 2 次只把放大改成 x4：8 張要重新放大 16 分鐘，人工挑選也要重做 5 分鐘，再檢查 1 分鐘，被擋下，共 22 分鐘。前一節的管線是先挑再放大，同樣的改變只要 3 分鐘。差了 19 分鐘，其中 5 分鐘是人的。' },
        { type: 'p', text: '人要看的地方，和看什麼，整理在這張表：' },
        { type: 'table', head: ['位置', '誰看', '看什麼', '沒通過怎麼辦'], rows: [
          ['草圖之後', '主辦人', '構圖、主題、要印的文字有沒有寫對', '改草圖，還沒花生成的時間'],
          ['批次初篩之後', '志工與另一位旁人', '8 張選 1：手指、臉、多出來的字，和簡述符不符合', '退回批次生成，換種子'],
          ['放大之後', '志工', '日期、地點、人名逐字對照簡述；臉放大來看', '退回放大，改倍數或工具，必要時回到修補'],
          ['最後審查', '主辦人', '文字對不對、有沒有不該出現的臉或商標、授權與標示（GEN19）、檔名與紀錄齊不齊', '退回，原因寫進紀錄'],
        ] },
        { type: 'p', text: '放大之後一定要看文字與臉。ESRGAN 論文的摘要（查閱日期 2026-12-21）說，超解析度的方法會生成逼真的紋理，但這些補出來的細節，常常帶著不自然的瑕疵。SRGAN 論文的摘要也說，它是在 4 倍放大時「推斷」紋理。換句話說，放大是補出原圖沒有的細節，補的是看起來合理的猜測，不是還原。日期裡的 9 看起來像 3，可能就是這一類瑕疵。機器的檢查會漏掉這種錯，所以還要有人逐字對照。' },
        { type: 'p', text: '最後審查是核准，不是閘門。機器能算的事先由閘門處理，人只做機器算不了的事：文字對不對、這張圖該不該印。檢查的做法，GEN17 說過：把要看的事寫成可以數的項目，而且至少兩個人各看一次。' },
        { type: 'p', text: '把這一課收起來，一條追得回來的素材流程，至少要做到這幾件事：' },
        { type: 'list', items: [
          '每個階段寫清楚輸入與輸出，讓前後可以接起來。',
          '用到隨機的階段，固定種子，並記下來。',
          '記下提示、反向提示、模型與版本、取樣設定、尺寸、控制圖，和每一個編修步驟。',
          '機器先初篩，人在花錢、不好反悔的步驟之前看。',
          '每一步另存新檔，用固定的檔名，並附一份文字的紀錄檔。',
          '定稿的檔案要留著，因為重新生成不保證一樣。',
        ] },
        { type: 'callout', tone: 'note', title: '這一課不能證明什麼', text: '所有的張數、比例、分鐘與版本都是課程寫的示意資料，沒有生成任何圖，也沒有量過任何真的工具。它們只用來說明流程的道理：哪個階段會重做、人該看哪裡。' },
      ],
    },
  ],
  examples: [],
  exercises: [],
  devops: {
    pipelines: PIPELINES,
    exercises: [
      {
        id: 'gen18-x-rerun', kind: 'table', title: '改了一樣，哪些階段要重做',
        statement: '看「晚改的設定，早的階段不重做」。第一次執行之後，只改一樣東西再執行：只把遮罩換成 f2、只把提示換成 p2、只把放大設定換成 x4。前兩個各要重做幾個階段、幾分鐘？第三個停在哪個階段（填階段名稱）、花幾分鐘？',
        blanks: [
          { id: 'maskStages', label: '換遮罩：幾個階段', query: { ...ask('gen18-cache'), metric: 'stages-run', after: 1, change: { mask: 'f2' } } },
          { id: 'maskMinutes', label: '換遮罩：幾分鐘', query: { ...ask('gen18-cache'), metric: 'minutes', after: 1, change: { mask: 'f2' } } },
          { id: 'promptStages', label: '換提示：幾個階段', query: { ...ask('gen18-cache'), metric: 'stages-run', after: 1, change: { prompt: 'p2' } } },
          { id: 'promptMinutes', label: '換提示：幾分鐘', query: { ...ask('gen18-cache'), metric: 'minutes', after: 1, change: { prompt: 'p2' } } },
          { id: 'scale', label: '換成 x4：停在哪個階段', query: { ...ask('gen18-cache'), metric: 'stopped-at', after: 1, change: { scale: 'x4' } } },
          { id: 'scaleMinutes', label: '換成 x4：幾分鐘', query: { ...ask('gen18-cache'), metric: 'minutes', after: 1, change: { scale: 'x4' } } },
        ],
        hints: [
          '先找出第一個用到它的階段。遮罩從「局部修補」開始用，提示從「批次生成」開始用，放大設定從「放大」開始用。',
          '那個階段重做了，後面每一個階段拿到的輸入都變了，也要跟著重做。只算「存成定稿」之前有沒有被擋下。',
          '放大 x4 之後字與臉的檢查沒有通過，停在那裡，後面略過。階段名稱在圖的階段清單裡。',
        ],
        explanation: '換遮罩：修補、放大、檢查、存成定稿 4 個階段，4 + 2 + 1 + 1 = 8 分鐘。換提示：從批次生成到存成定稿 7 個階段，6 + 1 + 5 + 4 + 2 + 1 + 1 = 20 分鐘；草圖沒有用到提示，不用重做。換成 x4：放大 2 分鐘、檢查 1 分鐘，共 3 分鐘，停在「文字與人臉檢查」，因為字與臉通過檢查的比例是 50.0%，沒有到門檻 75.0%。',
        mistakes: [
          { answer: { maskStages: '9', maskMinutes: '30', promptStages: '9', promptMinutes: '30', scale: '人工挑選', scaleMinutes: '30' }, why: '每次都從頭做；輸入沒有變的階段可以用之前的結果' },
          { answer: { maskStages: '1', maskMinutes: '4', promptStages: '1', promptMinutes: '6', scale: '放大', scaleMinutes: '2' }, why: '只算改到的那一個階段；後面的階段拿到新的結果，也要重做' },
          { answer: { maskStages: '4', maskMinutes: '8', promptStages: '7', promptMinutes: '20', scale: '存成定稿', scaleMinutes: '4' }, why: '放大 x4 沒有通過檢查，管線停在檢查，不會走到存成定稿' },
        ],
      },
      {
        id: 'gen18-x-stop', kind: 'choice', title: '種子換了，停在哪裡',
        statement: '看「換種子或模型，結果就不一樣」的第 2 次執行：只把種子換成 202。這次執行停在哪一個階段？',
        query: { ...ask('gen18-repeat'), metric: 'stopped-at', after: 2 },
        options: [
          { value: 'screen', label: '自動初篩' }, { value: 'pick', label: '人工挑選' }, { value: 'check', label: '文字與人臉檢查' }, { value: 'review', label: '主辦人最後審查' },
        ],
        hints: [
          '看第 2 次執行的階段清單，找第一個「沒有通過」的階段。',
          '它的說明寫著比例與門檻：比例低於門檻，就停在那裡。',
        ],
        explanation: '種子 202 的這一批只有 3 張沒有明顯瑕疵，37.5%，低於初篩的門檻 50.0%，所以停在自動初篩，只花 7 分鐘。人工挑選、修補、放大都略過。這就是把便宜的檢查放在前面的好處：批次不好，人還沒開始看，就已經停了。',
        mistakes: [
          { answer: { choice: '1' }, why: '人工挑選在初篩之後；初篩沒有通過，就不會輪到人' },
          { answer: { choice: '2' }, why: '檢查在放大之後，這一批連初篩都沒有過' },
          { answer: { choice: '3' }, why: '最後審查是核准，要走完所有階段才會等人按；這次早就停了' },
        ],
      },
      {
        id: 'gen18-x-order', kind: 'table', title: '挑選放在放大之前還是之後',
        statement: '志工在設計流程，要決定「人工挑選」放在放大之前，還是 8 張全部放大之後。兩條管線都先執行一次，再把放大設定從 x2 改成 x4。先挑再放大的管線（「晚改的設定，早的階段不重做」）要幾分鐘？先全部放大再挑的管線（「把人工挑選放在放大之後」）要幾分鐘、重做幾個階段（沒有通過的檢查不算）？',
        blanks: [
          { id: 'early', label: '先挑再放大：幾分鐘', query: { ...ask('gen18-cache'), metric: 'minutes', after: 1, change: { scale: 'x4' } } },
          { id: 'late', label: '先全部放大再挑：幾分鐘', query: { ...ask('gen18-order'), metric: 'minutes', after: 1, change: { scale: 'x4' } } },
          { id: 'lateStages', label: '先全部放大再挑：重做幾個階段', query: { ...ask('gen18-order'), metric: 'stages-run', after: 1, change: { scale: 'x4' } } },
        ],
        hints: [
          '兩條管線的最後都停在「文字與人臉檢查」，被擋下的階段有花時間，但不算「重做」的階段。',
          '先挑再放大：放大與檢查要做。先全部放大再挑：放大要做，挑選用到放大的結果，也要重做。',
          '把兩個分鐘數相減，再想想其中有幾分鐘是人的。',
        ],
        explanation: '先挑再放大：放大 2 + 檢查 1 = 3 分鐘。先全部放大再挑：8 張放大 16 + 人工挑選 5 + 檢查 1 = 22 分鐘，重做的階段是放大與人工挑選 2 個，檢查沒有通過，不算。多花 19 分鐘，其中 5 分鐘是人的時間，而且是要把已經挑過的圖再挑一次。設計流程時，把人看的步驟放在常常會改的步驟之前，就能少白做。',
        mistakes: [
          { answer: { early: '22', late: '3', lateStages: '2' }, why: '兩條管線弄反了：挑選放在放大之前，改放大設定不用重挑' },
          { answer: { early: '3', late: '17', lateStages: '1' }, why: '放大之後的人工挑選也要重做，因為它用的是放大的結果' },
          { answer: { early: '3', late: '22', lateStages: '3' }, why: '檢查沒有通過，不算重做的階段；重做的只有放大與人工挑選' },
        ],
      },
      {
        id: 'gen18-x-trace', kind: 'table', title: '哪一張成品圖受影響',
        statement: '看「換種子或模型，結果就不一樣」五次執行之後的表。表的最後一欄是成品圖，成品圖 3 就是編號 3。成品圖 3 用的是哪一個種子、哪一版模型？廠商通知模型 v1.1 有已知的色偏：用過 v1.1 的成品圖有幾張？用過種子 202 的有幾張？',
        blanks: [
          { id: 'seed3', label: '成品圖 3 的種子', query: { ...ask('gen18-repeat'), metric: 'model-version', model: 'm3', source: 'seed' } },
          { id: 'model3', label: '成品圖 3 的模型版本', query: { ...ask('gen18-repeat'), metric: 'model-version', model: 'm3', source: 'model' } },
          { id: 'v11', label: '用過 v1.1 的成品圖有幾張', query: { ...ask('gen18-repeat'), metric: 'affected', source: 'model', version: 'v1.1' } },
          { id: 's202', label: '用過種子 202 的成品圖有幾張', query: { ...ask('gen18-repeat'), metric: 'affected', source: 'seed', version: '202' } },
        ],
        hints: [
          '成品圖 3 來自第 4 次執行，看那一次的版本欄。',
          '第 2 次執行停在初篩，沒有存成成品圖，不要把它算進去。',
          '第 5 次執行把模型退回 v1.0，用的是成品圖 1，不是新的成品圖。',
        ],
        explanation: '成品圖 3 是第 4 次執行存的：種子 101、模型 v1.1。用過 v1.1 的是成品圖 2 與 3，共 2 張；用過種子 202 的只有成品圖 2，1 張。能這樣查，是因為每一張成品圖都有紀錄。沒有紀錄的話，只能把三張全部重做，還不能確定有沒有漏掉。',
        mistakes: [
          { answer: { seed3: '202', model3: 'v1.1', v11: '2', s202: '1' }, why: '種子 202 是成品圖 2 的，成品圖 3 是第 4 次執行，種子改回 101' },
          { answer: { seed3: '101', model3: 'v1.1', v11: '3', s202: '1' }, why: '成品圖 1 用的是 v1.0，只有成品圖 2 與 3 用過 v1.1' },
          { answer: { seed3: '101', model3: 'v1.0', v11: '1', s202: '2' }, why: '成品圖 3 是換成 v1.1 之後存的；而且第 2 次執行沒有存成成品圖，種子 202 只用在一張' },
        ],
      },
    ],
  },
  quiz: [
    {
      id: 'gen18-q-record', prompt: '阿文要小葉把兩週前定稿的海報，只把副標換成別的字。小葉只留下 final2.png。要讓別人用同樣的做法重做，至少還要有什麼？',
      options: ['只要有提示就夠了，其他設定工具都會自己記得', '只要有最後的檔案，就能重畫出一模一樣的圖', '提示、反向提示、種子、模型與版本、取樣設定、尺寸、控制圖，和每一個編修步驟', '只要記下種子，其他設定不會影響結果'],
      answer: 2, explanation: '同一張圖由很多設定一起決定：換了模型的版本、尺寸或控制圖，同樣的種子也會畫出不同的圖。編修步驟（遮罩、放大）也要記。只有最後的檔案，沒辦法再做一次。',
    },
    {
      id: 'gen18-q-platform', prompt: '兩位志工用同樣的提示、種子與設定，在不同的電腦上生成，兩張圖不完全一樣。Diffusers 的文件（查閱日期 2026-12-21）怎麼看這件事？',
      options: ['不意外：跨平台只能期待相近', '一定是其中一位把種子記錯了，因為相同的種子一定畫出相同的圖', '把步數加倍，兩台電腦畫出來的兩張圖就會變成一樣', '這表示模型檔在其中一台電腦上壞掉了，要重新下載才行'],
      answer: 0, explanation: '文件說，不同的平台與版本，結果只能期待在誤差範圍內相近；PyTorch 也不保證 CPU 與 GPU 之間完全重現。所以定稿的檔案要留著，不能只靠重新生成。',
    },
    {
      id: 'gen18-q-cache', prompt: '管線有快取。第一次執行過一輪之後，只把放大設定從 x2 改成 x4，其他都不變。哪些階段要重做？',
      options: ['全部階段，因為最後的圖變了，所以每一步都要重新做一次', '只有放大，後面的檢查可以直接用之前的結果就好', '放大與它前面的修補，因為放大要用到修補的結果', '放大與它後面的階段；前面用之前的結果'],
      answer: 3, explanation: '一個階段依賴它自己用的輸入，加上它前面每一個階段用的輸入。放大設定從「放大」才開始用，所以放大和它後面的階段都不能用之前的結果，前面的階段沒有受影響。在這一課的示意資料裡，x4 重做到檢查就被擋下，不會走到存檔。',
    },
    {
      id: 'gen18-q-seedless', prompt: '有一個階段每次執行都用沒有固定的亂數。把它放進有快取的管線，會怎麼樣？',
      options: ['快取會更有效，因為每一次的結果本來就都不一樣', '快取沒有意義，要有種子的輸入並記下來', '沒有任何影響，因為亂數本來就不屬於這個階段的輸入', '只要改用比較大的模型，這個問題就會自己消失'],
      answer: 1, explanation: 'ComfyUI 的文件（查閱日期 2026-12-21）建議，用到隨機數的節點要有種子的輸入，使用者才能控制重現，也避免多做。沒有固定種子，每次都是新的結果。',
    },
    {
      id: 'gen18-q-pick', prompt: '為什麼「人工挑選」放在放大之前，比放在 8 張全部放大之後好？',
      options: ['放大之後的圖太大，人看不清楚', '放大設定常常會改，挑選放在前面，改設定不必讓人再挑一次，也只需放大 1 張', '放大之後機器就不必再檢查文字與臉', '這樣可以不用記錄種子'],
      answer: 1, explanation: '本課的兩條管線，放大設定從 x2 改成 x4：先挑再放大要 3 分鐘，先全部放大再挑要 22 分鐘，其中 5 分鐘是人重挑。',
    },
    {
      id: 'gen18-q-upscale', prompt: '圖放大到印刷尺寸之後，日期裡的 9 看起來像 3。最合理的處理是什麼？',
      options: ['不用處理，放大只會讓圖更清楚', '把圖縮小回原尺寸，字就會恢復', '把日期對照簡述逐字檢查，退回放大階段，改倍數或工具，必要時用修補補回', '只要把提示再寫一次，放大就會變對'],
      answer: 2, explanation: '超解析度的方法補出原圖沒有的細節，ESRGAN 的摘要（查閱日期 2026-12-21）說這些補出來的細節常帶著瑕疵。所以放大之後，文字與臉要逐字對照。縮小不能把字救回來，提示也不是放大的輸入。',
    },
    {
      id: 'gen18-q-metadata', prompt: '生圖工具把流程資料寫進 PNG 檔裡。為什麼還要另外存一份文字的紀錄檔？',
      options: ['PNG 不能放任何資料', '嵌進去的資料一定比紀錄檔舊', '紀錄檔的檔案比較小，所以比較好', '別的軟體重新編碼時，嵌在檔案裡的資料可能被拿掉，而且它不是簽章，也不含模型檔'],
      answer: 3, explanation: 'ComfyUI 的文件（查閱日期 2026-12-21）說，編修軟體重新編碼時可能把它拿掉，它不是數位簽章，也不包含模型檔本身。另存紀錄檔，才不會因為換一次軟體就丟掉。',
    },
    {
      id: 'gen18-q-gate', prompt: '換了種子之後，一批 8 張只有 3 張沒有明顯瑕疵，低於初篩的門檻，管線停在初篩。這樣設計的好處是什麼？',
      options: ['後面的階段不必白做', '保證最後印出來的海報一定好看，不會有任何問題', '之後就不用再記錄任何一個種子，因為已經篩掉了', '讓機器從此取代主辦人最後的人工審查工作'],
      answer: 0, explanation: '便宜的檢查放前面，批次不好，後面花人力與運算時間的階段就不做。初篩不保證海報好看，也不取代最後審查。',
    },
  ],
};
