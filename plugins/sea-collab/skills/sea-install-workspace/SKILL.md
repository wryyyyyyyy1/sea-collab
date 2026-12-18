---
name: sea-install-workspace
description: >-
  Installs the sea-collab plugin into a chosen workspace and wires a
  workspaceOpen hook so a project-scoped install loads that local copy.
  Use when the user asks to install this plugin under a workspace, when the
  plugin scope is 项目 and resolving git ref main fails, or when loading
  sea-collab times out connecting to github.com:443.
---

# 把 sea-collab 安装到指定工作区

把当前这份插件复制到目标工作区的 `.cursor/plugins/sea-collab`，并写上项目级 `workspaceOpen` 钩子。打开该工作区时：

- 插件范围是**项目**（不是用户本地目录 `~/.cursor/plugins/local`，且安装清单里不是「只有 user」）：工作区里有带 `project` 标记的副本时，钩子返回该副本的绝对路径，Cursor 加载它，不必再等 GitHub。
- 工作区下面没有这份安装，或标记不是 `project`：钩子输出 `{}`，按 Cursor 默认来（市场源或用户级插件）。

不要写死盘符。工作区是用户指定的目录；没指定时，用当前打开的、同时包含 `sea/`、`sea-hy-web/`、`sea-admin-web/`、`sea-daily-web/` 的那个文件夹。

## 执行

在插件根目录执行（脚本自己会定位源目录；也可把插件源目录作为第二个参数）：

```bash
node skills/sea-install-workspace/scripts/install.js "<工作区绝对路径>"
```

插件根是含 `.cursor-plugin/plugin.json` 且 `name` 为 `sea-collab` 的目录。已安装的插件上，这个脚本在 `skills/sea-install-workspace/scripts/install.js`。

脚本会：

1. 把插件整份复制到 `<工作区>/.cursor/plugins/sea-collab`（覆盖该目录，不动工作区里其他文件）。
2. 写入 `.install-scope`，内容为 `project`。
3. 合并 `<工作区>/.cursor/hooks.json` 的 `workspaceOpen`，命令为 `node .cursor/plugins/sea-collab/hooks/resolve-plugin-path.js`。已有钩子保留，不重复添加。
4. 把 `skills/` 同步到 `<工作区>/.cursor/skills/`。Cursor 对「打开目录内部」的 `pluginPaths` 可能不自动收录技能，规则仍由插件加载；技能放到 `.cursor/skills` 后，`/sea-git-sync` 和 `/sea-install-workspace` 才能在该工作区里调用。

装完后告诉用户执行 **Developer: Reload Window**。

## 钩子行为

钩子脚本：`hooks/resolve-plugin-path.js`。插件清单 `hooks/hooks.json` 和项目 `.cursor/hooks.json` 都会在 `workspaceOpen` 时跑它。

- `CURSOR_PLUGIN_ROOT` 在 `~/.cursor/plugins/local` 下：用户范围，输出 `{}`。
- 用户目录里的插件清单只有 `sea-collab` 的 `source: user`、没有 `project` / `workspace`，并且钩子来自已加载的插件：输出 `{}`。
- 否则在每个 `workspace_roots` 下查找 `.cursor/plugins/sea-collab`。清单名是 `sea-collab` 且 `.install-scope` 为 `project` 时，把该绝对路径放进 `pluginPaths`。
- 找不到、或当前钩子已经跑在这份副本上：输出 `{}`。

市场里的「项目」安装仍可能自己去连 `github.com:443`。连不上时，这条钩子仍会加载工作区副本，规则和子 Agent 不依赖那次 git。横幅还在时，可以关掉市场里的项目安装，只留工作区这份。

## 不要做

- 不要用符号链接代替复制。Cursor 会忽略指向 `~/.cursor/plugins/local` 以外的链接。
- 不要把副本装进插件源目录自己里面。
- 不要改用户已有的其他钩子。
- 不要把规则再复制到 `.cursor/rules/`，避免 `alwaysApply` 规则出现两份。
