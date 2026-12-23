import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  availableCurrencies,
  describeDate,
  describeRate,
  findCurrency,
  formatRate,
  formatTotal,
  rateFor,
  type FxRates,
} from "./currency";

const FX: FxRates = {
  rates: { USD: 0.047692, ZAR: 0.827237, MWK: 83.208692, KES: 6.212039, EUR: 0.04377, GBP: 0.036555, BWP: 0.709616 },
  updatedAt: "2026-12-02T00:02:32Z",
};
const usd = findCurrency("USD")!;
const zmw = findCurrency("ZMW")!;
const mwk = findCurrency("MWK")!;

describe("availableCurrencies", () => {
  it("is kwacha alone without rates", () => {
    assert.deepEqual(availableCurrencies(null).map((c) => c.code), ["ZMW"]);
  });
  it("lists every currency with a rate, kwacha first", () => {
    assert.deepEqual(
      availableCurrencies(FX).map((c) => c.code),
      ["ZMW", "USD", "ZAR", "BWP", "MWK", "KES", "EUR", "GBP"],
    );
  });
  it("drops a currency whose rate is missing, zero or not a number", () => {
    const fx: FxRates = { rates: { USD: 0, ZAR: Number.NaN, EUR: 0.04 }, updatedAt: "" };
    assert.deepEqual(availableCurrencies(fx).map((c) => c.code), ["ZMW", "EUR"]);
  });
});

describe("rateFor", () => {
  it("is 1 for kwacha, even without rates", () => assert.equal(rateFor(null, "ZMW"), 1));
  it("is the provider rate otherwise", () => assert.equal(rateFor(FX, "USD"), 0.047692));
  it("is null when there is no rate", () => assert.equal(rateFor(null, "USD"), null));
});

describe("formatRate", () => {
  it("keeps kwacha rates to two decimals", () => assert.equal(formatRate(zmw, 0.3), "K0.30"));
  it("keeps three significant figures for fractions of a cent", () => {
    assert.equal(formatRate(usd, 0.3 * 0.047692), "$0.0143");
  });
  it("shows two decimals for rates of one or more", () => {
    assert.equal(formatRate(mwk, 0.3 * 83.208692), "MK24.96");
  });
  it("never shows a positive rate as zero", () => {
    assert.notEqual(formatRate(usd, 0.00004), "$0.00");
  });
});

describe("formatTotal", () => {
  it("drops decimals on whole amounts", () => assert.equal(formatTotal(zmw, 525), "K525"));
  it("rounds to the cent", () => assert.equal(formatTotal(usd, 25.0383), "$25.04"));
  it("drops cents from 1,000 up and groups thousands", () => {
    assert.equal(formatTotal(mwk, 43684.56), "MK43,685");
    assert.equal(formatTotal(zmw, 999.5), "K999.50");
  });
});

describe("describeRate", () => {
  it("names both currencies", () => assert.equal(describeRate("USD", 0.047692), "1 ZMW = 0.0477 USD"));
  it("handles large rates", () => assert.equal(describeRate("MWK", 83.208692), "1 ZMW = 83.2 MWK"));
});

describe("describeDate", () => {
  it("formats the provider date", () => assert.equal(describeDate(FX.updatedAt), "2 Dec 2026"));
  it("is null for garbage", () => assert.equal(describeDate("not a date"), null));
});
