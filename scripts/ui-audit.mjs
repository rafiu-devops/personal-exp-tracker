import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const scanRoots = ["app", "components", "lib"];
const extensions = new Set([".js", ".jsx", ".ts", ".tsx"]);
// Files under components/clay/ are the primitive implementation layer and may
// use borders, shadows and colour literals because they implement the tokens.
// The entries below are config/data files whose flagged content is not UI
// styling: PWA manifest colour strings are spec-required, account/category
// colour hues are domain data sanctioned by DESIGN_SYSTEM.md section 2.1, and
// the illustrations map is a legacy emoji→semantic-key migration table (the
// emoji are never rendered as icons).
const allowed = (relative) => {
  if (relative.startsWith(`components${path.sep}clay${path.sep}`)) return true;
  const dataAllowList = [
    `app${path.sep}manifest.ts`,
    `lib${path.sep}accounts.ts`,
    `lib${path.sep}categories.ts`,
    `lib${path.sep}illustrations.ts`,
    `lib${path.sep}illustrations.test.ts`,
  ];
  return dataAllowList.includes(relative);
};
const rules = [
  ["forbidden surface utility", /\b(?:border(?!-0\b)(?:-[\w\[\]#./:%-]+)?|divide-[\w-]+|outline-(?!none\b)[\w-]+|ring-(?!offset)[\w-]+|shadow-(?:sm|md|lg|xl|2xl)|bg-white|bg-(?:gray|slate|indigo)-[\w-]+|text-(?:gray|slate|rose)-[\w-]+|backdrop-blur-2xl|rounded-(?:md|lg|xl|2xl|3xl))\b/g],
  ["color literal", /#[\da-fA-F]{3,8}\b|\brgba?\(/g],
  ["native select/date chrome", /<select\b|type\s*=\s*["']date["']/g],
  // `deferred.prompt()` (BeforeInstallPrompt) is not a native dialog, but
  // `window.confirm()`, `window.alert()`, `confirm()`, and `alert()` must be caught.
  ["native dialog call", /(?:\bwindow\.(?:alert|confirm|prompt)|(?<!\.)\b(?:alert|confirm|prompt))\s*\(/g],
  ["emoji in UI source", /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu],
];
const violations = [];

async function walk(directory) {
  let entries;
  try { entries = await readdir(path.join(root, directory), { withFileTypes: true }); }
  catch { return; }
  for (const entry of entries) {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) { await walk(relative); continue; }
    if (!extensions.has(path.extname(entry.name)) || allowed(relative)) continue;
    const source = await readFile(path.join(root, relative), "utf8");
    const lines = source.split(/\r?\n/);
    for (const [rule, pattern] of rules) {
      for (let index = 0; index < lines.length; index++) {
        pattern.lastIndex = 0;
        if (pattern.test(lines[index])) violations.push(`${relative}:${index + 1}: ${rule}`);
      }
    }
  }
}

for (const directory of scanRoots) await walk(directory);
if (violations.length) {
  console.error(`UI audit found ${violations.length} violation(s):\n${violations.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log("UI audit passed: no forbidden patterns found in app/, components/ or lib/ UI sources.");
}
