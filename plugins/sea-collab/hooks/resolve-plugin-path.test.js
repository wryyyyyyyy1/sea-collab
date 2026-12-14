"use strict";

const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const test = require("node:test");
const { spawnSync } = require("node:child_process");

const { collectPluginPaths } = require("./resolve-plugin-path");
const { installPlugin } = require("../skills/sea-install-workspace/scripts/install");

const PLUGIN_ROOT = path.resolve(__dirname, "..");

function makeWorkspace() {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-ws-"));
  const pluginDir = path.join(workspace, ".cursor", "plugins", "sea-collab");
  fs.mkdirSync(path.join(pluginDir, ".cursor-plugin"), { recursive: true });
  fs.writeFileSync(
    path.join(pluginDir, ".cursor-plugin", "plugin.json"),
    JSON.stringify({ name: "sea-collab" })
  );
  return { workspace, pluginDir };
}

function writeManifest(home, plugins) {
  const file = path.join(home, ".cursor", "plugins", "cache", ".cloud-plugin-manifest.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ plugins }));
}

test("没有工作区安装时输出空路径", () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-empty-"));
  const paths = collectPluginPaths({
    pluginRoot: "",
    workspaceRoots: [workspace],
    home: fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-")),
  });
  assert.deepEqual(paths, []);
});

test("有副本但没有 project 标记时按默认", () => {
  const { workspace } = makeWorkspace();
  const paths = collectPluginPaths({
    pluginRoot: "",
    workspaceRoots: [workspace],
    home: fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-")),
  });
  assert.deepEqual(paths, []);
});

test("项目范围且工作区已安装时指向该副本", () => {
  const { workspace, pluginDir } = makeWorkspace();
  fs.writeFileSync(path.join(pluginDir, ".install-scope"), "project\n");
  const paths = collectPluginPaths({
    pluginRoot: "",
    workspaceRoots: [workspace],
    home: fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-")),
  });
  assert.deepEqual(paths, [pluginDir]);
});

test("用户本地插件不改指向", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-"));
  const { workspace, pluginDir } = makeWorkspace();
  fs.writeFileSync(path.join(pluginDir, ".install-scope"), "project\n");
  const localPlugin = path.join(home, ".cursor", "plugins", "local", "sea-collab");
  const paths = collectPluginPaths({
    pluginRoot: localPlugin,
    workspaceRoots: [workspace],
    home,
  });
  assert.deepEqual(paths, []);
});

test("清单只有 user 时，已加载插件按默认", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-"));
  writeManifest(home, [{ name: "sea-collab", source: "user" }]);
  const { workspace, pluginDir } = makeWorkspace();
  fs.writeFileSync(path.join(pluginDir, ".install-scope"), "project\n");
  const cachePlugin = path.join(home, ".cursor", "plugins", "cache", "team", "sea-collab", "abc");
  const paths = collectPluginPaths({
    pluginRoot: cachePlugin,
    workspaceRoots: [workspace],
    home,
  });
  assert.deepEqual(paths, []);
});

test("清单是 project 时指向工作区副本", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-"));
  writeManifest(home, [{ name: "sea-collab", source: "project" }]);
  const { workspace, pluginDir } = makeWorkspace();
  fs.writeFileSync(path.join(pluginDir, ".install-scope"), "project\n");
  const cachePlugin = path.join(home, ".cursor", "plugins", "cache", "team", "sea-collab", "abc");
  const paths = collectPluginPaths({
    pluginRoot: cachePlugin,
    workspaceRoots: [workspace],
    home,
  });
  assert.deepEqual(paths, [pluginDir]);
});

test("钩子已经跑在工作区副本上时不再登记一次", () => {
  const { workspace, pluginDir } = makeWorkspace();
  fs.writeFileSync(path.join(pluginDir, ".install-scope"), "project\n");
  const paths = collectPluginPaths({
    pluginRoot: pluginDir,
    workspaceRoots: [workspace],
    home: fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-")),
  });
  assert.deepEqual(paths, []);
});

test("安装脚本写入副本、项目钩子和技能，并保持幂等", () => {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-install-"));
  const hooksPath = path.join(workspace, ".cursor", "hooks.json");
  fs.mkdirSync(path.dirname(hooksPath), { recursive: true });
  fs.writeFileSync(
    hooksPath,
    JSON.stringify({
      version: 1,
      hooks: { sessionStart: [{ command: "node .cursor/hooks/keep.js" }] },
    })
  );

  const first = installPlugin({ source: PLUGIN_ROOT, workspace });
  const second = installPlugin({ source: PLUGIN_ROOT, workspace });

  assert.equal(
    fs.readFileSync(path.join(first.dest, ".install-scope"), "utf8").trim(),
    "project"
  );
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(first.dest, ".cursor-plugin", "plugin.json"), "utf8")).name,
    "sea-collab"
  );
  assert.equal(fs.existsSync(path.join(first.dest, "hooks", "resolve-plugin-path.test.js")), false);
  assert.ok(fs.existsSync(path.join(first.dest, "hooks", "resolve-plugin-path.js")));
  const hooks = JSON.parse(fs.readFileSync(hooksPath, "utf8"));
  assert.equal(hooks.hooks.sessionStart.length, 1);
  assert.equal(hooks.hooks.workspaceOpen.length, 1);
  assert.match(hooks.hooks.workspaceOpen[0].command, /resolve-plugin-path\.js/);
  assert.deepEqual(first.skills, second.skills);
  assert.ok(fs.existsSync(path.join(workspace, ".cursor", "skills", "sea-git-sync", "SKILL.md")));
  assert.ok(fs.existsSync(path.join(workspace, ".cursor", "skills", "sea-install-workspace", "SKILL.md")));
  assert.equal(hooks.hooks.workspaceOpen.length, 1);
});

test("命令行在项目安装存在时打印 pluginPaths", () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-home-"));
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "sea-collab-cli-"));
  installPlugin({ source: PLUGIN_ROOT, workspace });
  const result = spawnSync(process.execPath, [path.join(PLUGIN_ROOT, "hooks", "resolve-plugin-path.js")], {
    input: JSON.stringify({
      hook_event_name: "workspaceOpen",
      workspace_roots: [workspace],
    }),
    encoding: "utf8",
    env: {
      ...process.env,
      HOME: home,
      USERPROFILE: home,
      CURSOR_PLUGIN_ROOT: "",
      CURSOR_PROJECT_DIR: "",
    },
  });
  assert.equal(result.status, 0, result.stderr);
  const payload = JSON.parse(result.stdout);
  assert.deepEqual(payload.pluginPaths, [
    path.join(workspace, ".cursor", "plugins", "sea-collab"),
  ]);
});
