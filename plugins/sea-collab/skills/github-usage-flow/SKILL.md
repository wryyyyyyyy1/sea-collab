---
name: github-usage-flow
description: sea 多仓的 GitHub 使用流程。当需要提交、推送、开 PR、同步远端、跨仓发布改动，或用户提到 git/GitHub/分支/PR 时使用。
---

# GitHub 使用流程

面向 sea 多仓协作：每个业务仓独立 git 仓库，按仓操作，不要串仓提交。

## 仓库与默认分支

| 目录 | GitHub 仓库 | 默认分支 |
| --- | --- | --- |
| `sea/` | `wryyyyyyyy1/sea` | `master` |
| `sea-hy-web/` | `wryyyyyyyy1/sea-hy-web` | `master` |
| `sea-admin-web/` | `wryyyyyyyy1/sea-admin-web` | `master` |
| `sea-collab/`（本插件） | `wryyyyyyyy1/sea-collab` | `main` |

`sea-app/` 默认不改、不推。工作区是同时包含上述业务目录的父文件夹；在对应子目录里执行 git 命令。

## 标准流程（每个涉及的仓库各做一遍）

1. **确认仓库**：`pwd` / `git rev-parse --show-toplevel`，确保落在目标仓，而不是工作区父目录。
2. **同步基线**：`git fetch origin <默认分支>`，再 `checkout` 默认分支并 `pull`（或基于最新默认分支建功能分支）。
3. **建分支**：有功能改动时用描述性分支名；不要直接在默认分支堆未确认的大改（用户明确要求推默认分支除外）。
4. **检查变更**：`git status`、`git diff`、相关 `git log`；只暂存本任务文件，排除密钥与无关文件。
5. **提交**：信息写清「为什么改」；用 HEREDOC 写 commit message；提交后用 `git status` 确认干净或符合预期。
6. **推送**：`git push -u origin <分支>`；网络失败可指数退避重试，不要改 force 策略来「解决」推送失败。
7. **PR**：需要评审或合入时创建 PR，基线分支用该仓默认分支；说明改了什么、如何验收。用户明确要求合入/推到默认分支时再执行。
8. **回报**：告诉用户仓库名、分支、提交摘要、PR 链接（如有）。多仓任务按仓分别回报。

## 多仓协作规则

- `backend` 只处理 `sea/` 的 git；`frontend-hy` 只处理 `sea-hy-web/`；`frontend-admin` 只处理 `sea-admin-web/`。
- 前后端并行时，各仓独立分支/PR，不要把多个仓的改动塞进一次提交。
- 契约或跨仓联调说明写进 PR 描述，方便另一侧对接。

## 安全与禁止项

- 不要 `push --force` 到 `main`/`master`。
- 不要更新 git config。
- 不要提交 `.env`、密钥、凭据、本地绝对路径配置。
- 不要跳过 hooks（禁止 `--no-verify`），除非用户明确要求且已知风险。
- 用户未要求时不要改仓库可见性、不要删远端分支、不要 merge。

## 本插件仓特例（sea-collab）

- 保持团队市场可导入结构：`.cursor-plugin/marketplace.json` + `plugins/sea-collab/`。
- 改插件内容时同步抬高 `plugins/sea-collab/.cursor-plugin/plugin.json` 与 `.cursor-plugin/marketplace.json` 的 `version`。
- 推送后如团队市场已导入本仓，提醒用户在 Dashboard 对市场执行 Refresh（若未开自动刷新）。

## 何时调用

- 用户说提交、推送、上传 GitHub、开 PR、同步代码、发布插件更新。
- 子 Agent 完成实现后需要把改动落到远端。
- 主 Agent 验收通过后安排各仓发布。
