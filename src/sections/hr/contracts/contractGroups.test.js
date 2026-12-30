import test from "node:test";
import assert from "node:assert/strict";
import { contractGroups } from "./contractGroups.js";

const contract = (id, starts_on, in_force = false) => ({ id, starts_on, in_force });
const ids = ({ current, upcoming, earlier }) => [current?.id ?? null, upcoming.map((c) => c.id), earlier.map((c) => c.id)];

test("the one in force, the ones to come, the earlier", () => {
  const list = [contract(3, "2027-02-01"), contract(2, "2026-10-20", true), contract(1, "2026-07-20")];
  assert.deepEqual(ids(contractGroups(list, "2026-12-30")), [2, [3], [1]]);
  const ended = [contract(2, "2026-10-20"), contract(1, "2026-07-20")];
  assert.deepEqual(ids(contractGroups(ended, "2026-12-30")), [null, [], [2, 1]]);
  assert.deepEqual(contractGroups([], "2026-12-30"), { current: null, upcoming: [], earlier: [] });
});
