import test from "node:test";
import assert from "node:assert/strict";
import { leavingLinkHref } from "./leavingLink.js";

const here = { origin: "http://localhost:5173", pathname: "/documents/templates/1", search: "" };
const click = (overrides = {}) => ({ button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, defaultPrevented: false, ...overrides });
const link = (href, overrides = {}) => ({ href, target: "", hasAttribute: (name) => name in overrides && name === "download", ...overrides });

// The final review of 2026-12-01: a sidebar click dropped an unsaved template.
test("a sidebar link to another screen is a leave, with its in-app address", () => {
  assert.equal(leavingLinkHref(click(), link("http://localhost:5173/documents/box/incoming"), here), "/documents/box/incoming");
});

test("the query string is kept", () => {
  assert.equal(leavingLinkHref(click(), link("http://localhost:5173/documents/stamps?missing=1"), here), "/documents/stamps?missing=1");
});

test("a link to the same screen is not a leave", () => {
  assert.equal(leavingLinkHref(click(), link("http://localhost:5173/documents/templates/1"), here), null);
  assert.equal(leavingLinkHref(click(), link("http://localhost:5173/documents/templates/1#top"), here), null);
});

test("a click opening a new tab or window leaves nothing behind", () => {
  for (const modifier of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
    assert.equal(leavingLinkHref(click({ [modifier]: true }), link("http://localhost:5173/x"), here), null, modifier);
  }
  assert.equal(leavingLinkHref(click({ button: 1 }), link("http://localhost:5173/x"), here), null);
  assert.equal(leavingLinkHref(click(), link("http://localhost:5173/x", { target: "_blank" }), here), null);
});

test("a download, another site, a handled click or no link is not a leave", () => {
  assert.equal(leavingLinkHref(click(), link("http://localhost:5173/f.pdf", { download: "" }), here), null);
  assert.equal(leavingLinkHref(click(), link("https://example.com/x"), here), null);
  assert.equal(leavingLinkHref(click({ defaultPrevented: true }), link("http://localhost:5173/x"), here), null);
  assert.equal(leavingLinkHref(click(), null, here), null);
  assert.equal(leavingLinkHref(click(), link(""), here), null);
});
