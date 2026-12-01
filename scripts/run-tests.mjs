import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

const testDirectory = resolve("tests");
const testFiles = readdirSync(testDirectory)
  .filter(file => file.endsWith(".test.ts"))
  .sort()
  .map(file => resolve(testDirectory, file));

if (testFiles.length === 0) {
  console.error("No test files were found in the tests directory.");
  process.exit(1);
}

const tsxCli = resolve("node_modules/tsx/dist/cli.mjs");
const result = spawnSync(process.execPath, [tsxCli, "--test", ...testFiles], {
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
