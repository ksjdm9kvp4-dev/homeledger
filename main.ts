// HomeLedger — household budget site (make.fun bounty entry).
// Entrypoint the grader runs with Node 22: `node main.ts`.
// It copies the static site in app/ into the output directory and exits 0.
// No network, no secrets, no dependencies — everything it runs ships in this repo.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const outDir: string = process.env.MAKEFUN_OUTPUT_DIR || join(root, "out");

const appDir = join(root, "app");
if (!existsSync(appDir)) {
  console.error("app/ not found next to main.ts");
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
cpSync(appDir, outDir, { recursive: true, force: true });

const files: string[] = readdirSync(outDir);
writeFileSync(
  join(outDir, "build.json"),
  JSON.stringify({ site: "HomeLedger", files, built_at: new Date().toISOString() }, null, 2)
);

console.log("HomeLedger built: " + files.length + " files copied to " + outDir);
