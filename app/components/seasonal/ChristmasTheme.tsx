"use client";

/**
 * Christmas theme for the marketing site, switched on from the CMS (site setting
 * `christmas_theme`, see lib/christmasTheme.ts). Everything festive lives in
 * this folder: the component draws its own layers over the header and sets
 * <html data-xmas="on">, and christmas.css styles only under that attribute.
 * With the setting off nothing here renders and the page is untouched.
 *
 * What it does:
 *  - light snow falls around the nav bar;
 *  - snow caps sit on every pill (logo, menu, Book a demo, Sign in) and a
 *    Santa hat (a photo, with a swinging pom-pom) sits on the logo, all there
 *    from the first paint, with no waiting for a scroll;
 *  - on the home page the hero carousel also swaps to its Christmas photos
 *    (HomeClient, through useChristmasActive).
 * The nav decoration is on every page; the photos are home only.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { readReviewChoice, resolveChristmas } from "@/lib/christmasTheme";
import "./christmas.css";

export const XMAS_EVENT = "balloads:xmas";

/**
 * Whether the theme is showing. Starts from the server's CMS value, so the
 * first paint is already right, then follows a `?xmas=` review override.
 */
export function useChristmasActive(serverOn: boolean): boolean {
  const [on, setOn] = useState(serverOn);
  useEffect(() => {
    const read = () => {
      const v = document.documentElement.dataset.xmas;
      setOn(v === undefined ? serverOn : v === "on");
    };
    read();
    window.addEventListener(XMAS_EVENT, read);
    return () => window.removeEventListener(XMAS_EVENT, read);
  }, [serverOn]);
  return on;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/* ------------------------------------------------- measured page anchors */

type Box = { left: number; top: number; width: number; height: number };

/**
 * Viewport rects of page elements, kept current through scroll, resize and
 * size changes. The header is fixed, so these mostly stand still.
 */
function useRects(selectors: string[], enabled: boolean, resetKey: string): (Box | null)[] {
  const key = selectors.join("|");
  const [rects, setRects] = useState<(Box | null)[]>(() => selectors.map(() => null));

  useLayoutEffect(() => {
    if (!enabled) return;
    const list = key.split("|");
    let raf = 0;
    const measure = () => {
      raf = 0;
      setRects((prev) => {
        const next = list.map((sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return null;
          return { left: r.left, top: r.top, width: r.width, height: r.height };
        });
        const same = next.every((b, i) => {
          const p = prev[i];
          if (!b || !p) return b === p;
          return (
            Math.abs(b.left - p.left) < 0.5 &&
            Math.abs(b.top - p.top) < 0.5 &&
            Math.abs(b.width - p.width) < 0.5 &&
            Math.abs(b.height - p.height) < 0.5
          );
        });
        return same ? prev : next;
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    const ro = new ResizeObserver(schedule);
    list.forEach((sel) => {
      const el = document.querySelector(sel);
      if (el) ro.observe(el);
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The header settles after fonts and its own entrance; re-measure then.
    const late = window.setTimeout(schedule, 900);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.clearTimeout(late);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key, enabled, resetKey]);

  return rects;
}

/** Snow caps only sit on pills, not on the round menu button. */
const isPill = (b: Box | null): b is Box => Boolean(b && b.width > b.height * 1.3);

/* ------------------------------------------------------- nav snowfall */

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number; landed: number };

/**
 * A short band of light snow over the header. Flakes that reach the top of a
 * pill stop there and melt into the settled snow; the rest fade out just
 * below the bar. Paused while the tab is hidden, absent under reduced motion.
 */
function NavSnowfall({ pills, bandHeight }: { pills: Box[]; bandHeight: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pillsRef = useRef(pills);
  useEffect(() => {
    pillsRef.current = pills;
  }, [pills]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = performance.now();
    const h = bandHeight;

    // Flakes start above the pills so none is ever drawn across one.
    const skyHeight = () => {
      const tops = pillsRef.current.map((p) => p.top);
      return Math.max(4, tops.length ? Math.min(...tops) - 2 : h * 0.3);
    };
    const make = (y?: number): Flake => {
      const depth = Math.random();
      return {
        x: Math.random() * w,
        y: y ?? Math.random() * skyHeight(),
        r: 0.6 + depth * 0.9,
        vy: 7 + depth * 10,
        sway: 3 + depth * 6,
        phase: Math.random() * Math.PI * 2,
        a: 0.16 + depth * 0.24,
        landed: 0,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(18, Math.max(5, w / 90)));
      flakes = Array.from({ length: count }, () => make());
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      const t = now / 1000;
      for (const f of flakes) {
        if (f.landed > 0) {
          // Settled on a pill: hold still and melt into the cap.
          f.landed -= dt;
          if (f.landed <= 0) {
            Object.assign(f, make(-4));
            continue;
          }
          ctx.globalAlpha = f.a * (f.landed / 0.7);
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        const x = f.x + Math.sin(f.phase + t * 0.9) * f.sway;
        f.y += f.vy * dt;
        const pill = pillsRef.current.find((p) => x > p.left + p.height * 0.35 && x < p.left + p.width - p.height * 0.35);
        if (pill && f.y >= pill.top - 1 && f.y <= pill.top + 6) {
          f.x = x;
          f.y = pill.top - f.r * 0.4;
          f.landed = 0.7;
        } else if ((pill && f.y > pill.top + 6 && f.y < pill.top + pill.height) || f.y > h + 4) {
          // Swayed into a pill below its top edge, or past the band: start over.
          Object.assign(f, make(-4));
          continue;
        }
        // Fade out over the last stretch of the band.
        const fade = Math.min(1, Math.max(0, (h - f.y) / 26));
        ctx.globalAlpha = f.a * fade;
        ctx.beginPath();
        ctx.arc(f.landed > 0 ? f.x : x, f.y, f.r, 0, Math.PI * 2);
        // (a flake that just landed is drawn where it settled)
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", start);
    };
  }, [bandHeight]);

  return <canvas ref={ref} className="xmas-nav-snow" aria-hidden="true" />;
}

/* ------------------------------------------------------------ snow caps */

/**
 * A rounded snow ridge for a pill's top edge: thick in the middle, thinning
 * where it drapes over the rounded ends, with a pale shaded underside and
 * two icicles.
 */
function SnowCap({ box }: { box: Box }) {
  const w = box.width;
  const inset = Math.min(box.height * 0.32, 18);
  const { top, under, drips } = useMemo(() => {
    const span = w - inset * 2;
    const n = Math.max(3, Math.round(span / 42));
    const step = span / n;
    const base = 15;
    const pts: string[] = [`M ${inset - 4} ${base + 2}`, `C ${inset - 2} ${base - 4}, ${inset + 4} 8, ${inset + step * 0.35} 6`];
    for (let i = 1; i <= n; i++) {
      const x = inset + i * step;
      const crest = i === n ? base - 3 : 3 + ((i * 7919) % 4);
      pts.push(`S ${x - step * 0.4} ${crest - 2}, ${x} ${crest + (i === n ? 0 : 2)}`);
    }
    pts.push(`C ${w - inset + 2} ${base - 2}, ${w - inset + 4} ${base}, ${w - inset + 4} ${base + 2}`);
    const d1 = inset + span * 0.22;
    const d2 = inset + span * 0.71;
    const bottom = ` L ${w - inset + 4} ${base + 2} Q ${(w + d2) / 2} ${base + 6}, ${d2 + 6} ${base + 4} L ${d2 + 1} ${base + 4.5} Q ${(d1 + d2) / 2} ${base + 7}, ${d1 + 5} ${base + 4} L ${d1} ${base + 4.5} Q ${(inset + d1) / 2} ${base + 6}, ${inset - 4} ${base + 2} Z`;
    return {
      top: pts.join(" ") + bottom,
      under: `M ${inset} ${base + 1} Q ${w / 2} ${base + 8}, ${w - inset} ${base + 1}`,
      drips: [`M ${d1} ${base + 3} q 2.5 10 5 0 Z`, `M ${d2 + 1} ${base + 3} q 2.5 8 5 0 Z`],
    };
  }, [w, inset]);
  return (
    <svg
      className="xmas-cap"
      width={w}
      height={28}
      viewBox={`0 0 ${w} 28`}
      style={{ left: box.left, top: box.top - 12 }}
      aria-hidden="true"
    >
      <path className="xmas-cap__snow" d={top} fill="#ffffff" />
      <path className="xmas-cap__shade" d={under} fill="none" stroke="#c9dbff" strokeWidth="2.2" strokeLinecap="round" />
      {drips.map((d) => (
        <path key={d} className="xmas-cap__drip" d={d} fill="#ffffff" />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------ santa hat */

/*
 * Photo hat (public/seasonal/santa-hat.webp, 900x717 original), from the
 * 21st.dev "Santa Hat Avatar" component. The pom-pom is cut out of the main
 * image with one clip-path and drawn again on its own with another, so it can
 * swing from where it hangs. It is on the logo from the first paint; the
 * pom-pom swings once on load and the hat nods when the logo is hovered.
 */
const HAT_SRC = "/seasonal/santa-hat.webp";
const HAT_ASPECT = 900 / 717;
const HAT_TAIL_CLIP = "78.2% 53.5%, 93% 45%, 102% 45%, 102% 102%, 70% 102%, 70% 80%, 76.5% 74.5%, 78.2% 70%";
const HAT_TAIL_HOLE = "79.45% 56.9%, 94.25% 48.4%, 102% 48.4%, 102% 102%, 73% 102%, 73% 83%, 79% 77.5%, 80% 71%";
const HAT_BODY_CLIP = `polygon(evenodd, -4% -4%, 104% -4%, 104% 104%, -4% 104%, -4% -4%, ${HAT_TAIL_HOLE}, ${HAT_TAIL_HOLE.split(",")[0]})`;

function SantaHat({ box }: { box: Box }) {
  const [nods, setNods] = useState(0);

  // Nod when a mouse comes onto the logo (the decoration layer itself takes no
  // pointer events, so listen on the logo pill).
  useEffect(() => {
    const pill = document.querySelector(".header__pill--logo");
    if (!pill) return;
    const nod = (e: Event) => {
      if ((e as PointerEvent).pointerType === "mouse") setNods((n) => n + 1);
    };
    pill.addEventListener("pointerenter", nod);
    return () => pill.removeEventListener("pointerenter", nod);
  }, []);

  const size = Math.max(30, box.height);
  // Phones have a smaller mark, so the hat is a touch bigger relative to it.
  const width = size * (size < 45 ? 1.12 : 1.02);
  const height = width / HAT_ASPECT;
  // Brim anchor (38% / 72% of the image) sits a little right of the mark's
  // middle, near its top, so the hat reads as worn by the "a".
  const left = box.left + size * 0.5 - width * 0.38;
  const top = box.top + size * 0.27 - height * 0.72;

  return (
    <span
      key={nods}
      className="xmas-hat"
      data-nod={nods > 0 ? "1" : undefined}
      style={{ left, top: Math.max(2, top), width, height }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative layer, clipped in two */}
      <img src={HAT_SRC} alt="" draggable={false} style={{ clipPath: HAT_BODY_CLIP }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="xmas-hat__tail" src={HAT_SRC} alt="" draggable={false} style={{ clipPath: `polygon(${HAT_TAIL_CLIP})` }} />
    </span>
  );
}

/* ------------------------------------------------------------------ root */

export function ChristmasTheme({ cmsOn }: { cmsOn: boolean }) {
  const pathname = usePathname();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(cmsOn);

  useEffect(() => {
    setActive(resolveChristmas(cmsOn, readReviewChoice()));
  }, [cmsOn]);

  const on = active;

  useEffect(() => {
    const root = document.documentElement;
    if (on) root.dataset.xmas = "on";
    else root.dataset.xmas = "off";
    window.dispatchEvent(new Event(XMAS_EVENT));
    return () => {
      delete root.dataset.xmas;
      window.dispatchEvent(new Event(XMAS_EVENT));
    };
  }, [on, pathname]);

  // Pages change under the fixed header, so measure again after navigation.
  // Book a demo and Sign in share `.header__auth-signin`, so each is named by
  // its own class: a plain `.header__auth-signin` only ever found Book a demo.
  const [logoPill, navPill, demoPill, signInPill, logoMark, header] = useRects(
    [
      ".header__pill--logo",
      ".header__pill--nav",
      ".header__auth-demo",
      ".header__auth-menu .header__auth-signin",
      ".header__logo-mark",
      ".header__bar",
    ],
    on,
    pathname,
  );

  if (!on) return null;
  const pills = [logoPill, navPill, demoPill, signInPill].filter(isPill);
  const bandHeight = header ? Math.round(header.top + header.height + 34) : 0;

  return (
    <div className="xmas-chrome" aria-hidden="true">
      {!reduced && bandHeight > 0 ? <NavSnowfall pills={pills} bandHeight={bandHeight} /> : null}
      {pills.map((p, i) => (
        <SnowCap key={i} box={p} />
      ))}
      {logoMark ? <SantaHat box={logoMark} /> : null}
    </div>
  );
}
