---
name: sea-git-sync
description: >-
  Syncs the sea multi-repo workspace with GitHub via exact triggers pull,
  commit, and push across sea, sea-hy-web, sea-admin-web, and sea-daily-web.
  Use when the user message is or contains the standalone trigger words pull,
  commit, or push, or when they ask to follow the four-repo git sync convention.
---

# sea 四仓 Git 同步

本机 Agent 专用约定。不替代 Cursor 云端自动化（审查 / PR / 部署）。

## 范围

- 工作区根：同时包含 `sea/`、`sea-hy-web/`、`sea-admin-web/`、`sea-daily-web/` 的目录（当前多为 `D:\wht\project\project`）
- 四仓均执行：`sea`、`sea-hy-web`、`sea-admin-web`、`sea-daily-web`
- 远端一律操作 `github`（Gitee `origin` 不动）
- 默认不碰 `sea-app`
- 某一仓目录不存在时，该仓记为跳过并说明，其余仓照常执行
- 禁止 force push；不改 git config；不自动做未请求的业务改码

## 触发词（仅这三个）

| 词 | 作用 |
|----|------|
| `pull` | 从 `github` 拉取并用 **merge**（产生合并提交） |
| `commit` | 提交本地改动，**自动生成**中文说明；不推送 |
| `push` | 推送到 `github` 当前分支 |

旧词（上传 / github / 同步 / git / 远端）无效。用户消息以这些词作为同步指令时，立即按对应流程执行四仓操作并回报清单。

## `pull`（每仓）

1. `git fetch github`
2. `git merge github/<当前分支>`（不用 rebase）
3. 无冲突：记成功（快进 / 已创建 merge commit / 已是最新）
4. 有冲突：读冲突文件，分析后直接改文件解决 → `git add` → 完成合并提交
5. 无法安全判断：保留冲突标记，该仓失败并列出卡住的文件，不瞎选

有冲突的仓必须附冲突清单：仓库、文件路径、策略（保留本地 / 远端 / 手工合并要点）、结果（已解决并完成 merge / 未解决）。

## `commit`（每仓）

1. `git status`；无改动则跳过
2. 不提交疑似密钥（`.env`、credentials、私钥等）；若仅有此类文件则该仓失败并说明
3. `git add -A`（密钥已排除；`**/target/` 等应已被 `.gitignore` 忽略）
4. 根据 diff 自动生成 1–2 句中文说明（偏 why）
5. `git commit`；回报短 hash + message
6. 不推送

## `push`（每仓）

1. 确认 `github` remote 存在
2. `git push github <当前分支>`
3. HTTPS 失败则改 SSH URL 重试（如 `git@github.com:owner/repo.git`）
4. 不 pull、不解决冲突；被拒则报错
5. 有未提交改动时注明「未纳入推送」

## 统一回报

先给一行总览：`成功 N / 失败 M / 跳过 K`

再按仓列明细：分支、远端简写、hash/message 或错误摘要 + 下一步一句话。

## 安装

随 `sea-collab` 插件分发：位于 `plugins/sea-collab/skills/sea-git-sync/`。市场导入或本地加载插件后即可用；也可用 `/sea-git-sync` 调用。
