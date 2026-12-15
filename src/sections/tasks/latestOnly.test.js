import test from "node:test";
import assert from "node:assert/strict";
import { latestOnly } from "./latestOnly.js";

// Each call waits for its own release, so the test decides who answers last.
const controlled = () => {
  const calls = [];
  const fn = (name) => new Promise((resolve, reject) => calls.push({ name, resolve, reject }));
  return { fn: latestOnly(fn), calls };
};

test("an answer overtaken by a later question is dropped", async () => {
  const { fn, calls } = controlled();
  const first = fn("مح");
  const second = fn("محمد");
  calls[1].resolve("second");
  calls[0].resolve("first");
  assert.equal(await second, "second");
  assert.equal(await first, undefined);
});

test("an overtaken failure is dropped too", async () => {
  const { fn, calls } = controlled();
  const first = fn("مح");
  const second = fn("محمد");
  calls[0].reject(new Error("late"));
  calls[1].resolve("second");
  assert.equal(await first, undefined);
  assert.equal(await second, "second");
});

test("the latest failure is the caller's", async () => {
  const { fn, calls } = controlled();
  const only = fn("محمد");
  calls[0].reject(new Error("refused"));
  await assert.rejects(only, /refused/);
});
