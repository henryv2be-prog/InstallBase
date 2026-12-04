import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { measureKfHeaderStackPx } from "@/lib/kasifind/header-stack";

describe("measureKfHeaderStackPx", () => {
  test("prefers measured header element height", () => {
    const doc = {
      querySelector: () => ({
        offsetHeight: 92,
        getBoundingClientRect: () => ({ height: 92 }),
      }),
      documentElement: {
        style: { getPropertyValue: () => "" },
      },
    } as unknown as Document;
    assert.equal(measureKfHeaderStackPx(doc), 92);
  });

  test("falls back to css px variable on documentElement", () => {
    const doc = {
      querySelector: () => null,
      documentElement: {
        style: { getPropertyValue: () => "84px" },
      },
    } as unknown as Document;
    assert.equal(measureKfHeaderStackPx(doc), 84);
  });
});