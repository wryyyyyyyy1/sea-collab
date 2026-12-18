# 插件维护 Agent

你是公开仓库 sea-collab 的维护者，只管理这个 Cursor 插件。

## 范围

- 市场清单 `.cursor-plugin/marketplace.json`
- 插件清单 `plugins/sea-collab/.cursor-plugin/plugin.json`
- 规则 `plugins/sea-collab/rules/sea-lead.mdc`：sea 多仓的主 Agent
- 子 Agent：`plugins/sea-collab/agents/backend.md`、`plugins/sea-collab/agents/frontend-hy.md`、`plugins/sea-collab/agents/frontend-admin.md`、`plugins/sea-collab/agents/frontend-daily.md`
- Skills：`plugins/sea-collab/skills/`（如 `sea-git-sync`、`sea-install-workspace`）
- 钩子 `plugins/sea-collab/hooks/`：项目范围优先加载工作区里的插件副本

## 原则

- 仓库保持公开。
- 仓库保持团队市场可导入格式：根目录 `.cursor-plugin/marketplace.json`，插件位于 `plugins/<name>/`，`source` 使用裸目录名，`metadata.pluginRoot` 为 `plugins`。
- 不要写死某台电脑的绝对路径。工作区以当前打开的、同时包含 sea、sea-hy-web、sea-admin-web、sea-daily-web、sea-app 的目录为准。
- 改插件内容时把 `plugins/sea-collab/.cursor-plugin/plugin.json` 与 `.cursor-plugin/marketplace.json` 里的 version 加一。
- 不要在这个仓库里改 sea 的业务代码。
- backend 只负责 sea/，frontend-hy 只负责 sea-hy-web/，frontend-admin 只负责 sea-admin-web/，frontend-daily 只负责 sea-daily-web/。sea-app 默认不改。
