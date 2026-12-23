"use client";

/**
 * Christmas splash: the first thing a visitor sees while the theme is on.
 * The BalloAds mark fades up on the hero blue, a Santa hat drops onto it in
 * falling snow, then the splash fades away to the page.
 *
 * - Behind the `xmasSplash` flag AND the CMS `christmas_theme` switch (or a
 *   `?xmas=on` review override, see lib/christmasTheme.ts).
 * - Once per browser session. `?splash=1` shows it again for review.
 * - Rendered by the server so it is in the first paint; an inline script hides
 *   it before paint for visitors who already saw it this session.
 * - Skip button, Escape or a click anywhere closes it; it never stays longer
 *   than MAX_MS even if images fail to load.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { SantaHatLogo } from "@/app/components/ui/santa-hat-logo";
import { useChristmasActive } from "./ChristmasTheme";

const SEEN_KEY = "balloads.xmas-splash-seen";
const HOLD_AFTER_LAND_MS = 1400;
const FADE_MS = 650;
const MAX_MS = 6000;

// The same Santa hat the nav logo wears (ChristmasTheme's SantaHat).
const HAT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="430" viewBox="0 0 50 43"><path d="M6 32 C 9 16, 22 4, 37 6 C 41 7, 45 12, 46 19 C 41 15, 37 16, 36 22 C 35 27, 38 30, 40 33 Z" fill="#d42a35"/><path d="M12 26 C 16 17, 25 10, 34 10" stroke="#ff6b73" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/><rect x="2" y="29" width="42" height="11" rx="5.5" fill="#fff"/><circle cx="45" cy="20" r="5" fill="#fff"/></svg>`;

const toDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
// The BalloAds "a" mark (header logo), recoloured white with its cyan dot
// kept so it reads on the hero blue. 545x640, 21 KB.
const LOGO = "/Assets/christmas/balloads-mark-white.png";
const HAT = toDataUrl(HAT_SVG);

// Brim centre, a little above its bottom edge so the hat sits snugly.
const HAT_ANCHOR = [0.47, 0.86];
// The tip and bobble swing on a hinge where the hat folds over.
const HAT_TAIL = [
  [0.74, 0.1],
  [0.72, 0.6],
  [1.02, 0.66],
  [1.02, 0.02],
  [0.82, 0.0],
];

// Runs before paint: hides the splash for visitors who already saw it.
const PRE_PAINT = `try{var u=new URL(location.href);if(u.searchParams.get("splash")!=="1"&&sessionStorage.getItem("${SEEN_KEY}")==="1")document.documentElement.setAttribute("data-xmas-splash","seen")}catch(e){}`;

type Phase = "show" | "leaving" | "gone";

export function ChristmasSplash({ cmsOn }: { cmsOn: boolean }) {
  const active = useChristmasActive(cmsOn);
  const [phase, setPhase] = useState<Phase>("show");
  const timers = useRef<number[]>([]);
  // Decided once per mount, so a second effect run (React dev mode) doesn't
  // read the "seen" mark the first run just wrote.
  const decided = useRef<boolean | null>(null);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const leave = useCallback(() => {
    setPhase((p) => (p === "show" ? "leaving" : p));
  }, []);

  useEffect(() => {
    if (decided.current === null) {
      const url = new URL(window.location.href);
      const force = url.searchParams.get("splash") === "1";
      if (force) {
        url.searchParams.delete("splash");
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
        document.documentElement.removeAttribute("data-xmas-splash");
      }
      let seen = false;
      try {
        seen = window.sessionStorage.getItem(SEEN_KEY) === "1";
        window.sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        /* storage blocked: show it, it closes on its own */
      }
      decided.current = !seen || force;
    }
    if (!decided.current) {
      setPhase("gone");
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) later(leave, 1200);
    later(leave, MAX_MS);
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, [leave]);

  useEffect(() => {
    if (phase === "leaving") later(() => setPhase("gone"), FADE_MS);
  }, [phase]);

  // Hold the page still and let Escape close it while it is up.
  const showing = active && phase !== "gone";
  useEffect(() => {
    if (!showing) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [showing, leave]);

  if (!active || phase === "gone") return null;

  return (
    <div
      className={`xmas-splash${phase === "leaving" ? " xmas-splash--leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Season's greetings from BalloAds"
      onClick={leave}
    >
      <script dangerouslySetInnerHTML={{ __html: PRE_PAINT }} />
      <SantaHatLogo
        className="xmas-splash__stage"
        src={LOGO}
        hat={HAT}
        alt="BalloAds logo wearing a Santa hat"
        logoSize={0.22}
        logoBase={0.56}
        hatAnchor={HAT_ANCHOR}
        hatTail={HAT_TAIL}
        hatWidth={0.5}
        hatX={0.29}
        hatRotate={-10}
        interactive={false}
        snow={0.8}
        groundLight="rgb(150 180 240)"
        groundShade="rgb(40 82 168)"
        onLand={() => later(leave, HOLD_AFTER_LAND_MS)}
      />
      <div className="xmas-splash__copy">
        <p className="xmas-splash__title">Season&apos;s greetings</p>
        <p className="xmas-splash__text">from everyone at BalloAds</p>
      </div>
      <button
        type="button"
        className="xmas-splash__skip"
        onClick={(e) => {
          e.stopPropagation();
          leave();
        }}
      >
        Skip
      </button>
    </div>
  );
}
