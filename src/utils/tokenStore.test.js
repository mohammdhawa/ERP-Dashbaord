import test from "node:test";
import assert from "node:assert/strict";
import { afterSignInElsewhere, announceSignIn, onSignInInAnotherTab } from "./tokenStore.js";

// The tabs share one session (one access token per user, see tokenStore.js).
// Seen on the walk of 2026-12-01: after a sign-in as someone else in another
// tab, a tab kept showing the first person's name over the second's data.

test("a tab showing someone else follows the new sign-in", () => {
  assert.equal(afterSignInElsewhere(2, 8), "reload");
});

test("a signed-out tab picks the new session up", () => {
  assert.equal(afterSignInElsewhere(null, 8), "resume");
  assert.equal(afterSignInElsewhere(undefined, 8), "resume");
});

test("a tab already showing that person stays as it is", () => {
  assert.equal(afterSignInElsewhere(8, 8), "none");
});

test("a sign-in is announced to the other tabs with who signed in", async () => {
  const other = new BroadcastChannel("alraqi_auth");
  const heard = new Promise((resolve) => {
    other.onmessage = (event) => resolve(event.data);
  });
  announceSignIn(8);
  const message = await heard;
  other.close();
  assert.deepEqual(message, { type: "signed_in", userId: 8 });
});

test("a tab hears another tab's sign-in", async () => {
  const other = new BroadcastChannel("alraqi_auth");
  const heard = new Promise((resolve) => {
    const stop = onSignInInAnotherTab((userId) => {
      stop();
      resolve(userId);
    });
  });
  other.postMessage({ type: "signed_in", userId: 5 });
  const userId = await heard;
  other.close();
  assert.equal(userId, 5);
});
