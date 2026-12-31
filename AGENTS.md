# Fork rules

This repository is a fork of `genspark-ai/genoffice`. `main` is our version;
`upstream` is the official repository and is fetch-only. The full guide, in
Chinese, is `fork/i18n/README.zh.md`.

## Syncing official updates

When asked to sync upstream:

1. Run `bash fork/sync-upstream.sh --check` to see what is new, then
   `bash fork/sync-upstream.sh` to merge the newest release. It works on a
   separate `sync/<version>` branch.
2. On a conflict, keep our changes and the official update where both fit. If
   they cannot coexist, list the choices and ask the user.
3. Run `npm ci`, `npm run typecheck` and `npm test` before the branch goes
   into `main`. Report any failure.
4. Merge into `main` with the official history intact. Never squash or rebase
   a sync branch, and never discard our commits to match upstream.

## Keeping future syncs easy

- Put new features in new directories or new `packages/*`; keep edits to
  official files small.
- Do not reformat, rename or move official files.

## Removed: the hosted Genspark AI

Only providers the user configures may be used. The switch is
`packages/ai-provider/src/builtin-ai.ts` and stays off. After a sync, search the
new official code for `genspark` and `gsk`, and guard every new sign-in, credit
or hosted-AI entry point with `builtInAiEnabled()`.

## Limits

- Code comments and docs must be in English (CI checks this). Chinese docs go
  under an `i18n/` directory.
- Before any public release, replace the GenOffice and Genspark names and
  logos, and keep `LICENSE` and `NOTICE`.
- Do not use code under `ee/` in production or distribute it.
