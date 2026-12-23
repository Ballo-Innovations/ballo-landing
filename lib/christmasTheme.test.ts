import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isChristmasSettingOn, resolveChristmas, snowBuildFor } from "./christmasTheme";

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

describe("snowBuildFor", () => {
  it("starts at nothing and is full after a few scrolls", () => {
    assert.equal(snowBuildFor(0, 10000, 1000), 0);
    assert.equal(snowBuildFor(125, 10000, 1000), 0.5);
    assert.equal(snowBuildFor(250, 10000, 1000), 1);
    assert.equal(snowBuildFor(4000, 10000, 1000), 1);
  });

  it("builds over a quarter screen, within 180 to 260px", () => {
    assert.equal(snowBuildFor(90, 10000, 400), 0.5);
    assert.equal(snowBuildFor(130, 10000, 1600), 0.5);
  });

  it("fills by the bottom of a short page", () => {
    assert.equal(snowBuildFor(100, 100, 900), 1);
  });

  it("is full on a page too short to scroll, so the theme still shows", () => {
    assert.equal(snowBuildFor(0, 0, 900), 1);
    assert.equal(snowBuildFor(0, -5, 900), 1);
  });
});
