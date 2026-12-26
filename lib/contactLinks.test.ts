import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { splitContactLinks } from "./contactLinks";

describe("splitContactLinks", () => {
  it("links a phone number and an email, leaving the full stop out", () => {
    assert.deepEqual(splitContactLinks("Call +260 97 961 1334 or write to hello@balloads.com."), [
      { text: "Call " },
      { text: "+260 97 961 1334", href: "tel:+260979611334" },
      { text: " or write to " },
      { text: "hello@balloads.com", href: "mailto:hello@balloads.com" },
      { text: "." },
    ]);
  });

  it("leaves prices and volumes as text", () => {
    const text = "10,000 SMS cost K3,000 (K0.30 each).";
    assert.deepEqual(splitContactLinks(text), [{ text }]);
  });
});
