// Daily exchange rates from kwacha, for the pricing page's currency picker
// (flag: pricingCurrencies). Server only.
//
// Source: ExchangeRate-API's open endpoint (no key, updates once a day,
// attribution requested). Cached for a day, so it costs one upstream request
// per day per deployment, not one per visitor. Any failure returns null and
// the page falls back to kwacha only.

import { CURRENCIES, type CurrencyCode, type FxRates } from "./currency";

const FX_URL = "https://open.er-api.com/v6/latest/ZMW";
const FX_REVALIDATE_SECONDS = 60 * 60 * 24;
const FX_TIMEOUT_MS = 5000;

type OpenErApiResponse = {
  result?: string;
  time_last_update_utc?: string;
  rates?: Record<string, unknown>;
};

/** Keeps only the currencies the site offers, with a usable rate. */
export function parseFxResponse(json: unknown): FxRates | null {
  if (json === null || typeof json !== "object") return null;
  const body = json as OpenErApiResponse;
  if (body.result !== "success" || !body.rates || typeof body.rates !== "object") return null;
  const rates: Partial<Record<CurrencyCode, number>> = {};
  for (const { code } of CURRENCIES) {
    const value = body.rates[code];
    if (typeof value === "number" && Number.isFinite(value) && value > 0) rates[code] = value;
  }
  delete rates.ZMW;
  if (Object.keys(rates).length === 0) return null;
  const parsed = body.time_last_update_utc ? new Date(body.time_last_update_utc) : null;
  const updatedAt = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : "";
  return { rates, updatedAt };
}

export async function getFxRates(): Promise<FxRates | null> {
  try {
    const res = await fetch(FX_URL, {
      next: { revalidate: FX_REVALIDATE_SECONDS },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(FX_TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error("[fxRatesApi] non-OK response", { status: res.status });
      return null;
    }
    return parseFxResponse(await res.json());
  } catch (err) {
    console.error("[fxRatesApi] fetch failed", { err });
    return null;
  }
}
