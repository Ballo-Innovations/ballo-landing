/**
 * Corrects every misspelling of our name Brutus has produced ("Balloon Ads", "BalloonAds",
 * "Ball oAds"). Brutus corrects it too; this is the last check before a visitor reads it.
 * The domain and email addresses are left alone.
 */
const BRAND_VARIANTS =
  /(?<![\p{L}\p{N}@./_-])bal+[\s\u200B-\u200D\u2060]*o+n?s?[\s\u200B-\u200D\u2060\-\u2010-\u2015_]*ads(?![\p{L}\p{N}_@]|\.com)/giu;

export function fixBrandName(text: string): string {
  return text.replace(BRAND_VARIANTS, "BalloAds");
}
