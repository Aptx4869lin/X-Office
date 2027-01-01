#!/usr/bin/env bash
# Merge an upstream GenOffice release into a review branch of this fork.
#
#   bash fork/sync-upstream.sh           merge the newest upstream release tag
#   bash fork/sync-upstream.sh main      merge the tip of upstream main
#   bash fork/sync-upstream.sh v0.15.893 merge a given release
#   bash fork/sync-upstream.sh --check   only report what is new
#
# Never changes main and never pushes. See fork/i18n/README.zh.md.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

UPSTREAM_URL="${UPSTREAM_URL:-https://github.com/genspark-ai/genoffice.git}"
target="${1:-latest}"

die() { echo "error: $*" >&2; exit 1; }

# Per-clone setup, safe to repeat: upstream is fetch-only, and conflict
# resolutions are remembered and offered again on the next sync.
git remote get-url upstream >/dev/null 2>&1 || git remote add upstream "$UPSTREAM_URL"
git remote set-url --push upstream DISABLED
git config remote.upstream.tagOpt --no-tags
git config rerere.enabled true

echo "Fetching origin and upstream..."
git fetch -q origin
git fetch -q upstream main 'refs/tags/v*:refs/tags/v*'

case "$target" in
  latest | --check)
    name="$(git tag --list 'v[0-9]*' --merged upstream/main --sort=-v:refname | head -n 1)"
    [ -n "$name" ] || die "no upstream release tag found"
    ref="refs/tags/$name"
    ;;
  main)
    ref="upstream/main"
    name="main-$(git rev-parse --short "$ref")"
    ;;
  *)
    name="$target"
    ref="refs/tags/$name"
    git rev-parse -q --verify "$ref^{commit}" >/dev/null || die "unknown release: $name"
    ;;
esac

if [ "$target" = "--check" ]; then
  echo "Newest release: $name"
  echo "  not yet in origin/main: $(git rev-list --count "origin/main..$ref") commits"
  echo "Upstream main:"
  echo "  not yet in origin/main: $(git rev-list --count origin/main..upstream/main) commits"
  exit 0
fi

if git merge-base --is-ancestor "$ref" origin/main; then
  echo "origin/main already contains $name. Nothing to do."
  exit 0
fi

[ -z "$(git status --porcelain)" ] || die "commit or stash your changes first"
branch="sync/$name"
if git show-ref -q --verify "refs/heads/$branch"; then
  die "branch $branch already exists; finish or delete it first"
fi

git switch -q --no-track -c "$branch" origin/main
echo "Merging $name into $branch..."
# ee/ is under the official enterprise license; this fork does not carry it.
if ! git merge --no-ff --no-stat -m "Merge upstream GenOffice $name" "$ref"; then
  git rev-parse -q --verify MERGE_HEAD >/dev/null || die "the merge could not start"
  git rm -rfq --ignore-unmatch ee
  conflicts="$(git diff --name-only --diff-filter=U)"
  if [ -z "$conflicts" ]; then
    git commit -q --no-edit
  else
    echo
    echo "Conflicts to resolve:"
    echo "$conflicts" | sed 's/^/  /'
    echo "Edit them, then run: git add <files> && git commit"
    echo "Also set \"genoffice\" in fork/brand/version.json to the new release."
    echo "To give up:          git merge --abort && git switch main && git branch -D $branch"
    exit 2
  fi
elif [ -n "$(git ls-files ee)" ]; then
  git rm -rfq ee
  git commit -q --amend --no-edit
fi

case "$name" in
  v*)
    # Settings › About names the release we are based on
    sed -i.bak "s/\"genoffice\": \"[^\"]*\"/\"genoffice\": \"${name#v}\"/" fork/brand/version.json
    rm -f fork/brand/version.json.bak
    git diff --quiet || git commit -q -m "Record GenOffice $name as our base" fork/brand/version.json
    ;;
esac

echo
echo "Merged on $branch. Next:"
echo "  npm ci && npm run typecheck && npm test"
echo "  git push -u origin $branch"
echo "  gh pr create --repo <your fork> --base main --head $branch"
echo "Merge the pull request with a merge commit, never squash or rebase."
