"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { StaticImageData } from "next/image";
import type { LucideIcon } from "lucide-react";

export type PinFeature = {
  text: string;
  Icon: LucideIcon;
  tone: "dark" | "light";
  blurb: string;
  screen: { src: StaticImageData; alt: string };
};

/**
 * Phone Features opener (flag `mobileFeaturesV2`, option "P3, one ring",
 * 2026-12-24 review). One pinned stage: the heading zooms in over a large
 * faint ring with floating feature icons; the words and icons then scroll
 * away while the same ring shrinks round the phone and becomes the progress
 * bar for the eight features.
 */
const ZOOM = 700;
const HAND = 400;
const FLOAT: [number, string, string, number][] = [
  [0, "6%", "8%", 0],
  [4, "74%", "6%", 1.2],
  [2, "80%", "66%", 2.1],
  [5, "4%", "72%", 0.6],
  [7, "42%", "86%", 1.6],
];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export default function FeaturesMobilePin({ features, frame }: { features: PinFeature[]; frame: StaticImageData }) {
  const stage = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const q = <T extends Element>(s: string) => root.querySelector(s) as T;
    const st = q<HTMLElement>(".fm2__st");
    const ov = q<HTMLElement>(".fm2__ov");
    const h = q<HTMLElement>(".fm2__title");
    const p = q<HTMLElement>(".fm2__lead");
    const rb = q<HTMLElement>(".fm2__ringbox");
    const ph = q<HTMLElement>(".fm2__phone");
    const trk = q<SVGCircleElement>(".fm2__trk");
    const rd = q<SVGCircleElement>(".fm2__rider");
    const below = q<HTMLElement>(".fm2__below");
    const icons = Array.from(root.querySelectorAll<HTMLElement>(".fm2__ico"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cur = -1;
    let raf = 0;

    const update = () => {
      raf = 0;
      const s = Math.max(0, -root.getBoundingClientRect().top);
      const vh = window.innerHeight;
      const t = reduced ? 1 : clamp(s / ZOOM);
      const e = ease(clamp(t / 0.55));
      const b = clamp((t - 0.45) / 0.4);
      h.style.transform = `scale(${(1.3 - 0.3 * e).toFixed(3)}) translateY(${((1 - e) * 80).toFixed(1)}px)`;
      p.style.opacity = String(b);
      p.style.transform = `translateY(${((1 - b) * 24).toFixed(1)}px)`;
      const iconOpacity = (Math.min(1, 0.35 + e) * (1 - 0.82 * b)).toFixed(3);
      icons.forEach((n) => (n.style.opacity = iconOpacity));

      const k = ease(clamp((s - ZOOM) / HAND));
      ov.style.transform = `translateY(${(-k * vh * 0.9).toFixed(1)}px)`;
      ov.style.opacity = String(1 - clamp(((s - ZOOM) / HAND) * 1.4));
      ov.style.visibility = k >= 1 ? "hidden" : "visible";

      // The ring starts large and centred behind the words, then settles round the phone.
      const sr = st.getBoundingClientRect();
      const dy = sr.height / 2 - (rb.offsetTop + rb.offsetHeight / 2);
      const s0 = (Math.min(window.innerWidth * 1.5, 640) * 0.38) / (rb.offsetWidth * 0.4);
      rb.style.transform = `translateY(${((1 - k) * dy).toFixed(1)}px) scale(${(s0 - (s0 - 1) * k).toFixed(3)})`;
      rb.style.opacity = ((0.3 + 0.25 * e) * (1 - 0.5 * b) * (1 - k) + k).toFixed(3);
      ph.style.opacity = String(k);
      ph.style.transform = `translateY(${((1 - k) * 40).toFixed(1)}%)`;
      below.style.opacity = String(k);

      const span = root.offsetHeight - vh - ZOOM - HAND;
      const prog = Math.min(0.999, clamp((s - ZOOM - HAND) / span));
      const fill = Math.max(0.02, prog);
      trk.style.strokeDashoffset = String(k * (1 - fill));
      trk.style.strokeWidth = String(11 - 2 * (1 - k));
      const a = -Math.PI / 2 + fill * 2 * Math.PI;
      rd.setAttribute("cx", (50 + 40 * Math.cos(a)).toFixed(2));
      rd.setAttribute("cy", (50 + 40 * Math.sin(a)).toFixed(2));
      rd.style.opacity = String(k);

      const i = Math.floor(prog * features.length);
      if (i !== cur) {
        cur = i;
        setActive(i);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    setReady(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [features.length]);

  const f = features[active];
  const ActiveIcon = f.Icon;

  return (
    <section ref={stage} className={`fm2${ready ? " is-ready" : ""}`} aria-labelledby="fm2-title">
      <div className="fm2__st">
        <div className="fm2__ringbox">
          <span className="fm2__glow" aria-hidden="true" />
          <svg className="fm2__ring" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <linearGradient id="fm2-rg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#d0e4e4" />
                <stop offset="1" stopColor="#020055" />
              </linearGradient>
            </defs>
            <circle className="fm2__bg" cx="50" cy="50" r="40" />
            <circle className="fm2__trk" cx="50" cy="50" r="40" pathLength={1} transform="rotate(-90 50 50)" />
            <circle className="fm2__rider" r="3.2" cx="50" cy="10" />
          </svg>
          <div className="fm2__phone" aria-live="polite" aria-label={`${f.text}: app preview`}>
            <div className="fm2__screen">
              {features.map((x, i) => (
                <Image
                  key={x.text}
                  src={x.screen.src}
                  alt={i === active ? x.screen.alt : ""}
                  aria-hidden={i !== active}
                  sizes="40vw"
                  priority={i === 0}
                  className={i === active ? "is-on" : undefined}
                />
              ))}
            </div>
            <Image src={frame} alt="" aria-hidden="true" priority sizes="70vw" className="fm2__frame" />
          </div>
        </div>
        <div className="fm2__below">
          <div className="fm2__slot">
            <span key={f.text} className={`fm2__pill fm2__pill--${f.tone}`}>
              <i aria-hidden="true">
                <ActiveIcon strokeWidth={2} />
              </i>
              <span>{f.text}</span>
            </span>
          </div>
          <p className="fm2__blurb">{f.blurb}</p>
        </div>

        <div className="fm2__ov">
          {FLOAT.map(([i, x, y, d]) => {
            const g = features[i];
            const Icon = g.Icon;
            return (
              <span
                key={g.text}
                className={`fm2__ico fm2__pill--${g.tone}`}
                style={{ left: x, top: y, animationDelay: `-${d}s` }}
                aria-hidden="true"
              >
                <i>
                  <Icon strokeWidth={2} />
                </i>
              </span>
            );
          })}
          <h1 id="fm2-title" className="fm2__title">
            <span>Everything You Need to Grow</span>
          </h1>
          <p className="fm2__lead">
            Eight tools in one platform, from bulk SMS and WhatsApp to AI copy and real-time analytics. Scroll to
            see each one at work.
          </p>
        </div>
      </div>
    </section>
  );
}
