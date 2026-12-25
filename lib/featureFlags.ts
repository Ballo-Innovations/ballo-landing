/**
 * Per-environment feature flags. See docs/feature-promotion.md.
 */

export type FeatureName =
  | "cmsContent"
  | "siteAssistant"
  | "whyFeatureChips"
  | "whoStackSpread"
  | "whoCurvedRow"
  | "whoCards"
  | "whoConnected"
  | "whoRoll"
  | "whoHoverList"
  | "whoCoverflow"
  | "blogCoverflow"
  | "tubesCursor"
  | "legalPages"
  | "bookDemo"
  | "subscriptionPages"
  | "trustedLockScreen"
  | "sectionTitles"
  | "defaultPageBg"
  | "whySilk"
  | "trustedEntrance"
  | "businessDesign"
  | "guidesCarousel"
  | "professionalDesign"
  | "howItWorksDesign"
  | "pricingRateTable"
  | "pricingCurrencies"
  | "brutusStage"
  | "mobileHome"
  | "tabletHome"
  | "mobileHomeV2"
  | "mobileHeroParallax"
  | "mobileHideDock"
  | "mobileAboutArt"
  | "mobileFeaturesV2"
  | "mobileHeroPin"
  | "mobileAboutNoTubes"
  | "xmasSplash";

const STORAGE_KEY = "balloads.feature-overrides";

const FEATURE_ALIASES: Record<string, FeatureName> = {
  cms: "cmsContent",
  cmscontent: "cmsContent",
  brutus: "siteAssistant",
  siteassistant: "siteAssistant",
  chips: "whyFeatureChips",
  whychips: "whyFeatureChips",
  whyfeaturechips: "whyFeatureChips",
  stack: "whoStackSpread",
  whostack: "whoStackSpread",
  whostackspread: "whoStackSpread",
  curved: "whoCurvedRow",
  whocurved: "whoCurvedRow",
  whocurvedrow: "whoCurvedRow",
  cards: "whoCards",
  whocards: "whoCards",
  connected: "whoConnected",
  whoconnected: "whoConnected",
  roll: "whoRoll",
  whoroll: "whoRoll",
  hoverlist: "whoHoverList",
  whohoverlist: "whoHoverList",
  coverflow: "whoCoverflow",
  whocoverflow: "whoCoverflow",
  blogcoverflow: "blogCoverflow",
  tubes: "tubesCursor",
  tubescursor: "tubesCursor",
  legal: "legalPages",
  legalpages: "legalPages",
  lockscreen: "trustedLockScreen",
  trustedlockscreen: "trustedLockScreen",
  titles: "sectionTitles",
  sectiontitles: "sectionTitles",
  pagebg: "defaultPageBg",
  defaultpagebg: "defaultPageBg",
  silk: "whySilk",
  whysilk: "whySilk",
  entrance: "trustedEntrance",
  trustedentrance: "trustedEntrance",
  business: "businessDesign",
  businessdesign: "businessDesign",
  guides: "guidesCarousel",
  guidescarousel: "guidesCarousel",
  professional: "professionalDesign",
  professionaldesign: "professionalDesign",
  hiw: "howItWorksDesign",
  howitworks: "howItWorksDesign",
  howitworksdesign: "howItWorksDesign",
  pricing: "pricingRateTable",
  ratetable: "pricingRateTable",
  pricingratetable: "pricingRateTable",
  currency: "pricingCurrencies",
  currencies: "pricingCurrencies",
  pricingcurrencies: "pricingCurrencies",
  brutusstage: "brutusStage",
  robot: "brutusStage",
};

/**
 * Each flag's environment value, read through a LITERAL `process.env.X`.
 *
 * The literal matters, and is the whole reason this is a map of values rather
 * than the map of variable NAMES it used to be. Next.js substitutes
 * `process.env.NEXT_PUBLIC_FOO` into the client bundle as text at build time;
 * it cannot substitute `process.env[someExpression]`, which ships as a real
 * property access on a `process.env` that, in the browser, holds nothing. So
 * the old lookup read `undefined` for every flag in every deployed build, and
 * each one silently fell back to its default — which is `false` outside
 * development. Setting `NEXT_PUBLIC_FEATURE_*` in Vercel did nothing at all,
 * and the only thing that ever turned a flag on in production was the
 * `?features=` override below.
 *
 * Written out one line per flag because that is what makes them literals.
 * Adding a flag means adding its line here; there is no way to derive them.
 */
const FEATURE_ENV_VALUES: Record<FeatureName, string | undefined> = {
  cmsContent: process.env.NEXT_PUBLIC_FEATURE_CMS_CONTENT,
  siteAssistant: process.env.NEXT_PUBLIC_FEATURE_SITE_ASSISTANT,
  whyFeatureChips: process.env.NEXT_PUBLIC_FEATURE_WHY_FEATURE_CHIPS,
  whoStackSpread: process.env.NEXT_PUBLIC_FEATURE_WHO_STACK_SPREAD,
  whoCurvedRow: process.env.NEXT_PUBLIC_FEATURE_WHO_CURVED_ROW,
  whoCards: process.env.NEXT_PUBLIC_FEATURE_WHO_CARDS,
  whoConnected: process.env.NEXT_PUBLIC_FEATURE_WHO_CONNECTED,
  whoRoll: process.env.NEXT_PUBLIC_FEATURE_WHO_ROLL,
  whoHoverList: process.env.NEXT_PUBLIC_FEATURE_WHO_HOVER_LIST,
  whoCoverflow: process.env.NEXT_PUBLIC_FEATURE_WHO_COVERFLOW,
  blogCoverflow: process.env.NEXT_PUBLIC_FEATURE_BLOG_COVERFLOW,
  tubesCursor: process.env.NEXT_PUBLIC_FEATURE_TUBES_CURSOR,
  legalPages: process.env.NEXT_PUBLIC_FEATURE_LEGAL_PAGES,
  // Demo booking (/book-demo, the modal, /api/demo/*), from balloads-classic.
  // Already true in Production; no ?features= alias on purpose, as on classic.
  bookDemo: process.env.NEXT_PUBLIC_FEATURE_BOOK_DEMO,
  // /subscription and its form. The form only saves to the visitor's own
  // browser and never reaches the business, so it stays off until it posts to
  // the backend's public subscribe route.
  subscriptionPages: process.env.NEXT_PUBLIC_FEATURE_SUBSCRIPTION_PAGES,
  // Phones (under 768px) get a plain stacked home page with swipe rows instead
  // of the pinned scroll story (George picked option B, 2026-12-23). Read on
  // the server only, so no localStorage override applies.
  mobileHome: process.env.NEXT_PUBLIC_FEATURE_MOBILE_HOME,
  // With mobileHome: tablets (768-1199px) get the stacked home page too
  // (George, 2026-12-23). Server-only, like mobileHome.
  tabletHome: process.env.NEXT_PUBLIC_FEATURE_TABLET_HOME,
  // With mobileHome: the second phone design (poster hero, pinned About and
  // Why, card fan, Brutus film, quote marquee, logo carousel, desktop closing;
  // 2026-12-24 review). Server-only, like mobileHome.
  mobileHomeV2: process.env.NEXT_PUBLIC_FEATURE_MOBILE_HOME_V2,
  // With mobileHomeV2: the person sits in front of the hero heading and the
  // heading scrolls out from behind them (George, 2026-12-24, option 6).
  mobileHeroParallax: process.env.NEXT_PUBLIC_FEATURE_MOBILE_HERO_PARALLAX,
  // With mobileHomeV2: no sign-up bar at the bottom of the phone page.
  mobileHideDock: process.env.NEXT_PUBLIC_FEATURE_MOBILE_HIDE_DOCK,
  // With mobileHomeV2: hero blends into the page background and What We're
  // About carries the desktop closing scene (tubes + glass icons) as a still.
  mobileAboutArt: process.env.NEXT_PUBLIC_FEATURE_MOBILE_ABOUT_ART,
  // Phone Features: pinned header and one ring that becomes the progress bar.
  mobileFeaturesV2: process.env.NEXT_PUBLIC_FEATURE_MOBILE_FEATURES_V2,
  // With mobileHeroParallax: hero holds until the hidden heading lines show; no channel icons.
  mobileHeroPin: process.env.NEXT_PUBLIC_FEATURE_MOBILE_HERO_PIN,
  // With mobileAboutArt: What We're About keeps the glass icons but drops the tubes.
  mobileAboutNoTubes: process.env.NEXT_PUBLIC_FEATURE_MOBILE_ABOUT_NO_TUBES,
  trustedLockScreen: process.env.NEXT_PUBLIC_FEATURE_TRUSTED_LOCK_SCREEN,
  sectionTitles: process.env.NEXT_PUBLIC_FEATURE_SECTION_TITLES,
  defaultPageBg: process.env.NEXT_PUBLIC_FEATURE_DEFAULT_PAGE_BG,
  whySilk: process.env.NEXT_PUBLIC_FEATURE_WHY_SILK,
  trustedEntrance: process.env.NEXT_PUBLIC_FEATURE_TRUSTED_ENTRANCE,
  businessDesign: process.env.NEXT_PUBLIC_FEATURE_BUSINESS_DESIGN,
  guidesCarousel: process.env.NEXT_PUBLIC_FEATURE_GUIDES_CAROUSEL,
  professionalDesign: process.env.NEXT_PUBLIC_FEATURE_PROFESSIONAL_DESIGN,
  howItWorksDesign: process.env.NEXT_PUBLIC_FEATURE_HOW_IT_WORKS_DESIGN,
  pricingRateTable: process.env.NEXT_PUBLIC_FEATURE_PRICING_RATE_TABLE,
  pricingCurrencies: process.env.NEXT_PUBLIC_FEATURE_PRICING_CURRENCIES,
  brutusStage: process.env.NEXT_PUBLIC_FEATURE_BRUTUS_STAGE,
  // Christmas splash: the logo gets a Santa hat dropped on it before the page
  // shows. Also needs the CMS christmas_theme switch. Read on the server.
  xmasSplash: process.env.NEXT_PUBLIC_FEATURE_XMAS_SPLASH,
};

const ALL_FEATURES = Object.keys(FEATURE_ENV_VALUES) as FeatureName[];

export function resolveFlag(input: {
  stored?: boolean | null;
  env?: string | boolean | null;
  defaultEnabled: boolean;
}): boolean {
  if (typeof input.stored === "boolean") return input.stored;
  if (input.env === true || input.env === "true" || input.env === "1") return true;
  if (input.env === false || input.env === "false" || input.env === "0") return false;
  return input.defaultEnabled;
}

function seedOverridesFromUrl(): void {
  if (typeof window === "undefined") return;
  const raw = new URLSearchParams(window.location.search).get("features");
  if (!raw) return;
  const overrides = readOverrides();
  const requested = raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  for (const entry of requested) {
    if (entry === "all") for (const name of ALL_FEATURES) overrides[name] = true;
    else if (entry === "none") for (const name of ALL_FEATURES) overrides[name] = false;
    else {
      const name = FEATURE_ALIASES[entry];
      if (name) overrides[name] = true;
    }
  }
  writeOverrides(overrides);
}

function readOverrides(): Partial<Record<FeatureName, boolean>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object") return {};
    const overrides: Partial<Record<FeatureName, boolean>> = {};
    for (const name of ALL_FEATURES) {
      const value = (parsed as Record<string, unknown>)[name];
      if (typeof value === "boolean") overrides[name] = value;
    }
    return overrides;
  } catch {
    return {};
  }
}

function writeOverrides(overrides: Partial<Record<FeatureName, boolean>>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    /* ignore */
  }
}

seedOverridesFromUrl();

const overrides = readOverrides();
const defaultEnabled = process.env.NODE_ENV === "development";

export const featureFlags: Record<FeatureName, boolean> = Object.freeze(
  Object.fromEntries(
    ALL_FEATURES.map((name) => [
      name,
      resolveFlag({
        stored: overrides[name] ?? null,
        env: FEATURE_ENV_VALUES[name],
        defaultEnabled,
      }),
    ]),
  ) as Record<FeatureName, boolean>,
);

export function isFeatureEnabled(name: FeatureName): boolean {
  return featureFlags[name];
}
