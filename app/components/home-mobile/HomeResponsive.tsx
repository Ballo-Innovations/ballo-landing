"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";

/**
 * Picks the phone home page or the desktop one (flag `mobileHome`).
 *
 * The server picks the first tree from the user agent (page.tsx), so a phone
 * downloads only the phone page and a computer only the desktop one: putting
 * both in the HTML and hiding one with CSS still made phones fetch the
 * desktop page's eager images. Straight after hydration the real width
 * decides, so a phone in landscape, a narrow desktop window or a tablet
 * crossing the breakpoint ends up on the right page, and rotating or resizing
 * swaps it again.
 */
export const MOBILE_HOME_QUERY = "(max-width: 767.98px)";

type Mode = "mobile" | "desktop";

export default function HomeResponsive({
  initial,
  mobile,
  desktop,
}: {
  initial: Mode;
  mobile: ReactNode;
  desktop: ReactNode;
}) {
  const [mode, setMode] = useState<Mode>(initial);

  useLayoutEffect(() => {
    const mq = window.matchMedia(MOBILE_HOME_QUERY);
    const apply = () => setMode(mq.matches ? "mobile" : "desktop");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return <>{mode === "mobile" ? mobile : desktop}</>;
}
