import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = join(dirname(fileURLToPath(import.meta.url)), "..");
const CODE = new Set([".js", ".jsx", ".mjs", ".ts", ".tsx"]);

// Two code files in one folder whose names differ only by case or extension
// (createDocument.js beside CreateDocument.jsx) make an extensionless import
// ambiguous: on a case-insensitive disk (Windows, macOS) Vite resolves
// `./CreateDocument` to the .js file, and the lazy route gets no component.
const collisions = (dir) => {
  const found = [];
  const stems = new Map();
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...collisions(path));
      continue;
    }
    const ext = extname(entry.name);
    if (!CODE.has(ext)) continue;
    const stem = entry.name.slice(0, -ext.length).toLowerCase();
    if (stems.has(stem)) found.push(`${stems.get(stem)} <> ${path}`);
    else stems.set(stem, path);
  }
  return found;
};

test("no two source files in a folder differ only by case or extension", () => {
  assert.deepEqual(collisions(SRC), []);
});
