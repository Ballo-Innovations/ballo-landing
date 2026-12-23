import { test } from "node:test";
import assert from "node:assert/strict";
import { nextTucked } from "./launcherTuck";

const page = 5000;
const viewport = 800;

test("scrolling down mid-page tucks the button away", () => {
  assert.equal(nextTucked({ tucked: false, lastY: 1000, y: 1100, viewport, page }), true);
});

test("scrolling up mid-page brings it back", () => {
  assert.equal(nextTucked({ tucked: true, lastY: 1100, y: 1000, viewport, page }), false);
});

test("small jitter keeps the current state", () => {
  assert.equal(nextTucked({ tucked: true, lastY: 1000, y: 1004, viewport, page }), true);
  assert.equal(nextTucked({ tucked: false, lastY: 1000, y: 995, viewport, page }), false);
});

test("near the top it always shows", () => {
  assert.equal(nextTucked({ tucked: true, lastY: 0, y: 60, viewport, page }), false);
});

test("near the bottom it always shows, even scrolling down", () => {
  assert.equal(nextTucked({ tucked: true, lastY: 4000, y: 4100, viewport, page }), false);
});

test("a page too short to scroll never tucks it", () => {
  assert.equal(nextTucked({ tucked: false, lastY: 0, y: 0, viewport, page: 700 }), false);
});
