#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const PLUGIN_NAME = "sea-collab";
const HOOK_COMMAND = "node .cursor/plugins/sea-collab/hooks/resolve-plugin-path.js";
const HOOK_MARKER = ".cursor/plugins/sea-collab/hooks/resolve-plugin-path.js";

function isInside(parent, child) {
  if (!parent || !child) return false;
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function mustBePlugin(dir) {
  const resolved = path.resolve(dir);
  const manifestPath = path.join(resolved, ".cursor-plugin", "plugin.json");
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch {
    throw new Error(`不是 sea-collab 插件目录：${resolved}`);
  }
  if (!manifest || manifest.name !== PLUGIN_NAME) {
    throw new Error(`插件名不是 ${PLUGIN_NAME}：${resolved}`);
  }
  return resolved;
}

function findSource(explicit) {
  if (explicit) return mustBePlugin(explicit);
  if (process.env.CURSOR_PLUGIN_ROOT) {
    try {
      return mustBePlugin(process.env.CURSOR_PLUGIN_ROOT);
    } catch {
      // 当前进程的插件根不是 sea-collab 时，改从本脚本所在目录找。
    }
  }
  return mustBePlugin(path.resolve(__dirname, "..", "..", ".."));
}

function mergeWorkspaceHook(hooksPath) {
  let doc = { version: 1, hooks: {} };
  if (fs.existsSync(hooksPath)) {
    let raw;
    try {
      raw = fs.readFileSync(hooksPath, "utf8");
      doc = JSON.parse(raw);
    } catch (err) {
      throw new Error(`无法解析已有的 .cursor/hooks.json：${err.message}`);
    }
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
    throw new Error(".cursor/hooks.json 不是 JSON 对象");
  }
  if (doc.version == null) doc.version = 1;
  if (!doc.hooks || typeof doc.hooks !== "object" || Array.isArray(doc.hooks)) {
    doc.hooks = {};
  }
  const list = Array.isArray(doc.hooks.workspaceOpen) ? doc.hooks.workspaceOpen.slice() : [];
  if (!list.some((item) => item && typeof item.command === "string" && item.command.includes(HOOK_MARKER))) {
    list.push({ command: HOOK_COMMAND, timeout: 15 });
  }
  doc.hooks.workspaceOpen = list;
  fs.mkdirSync(path.dirname(hooksPath), { recursive: true });
  fs.writeFileSync(hooksPath, JSON.stringify(doc, null, 2) + "\n");
}

function mirrorSkills(source, workspace) {
  const skillsRoot = path.join(source, "skills");
  if (!fs.existsSync(skillsRoot)) return [];
  const copied = [];
  for (const name of fs.readdirSync(skillsRoot)) {
    const from = path.join(skillsRoot, name);
    if (!fs.statSync(from).isDirectory()) continue;
    if (!fs.existsSync(path.join(from, "SKILL.md"))) continue;
    const to = path.join(workspace, ".cursor", "skills", name);
    fs.rmSync(to, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.cpSync(from, to, { recursive: true });
    copied.push(name);
  }
  return copied.sort();
}

function installPlugin({ source, workspace }) {
  const pluginSource = findSource(source);
  if (!workspace || !String(workspace).trim()) {
    throw new Error("缺少工作区路径");
  }
  const workspaceRoot = path.resolve(workspace);
  if (!fs.existsSync(workspaceRoot) || !fs.statSync(workspaceRoot).isDirectory()) {
    throw new Error(`工作区不存在或不是目录：${workspaceRoot}`);
  }

  const dest = path.join(workspaceRoot, ".cursor", "plugins", PLUGIN_NAME);
  if (path.resolve(pluginSource) === path.resolve(dest) || isInside(pluginSource, dest) || isInside(dest, pluginSource)) {
    throw new Error("安装目标不能落在插件源目录里面，也不能把插件装到它自己身上");
  }

  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(pluginSource, dest, {
    recursive: true,
    filter: (src) => !src.endsWith(".test.js"),
  });
  fs.writeFileSync(path.join(dest, ".install-scope"), "project\n");

  const hooksPath = path.join(workspaceRoot, ".cursor", "hooks.json");
  mergeWorkspaceHook(hooksPath);
  const skills = mirrorSkills(pluginSource, workspaceRoot);

  return { source: pluginSource, dest, hooksPath, skills };
}

function printUsage() {
  process.stderr.write(
    "用法：node skills/sea-install-workspace/scripts/install.js <工作区路径> [插件源目录]\n"
  );
}

function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  if (args.length === 0 || args.includes("-h") || args.includes("--help")) {
    printUsage();
    process.exit(args.length === 0 ? 1 : 0);
  }
  try {
    const result = installPlugin({ workspace: args[0], source: args[1] });
    process.stdout.write(
      [
        `已安装到 ${result.dest}`,
        `范围标记：project`,
        `已写入项目钩子 ${result.hooksPath}`,
        `已同步技能到 .cursor/skills：${result.skills.join("、") || "（无）"}`,
        "下一步：在 Cursor 执行 Developer: Reload Window",
      ].join("\n") + "\n"
    );
  } catch (err) {
    process.stderr.write(`${err.message}\n`);
    process.exit(1);
  }
}

module.exports = { installPlugin, findSource, HOOK_COMMAND };

if (require.main === module) {
  main();
}
