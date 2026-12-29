import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const gitEntry = path.join(root, ".git");
let gitDir = gitEntry;
try {
  const marker = await readFile(gitEntry, "utf8");
  const match = marker.match(/^gitdir:\s*(.+)\s*$/m);
  if (match) gitDir = path.resolve(root, match[1]);
} catch { /* .git is a directory */ }

const hooks = path.join(gitDir, "hooks");
try {
  await mkdir(hooks, { recursive: true });
  await writeFile(path.join(hooks, "pre-commit"), "#!/bin/sh\nnpm run ui:audit\n", { mode: 0o755 });
  console.log("Installed the Expenza UI audit pre-commit hook.");
} catch (error) {
  console.warn(`Could not install the pre-commit hook: ${error.message}`);
}
