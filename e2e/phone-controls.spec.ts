import { test, expect } from '@playwright/test';
import { lessons } from '@/content/curriculum';

// 2026-12-11: a lesson's text fields, selects and text areas are at least 16 px on a phone. Under 16 px iOS Safari zooms
// the page when the control gets focus. The floor is one rule on the lesson's <main> (phone-controls.module.css); before
// it, each capability lifted its own controls and 70 of 333 lessons read 12–14 px at 375 px. A sweep of every published
// lesson at 320, 375 and 390 px (4017 controls) found all at 16 px and no horizontal overflow; this spec keeps one lesson
// of each component that had been under the floor. Range sliders, checkboxes and radio buttons carry no text, so iOS
// does not zoom for them, and they are left out.
const LESSONS = [
  'DB08', // ER diagram editor
  'DB11', // B+ tree explorer
  'DB19', // ops simulator (backup and replication)
  'CN05', // network-protocol, first half
  'CN19', // network-protocol firewall rules
  'MIS11', // SQL playground
  'LLM01', // LLM explorer
  'GEN01',
  'OPS01',
  'LNX12', // terminal lesson's side controls
  'DKR02',
  'SRV03',
  'CLD04', // network-protocol in the cloud island
  'ML01', // data explorer
  'ML04', // data explorer beside Python
  'ML05', // regression explorer
  'ML08', // classification explorer
  'ML10', // naive Bayes explorer
  'ML11', // decision tree explorer
  'ML12', // forest explorer
  'ML13', // boosting explorer
  'ML14', // margin explorer
  'ML15', // feature explorer
  'ML16', // cluster explorer
  'ML17', // hierarchy and density explorers
  'ML18', // PCA explorer
  'ML19', // metric and error explorers
  'ML20', // cross-validation explorer
  'ML21', // imbalance explorer
  'ML22', // settings explorer
  'ML23', // pipeline explorer
  'ML24', // explanation explorer
  'ML25', // the capstone: six explorers of the lessons before
  'DL01', // network explorer
  'DL02', // activation explorer
  'DL03', // surface explorer
  'DL04', // graph explorer
  'DL05', // backpropagation explorer
  'DL06', // training explorer beside Python
  'DL07', // training explorer: starts, layer sizes, clipping
  'DL08', // graph and backpropagation explorers beside PyTorch
  'DL09', // a training with validation rows beside PyTorch
  'DL11', // the surface explorer's optimizers and schedules
  'DL12', // weight decay, dropout and patience; normalization
  'DL13', // the convolution explorer
  'DL14', // the architecture explorer
  'DL15', // the recurrent explorer
  'DL16', // the self-attention explorer
  'DL17', // every head side by side, and the positions
  'DL18', // the Transformer block explorer
  'DL19', // the transfer explorer
  'DL20', // the window explorer
  'DL21', // the checkpoint explorer
  'DL22', // the clinic explorer
  'DL23', // the heatmap explorer
  'DL24', // the serving explorer
  'DL25', // the capstone: four explorers of the lessons before, beside PyTorch
  'GEN03', // latent explorer
  'GEN04', // duel explorer
  'GEN05', // diffusion explorer
  'GEN06', // warp and flow explorers
  'GEN08', // embedding space of pictures and texts, beside Python
  'GEN09', // stages and attention explorers
  'GEN10', // guide explorer
  'GEN11', // control explorer
  'GEN12', // edit explorer
  'LLM06', // scaling explorer: its selects, and answers in powers of ten
  'LLM07', // decoder explorer beside the sampling explorer
  'LLM08', // chat explorer: its checkbox
  'LLM09', // call explorer
  'LLM10', // evals explorer
  'LLM11', // context explorer
  'LLM12', // structured explorer
  'LLM13', // tool explorer
  'LLM14', // passage explorer
  'LLM15', // the walk over a graph of neighbours
  'LLM16', // chunk explorer
  'LLM17', // hybrid explorer
  'LLM18', // guard explorer
  'LLM19', // preference explorers
  'LLM20', // scores and judge explorers
  'LLM21', // adapter explorers
  'LLM22', // inference explorers
  'LLM23', // quantisation explorers
  'LLM24', // golden questions and requests
  'LLM25', // the capstone: a tool, golden questions and stages
  'GEN16', // image tokens explorer, beside Python
  'AG01', // run explorer, and classify exercises
  'AG02', // repeats explorer
  'CICD11', // devops explorer (alert rules)
  'KUB13',
] as const;

for (const id of LESSONS) {
  test(`${id}：375 px 時每個文字欄位、選單與文字區都至少 16 px`, async ({ page }) => {
    const lesson = lessons.find(l => l.lessonId === id);
    expect(lesson, `${id} is published`).toBeTruthy();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/curriculum/${lesson!.slug}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.innerWidth === 375 && window.matchMedia('(max-width: 760px)').matches);
    // Chromium applies the stylesheets' media rules at the next rendering update (e2e/case-analysis.spec.ts, 2026-12-09).
    await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    const controls = await page.locator('main').evaluate(main => {
      const skip = new Set(['range', 'checkbox', 'radio', 'hidden', 'button', 'submit', 'reset', 'color', 'file', 'image']);
      return [...main.querySelectorAll<HTMLElement>('input, select, textarea')]
        .filter(el => !(el instanceof HTMLInputElement && skip.has(el.type)) && el.getBoundingClientRect().width > 0)
        .map(el => ({ name: el.getAttribute('aria-label') ?? el.id ?? el.tagName, size: parseFloat(getComputedStyle(el).fontSize) }));
    });
    expect(controls.length, `${id} has controls`).toBeGreaterThan(0);
    for (const c of controls) expect(c.size, `${id}「${c.name}」的字級（iOS 在 16 px 以下會放大頁面）`).toBeGreaterThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${id}：375 px 沒有水平溢出`).toBeLessThanOrEqual(0);
  });
}
