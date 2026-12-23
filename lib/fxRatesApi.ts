// Daily exchange rates from kwacha, for the pricing page's currency picker
// (flag: pricingCurrencies). Server only.
//
// First choice is this environment's BalloAds API, `GET /pricing/currencies`
// (ADR-0115), so the site and the web app show the same rate. Where that
// route is not live yet (404 while the backend flag is off, as on prod today)
// or has no rates, the site falls back to ExchangeRate-API's open endpoint
// directly. Any other failure returns null and the page shows kwacha only.

import { headers } from "next/headers";

import { resolvePublicApiBase } from "./publicApiBase";
import { parseBackendResponse, parseFxResponse } from "./fxRatesParse";
import type { FxRates } from "./currency";

export { parseBackendResponse, parseFxResponse } from "./fxRatesParse";

const DIRECT_URL = "https://open.er-api.com/v6/latest/ZMW";
// The backend caches rates itself (12h) and sends max-age=3600; an hour here
// picks up its refreshes the same day.
const BACKEND_REVALIDATE_SECONDS = 60 * 60;
const DIRECT_REVALIDATE_SECONDS = 60 * 60 * 24;
const TIMEOUT_MS = 5000;

async function fetchJson(url: string, revalidate: number, label: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate },
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      // 404 from the backend just means the route is not live there yet.
      if (res.status !== 404) console.error(`[fxRatesApi] ${label} non-OK response`, { url, status: res.status });
      return null;
    }
    return await res.json();
  } catch (err) {
    console.error(`[fxRatesApi] ${label} fetch failed`, { url, err });
    return null;
  }
}

export async function getFxRates(): Promise<FxRates | null> {
  const base = resolvePublicApiBase((await headers()).get("host"));
  const fromBackend = parseBackendResponse(
    await fetchJson(`${base}/pricing/currencies`, BACKEND_REVALIDATE_SECONDS, "backend"),
  );
  if (fromBackend) return fromBackend;
  return parseFxResponse(await fetchJson(DIRECT_URL, DIRECT_REVALIDATE_SECONDS, "direct"));
}
