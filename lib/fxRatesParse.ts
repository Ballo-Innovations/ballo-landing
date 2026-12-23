// Pure parsers for the pricing page's exchange rates (flag: pricingCurrencies).
// Kept apart from lib/fxRatesApi.ts so tests can run without Next's server APIs.

import { BASE_CURRENCY, CURRENCIES, type CurrencyCode, type FxRates } from "./currency";

function keepOffered(read: (code: CurrencyCode) => unknown): Partial<Record<CurrencyCode, number>> | null {
  const rates: Partial<Record<CurrencyCode, number>> = {};
  for (const { code } of CURRENCIES) {
    if (code === BASE_CURRENCY) continue;
    const value = read(code);
    if (typeof value === "number" && Number.isFinite(value) && value > 0) rates[code] = value;
  }
  return Object.keys(rates).length > 0 ? rates : null;
}

function isoOrEmpty(raw: unknown): string {
  if (typeof raw !== "string" || raw === "") return "";
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * BalloAds `GET /pricing/currencies` (ADR-0115). Null when it is not a kwacha
 * answer or offers kwacha alone (the backend's rate provider is down).
 */
export function parseBackendResponse(json: unknown): FxRates | null {
  if (json === null || typeof json !== "object") return null;
  const body = json as { baseCurrency?: unknown; ratesUpdatedAt?: unknown; currencies?: unknown };
  if (body.baseCurrency !== BASE_CURRENCY || !Array.isArray(body.currencies)) return null;
  const byCode = new Map<string, unknown>();
  for (const entry of body.currencies) {
    if (entry && typeof entry === "object" && typeof (entry as { code?: unknown }).code === "string")
      byCode.set((entry as { code: string }).code, (entry as { rate?: unknown }).rate);
  }
  const rates = keepOffered((code) => byCode.get(code));
  return rates ? { rates, updatedAt: isoOrEmpty(body.ratesUpdatedAt) } : null;
}

/** ExchangeRate-API's open endpoint, used when the backend has no rates route yet. */
export function parseFxResponse(json: unknown): FxRates | null {
  if (json === null || typeof json !== "object") return null;
  const body = json as { result?: unknown; time_last_update_utc?: unknown; rates?: unknown };
  if (body.result !== "success" || !body.rates || typeof body.rates !== "object") return null;
  const source = body.rates as Record<string, unknown>;
  const rates = keepOffered((code) => source[code]);
  return rates ? { rates, updatedAt: isoOrEmpty(body.time_last_update_utc) } : null;
}
