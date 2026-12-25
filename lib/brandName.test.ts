import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fixBrandName } from "./brandName";
import { normalizeBrutusChatAnswer } from "./brutusChat";

describe("fixBrandName", () => {
  it("corrects every misspelling seen so far", () => {
    for (const name of ["Balloon Ads", "BalloonAds", "Ball oAds", "Ballo Ads", "ballon ads", "Ballo\u2011Ads"]) {
      assert.equal(fixBrandName(`${name} sends SMS.`), "BalloAds sends SMS.");
    }
  });

  it("leaves addresses and ordinary words alone", () => {
    for (const text of ["hello@balloads.com", "https://balloads.com/pricing", "We sell balloons and run ads"]) {
      assert.equal(fixBrandName(text), text);
    }
  });

  it("is applied to everything Brutus sends to the widget", () => {
    const answer = normalizeBrutusChatAnswer({
      reply: "BalloonAds lets you send SMS.",
      followUps: ["Is Balloon Ads for me?"],
      sources: [{ type: "page", title: "About Ball oAds", url: "/features" }],
    });
    assert.equal(answer?.reply, "BalloAds lets you send SMS.");
    assert.deepEqual(answer?.followUps, ["Is BalloAds for me?"]);
    assert.equal(answer?.sources[0].title, "About BalloAds");
  });
});
