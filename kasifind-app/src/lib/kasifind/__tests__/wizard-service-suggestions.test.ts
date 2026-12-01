import test from "node:test";
import assert from "node:assert/strict";
import { mergeWizardServiceSuggestions } from "@/lib/kasifind/wizard-service-suggestions";

test("mergeWizardServiceSuggestions dedupes across categories", () => {
  const rows = mergeWizardServiceSuggestions(["gates-security", "metalwork-welding"]);
  assert.ok(rows.includes("Steel gates"));
  assert.ok(rows.includes("Welding"));
  assert.equal(rows.filter((r) => r.toLowerCase() === "steel gates").length, 1);
});

test("mergeWizardServiceSuggestions returns empty without slugs", () => {
  assert.deepEqual(mergeWizardServiceSuggestions([]), []);
});