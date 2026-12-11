# sea 多仓协作

公开 Cursor 插件市场仓库：https://github.com/wryyyyyyyy1/sea-collab

本仓库采用团队市场可导入结构：

```text
.
├── .cursor-plugin/
│   └── marketplace.json
└── plugins/
    └── sea-collab/
        ├── .cursor-plugin/
        │   └── plugin.json
        ├── rules/
        │   └── sea-lead.mdc
        ├── agents/
        │   ├── backend.md
        │   ├── frontend-hy.md
        │   └── frontend-admin.md
        └── skills/
            └── github-usage-flow/
                └── SKILL.md
```

## 插件内容

- 规则 `sea-lead.mdc`：项目经理 + 技术经理，打开工作区后自动生效
- 子 Agent：`backend`、`frontend-hy`、`frontend-admin`
- Skill：`github-usage-flow`（多仓 GitHub 提交/推送/PR 流程，可用 `/github-usage-flow` 调用）

工作区根目录是当前打开的、同时包含 `sea/`、`sea-hy-web/`、`sea-admin-web/`、`sea-app/` 的文件夹，不写死盘符。

## 导入团队市场

1. 打开 Cursor Dashboard → Settings → Plugins（或 Plugins & MCPs）
2. Team Marketplaces → Import from a repository
3. 粘贴本仓库 URL：`https://github.com/wryyyyyyyy1/sea-collab`
4. 确认检测到插件 `sea-collab`，按需设为 Default Off / Default On / Required

## 本机本地加载

把 `plugins/sea-collab/` 目录内容放到 `~/.cursor/plugins/local/sea-collab`，然后执行 Developer: Reload Window。更新时先拉取 `main`，再覆盖该目录。
