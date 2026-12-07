#!/bin/bash
# Evidence tool (not part of the product or CI): the complete UI Production acceptance for one deployed commit. Usage: final-accept.sh <sha> <outdir>
# Run only after the commit's Vercel status is success (a deployment switching mid-run gives version-skew failures).
set -u
SHA=$1; OUT=$2
P=$(cd "$(dirname "$0")" && pwd)
W=${LOGIC_ISLAND_REPO:?set LOGIC_ISLAND_REPO to a checkout of the repository}
mkdir -p "$OUT/logs"
cd "$P"
rm -rf src e2e tests && git -C "$W" archive "$SHA" src e2e tests | tar -x -C "$P" && cp "${ZZ_SPECS:-$P}"/zz-*.spec.ts e2e/
echo "sha=$SHA $(date -u +%FT%TZ)" > "$OUT/logs/run.txt"
UI="what-is-ui-design visual-hierarchy gestalt-and-grouping spacing-and-rhythm layout-grids-and-alignment typography-basics cjk-and-multilingual-typography color-fundamentals color-systems-and-semantic-colors contrast-and-readability icons-and-imagery component-states dark-mode-and-theming data-dense-interfaces ui-design-capstone"
step() { echo "== $1 $(date -u +%T)" >> "$OUT/logs/run.txt"; }
step render-matrix;  node accept-scan.mjs "$OUT/render" $UI > "$OUT/logs/render-matrix.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/render-matrix.txt"
step ui15-stages;    node node_modules/@playwright/test/cli.js test -c playwright.prod.config.ts e2e/zz-ui15-accept.spec.ts --reporter=line > "$OUT/logs/ui15-stages.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/ui15-stages.txt"
step quiz-verdict;   node node_modules/@playwright/test/cli.js test -c playwright.prod.config.ts e2e/zz-quiz-verdict.spec.ts --reporter=line > "$OUT/logs/quiz-verdict.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/quiz-verdict.txt"
step e2e-ui;         node node_modules/@playwright/test/cli.js test -c playwright.prod.config.ts e2e/webcode-lessons.spec.ts -g "UI" > "$OUT/logs/e2e-webcode-ui.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/e2e-webcode-ui.txt"
step e2e-case-curriculum-nav; node node_modules/@playwright/test/cli.js test -c playwright.prod.config.ts e2e/case-analysis.spec.ts e2e/curriculum.spec.ts e2e/case-board-hydration.spec.ts e2e/navigation.spec.ts > "$OUT/logs/e2e-case-curriculum-nav.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/e2e-case-curriculum-nav.txt"
step complete-desktop; node accept-complete.mjs desktop $UI > "$OUT/logs/complete-desktop.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/complete-desktop.txt"
step complete-mobile;  node accept-complete.mjs mobile $UI > "$OUT/logs/complete-mobile.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/complete-mobile.txt"
step shots;          node accept-shots.mjs "$OUT/shots" shots-final.json > "$OUT/logs/shots.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/shots.txt"
step pages;          node accept-pages.mjs "$OUT/shots" > "$OUT/logs/pages.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/pages.txt"
step done
