import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  HOME_SEARCH_PIN_ENTER_PX,
  HOME_SEARCH_PIN_EXIT_PX,
  resolveHomeSearchPinned,
} from "@/lib/kasifind/home-search-pin-logic";

describe("resolveHomeSearchPinned", () => {
  const pinAt = 300;

  test("requires extra scroll to pin", () => {
    assert.equal(
      resolveHomeSearchPinned(pinAt + HOME_SEARCH_PIN_ENTER_PX - 1, pinAt, false),
      false
    );
    assert.equal(
      resolveHomeSearchPinned(pinAt + HOME_SEARCH_PIN_ENTER_PX + 1, pinAt, false),
      true
    );
  });

  test("stays pinned until scroll well above threshold", () => {
    assert.equal(resolveHomeSearchPinned(pinAt - 1, pinAt, true), true);
    assert.equal(resolveHomeSearchPinned(pinAt - HOME_SEARCH_PIN_EXIT_PX + 1, pinAt, true), true);
    assert.equal(
      resolveHomeSearchPinned(pinAt - HOME_SEARCH_PIN_EXIT_PX - 1, pinAt, true),
      false
    );
  });
});