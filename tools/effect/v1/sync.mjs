import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = process.argv[2];
if (!root || process.argv.length > 4 || (process.argv[3] && process.argv[3] !== "--write")) {
  throw new Error("Usage: node sync.mjs <project-root> [--write]");
}
const path = "lint/promise-chain.mjs";
const target = join(root, path);
const plugin = readFileSync(join(root, "lint/effect-native.mjs"), "utf8");
if (!plugin.includes('from "./promise-chain.mjs"') || !plugin.includes("create: promiseChain")) {
  throw new Error("The project must register the shared promiseChain visitor first.");
}
const source = readFileSync(new URL("./promise-chain.mjs", import.meta.url), "utf8");
const formatter = resolve(root, "node_modules/oxfmt/bin/oxfmt");
const formatted = existsSync(formatter)
  ? execFileSync(process.execPath, [formatter, "--stdin-filepath", path], {
      cwd: root,
      encoding: "utf8",
      input: source,
    })
  : source;
if (!existsSync(target) || readFileSync(target, "utf8") !== formatted) {
  if (process.argv[3] !== "--write") throw new Error(`Outdated visitor in ${root}`);
  writeFileSync(target, formatted);
}
execFileSync(
  process.execPath,
  [fileURLToPath(new URL("./check.mjs", import.meta.url)), resolve(root)],
  {
    stdio: "inherit",
  },
);
