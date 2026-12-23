/**
 * Seasonal Christmas theme for the home route.
 *
 * The switch lives in the CMS: Marketing content > Site settings >
 * "Christmas theme", stored as the site setting `christmas_theme`. Anything
 * but "on" (including the setting not existing) leaves the site as it always
 * is. Site settings are cached for CMS_REVALIDATE_SECONDS, so a change shows
 * within about five minutes.
 *
 * For review before switching it on, `?xmas=on` previews the theme in this
 * browser only and `?xmas=off` hides it; `?xmas=clear` goes back to the CMS
 * value.
 */

export const CHRISTMAS_SETTING_KEY = "christmas_theme";

const REVIEW_KEY = "balloads.xmas-review";

export type ReviewChoice = "on" | "off" | null;

/** The CMS value counts as on only when it says so; unknown or missing is off. */
export function isChristmasSettingOn(value: unknown): boolean {
  if (typeof value !== "string") return false;
  return ["on", "true", "1", "yes"].includes(value.trim().toLowerCase());
}

/** A per-browser review choice wins over the CMS value. */
export function resolveChristmas(cmsOn: boolean, review: ReviewChoice): boolean {
  if (review === "on") return true;
  if (review === "off") return false;
  return cmsOn;
}

/** Scroll distance over which the nav snow builds: a few wheel notches. */
export function snowBuildDistance(viewportHeight: number): number {
  return Math.max(180, Math.min(260, viewportHeight * 0.25));
}

/**
 * How much snow has settled on the nav: 0 at the top of the page, 1 after a
 * few scrolls (about a quarter screen, or the bottom of a short page); full
 * straight away on a page too short to scroll. Scrolling back
 * to the top takes it away again.
 */
export function snowBuildFor(scrollY: number, maxScroll: number, viewportHeight: number): number {
  // A page too short to scroll has nowhere to build up, so it gets full snow.
  if (!(maxScroll > 0)) return 1;
  const distance = Math.min(maxScroll, snowBuildDistance(viewportHeight));
  return Math.max(0, Math.min(1, scrollY / distance));
}

/** Reads `?xmas=` once into localStorage, drops it from the URL, returns the choice. */
export function readReviewChoice(): ReviewChoice {
  if (typeof window === "undefined") return null;
  try {
    const url = new URL(window.location.href);
    const param = url.searchParams.get("xmas")?.trim().toLowerCase();
    if (param === "clear" || param === "reset") window.localStorage.removeItem(REVIEW_KEY);
    else if (param === "on" || param === "off") window.localStorage.setItem(REVIEW_KEY, param);
    if (param !== undefined) {
      url.searchParams.delete("xmas");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    const stored = window.localStorage.getItem(REVIEW_KEY);
    if (stored === "on" || stored === "off") return stored;
  } catch {
    /* storage blocked: no review override, the CMS value applies */
  }
  return null;
}
