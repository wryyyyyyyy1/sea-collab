#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const PLUGIN_NAME = "sea-collab";
const INSTALL_DIR_REL = path.join(".cursor", "plugins", PLUGIN_NAME);
const SCOPE_FILE = ".install-scope";

function isInside(parent, child) {
  if (!parent || !child) return false;
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function isUserLocalPlugin(pluginRoot, home) {
  if (!pluginRoot || !home) return false;
  const localRoot = path.resolve(home, ".cursor", "plugins", "local");
  return isInside(localRoot, pluginRoot);
}

function manifestFiles(home) {
  const roots = [
    path.join(home, ".cursor", "plugins"),
    path.join(home, ".cursor", "plugins", "cache"),
  ];
  const files = [];
  for (const root of roots) {
    let entries = [];
    try {
      entries = fs.readdirSync(root, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      if (!/manifest|installed/i.test(entry.name)) continue;
      files.push(path.join(root, entry.name));
    }
  }
  return files;
}

function installedScopes(home) {
  const result = { user: false, project: false, known: false };
  if (!home) return result;
  for (const file of manifestFiles(home)) {
    let doc;
    try {
      doc = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      continue;
    }
    const list = Array.isArray(doc) ? doc : doc && Array.isArray(doc.plugins) ? doc.plugins : [];
    for (const plugin of list) {
      if (!plugin || plugin.name !== PLUGIN_NAME) continue;
      const source = String(plugin.source || "").toLowerCase();
      if (!source) continue;
      result.known = true;
      if (source === "user") result.user = true;
      if (source === "project" || source === "workspace") result.project = true;
    }
  }
  return result;
}

function readScope(pluginDir) {
  try {
    return fs.readFileSync(path.join(pluginDir, SCOPE_FILE), "utf8").trim().toLowerCase();
  } catch {
    return "";
  }
}

function isSeaCollabPlugin(pluginDir) {
  try {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(pluginDir, ".cursor-plugin", "plugin.json"), "utf8")
    );
    return Boolean(manifest && manifest.name === PLUGIN_NAME);
  } catch {
    return false;
  }
}

function collectPluginPaths({ pluginRoot, workspaceRoots, home }) {
  const root = pluginRoot ? path.resolve(pluginRoot) : "";
  const scopes = installedScopes(home);

  if (isUserLocalPlugin(root, home)) return [];
  if (root && scopes.known && scopes.user && !scopes.project) return [];

  const paths = [];
  const seen = new Set();
  for (const workspace of workspaceRoots || []) {
    if (!workspace || typeof workspace !== "string") continue;
    const pluginDir = path.resolve(workspace, INSTALL_DIR_REL);
    if (!isSeaCollabPlugin(pluginDir)) continue;
    if (readScope(pluginDir) !== "project") continue;
    if (root && path.resolve(root) === pluginDir) continue;
    if (seen.has(pluginDir)) continue;
    seen.add(pluginDir);
    paths.push(pluginDir);
  }
  return paths;
}

function parseInput(raw) {
  if (!raw || !String(raw).trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function workspaceRootsFrom(input) {
  const roots = [];
  if (input && Array.isArray(input.workspace_roots)) {
    for (const item of input.workspace_roots) {
      if (typeof item === "string" && item.trim()) roots.push(item);
    }
  }
  if (roots.length === 0 && process.env.CURSOR_PROJECT_DIR) {
    roots.push(process.env.CURSOR_PROJECT_DIR);
  }
  return roots;
}

function readStdin() {
  return new Promise((resolve) => {
    if (process.stdin.isTTY) {
      resolve("");
      return;
    }
    const chunks = [];
    process.stdin.on("data", (chunk) => chunks.push(chunk));
    process.stdin.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    process.stdin.on("error", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });
}

async function main() {
  try {
    const input = parseInput(await readStdin());
    const home = process.env.USERPROFILE || process.env.HOME || "";
    const pluginPaths = collectPluginPaths({
      pluginRoot: process.env.CURSOR_PLUGIN_ROOT || "",
      workspaceRoots: workspaceRootsFrom(input),
      home,
    });
    const payload = pluginPaths.length > 0 ? { pluginPaths } : {};
    process.stdout.write(JSON.stringify(payload) + "\n");
  } catch {
    process.stdout.write("{}\n");
  }
}

module.exports = {
  PLUGIN_NAME,
  collectPluginPaths,
  installedScopes,
  isUserLocalPlugin,
};

if (require.main === module) {
  main();
}
