import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { resolve, relative } from "node:path";

const testDirectory = resolve("tests");
const collectTestFiles = (directory) => readdirSync(directory, { withFileTypes: true })
  .flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return collectTestFiles(path);
    return entry.isFile() && /\.test\.(?:ts|tsx|js|mjs)$/.test(entry.name) ? [path] : [];
  })
  .sort((a, b) => a.localeCompare(b));

if (!existsSync(testDirectory)) {
  console.error("The tests directory does not exist.");
  process.exit(1);
}

const testFiles = collectTestFiles(testDirectory);
if (testFiles.length === 0) {
  console.error("No test files were found under the tests directory.");
  process.exit(1);
}

const tsxCli = resolve("node_modules/tsx/dist/cli.mjs");
if (!existsSync(tsxCli)) {
  console.error("The tsx test runner is missing. Run npm ci before running tests.");
  process.exit(1);
}

console.log(`Running ${testFiles.length} test file(s):`);
for (const file of testFiles) console.log(` - ${relative(process.cwd(), file)}`);

const result = spawnSync(process.execPath, [tsxCli, "--test", ...testFiles], {
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}

if (result.signal) {
  console.error(`Test runner exited because of signal: ${result.signal}`);
  process.exit(1);
}

process.exit(result.status ?? 1);
