import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PipelineRunsView } from '@/components/curriculum/pipeline-runs';
import { OPS09 } from '@/content/curriculum/content/OPS09';

/*
 * OPS11 gave the pipeline explorer an optional name for what a run makes (`product`). A lesson without one keeps its screen,
 * element by element: OPS09's three explorers, recorded before that change (2026-12-16). When OPS09 or its screen is changed
 * on purpose, look at the difference, then record it again. The class names are without the hash of the build.
 */
it.each(OPS09.devops!.pipelines!.map(x => [x.id, x] as const))('%s: the same markup as before `product`', (_, x) => {
  expect(x).not.toHaveProperty('product');
  expect(renderToStaticMarkup(<PipelineRunsView explorer={x}/>).replace(/\b_([A-Za-z]+)_[a-z0-9]+\b/g, '$1').replaceAll('><', '>\n<')).toMatchSnapshot();
});
