import { test, expect, type Page } from '@playwright/test';
import { curriculum, lessons } from '@/content/curriculum';
import { PYTHON_ENVIRONMENTS } from '@/content/curriculum/python-environments';
import { hasCapability } from '@/content/curriculum/schema';
import type { ActivationView, NetworkView, SurfaceView } from '@/lib/ml/deep';
import type { AttentionView, ControlView, StagesView } from '@/lib/ml/assemble';
import type { DiffusionView, DuelView, EditView, FlowView, GuideView, LatentView, WarpView } from '@/lib/ml/generate';
import type { BackpropView, CheckpointView, ClinicView, GraphView, NormView, TrainingView, TransferView } from '@/lib/ml/learn';
import type { RecurrentView, SelfAttentionView, WindowView } from '@/lib/ml/sequential';
import type { HeatmapView } from '@/lib/ml/inspect';
import type { ArchitectureView, ConvView } from '@/lib/ml/vision';
import type { ScalingView } from '@/lib/ml/budget';
import type { VideoView } from '@/lib/ml/video';
import type { MelodyView } from '@/lib/ml/sequence';
import type { ImageTokensView } from '@/lib/ml/image-tokens';
import { isRegression, referenceAnswer, type BayesView, type ClassificationView, type ClusterView, type DataView, type DensityView, type EnsembleView, type FeatureView, type HierarchyView, type MarginView, type PcaView, type CvView, type BalanceView, type TuneView, type PipeView, type ExplainView, type MetricView, type ErrorView, type MlExercise, type RegressionView, type TreeView } from '@/lib/ml/lesson';

/*
 * ML-1 (2026-12-11): every published machine-learning lesson in the browser, taken from the catalog, so a lesson of a
 * later batch is checked as soon as it is published: its explorers' views, its exercises (a wrong answer refused, the
 * reference answer accepted), the notices of a science lesson (PY1: nobody may take the site for a Python runtime), and
 * the page at phone widths. Desktop and phone projects both run it.
 */
const mlLessons = lessons.filter(l => l.lessonStatus === 'complete' && hasCapability(l, 'ml-explorer'));
const RECURRENT_LABEL: Record<RecurrentView, string> = { steps: '一步一步算', fade: '還記得多少' };
const TRANSFER_LABEL: Record<TransferView, string> = { ways: '比較四種做法', table: '舊任務的資料表' };
const CHECKPOINT_LABEL: Record<CheckpointView, string> = { resume: '中斷再接著練', accumulate: '一批分成幾份', table: '資料表' };
const CLINIC_LABEL: Record<ClinicView, string> = { curves: '看訓練紀錄', batch: '只練幾列', fix: '改一個地方', table: '資料表' };
const WINDOW_LABEL: Record<WindowView, string> = { cut: '切成一筆一筆', split: '訓練和驗證怎麼分' };
const SELF_ATTENTION_LABEL: Record<SelfAttentionView, string> = { one: '算一個位置', map: '整張熱圖', heads: '每個頭並排', positions: '位置編碼' };
const CONV_LABEL: Record<ConvView, string> = { slide: '滑動', pool: '池化', stack: '疊起來' };
// LLM-2b: how the loss falls with scale, and one budget for training and answering.
const SCALING_LABEL: Record<ScalingView, string> = { curve: '損失怎麼下降', budget: '同一份預算' };
const HEATMAP_LABEL: Record<HeatmapView, string> = { maps: '看分數從哪裡來', check: '換考卷再考一次' };
const ARCHITECTURE_LABEL: Record<ArchitectureView, string> = { layers: '逐層看', count: '算一層的參數', residual: '捷徑與梯度' };
const NORM_LABEL: Record<NormView, string> = { by: '沿著欄或沿著列', kept: '累積的平均' };
const CV_LABEL: Record<CvView, string> = { folds: '怎麼切', scores: '每一折的分數', seeds: '換種子看看', compare: '比較模型', table: '資料表' };
const BALANCE_LABEL: Record<BalanceView, string> = { points: '訓練資料變成什麼樣', compare: '比較做法', leak: '折內或折外', table: '資料表' };
const TUNE_LABEL: Record<TuneView, string> = { grid: '網格搜尋', random: '網格與隨機', progress: '越試越多', nested: '分數可信嗎', table: '資料表' };
const EXPLAIN_LABEL: Record<ExplainView, string> = { global: '整個模型看重什麼', one: '這一筆為什麼', depend: '換一個值會怎樣', groups: '分組比較', table: '資料表' };
const PIPE_LABEL: Record<PipeView, string> = { steps: '一步一步看', leak: '折內與折外', combine: '三個模型一起答', table: '資料表' };
const VIEW_LABEL: Record<DataView | RegressionView | ClassificationView | BayesView | TreeView | EnsembleView | MarginView | FeatureView | ClusterView | HierarchyView | DensityView | PcaView | MetricView | ErrorView, string> = { matrix: '混淆矩陣', roc: 'ROC 曲線', pr: 'PR 曲線', cost: '誤判成本', errors: '誤差與指標', direction: '轉方向', scree: '解釋變異', projection: '2D 投影', loadings: '負荷量', rebuild: '重建', merges: '一次合併一對', dendrogram: '樹狀圖', linkages: 'linkage 比較', dbscan: 'DBSCAN', kdistance: 'k-距離圖', table: '資料表', summary: '摘要統計', distribution: '分布', groups: '分組比較', relation: '兩欄關係', prep: '前處理與評分',
  line: '手動調直線', descent: '梯度下降', model: '訓練與評分', degrees: '次數與誤差', learning: '學習曲線', variance: '換一批資料', penalty: '正則化強度',
  point: '分類一個點', boundary: '決策邊界', neighbors: 'k 與準確率', dimensions: '維度詛咒', sigmoid: '手動調 S 曲線', threshold: '決策門檻', loss: '交叉熵',
  words: '每個詞的機率', message: '分類一則訊息', score: '測試分類器',
  split: '試一個問題', tree: '長出一棵樹', depths: '深度與準確率', bootstrap: '抽出來的列', votes: '投票', trees: '樹的數量', stability: '穩定嗎', residuals: '一輪一輪補殘差', rounds: '輪數與誤差',
  street: '自己擺一條線', penalties: 'C 與準確率', kernels: '三種核',
  compare: '比較特徵組合', bins: '分箱', encoding: '目標編碼', selection: '特徵選擇',
  steps: '一步一步', elbow: '手肘圖', silhouette: '輪廓係數' };
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const exerciseBox = (page: Page, e: MlExercise) => page.getByRole('article', { name: e.title, exact: true });

async function fill(page: Page, e: MlExercise, answer: Record<string, string>) {
  const box = exerciseBox(page, e);
  if (e.kind === 'choice') await box.getByRole('radio').nth(Number(answer.choice)).check();
  else if (e.kind === 'classify') for (const [i, item] of e.items.entries()) await box.locator('select').nth(i).selectOption(answer[item.id]);
  else {
    const keys = e.kind === 'value' ? ['value'] : e.blanks.map(b => b.id);
    for (const [i, k] of keys.entries()) await box.locator('input').nth(i).fill(answer[k]);
  }
  await box.getByRole('button', { name: '檢查答案' }).click();
  return box;
}

// DL-1: the deep-learning lessons use the same capability, with explorers of their own.
const NETWORK_LABEL: Record<NetworkView, string> = { neuron: '調一個神經元', forward: '逐層計算', matrix: '寫成矩陣', boundary: '把平面切開', table: '資料表' };
const ACTIVATION_LABEL: Record<ActivationView, string> = { shape: '曲線與斜率', deep: '穿過很多層', softmax: 'softmax', loss: '兩種損失' };
const SURFACE_LABEL: Record<SurfaceView, string> = { slope: '一點的斜率', path: '一步一步走', rates: '比較學習率', optimizers: '比較最佳化器', schedule: '學習率排程', batches: '比較批次大小', table: '資料表' };
// DL-2: computational graphs, backpropagation and training.
const GRAPH_LABEL: Record<GraphView, string> = { values: '值與局部梯度', backward: '往回傳', forward: '往前傳', check: '用差分檢查' };
const BACKPROP_LABEL: Record<BackpropView, string> = { passes: '前向與反向', check: '用差分檢查', update: '更新權重', work: '要算多少次' };
// GEN-2: latent spaces, two networks against each other, and diffusion.
const LATENT_LABEL: Record<LatentView, string> = { pictures: '範例', train: '重建', space: '潛在空間', walk: '插值', draws: '抽新圖' };
const DUEL_LABEL: Record<DuelView, string> = { losses: '兩條損失', numbers: '做出來的數字', table: '資料表' };
const DIFFUSION_LABEL: Record<DiffusionView, string> = { noise: '加雜訊', guess: '猜回來', steps: '一步步去雜訊', counts: '要走幾步', seeds: '同一個種子', schedules: '雜訊排程' };
// GEN-3: invertible changes of a number, and flows.
const WARP_LABEL: Record<WarpView, string> = { map: '一個數字怎麼走', density: '密度怎麼變' };
const FLOW_LABEL: Record<FlowView, string> = { lines: '怎麼配對', paths: '實際走的路', counts: '要走幾步' };
// GEN-4: conditions, editing, and how the parts of a system fit together.
const GUIDE_LABEL: Record<GuideView, string> = { mix: '兩個猜測怎麼混', ends: '走到哪裡', scales: '比較強度' };
const EDIT_LABEL: Record<EditView, string> = { strength: '加噪強度', mask: '遮罩修補' };
const STAGES_LABEL: Record<StagesView, string> = { flow: '一站一站看', cost: '換設定差多少' };
const ATTENTION_LABEL: Record<AttentionView, string> = { words: '一個詞看哪裡', patches: '一塊看哪些詞' };
const CONTROL_LABEL: Record<ControlView, string> = { ends: '走到哪裡', weights: '比較權重' };
const VIDEO_LABEL: Record<VideoView, string> = { frames: '做出一段', counts: '比較做法' };
const MELODY_LABEL: Record<MelodyView, string> = { make: '做出一段', counts: '比較上下文' };
const IMAGE_TOKENS_LABEL: Record<ImageTokensView, string> = { cut: '一張圖怎麼切', compare: '換大小比較' };
const TRAINING_LABEL: Record<TrainingView, string> = { train: '訓練', inits: '比較初始化', sizes: '各層的梯度', weights: '第一層的權重', table: '資料表' };
test('機器學習島有已發布的課', () => { expect(mlLessons.map(l => l.lessonId).slice(0, 4)).toEqual(['ML01', 'ML02', 'ML03', 'ML04']); });

// ENG-ML4a: the explorers come behind one lazy entry, and Next links the style sheets of that entry only. Without them the
// server-drawn explorer stands unstyled until its script arrives, which a test that waits for the script cannot see.
for (const lesson of mlLessons) test(`${lesson.lessonId}：程式載入之前，探索器已經有樣式`, async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL }), page = await context.newPage();
  await page.goto(`/curriculum/${lesson.slug}`);
  const controls = page.locator('[data-ml-explorer] [class*="_controls"]').first();
  await expect(controls).toBeAttached();
  expect(await controls.evaluate(e => getComputedStyle(e).getPropertyValue('--ml-1'))).not.toBe('');
  await context.close();
});

for (const lesson of mlLessons) {
  const content = curriculum.contents[lesson.lessonId]!, ml = content.ml!;
  test(`${lesson.lessonId}：探索器的每個檢視都能切換，練習拒絕常見錯誤、接受正確答案，主控台沒有錯誤`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`/curriculum/${lesson.slug}`, { waitUntil: 'networkidle' });
    const explorers = page.locator('[data-ml-explorer]');
    await expect(explorers).toHaveCount(ml.explorers.length);
    await expect(page.locator('[data-ml-explorer="regression"]')).toHaveCount(ml.explorers.filter(isRegression).length);
    for (const type of ['classification', 'bayes', 'tree', 'ensemble', 'margin', 'feature', 'cluster', 'hierarchy', 'density', 'pca', 'metric', 'errors', 'cv', 'balance', 'tune', 'pipeline', 'explain', 'network', 'activation', 'surface', 'graph', 'backprop', 'training', 'latent', 'duel', 'diffusion', 'warp', 'flow', 'guide', 'edit', 'stages', 'attention', 'control', 'video', 'melody', 'image-tokens', 'normalize', 'conv', 'architecture', 'recurrent', 'self-attention', 'transformer-block', 'transfer', 'window', 'checkpoint', 'clinic', 'heatmap', 'serving', 'scaling']) await expect(page.locator(`[data-ml-explorer="${type}"]`)).toHaveCount(ml.explorers.filter(x => x.type === type).length);
    const shown = content.sections.flatMap(s => s.blocks).flatMap(b => b.type === 'example' ? ml.explorers.filter(x => x.id === b.id) : []);
    for (const [i, x] of shown.entries()) for (const view of x.views.length > 1 ? x.views : []) {
      const name = x.type === 'network' ? NETWORK_LABEL[view as NetworkView] : x.type === 'activation' ? ACTIVATION_LABEL[view as ActivationView] : x.type === 'surface' ? SURFACE_LABEL[view as SurfaceView] : x.type === 'graph' ? GRAPH_LABEL[view as GraphView] : x.type === 'backprop' ? BACKPROP_LABEL[view as BackpropView] : x.type === 'training' ? TRAINING_LABEL[view as TrainingView] : x.type === 'latent' ? LATENT_LABEL[view as LatentView] : x.type === 'duel' ? DUEL_LABEL[view as DuelView] : x.type === 'diffusion' ? DIFFUSION_LABEL[view as DiffusionView] : x.type === 'warp' ? WARP_LABEL[view as WarpView] : x.type === 'flow' ? FLOW_LABEL[view as FlowView] : x.type === 'guide' ? GUIDE_LABEL[view as GuideView] : x.type === 'edit' ? EDIT_LABEL[view as EditView] : x.type === 'stages' ? STAGES_LABEL[view as StagesView] : x.type === 'attention' ? ATTENTION_LABEL[view as AttentionView] : x.type === 'control' ? CONTROL_LABEL[view as ControlView] : x.type === 'video' ? VIDEO_LABEL[view as VideoView] : x.type === 'melody' ? MELODY_LABEL[view as MelodyView] : x.type === 'image-tokens' ? IMAGE_TOKENS_LABEL[view as ImageTokensView] : x.type === 'normalize' ? NORM_LABEL[view as NormView] : x.type === 'recurrent' ? RECURRENT_LABEL[view as RecurrentView] : x.type === 'transfer' ? TRANSFER_LABEL[view as TransferView] : x.type === 'checkpoint' ? CHECKPOINT_LABEL[view as CheckpointView] : x.type === 'clinic' ? CLINIC_LABEL[view as ClinicView] : x.type === 'window' ? WINDOW_LABEL[view as WindowView] : x.type === 'self-attention' ? SELF_ATTENTION_LABEL[view as SelfAttentionView] : x.type === 'conv' ? CONV_LABEL[view as ConvView] : x.type === 'heatmap' ? HEATMAP_LABEL[view as HeatmapView] : x.type === 'scaling' ? SCALING_LABEL[view as ScalingView] : x.type === 'architecture' ? ARCHITECTURE_LABEL[view as ArchitectureView] : x.type === 'cv' ? CV_LABEL[view as CvView] : x.type === 'balance' ? BALANCE_LABEL[view as BalanceView] : x.type === 'tune' ? TUNE_LABEL[view as TuneView] : x.type === 'pipeline' ? PIPE_LABEL[view as PipeView] : x.type === 'explain' ? EXPLAIN_LABEL[view as ExplainView] : x.type === 'margin' && view === 'boundary' ? '決策邊界與街' : VIEW_LABEL[view as keyof typeof VIEW_LABEL];
      // A view with no name here would match every button of the group (GEN13 did, before its names were added).
      expect(name, `${x.id} ${view} 的檢視名稱`).toBeTruthy();
      const button = explorers.nth(i).getByRole('group', { name: '檢視方式' }).getByRole('button', { name, exact: true });
      await button.click();
      await expect(button, `${x.id} ${view}`).toHaveAttribute('aria-pressed', 'true');
      expect(await overflow(page), `${x.id} ${view}`).toBeLessThanOrEqual(0);
    }
    // ENG-ML8d: the grid's tint. A colour variable its table cannot see makes the whole background invalid, and only a browser shows it.
    for (const [i, x] of shown.entries()) if (x.type === 'tune' && x.views.includes('grid')) {
      if (x.views.length > 1) await explorers.nth(i).getByRole('button', { name: TUNE_LABEL.grid, exact: true }).click();
      const tints = await explorers.nth(i).getByRole('region', { name: '每一組設定的平均分數' }).locator('td').evaluateAll(cells => cells.map(c => getComputedStyle(c).backgroundColor));
      expect(new Set(tints).size, `${x.id}：底色隨分數變化`).toBeGreaterThan(3);
    }
    // DL-5c: a Transformer block has one view, so the loop above passes it by; its steps are its buttons, with each order of the norms.
    for (const [i, x] of shown.entries()) if (x.type === 'transformer-block') for (const order of x.orders) {
      if (x.orders.length > 1) await explorers.nth(i).getByLabel('正規化放在哪裡').selectOption(order);
      const steps = explorers.nth(i).getByRole('list', { name: '區塊的每一步' }).getByRole('button'), count = await steps.count();
      expect(count, `${x.id} 的步驟`).toBeGreaterThanOrEqual(6);
      for (let s = 0; s < count; s++) {
        await steps.nth(s).click();
        await expect(steps.nth(s), `${x.id} ${order} 第 ${s + 1} 步`).toHaveAttribute('aria-pressed', 'true');
        expect(await overflow(page), `${x.id} ${order} 第 ${s + 1} 步`).toBeLessThanOrEqual(0);
      }
    }
    for (const e of ml.exercises) {
      for (const wrong of e.mistakes) await expect((await fill(page, e, wrong.answer)).getByText('還沒通過：'), `${e.id}: ${wrong.why}`).toBeVisible();
      await expect((await fill(page, e, referenceAnswer(e))).getByText('正確。', { exact: true }), e.id).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test(`${lesson.lessonId}：${lesson.pythonEnvironment ? '說明程式在哪裡執行，每個 Python 範例都標示' : '沒有 Python，也沒有 Python 的說明'}，320、375、390 px 不水平捲動`, async ({ page }) => {
    await page.goto(`/curriculum/${lesson.slug}`, { waitUntil: 'networkidle' });
    const packages = lesson.pythonEnvironment && PYTHON_ENVIRONMENTS[lesson.pythonEnvironment].packages;
    await expect(page.getByRole('complementary', { name: '這一課的程式在哪裡執行' })).toHaveCount(packages ? 1 : 0);
    await expect(page.getByText('CI 驗證', { exact: true }).and(page.locator('span'))).toHaveCount(packages ? content.examples.length : 0);
    if (packages) {
      const notice = page.getByRole('note').filter({ hasText: '本機練習' });
      await expect(notice).toContainText('python');
      for (const p of packages) await expect(notice).toContainText(`${p.pip}==${p.version}`);
    }
    await expect(page.getByRole('button', { name: /執行/ })).toHaveCount(0);
    for (const width of [320, 375, 390]) {
      await page.setViewportSize({ width, height: 812 });
      expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
    }
  });
}
