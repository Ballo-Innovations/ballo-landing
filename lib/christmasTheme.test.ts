import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isChristmasSettingOn, resolveChristmas } from "./christmasTheme";

describe("isChristmasSettingOn", () => {
  it("is on only for an explicit on value", () => {
    for (const v of ["on", "ON", " true ", "1", "yes"]) assert.equal(isChristmasSettingOn(v), true, v);
  });

  it("is off when missing, empty, off or unknown", () => {
    for (const v of [undefined, null, "", "off", "false", "0", "maybe", 1]) assert.equal(isChristmasSettingOn(v), false, String(v));
  });
});

describe("resolveChristmas", () => {
  it("follows the CMS when there is no review choice", () => {
    assert.equal(resolveChristmas(true, null), true);
    assert.equal(resolveChristmas(false, null), false);
  });

  it("a review choice wins either way", () => {
    assert.equal(resolveChristmas(false, "on"), true);
    assert.equal(resolveChristmas(true, "off"), false);
  });
});
