/**
 * When the floating Ask Brutus button gets out of the way on phones.
 *
 * On a narrow screen the button sits over the end of the text lines, so it
 * tucks away while the visitor scrolls down (reading) and comes back when they
 * scroll up (looking for something), near the top of the page, or near the
 * bottom (the footer leaves room for it there). Pure, so it is unit tested;
 * BrutusChatWidget feeds it scroll positions.
 */

/** Widths where the button tucks away: the phone home page's breakpoint. */
export const LAUNCHER_TUCK_QUERY = "(max-width: 767.98px)";

/** Scrolls smaller than this are jitter (momentum, address bar) and change nothing. */
export const TUCK_MIN_DELTA = 8;
/** Within this many px of the top the button always shows. */
export const TUCK_TOP_ZONE = 80;
/** Within this many px of the bottom the button always shows. */
export const TUCK_BOTTOM_ZONE = 160;

export type TuckInput = {
  /** Whether the button is tucked away now. */
  tucked: boolean;
  /** Scroll position at the last decision. */
  lastY: number;
  /** Scroll position now. */
  y: number;
  /** Viewport height. */
  viewport: number;
  /** Full page height (scrollHeight). */
  page: number;
};

/** Returns whether the button should be tucked away after this scroll. */
export function nextTucked({ tucked, lastY, y, viewport, page }: TuckInput): boolean {
  if (y <= TUCK_TOP_ZONE) return false;
  if (y + viewport >= page - TUCK_BOTTOM_ZONE) return false;
  const delta = y - lastY;
  if (Math.abs(delta) < TUCK_MIN_DELTA) return tucked;
  return delta > 0;
}
