import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const source = readFileSync(new URL("./fixture.ts.txt", import.meta.url), "utf8");
const expected = source
  .split("\n")
  .flatMap((line, index) => (line.endsWith("// report") ? [index + 1] : []));
const roots = process.argv.slice(2);
if (!roots.length) {
  console.error("Supply the project directories that contain .oxlint-effect.json.");
  process.exitCode = 2;
}
for (const root of roots) {
  const directory = mkdtempSync(join(tmpdir(), "effect-lint-"));
  try {
    const path = join(directory, "fixture.ts");
    writeFileSync(path, source);
    const cli = resolve(root, "node_modules/oxlint/bin/oxlint");
    const run = spawnSync(
      process.execPath,
      [cli, "--format", "json", "-c", ".oxlint-effect.json", path],
      {
        cwd: root,
        encoding: "utf8",
      },
    );
    if (run.error || run.status !== 1 || !run.stdout.trim()) {
      console.error(root, run.error ?? run.stderr, "Oxlint exit code", run.status);
      process.exitCode = 1;
      continue;
    }
    const { diagnostics } = JSON.parse(run.stdout);
    const actual = diagnostics
      .filter(({ code }) => code === "effect-native(no-promise-chain)")
      .map(({ labels }) => labels[0].span.line)
      .sort((a, b) => a - b);
    if (actual.join() !== expected.join()) {
      console.error(root, "expected lines", expected.join(), "reported", actual.join());
      process.exitCode = 1;
    } else {
      console.log(root, "passed");
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
