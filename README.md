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
        │   ├── frontend-admin.md
        │   └── frontend-daily.md
        ├── hooks/
        │   ├── hooks.json
        │   └── resolve-plugin-path.js
        └── skills/
            ├── sea-git-sync/
            │   └── SKILL.md
            └── sea-install-workspace/
                ├── SKILL.md
                └── scripts/install.js
```

## 插件内容

- 规则 `sea-lead.mdc`：项目经理 + 技术经理，打开工作区后自动生效
- 子 Agent：`backend`、`frontend-hy`、`frontend-admin`、`frontend-daily`（日常前端 `sea-daily-web`）
- Skill：`sea-git-sync`（四仓触发词 `pull` / `commit` / `push`，可用 `/sea-git-sync` 调用）
- Skill：`sea-install-workspace`（把本插件安装到指定工作区）
- 钩子：项目范围优先加载工作区里的副本；工作区没有安装时按默认来

工作区根目录是当前打开的、同时包含 `sea/`、`sea-hy-web/`、`sea-admin-web/`、`sea-daily-web/`、`sea-app/` 的文件夹，不写死盘符。

## 导入团队市场

1. 打开 Cursor Dashboard → Settings → Plugins（或 Plugins & MCPs）
2. Team Marketplaces → Import from a repository
3. 粘贴本仓库 URL：`https://github.com/wryyyyyyyy1/sea-collab`
4. 确认检测到插件 `sea-collab`，按需设为 Default Off / Default On / Required

## 本机本地加载

把 `plugins/sea-collab/` 目录内容放到 `~/.cursor/plugins/local/sea-collab`，然后执行 Developer: Reload Window。这是用户范围，所有工作区都会加载。更新时先拉取 `main`，再覆盖该目录。

## 安装到指定工作区

项目范围从 GitHub 解析 `main` 失败（例如连不上 `github.com:443`）时，把插件装进该工作区，由 `workspaceOpen` 钩子指向本地副本：

```bash
node plugins/sea-collab/skills/sea-install-workspace/scripts/install.js "<工作区绝对路径>"
```

副本在 `<工作区>/.cursor/plugins/sea-collab`。工作区没有这份安装时，钩子不改路径，仍按市场或用户级插件加载。装完后执行 Developer: Reload Window。
