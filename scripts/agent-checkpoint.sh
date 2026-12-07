#!/bin/bash
# agent-checkpoint.sh <copy> <since-file> <branch> <message-file>
# Development helper (docs/handoff/WORKSTREAM_CHECKPOINTS.md): snapshot the files an agent changed in a scratch copy
# (files newer than <since-file> under src, tests, docs, e2e, scripts; never tests/zz-*) onto a pushed wip/ branch,
# without touching any worktree. It builds the commit in a temporary index on top of the branch's previous checkpoint
# (or origin/main), so every update is a fast-forward: never a force push. Run it from any checkout of this repository.
set -euo pipefail
C=$1; SINCE=$2; B=$3; MSG=$4
case "$B" in wip/*) ;; *) echo "the branch must start with wip/" >&2; exit 2;; esac
git fetch -q origin
PARENT=$(git rev-parse -q --verify "refs/remotes/origin/$B" || git rev-parse origin/main)
export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -t ckpt-index)
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
git read-tree "$PARENT"
FILES=$(cd "$C" && find src tests docs e2e scripts -type f -newer "$SINCE" ! -path 'tests/zz-*' ! -name '*.tsbuildinfo' 2>/dev/null | sort)
[ -z "$FILES" ] && { echo "no changed files"; exit 0; }
while IFS= read -r f; do
  h=$(git hash-object -w "$C/$f")
  m=$(test -x "$C/$f" && echo 100755 || echo 100644)
  git update-index --add --cacheinfo "$m,$h,$f"
done <<< "$FILES"
T=$(git write-tree)
[ "$T" = "$(git rev-parse "$PARENT^{tree}")" ] && { echo "unchanged since ${PARENT:0:7}"; exit 0; }
COMMIT=$(git commit-tree "$T" -p "$PARENT" -F "$MSG")
git push -q origin "$COMMIT:refs/heads/$B"
echo "$B -> ${COMMIT:0:7} ($(echo "$FILES" | wc -l | tr -d ' ') files, parent ${PARENT:0:7})"
