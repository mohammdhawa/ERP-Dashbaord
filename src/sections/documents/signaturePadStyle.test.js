import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The pad's canvas is transparent (the PNG must be), so the page has to draw
// its area: a signature is drawn once and its owner can never redraw it, so a
// stroke that runs off an invisible area is clipped for good.
test("the signature pad's drawing area is visible", () => {
  const scss = readFileSync(new URL("../../index.scss", import.meta.url), "utf8");
  const block = /\.signature-pad\s*\{([^}]*)\}/.exec(scss);
  assert.ok(block, ".signature-pad has no style");
  assert.match(block[1], /border\s*:/);
  assert.match(block[1], /background/);
});
