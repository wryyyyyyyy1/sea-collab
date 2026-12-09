# sea 多仓协作

公开 Cursor 插件，仓库地址：https://github.com/wryyyyyyyy1/sea-collab

- 规则 `rules/sea-lead.mdc`：项目经理 + 技术经理，打开工作区后自动生效
- 子 Agent：`backend`、`frontend-hy`、`frontend-admin`

工作区根目录是当前打开的、同时包含 `sea/`、`sea-hy-web/`、`sea-admin-web/`、`sea-app/` 的文件夹，不写死盘符。

本机要让 Cursor 加载它，把仓库内容放到个人插件目录 `~/.cursor/plugins/local/sea-collab`，然后执行 Developer: Reload Window。更新时先拉取 `main`，再覆盖该目录。
