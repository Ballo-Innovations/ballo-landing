import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseBackendResponse, parseFxResponse } from "./fxRatesParse";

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

describe("parseBackendResponse", () => {
  const body = {
    baseCurrency: "ZMW",
    billedIn: "ZMW",
    ratesUpdatedAt: "2026-12-02T00:02:32+00:00",
    source: "ExchangeRate-API",
    currencies: [
      { code: "ZMW", name: "Zambian kwacha", symbol: "K", rate: 1 },
      { code: "USD", name: "US dollar", symbol: "$", rate: 0.047692 },
      { code: "MWK", name: "Malawian kwacha", symbol: "MK", rate: 83.208692 },
      { code: "JPY", name: "Yen", symbol: "¥", rate: 7.1 },
    ],
  };
  it("keeps the offered currencies and the update time", () => {
    assert.deepEqual(parseBackendResponse(body), {
      rates: { USD: 0.047692, MWK: 83.208692 },
      updatedAt: "2026-12-02T00:02:32.000Z",
    });
  });
  it("is null when the backend offers kwacha alone", () => {
    assert.equal(parseBackendResponse({ ...body, source: null, ratesUpdatedAt: null, currencies: [body.currencies[0]] }), null);
  });
  it("is null for another base currency", () => {
    assert.equal(parseBackendResponse({ ...body, baseCurrency: "USD" }), null);
  });
  it("skips broken entries", () => {
    const fx = parseBackendResponse({ ...body, currencies: [null, { code: 5 }, { code: "EUR", rate: "0.04" }, { code: "GBP", rate: 0.036 }] });
    assert.deepEqual(fx?.rates, { GBP: 0.036 });
  });
  it("leaves the date empty when it is missing", () => {
    assert.equal(parseBackendResponse({ ...body, ratesUpdatedAt: null })?.updatedAt, "");
  });
  it("rejects nonsense", () => {
    assert.equal(parseBackendResponse(null), null);
    assert.equal(parseBackendResponse({ baseCurrency: "ZMW" }), null);
  });
});
