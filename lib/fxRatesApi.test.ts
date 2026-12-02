import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseFxResponse } from "./fxRatesApi";

describe("parseFxResponse", () => {
  it("keeps the offered currencies and the update time", () => {
    const fx = parseFxResponse({
      result: "success",
      time_last_update_utc: "Wed, 02 Dec 2026 00:02:32 +0000",
      rates: { ZMW: 1, USD: 0.047692, JPY: 7.1, MWK: 83.2 },
    });
    assert.deepEqual(fx, { rates: { USD: 0.047692, MWK: 83.2 }, updatedAt: "2026-12-02T00:02:32.000Z" });
  });
  it("rejects an error response", () => {
    assert.equal(parseFxResponse({ result: "error", "error-type": "unsupported-code" }), null);
  });
  it("rejects a body with no usable rates", () => {
    assert.equal(parseFxResponse({ result: "success", rates: { USD: "0.04", ZAR: -1 } }), null);
  });
  it("rejects nonsense", () => {
    assert.equal(parseFxResponse(null), null);
    assert.equal(parseFxResponse("ok"), null);
  });
  it("leaves the date empty when it does not parse", () => {
    assert.equal(parseFxResponse({ result: "success", time_last_update_utc: "soon", rates: { USD: 0.05 } })?.updatedAt, "");
  });
});
