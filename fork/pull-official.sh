#!/usr/bin/env bash
# Copy the newest upstream GenOffice release, unchanged, to a branch of its own
# on our repository: official/<version>. Merges nothing and never touches main.
# Run daily by .github/workflows/official.yml. To merge a release, use
# fork/sync-upstream.sh instead.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

UPSTREAM_URL="${UPSTREAM_URL:-https://github.com/genspark-ai/genoffice.git}"

git fetch -q origin main
git fetch -q --no-tags "$UPSTREAM_URL" \
  '+refs/heads/main:refs/official/main' '+refs/tags/v*:refs/official/tags/v*'

name="$(git for-each-ref --merged refs/official/main --sort=-v:refname --count=1 \
  --format='%(refname:lstrip=3)' 'refs/official/tags/v[0-9]*')"
[ -n "$name" ] || { echo "error: no upstream release tag found" >&2; exit 1; }
commit="$(git rev-parse "refs/official/tags/$name^{commit}")"
branch="official/$name"

if git merge-base --is-ancestor "$commit" origin/main; then
  echo "main already contains $name. Nothing to do."
elif [ -n "$(git ls-remote --heads origin "refs/heads/$branch")" ]; then
  echo "$branch already exists. Nothing to do."
else
  git push -q origin "$commit:refs/heads/$branch"
  echo "Created $branch."
  # lets the workflow announce the new branch
  if [ -n "${GITHUB_OUTPUT:-}" ]; then echo "version=$name" >>"$GITHUB_OUTPUT"; fi
fi
