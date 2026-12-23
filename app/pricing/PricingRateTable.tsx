"use client";

// Pricing as one rate table (flag: pricingRateTable). Every per-message rate
// on the backoffice Pricing Ladder is shown, one row per volume band and one
// column per channel, with a calculator row under it lined up with the
// channel columns: type a volume and it shows what each channel would cost and lights up the band it falls in.
// With pricingCurrencies on, a picker also shows every figure converted from
// kwacha at a daily rate (lib/fxRatesApi.ts). Billing stays in kwacha.
// Styles: app/styles/pages/pricing.css (`.prt-*`).

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import SignUpLink from "@/app/components/waitlist/SignUpLink";
import { type LadderBand, type LadderPlatform, durationLabel, resolveRate } from "@/lib/pricingLadderTypes";
import { isFeatureEnabled } from "@/lib/featureFlags";
import {
  BASE_CURRENCY,
  availableCurrencies,
  describeDate,
  describeRate,
  findCurrency,
  formatRate,
  formatTotal,
  rateFor,
  type Currency,
  type FxRates,
} from "@/lib/currency";

export type RateTableTab = {
  key: string;
  label: string;
  /** Bands to show when this tab is selected. */
  bands?: LadderBand[];
  /** A tab that lives on another route (fixed term vs no expiry). */
  href?: string;
  /** Sentence about how long messages last, for the footnote. */
  validity?: string;
};

/**
 * The validity tabs, the same on /pricing and /pricing/unlimited: every fixed
 * term, then No expiry when it is published. Each tab switches the table in
 * place.
 */
export function buildRateTabs(
  durations: number[],
  laddersByDuration: Record<number, LadderBand[]>,
  noExpiryBands: LadderBand[],
): RateTableTab[] {
  const terms = durations.filter((d) => d !== 0);
  const tabs: RateTableTab[] = terms.map((d) => ({
    key: String(d),
    label: durationLabel(d),
    bands: laddersByDuration[d] ?? [],
    validity: `Messages are valid for ${d} days from purchase.`,
  }));
  // With no fixed terms published there is still a table to show: "on request".
  if (terms.length === 0) tabs.push({ key: "term", label: "Fixed term", bands: [] });
  // No expiry shows only while the backoffice publishes it (its duration, 0,
  // is then in the list); its ladder is fetched separately and would
  // otherwise show even when hidden there.
  if (!durations.includes(0)) return tabs;
  tabs.push({
    key: "no-expiry",
    label: "No expiry",
    bands: noExpiryBands,
    validity: "These messages do not expire.",
  });
  return tabs;
}

const CHANNELS: { platform: LadderPlatform; name: string; note: string }[] = [
  { platform: "Sms", name: "SMS", note: "Per text message" },
  { platform: "Email", name: "Email", note: "Per email" },
  { platform: "WhatsApp", name: "WhatsApp", note: "Per marketing message" },
];

// The smallest volume on the ladder, so the first band applies from the start.
const DEFAULT_MESSAGES = 250;
const MAX_MESSAGES = 1_000_000;
// The ladder marks an open-ended top band with an end of 0, or a very large one.
const OPEN_ENDED = 1_000_000;

// The visitor's last pick, so /pricing and /pricing/unlimited agree.
const CURRENCY_STORAGE_KEY = "balloads.pricing-currency";

const count = (n: number) => n.toLocaleString("en-US");

function bandLabel(band: LadderBand, index: number, total: number) {
  const open = band.thresholdEnd <= 0 || band.thresholdEnd >= OPEN_ENDED;
  if (open) return band.thresholdStart <= 1 && total === 1 ? "Any volume" : `${count(band.thresholdStart)} and over`;
  if (index === 0 && band.thresholdStart <= 1) return `Up to ${count(band.thresholdEnd)}`;
  return `${count(band.thresholdStart)} to ${count(band.thresholdEnd)}`;
}

/** The band a volume is priced in: the one containing it, else the nearest below. */
function activeBand(bands: LadderBand[], messages: number) {
  const exact = bands.findIndex(
    (b) => messages >= b.thresholdStart && (b.thresholdEnd <= 0 || messages <= b.thresholdEnd),
  );
  if (exact >= 0) return exact;
  for (let i = bands.length - 1; i >= 0; i--) if (messages >= bands[i].thresholdStart) return i;
  return bands.length > 0 ? 0 : -1;
}

const CircleArrow = () => (
  <svg
    className="prt-btn__icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" />
    <path d="M10.5 8.5 14 12l-3.5 3.5" />
  </svg>
);

export default function PricingRateTable({
  tabs,
  initialKey,
  currency,
  fx = null,
}: {
  tabs: RateTableTab[];
  initialKey: string;
  currency: string;
  /** Daily rates from kwacha; null hides the currency picker. */
  fx?: FxRates | null;
}) {
  const inputId = useId();
  const currencyId = useId();
  const [activeKey, setActiveKey] = useState(initialKey);
  const [typed, setTyped] = useState(String(DEFAULT_MESSAGES));

  // Ladder prices are in the plan currency. Rates are only known from kwacha,
  // so any other plan currency keeps the table as it is, with no picker.
  const base: Currency = findCurrency(currency || BASE_CURRENCY) ?? {
    code: BASE_CURRENCY,
    symbol: currency,
    name: currency,
  };
  const choices = useMemo(() => availableCurrencies(fx), [fx]);
  const [pickerOn, setPickerOn] = useState(false);
  const [shownCode, setShownCode] = useState(base.code);
  useEffect(() => {
    if (!isFeatureEnabled("pricingCurrencies")) return;
    setPickerOn(true);
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && choices.some((c) => c.code === saved)) setShownCode(saved as Currency["code"]);
    } catch {
      /* storage blocked: start in kwacha */
    }
  }, [choices]);
  const showPicker = pickerOn && base.code === BASE_CURRENCY && choices.length > 1;
  const shown = (showPicker && choices.find((c) => c.code === shownCode)) || base;
  const factor = shown.code === base.code ? 1 : (rateFor(fx, shown.code) ?? 1);
  const converted = shown.code !== base.code;

  function pickCurrency(code: string) {
    setShownCode(code as Currency["code"]);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, code);
    } catch {
      /* not remembered, still shown */
    }
  }
  const tab = tabs.find((t) => t.key === activeKey && !t.href) ?? tabs.find((t) => !t.href);
  const bands = useMemo(
    () => [...(tab?.bands ?? [])].sort((a, b) => a.thresholdStart - b.thresholdStart),
    [tab],
  );

  const parsed = Math.round(Number(typed));
  const messages = Number.isFinite(parsed) && parsed > 0 ? Math.min(MAX_MESSAGES, parsed) : 0;
  const active = messages > 0 ? activeBand(bands, messages) : -1;

  const rows = CHANNELS.map((channel) => {
    const rates = bands.map((band) => resolveRate([band], channel.platform, band.thresholdStart));
    const rate = messages > 0 ? resolveRate(bands, channel.platform, messages) : null;
    return {
      ...channel,
      rates,
      // No volume typed yet: nothing to total. No rate published: ask us.
      total:
        bands.length > 0 && messages === 0
          ? "-"
          : bands.length === 0 || rate === null
            ? "Contact us"
            : formatTotal(shown, rate * messages * factor),
    };
  });

  const calcNote =
    bands.length === 0
      ? ""
      : messages > 0
        ? `Total for ${count(messages)} messages${bands.length > 1 ? ", at the rate of the highlighted band" : ""}.`
        : "Type how many messages you plan to send.";
  const footnote =
    bands.length === 0
      ? "These messages are priced on request. Tell us your volume and we will send a quote."
      : `${bands.length > 1 ? "The brighter row is the rate your volume falls in. " : ""}${tab?.validity ?? ""}`.trim();

  return (
    <main className="prt">
      <div className="prt__inner">
        <header className="prt__head">
          <h1 className="prt__title">Dynamic, Transparent Pricing</h1>
          <p className="prt__lede">
            Every rate we charge per message, in one table. Type your own volume under it to see
            what you would pay.
          </p>
        </header>

        <div className="prt__controls">
          <div className="prt__tabs" role="group" aria-label="How long messages are valid for">
            <span className="prt__label">Valid for</span>
            {tabs.map((t) =>
              t.href ? (
                <Link key={t.key} href={t.href} className="prt__tab">
                  {t.label}
                </Link>
              ) : (
                <button
                  key={t.key}
                  type="button"
                  className={`prt__tab${t.key === tab?.key ? " is-active" : ""}`}
                  aria-pressed={t.key === tab?.key}
                  onClick={() => setActiveKey(t.key)}
                >
                  {t.label}
                </button>
              ),
            )}
          </div>
          <div className="prt__fields">
            {showPicker && (
              <div className="prt__volume">
                <label htmlFor={currencyId} className="prt__label">
                  Currency
                </label>
                <select
                  id={currencyId}
                  className="prt__input prt__select"
                  value={shown.code}
                  onChange={(e) => pickCurrency(e.target.value)}
                >
                  {choices.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} - {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Channels across, volume bands down: three price columns fit any
            screen, however many bands the ladder has. */}
        <table className="prt__table">
          <thead>
            <tr>
              <th scope="col" className="prt__corner">
                Messages
              </th>
              {rows.map((row) => (
                <th key={row.platform} scope="col" className="prt__num">
                  <span className="prt__channel">{row.name}</span>
                  <span className="prt__note">{row.note}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bands.map((band, i) => (
              <tr key={band.thresholdStart} className={`prt__band${i === active ? " is-active" : ""}`}>
                <th scope="row">{bandLabel(band, i, bands.length)}</th>
                {rows.map((row) => (
                  <td key={row.platform} className="prt__num">
                    {row.rates[i] === null ? "On request" : formatRate(shown, row.rates[i]! * factor)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* The calculator is a one-row table with the rate table's columns,
            so each total sits straight under its channel's rates. */}
        <section className="prt__calc" aria-labelledby={`${inputId}-title`}>
          <h2 id={`${inputId}-title`} className="prt__calc-title">
            Work out your cost
          </h2>
          <table className="prt__table prt__calc-table">
            <tbody>
              <tr>
                <th scope="row">
                  <label htmlFor={inputId} className="prt__label prt__calc-label">
                    Your messages
                  </label>
                  <input
                    id={inputId}
                    className="prt__input"
                    type="number"
                    inputMode="numeric"
                    // min is the step base: 0 keeps the arrow keys on multiples of 250.
                    min={0}
                    max={MAX_MESSAGES}
                    step={250}
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                  />
                </th>
                {rows.map((row) => (
                  <td key={row.platform} className="prt__num">
                    <span className="prt__calc-channel">{row.name}</span>
                    <output htmlFor={inputId} className="prt__total" aria-live="polite">
                      {row.total}
                    </output>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          {calcNote && <p className="prt__calc-note">{calcNote}</p>}
        </section>

        {converted && bands.length > 0 && (
          <p className="prt__fx" role="status">
            Prices in {shown.code} are approximate, converted at {describeRate(shown.code, factor)}
            {describeDate(fx?.updatedAt ?? "") ? ` (rate of ${describeDate(fx!.updatedAt)})` : ""}. You
            are billed in Zambian kwacha, so the amount you pay in {shown.code} depends on your bank or
            mobile money rate.{" "}
            <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">
              Rates by ExchangeRate-API
            </a>
          </p>
        )}

        <div className="prt__foot">
          <p className="prt__footnote">{footnote}</p>
          <div className="prt__ctas">
            <SignUpLink className="prt-btn prt-btn--primary" ariaLabel="Get started with BalloAds">
              Get Started
              <CircleArrow />
            </SignUpLink>
            <Link href="/live-chat" className="prt-btn prt-btn--light">
              Contact us
              <CircleArrow />
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
