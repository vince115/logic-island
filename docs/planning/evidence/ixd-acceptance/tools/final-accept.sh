#!/bin/bash
# Evidence tool (not part of the product or CI): the complete IXD (互動設計島) Production acceptance for one deployed commit.
# Usage: final-accept.sh <sha> <outdir>. Run only after the commit's Vercel status is success (a deployment switching
# mid-run gives version-skew failures). Adapted from docs/planning/evidence/ui-acceptance/tools/final-accept.sh.
set -u
SHA=$1; OUT=$2
P=$(cd "$(dirname "$0")" && pwd)
W=${LOGIC_ISLAND_REPO:?set LOGIC_ISLAND_REPO to a checkout of the repository}
mkdir -p "$OUT/logs"
cd "$P"
rm -rf src e2e tests tsconfig.json && git -C "$W" archive "$SHA" src e2e tests tsconfig.json | tar -x -C "$P"  # tsconfig.json: the specs import through the @/* alias
echo "sha=$SHA $(date -u +%FT%TZ)" > "$OUT/logs/run.txt"
IXD="affordances-signifiers-and-feedback mental-models-and-consistency prototyping-fidelity error-prevention-and-messages form-design loading-empty-and-progress-states navigation-patterns accessibility-principles keyboard-and-screen-reader-use target-size-and-gestures motion-and-reduced-motion prototype-testing-and-iteration ux-writing-and-microcopy interaction-design-capstone"
step() { echo "== $1 $(date -u +%T)" >> "$OUT/logs/run.txt"; }
step render-matrix;  node accept-scan.mjs "$OUT/render" $IXD > "$OUT/logs/render-matrix.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/render-matrix.txt"
step e2e-ixd;        node node_modules/@playwright/test/cli.js test -c playwright.prod.config.ts e2e/webcode-lessons.spec.ts -g "IXD|互動設計島|減少動態" --reporter=line > "$OUT/logs/e2e-webcode-ixd.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/e2e-webcode-ixd.txt"
step e2e-case-curriculum-nav; node node_modules/@playwright/test/cli.js test -c playwright.prod.config.ts e2e/case-analysis.spec.ts e2e/curriculum.spec.ts e2e/case-board-hydration.spec.ts e2e/navigation.spec.ts e2e/island-interactions.spec.ts --reporter=line > "$OUT/logs/e2e-case-curriculum-nav.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/e2e-case-curriculum-nav.txt"
step complete-desktop; node accept-complete.mjs desktop $IXD > "$OUT/logs/complete-desktop.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/complete-desktop.txt"
step complete-mobile;  node accept-complete.mjs mobile $IXD > "$OUT/logs/complete-mobile.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/complete-mobile.txt"
step shots;          node accept-shots.mjs "$OUT/shots" shots-final.json > "$OUT/logs/shots.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/shots.txt"
step pages;          node accept-pages.mjs "$OUT/shots" > "$OUT/logs/pages.txt" 2>&1; echo "exit=$?" >> "$OUT/logs/pages.txt"
step done
