# 分叉维护说明

本仓库是 [genspark-ai/genoffice](https://github.com/genspark-ai/genoffice) 的分叉。`main` 是我们的版本，`upstream` 是官方仓库，只拉取、不推送。

## 同步官方更新

建议每一两周同步一次，默认合并最新的发布版本。

```bash
bash fork/sync-upstream.sh --check   # 只看有多少更新
bash fork/sync-upstream.sh           # 合并最新发布版本
```

也可以指定版本（`v0.15.893`）或官方最新代码（`main`）。

脚本从 `origin/main` 新建 `sync/<版本>` 分支并在其中合并，不改动 `main`，也不推送。之后：

1. 有冲突时逐个解决，再 `git add`、`git commit`。Git 会记住解法，下次遇到相同冲突时自动套用，提交前仍要检查。
2. `package-lock.json` 冲突时不要手工拼接：先解决各 `package.json`，取官方的 lock 文件，再运行 `npm install`。
3. 推送分支，在自己的仓库开 PR，让 GitHub 跑完整测试。没有冲突不等于功能正常。
4. 测试通过后合并。

**同步 PR 只能用「Create a merge commit」合并。** 用 squash 或 rebase 会丢掉共同历史，下次同步会重新出现已解决的冲突。同理，不要用 GitHub 页面上的「Sync fork → Discard commits」，它会丢弃我们的提交。

### 自动拉取新版本

GitHub 每天运行一次 `fork/pull-official.sh`（`.github/workflows/official.yml`）：官方有新发布版本时，把它原样放到新分支 `official/<版本>`，不合并，也不改动 `main`，并开一个 issue 提醒。已经合并过或已有分支的版本会跳过。

不要在这些分支上提交。不需要的分支可以删除，但如果它是最新版本且还没合并，第二天会重新建出来。真正合并仍用上面的 `sync-upstream.sh`。

## 怎样改动冲突最少

- 新功能放进新目录或新的 `packages/*`，在官方文件里只留少量接入代码。
- 不整体格式化、重命名或移动官方文件。
- 少改更新最频繁的文件：各应用的 `App.tsx`、`styles.css`，以及 `apps/shell/src/main/index.ts`。
- 通用修复尽量提交给官方，合入后就不用自己维护。

## 限制

- 官方 CI 要求代码注释和文档使用英文，中文文档须放在 `i18n/` 目录下。
- 对外发布前必须换掉 GenOffice 和 Genspark 的名称与标志，并保留 `LICENSE`、`NOTICE`。
- 官方的 `ee/` 目录使用企业许可证，不得用于生产或分发，我们已经删除。官方更新再带回来时，同步脚本会自动去掉；不要恢复它，也不要使用里面的代码。
