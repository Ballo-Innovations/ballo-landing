// Display currencies for the pricing rate table (flag: pricingCurrencies).
//
// BalloAds prices and bills in Zambian Kwacha. Other currencies are shown as
// approximate conversions at a daily rate; nothing here changes what a
// customer pays. Pure helpers, so they run in tests and on both sides.

export type CurrencyCode = "ZMW" | "USD" | "ZAR" | "BWP" | "MWK" | "KES" | "EUR" | "GBP";

export type Currency = {
  code: CurrencyCode;
  /** Prefix shown before an amount. */
  symbol: string;
  /** Name in the picker. */
  name: string;
};

/** In picker order: home currency first, then the region, then the rest. */
export const CURRENCIES: Currency[] = [
  { code: "ZMW", symbol: "K", name: "Zambian kwacha" },
  { code: "USD", symbol: "$", name: "US dollar" },
  { code: "ZAR", symbol: "R", name: "South African rand" },
  { code: "BWP", symbol: "P", name: "Botswana pula" },
  { code: "MWK", symbol: "MK", name: "Malawian kwacha" },
  { code: "KES", symbol: "KSh", name: "Kenyan shilling" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British pound" },
];

export const BASE_CURRENCY: CurrencyCode = "ZMW";

/** How many units of each currency one kwacha buys, and when that was set. */
export type FxRates = {
  rates: Partial<Record<CurrencyCode, number>>;
  /** ISO date-time the provider last updated the rates. */
  updatedAt: string;
};

export function findCurrency(code: string | null | undefined): Currency | undefined {
  return CURRENCIES.find((c) => c.code === code);
}

/**
 * The currencies a visitor can pick: kwacha plus every one with a usable rate.
 * A missing or broken rate drops that currency rather than showing nonsense.
 */
export function availableCurrencies(fx: FxRates | null): Currency[] {
  return CURRENCIES.filter((c) => {
    if (c.code === BASE_CURRENCY) return true;
    const rate = fx?.rates[c.code];
    return typeof rate === "number" && Number.isFinite(rate) && rate > 0;
  });
}

/** Multiplier from kwacha to `code`; 1 for kwacha, null when there is no rate. */
export function rateFor(fx: FxRates | null, code: CurrencyCode): number | null {
  if (code === BASE_CURRENCY) return 1;
  const rate = fx?.rates[code];
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0 ? rate : null;
}

/**
 * A per-message rate. Converted rates can be fractions of a cent, so they
 * keep three significant figures (never fewer than two decimals): K0.30 is
 * $0.0143, not a misleading $0.01.
 */
export function formatRate(currency: Currency, value: number): string {
  const digits = value > 0 && value < 1 ? Math.max(2, 2 - Math.floor(Math.log10(value))) : 2;
  const rounded = Number(value.toFixed(Math.min(digits, 6)));
  return `${currency.symbol}${rounded.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: Math.min(digits, 6),
  })}`;
}

/**
 * A total: to the cent below 1,000, whole units from there (cents on
 * MK131,053.69 add width, not information), and no ".00" on whole amounts.
 */
export function formatTotal(currency: Currency, value: number): string {
  const rounded = Math.abs(value) >= 1000 ? Math.round(value) : Math.round(value * 100) / 100;
  return `${currency.symbol}${rounded.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "1 ZMW = 0.0477 USD": the rate the converted figures used. */
export function describeRate(code: CurrencyCode, rate: number): string {
  const shown = Number(rate.toPrecision(3));
  return `1 ${BASE_CURRENCY} = ${shown.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${code}`;
}

/** "2 Dec 2026", or null when the provider's date does not parse. */
export function describeDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
