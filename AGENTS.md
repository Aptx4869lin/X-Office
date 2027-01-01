# Fork rules

This repository is a fork of `genspark-ai/genoffice`. `main` is our version;
`upstream` is the official repository and is fetch-only. The full guide, in
Chinese, is `fork/i18n/README.zh.md`.

## Branches: ask before opening one

Work directly on `main`. Always ask the user before opening a new branch. The
one exception is syncing official updates, which may use a branch without asking.

## Syncing official updates

When asked to sync upstream:

1. Run `bash fork/sync-upstream.sh --check` to see what is new, then
   `bash fork/sync-upstream.sh` to merge the newest release. It works on a
   separate `sync/<version>` branch.
2. On a conflict, keep our changes and the official update where both fit. If
   they cannot coexist, list the choices and ask the user.
3. Let CI pass on a pull request before the branch goes into `main` (see
   "Testing" below). Report any failure.
4. Merge into `main` with the official history intact. Never squash or rebase
   a sync branch, and never discard our commits to match upstream.

The `Official release` workflow (`official.yml`, ours) runs
`fork/pull-official.sh` every day: a new release is copied unchanged to the
branch `official/<version>`, an issue announces it, and nothing is merged. Never
commit on those branches; merging still goes through the steps above, when the
user asks.

## Testing: on GitHub, not on this computer

The full test suite is slow and heats up the user's 8 GB Mac. The `CI`
workflow runs every check and test on GitHub when `main` is pushed. Locally, run
only the few tests that cover the change, plus the macOS-only ones it touches.
For work on a branch, open a pull request into `main` of our own fork
(`gh pr create -R Aptx4869lin/X-Office --base main`, never upstream).

Two workflows run on every pull request into `main` and every push to it. Both
are free because the repository is public; the user decided to keep it public.

- `CI` (`ci.yml`, official file, Linux): every check and the full test suite.
- `Mac app` (`mac.yml`, ours): builds, packages and signs the macOS app, then
  `fork/mac-smoke.cjs` opens it with one file in every editor. Check a local
  build the same way: `node fork/mac-smoke.cjs "<path to X Office.app>"`.

Merge a branch only when both are green, unless the user says not to wait. After a
push to `main`, look at the runs later and fix what fails. To get just a Mac
build, run `gh workflow run mac.yml -R Aptx4869lin/X-Office --ref main`. A run
keeps the pictures of every editor and the finished app for seven days:

```bash
gh run list -R Aptx4869lin/X-Office --workflow mac.yml
gh run download <run id> -R Aptx4869lin/X-Office -n X-Office-mac
```

That download is only for checking. The app installed on the user's Mac is always
one we built there ourselves, so that it matches the build installed before (the
user's decision). When the user asks to install: build the changed apps, then
`@genoffice/shell`, package it as `mac.yml` does into a folder outside the
repository, and open it with `fork/mac-smoke.cjs`. Before replacing the installed
app, make sure no document is open in it, and move the old app to the Trash.

## Keeping future syncs easy

- Put new features in new directories or new `packages/*`; keep edits to
  official files small.
- Do not reformat, rename or move official files.

## Removed: the hosted Genspark AI

Only providers the user configures may be used. The switch is
`packages/ai-provider/src/builtin-ai.ts` and stays off. After a sync, search the
new official code for `genspark` and `gsk`, and guard every new sign-in, credit
or hosted-AI entry point with `builtInAiEnabled()`.

The manual's official topics are never edited. `forkHelpBody()` in
`apps/shell/src/renderer/src/i18n/help/fork-help.ts` drops what we removed as a
topic is loaded, and `topics/fork-img` holds our own figures, retaken with
`node fork/help-shots.cjs "<path to X Office.app>"`. If
`apps/shell/tests/fork-help.test.ts` fails after a sync, a topic was
restructured: adjust the rules there.

## Several AI sources

Settings › AI Model lists every source the user added and allows several keys
for one vendor. The logic is in `packages/ai-provider/src/ai-sources.ts` and
`vendor-account.ts`, the list in `AiSourcesSection.tsx`, its texts in
`packages/i18n/src/ai-sources.ts`. It replaces the official Provider and
Endpoint rows of that pane. A vendor's first key stays in `providers`; further
ones are `customEndpoints` entries with a `vendor` id, resolved by that
vendor's own adapter.

## Files in the AI panels

Every AI panel takes files of any type through one implementation,
`packages/attachments`: the dialog, drop and paste, the reading channels, the
cards over the message box and the skill that reads. `readAnyFile` in
`packages/file-parse/src/any-file.ts` recognises a file by its content and turns
it into text, or says what it is when it holds none. The official apps each have
a copy of their own with a list of allowed extensions. If a sync brings
`files:pick`, `files:add` or `ATTACHMENT_EXTS` handlers back into an app, keep
ours. `e2e/ai-attached-file.spec.ts` covers it.

## Notion

All of it is in `packages/notion`: the sign-in and calls to Notion's hosted MCP
server, the tools the AI gets, the confirmation card, and the tab that shows
notion.com. The shell only wires it in. `policy.ts` decides what runs, what asks
first and what asks every time; the main process enforces it, so a page or the
model cannot skip it. A tool Notion adds stays hidden until it is listed there.
`undo.ts` takes an answer's changes back with Notion's own page history and trash.
For a change here run only `npm test -w @genoffice/notion` and
`e2e/notion.spec.ts`; both use `tests/fake-notion.mjs` in place of Notion.

## Deleting from Home

Home deletes only files inside a sidebar folder; any other file can just leave
the list. The `deleteFiles` handler in the shell's main process enforces it, and
`delete-scope.tsx` says so. Keep both after a sync; `e2e/home-delete-scope.spec.ts`
covers it.

## Our name: X Office

- `fork/brand/` renames the product while the app is built. Keep writing
  "GenOffice" in official files; never search and replace it there.
- Lowercase `genoffice` (package names, the command line, `~/.genoffice`) is
  internal and stays. So do the `GenOffice <font>` family names.
- A line that must keep the old name takes a `// brand:keep` comment.
- `apps/shell/tests/brand.test.ts` fails when a sync brings a new bundled font:
  add it to `FONT_WORDS` in `fork/brand/rebrand.cjs`.
- Windows and Linux installer scripts and the help screenshots still show the
  old name.

The app icon is `fork/brand/icon/x-office.png`. If an official update brings its
own icon files back, run `node fork/brand/icon/make-icons.mjs`.

Our version number is `version` in `fork/brand/version.json`: raise it for each
build we install or publish. `genoffice` there is the official release we are
based on; Settings › About shows both. `fork/sync-upstream.sh` updates it.

Removed from the official app: the GitHub star prompts, the update check and its
settings (we have no update server), and the usage statistics. `analytics.track`
in the shell does nothing. If a sync brings any of these back, remove them again.

GitHub shows `.github/README.md` as the front page, so the official `README.md`
stays untouched. Keep it and its Chinese version `fork/i18n/X-OFFICE.zh.md` in
step with our features. Our own documentation is English and Chinese only; add
no other languages. The official translations in `docs/i18n` are upstream's:
neither edit nor delete them.

## Limits

- Code comments and docs must be in English (CI checks this). Chinese docs go
  under an `i18n/` directory.
- Before any public release, replace the remaining GenOffice and Genspark names
  and the app icon, and keep `LICENSE` and `NOTICE`.
- The official `ee/` directory (enterprise license, no production use or
  distribution) is removed here. `fork/sync-upstream.sh` drops it again when an
  update brings it back; never restore it or copy code from it.
