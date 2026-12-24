"use client";

/**
 * Christmas splash: the first thing a visitor sees while the theme is on.
 * A glossy BalloAds mark rises in a warm winter-night scene, a Santa hat
 * drops onto its dot in falling snow, then the splash fades to the page.
 *
 * - ChristmasSplashScene is the picture alone (used by /xmas-splash, the
 *   review page with a Replay button).
 * - ChristmasSplash wraps it for the live site: behind the `xmasSplash` flag
 *   AND the CMS `christmas_theme` switch (or `?xmas=on`), once per browser
 *   session, `?splash=1` to see it again. Server-rendered so it is in the first
 *   paint; an inline script hides it before paint if already seen.
 * - Skip button, Escape or a click closes it; never longer than MAX_MS.
 *
 * Hat picture and its anchor/tail numbers come from the 21st.dev demo of the
 * santa-hat-logo component. The 3D mark is rendered from the header logo.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Playfair_Display } from "next/font/google";
import { SantaHatLogo, type SantaHatLogoApi } from "@/app/components/ui/santa-hat-logo";
import { useChristmasActive } from "./ChristmasTheme";

const serif = Playfair_Display({ subsets: ["latin"], style: ["italic"], weight: ["500"], display: "swap" });

const SEEN_KEY = "balloads.xmas-splash-seen";
// Long enough for the hat to tip, flip off and land again before fading.
const HOLD_AFTER_LAND_MS = 5400;
const FADE_MS = 700;
const MAX_MS = 11000;
// After the hat lands it tips, then flips into the air on its own.
const TIP_AFTER_MS = 900;
const TOSS_AFTER_MS = 2300;

const LOGO = "/Assets/christmas/balloads-mark-3d.webp";
const HAT = "/Assets/christmas/santa-hat.webp";
const HAT_ANCHOR = [0.45, 0.5];
const HAT_TAIL = [
  [0.765, 0.615],
  [0.96, 0.54],
  [1.03, 0.54],
  [1.03, 1.03],
  [0.69, 1.03],
  [0.69, 0.77],
  [0.765, 0.72],
];

// Warm out-of-focus lights: [left %, top %, size vw, red?, seconds, delay].
const LIGHTS = [
  [8, 14, 3.2, 0, 3.4, 0],
  [17, 32, 2.4, 1, 4.2, 1.1],
  [6, 58, 3.6, 0, 3.8, 0.4],
  [24, 76, 2.2, 0, 4.6, 2.2],
  [30, 10, 2, 0, 3.6, 0.8],
  [70, 8, 2.4, 0, 4.4, 1.7],
  [84, 22, 3.4, 1, 4, 0.2],
  [92, 48, 2.6, 0, 3.2, 2.6],
  [78, 70, 3, 0, 3.9, 1.4],
  [62, 84, 2, 1, 4.3, 0.6],
  [44, 6, 1.6, 0, 3.7, 1.9],
  [96, 82, 2.2, 0, 4.1, 0.9],
];

type SceneProps = {
  apiRef?: { current: SantaHatLogoApi | null };
  onLand?: () => void;
  /** Bump to replay the title entrance. */
  round?: number;
  interactive?: boolean;
  /** Replay the whole drop this long after it lands (review page). */
  loopAfterMs?: number;
};

export function ChristmasSplashScene({ apiRef, onLand, round = 0, interactive = false, loopAfterMs }: SceneProps) {
  const ownApi = useRef<SantaHatLogoApi | null>(null);
  const api = apiRef ?? ownApi;
  const steps = useRef<number[]>([]);
  const clearSteps = () => {
    steps.current.forEach((id) => window.clearTimeout(id));
    steps.current = [];
  };
  useEffect(() => clearSteps, []);

  // The hat tips and flips by itself; nobody has to click. Only runs on the
  // first landing of each drop (onLand doesn't fire for the toss's landing).
  const landed = () => {
    clearSteps();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      steps.current.push(window.setTimeout(() => api.current?.tip(), TIP_AFTER_MS));
      steps.current.push(window.setTimeout(() => api.current?.toss(), TOSS_AFTER_MS));
      if (loopAfterMs) steps.current.push(window.setTimeout(() => api.current?.replay(), loopAfterMs));
    }
    onLand?.();
  };

  return (
    <div className="xmas-scene">
      <div className="xmas-scene__glow" aria-hidden="true" />
      <div className="xmas-scene__lights" aria-hidden="true">
        {LIGHTS.map((l, i) => (
          <i
            key={i}
            style={
              {
                left: `${l[0]}%`,
                top: `${l[1]}%`,
                "--s": `clamp(18px,${l[2]}vw,${l[2] * 18}px)`,
                "--c": l[3] ? "rgb(255 110 90 / .55)" : "rgb(255 200 120 / .55)",
                "--t": `${l[4]}s`,
                "--d": `${l[5]}s`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="xmas-scene__veil" aria-hidden="true" />
      <SantaHatLogo
        className="xmas-scene__logo"
        src={LOGO}
        hat={HAT}
        alt="BalloAds logo wearing a Santa hat"
        logoSize={0.3}
        logoBase={0.74}
        hatAnchor={HAT_ANCHOR}
        hatTail={HAT_TAIL}
        hatWidth={0.62}
        hatX={0.3}
        hatY={0.05}
        hatRotate={-6}
        interactive={interactive}
        groundLight="rgb(236 240 252)"
        groundShade="rgb(150 166 206)"
        apiRef={api}
        onLand={landed}
      />
      <div className="xmas-scene__copy" key={round}>
        <div className="xmas-scene__eyebrow">Season&apos;s greetings from BalloAds</div>
        <h2 className={`xmas-scene__title ${serif.className}`}>Happy Holidays</h2>
        <p className="xmas-scene__text">Thank you for growing with us this year.</p>
      </div>
    </div>
  );
}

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
    if (reduce) later(leave, 1500);
    later(leave, MAX_MS);
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, [leave]);

  useEffect(() => {
    if (phase === "leaving") later(() => setPhase("gone"), FADE_MS);
  }, [phase]);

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
      <ChristmasSplashScene onLand={() => later(leave, HOLD_AFTER_LAND_MS)} />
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
