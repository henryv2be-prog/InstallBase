import assert from "node:assert/strict";
import test from "node:test";
import { filterSearchSuggestions } from "@/lib/kasifind/search-suggestions";

test("gate prefix suggests gate-related services", () => {
  const rows = filterSearchSuggestions("gate");
  const labels = rows.map((r) => r.label.toLowerCase());
  assert.ok(labels.some((l) => l.includes("gate")));
  assert.ok(!labels.some((l) => l.includes("irrigation")));
});

test("plumb prefix suggests plumbing trades", () => {
  const rows = filterSearchSuggestions("plumb");
  const joined = rows.map((r) => r.label.toLowerCase()).join("|");
  assert.match(joined, /plumb|drain|geyser/);
});

test("elect prefix suggests electrical services", () => {
  const rows = filterSearchSuggestions("elect");
  const joined = rows.map((r) => r.label.toLowerCase()).join("|");
  assert.match(joined, /electric|db|wiring|lighting/);
});

test("short input returns no suggestions", () => {
  assert.deepEqual(filterSearchSuggestions("g"), []);
});