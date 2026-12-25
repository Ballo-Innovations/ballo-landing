"use client";

import { isFeatureEnabled } from "@/lib/featureFlags";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { features as whyFeatures } from "@/app/components/sections/WhyScrollSection";
import { industries } from "@/app/components/sections/WhoCinematicSection";
import { BRUTUS_FILM } from "@/app/components/sections/BrutusSection";
import { useChristmasActive } from "@/app/components/seasonal/ChristmasTheme";
import type { HomeLogoItem, HomeTestimonialItem } from "@/app/HomeClient";
import { APP_LINKS } from "@/lib/appLinks";
import { withoutBackers } from "@/lib/trustedLockScreen";
import { PageGradient } from "@/app/components/ui/PageGradient";
import { ShinyButton } from "@/app/components/ui/ShinyButton";
import { StoreBadge } from "@/app/components/ui/StoreBadge";

import logoBayport from "@/public/Client Logos/bayport color.png";

import personWhatsapp from "@/public/Assets/10.png";
import personSms from "@/public/Assets/14.png";
import personEmail from "@/public/Assets/11.png";
import personPush from "@/public/Assets/13.png";
import personWhatsappXmas from "@/public/Assets/christmas/woman-phone-santa.png";
import personSmsXmas from "@/public/Assets/christmas/man-phone-santa.png";
import personEmailXmas from "@/public/Assets/christmas/woman-laptop-santa.png";
import personPushXmas from "@/public/Assets/christmas/woman-arms-elf.png";
import iconWhatsapp from "@/public/Assets/home-mobile/ic-wa.png";
import iconSms from "@/public/Assets/home-mobile/ic-sms.png";
import { FloatingGlassIcons } from "@/app/components/ui/FloatingGlassIcons";
import { TubesCursor } from "@/app/components/ui/TubesCursor";
import aboutTubes from "@/public/Assets/home-mobile/about-tubes.webp";
import iconEmail from "@/public/Assets/home-mobile/ic-email.png";
import glassShield from "@/public/Assets/glass-icon-shield.png";
import glassMessages from "@/public/Assets/glass-icon-messeges.png";
import glassCloud from "@/public/Assets/glass-icon-cloud.png";
import glassEmail from "@/public/Assets/glass-icon-email.png";

/**
 * The phone home page, second design (flag `mobileHomeV2`, 2026-12-24 review,
 * mockup `Internal/design-options/mobile-home/c.html`). Sections in order:
 * poster hero with floating photos and channel icons, "What We're About" as a
 * pinned zoom, "Why Choose BalloAds?" as a pinned stack of cards, "Who can use
 * BalloAds?" as a card fan, the Brutus film, testimonials as a two-row marquee
 * of cyan cards, client logos swapping in place, and the desktop's closing
 * section. The page sits on the desktop's colour ramp (PageGradient).
 *
 * Every timer and animation stops off screen, and reduced motion gets the
 * finished state of each section with nothing moving.
 */

const ABOUT =
  "BalloAds is an AI-powered digital advertising platform designed to help businesses and " +
  "organisations connect with the right audience through bulk SMS, targeted message ads, and " +
  "data-driven campaign management. Whether you\u2019re a startup, an enterprise, or a service " +
  "provider, BalloAds gives you the tools to launch impactful marketing campaigns with ease.";

/** Shorter versions of the desktop blurbs, to fit a phone card. */
const WHY_SHORT = [
  "Audiences built from what your contacts actually do, so the right message reaches the right people.",
  "Send to thousands at once without sounding like it. Every message can carry a name or a last order.",
  "Delivery, opens, replies and what each message earned you, while there is still time to change something.",
  "SMS, WhatsApp and email off one contact list. No exports between tools.",
  "Start on a plan that fits what you send today. Pricing moves with your volume.",
];

type Person = { key: string; src: StaticImageData; xmas: StaticImageData };
/** The desktop hero's four people, in its order. */
const PEOPLE: Person[] = [
  { key: "whatsapp", src: personWhatsapp, xmas: personWhatsappXmas },
  { key: "sms", src: personSms, xmas: personSmsXmas },
  { key: "email", src: personEmail, xmas: personEmailXmas },
  { key: "push", src: personPush, xmas: personPushXmas },
];

/** An industry photo from Unsplash at the size it is shown. */
const sized = (src: string, w: number, h: number) =>
  src.replace(/w=\d+/, `w=${w}`).replace(/h=\d+/, `h=${h}`);

const byId = (id: string) => industries.find((i) => i.id === id)?.src ?? industries[0].src;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Calls `fn` with 0..1 progress through a tall pinned track, once per frame. */
function usePinProgress(ref: React.RefObject<HTMLElement | null>, fn: (t: number) => void) {
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      cb.current(run <= 0 ? 1 : Math.min(Math.max(-r.top / run, 0), 1));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/** True while the element is on screen. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>, threshold = 0.2) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
  return on;
}

/* ---------------------------------------------------------------- Hero -- */

// mobileHeroPin: how fast each floating photo rises during the hold, by order.
const THUMB_SPEEDS = [0.45, 0.8, 0.3, 0, 0, 0, 0.95, 0.55, 0.7];

function Hero({ christmas, ctaRef }: { christmas: boolean; ctaRef: React.RefObject<HTMLDivElement | null> }) {
  const reduced = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(stage, 0.1);
  const [active, setActive] = useState(0);
  const parallax = isFeatureEnabled("mobileHeroParallax");
  const section = useRef<HTMLElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  // mobileHeroPin: the hero holds still while the heading slides up and every
  // line hidden behind the person has shown, then the page scrolls on.
  const pin = parallax && isFeatureEnabled("mobileHeroPin");
  const [pinDist, setPinDist] = useState(0);
  const pinRef = useRef(0);

  // Heading rises out from behind the person faster than the page scrolls;
  // the person drifts down and the floating photos fade early.
  useEffect(() => {
    if (!parallax || reduced) return;
    const nodes = [topRef.current, stage.current, thumbsRef.current];
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = section.current;
      if (!el) return;
      const h = el.offsetHeight;
      const d = pinRef.current;
      const raw = Math.max(window.scrollY, 0);
      const held = Math.min(raw, d);
      const y = Math.min(Math.max(raw - d, 0), h);
      const p = y / h;
      if (topRef.current) topRef.current.style.transform = `translate3d(0, ${-held - y * 0.7}px, 0)`;
      if (stage.current) stage.current.style.transform = `translate3d(0, ${y * 0.2}px, 0)`;
      if (thumbsRef.current && pin) {
        // Each photo drifts up at its own speed while the hero holds (margin,
        // since transform and translate are taken by the tilt and float).
        Array.from(thumbsRef.current.children).forEach((n, i) => {
          (n as HTMLElement).style.marginTop = `${(-held * THUMB_SPEEDS[i % THUMB_SPEEDS.length]).toFixed(1)}px`;
        });
      }
      if (thumbsRef.current) {
        thumbsRef.current.style.transform = `translate3d(0, ${-y * 0.3}px, 0)`;
        thumbsRef.current.style.opacity = String(Math.max(0, 1 - p * 3));
      }
    };
    const measure = () => {
      if (!pin) return;
      const el = section.current;
      const span = topRef.current?.querySelector("h1 span");
      const img = stage.current?.querySelector(".hm2-people__img.is-on") ?? stage.current;
      if (!el || !span || !img || !topRef.current) return;
      const shift = new DOMMatrixReadOnly(getComputedStyle(topRef.current).transform).m42;
      // Scroll until the last hidden line clears the top of the person.
      const spanBottom = span.getBoundingClientRect().bottom - shift;
      const personTop = img.getBoundingClientRect().top + window.scrollY - (stage.current ? new DOMMatrixReadOnly(getComputedStyle(stage.current).transform).m42 : 0);
      const d = Math.max(0, Math.round(spanBottom + window.scrollY - personTop + 28));
      pinRef.current = d;
      setPinDist(d);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (raf) cancelAnimationFrame(raf);
      nodes.forEach((n) => {
        if (n) {
          n.style.transform = "";
          n.style.opacity = "";
        }
      });
    };
  }, [parallax, reduced, pin]);

  useEffect(() => {
    if (reduced || !onScreen) return;
    const t = window.setInterval(() => setActive((i) => (i + 1) % PEOPLE.length), 5000);
    return () => window.clearInterval(t);
  }, [reduced, onScreen]);

  const thumbs: { kind: "photo" | "icon" | "small"; src: string | StaticImageData }[] = [
    { kind: "photo", src: sized(byId("retail"), 112, 112) },
    { kind: "photo", src: sized(byId("health"), 112, 112) },
    { kind: "photo", src: sized(byId("education"), 112, 112) },
    { kind: "icon", src: iconWhatsapp },
    { kind: "icon", src: iconSms },
    { kind: "icon", src: iconEmail },
    { kind: "small", src: sized(byId("sme"), 72, 72) },
    { kind: "small", src: sized(byId("finance"), 72, 72) },
    { kind: "small", src: sized(byId("nonprofit"), 72, 72) },
  ];

  const hero = (
    <section
      ref={section}
      className={`hm2-hero${parallax ? " hm2-hero--px" : ""}${isFeatureEnabled("mobileAboutArt") ? " hm2-hero--blend" : ""}`}
      aria-labelledby="hm2-hero-title"
    >
      <div ref={topRef} className="hm2-hero__top">
        <p className="hm2-kick">AI-Powered Performance Marketing</p>
        <h1 id="hm2-hero-title" className="hm2-hero__title">
          Reach every customer.<span>On SMS, WhatsApp and email.</span>
        </h1>
      </div>
      <div ref={thumbsRef} className={`hm2-thumbs${pin ? " hm2-thumbs--no-icons" : ""}`} aria-hidden="true">
        {thumbs.map((t, i) => (
          <span key={i} className={`hm2-thumb hm2-thumb--${t.kind}`}>
            <Image
              src={t.src}
              alt=""
              width={t.kind === "small" ? 36 : 56}
              height={t.kind === "small" ? 36 : 56}
              sizes={t.kind === "small" ? "36px" : "56px"}
            />
          </span>
        ))}
      </div>
      <div className="hm2-people-clip">
        <div ref={stage} className="hm2-people" aria-hidden="true">
          {PEOPLE.map((p, i) => (
            <Image
              key={`${p.key}-${christmas ? "x" : "s"}`}
              src={christmas ? p.xmas : p.src}
              alt=""
              data-person={p.key}
              className={`hm2-people__img${i === active ? " is-on" : ""}`}
              sizes="(max-width: 767px) 90vw, 480px"
              priority={i === 0}
            />
          ))}
        </div>
      </div>
      <div ref={ctaRef} className="hm2-hero__bar">
        <Link href={APP_LINKS.signUp} className="hm2-btn hm2-btn--white">
          Create a free account
        </Link>
        <Link href="/how-it-works" className="hm2-hero__sq" aria-label="See how it works">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17L17 7M9 7h8v8" />
          </svg>
        </Link>
      </div>
    </section>
  );
  if (!pin) return hero;
  return (
    <div className="hm2-hero-pin">
      {hero}
      <div aria-hidden="true" style={{ height: pinDist }} />
    </div>
  );
}

/* --------------------------------------------------- What we're about -- */

function About() {
  const wrap = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
  const rule = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const withArt = isFeatureEnabled("mobileAboutArt");
  // mobileAboutNoTubes: only the floating glass icons, no tubes (2026-12-25).
  const noTubes = isFeatureEnabled("mobileAboutNoTubes");
  const reduced = useReducedMotion();
  usePinProgress(wrap, (p) => {
    const t = reduced ? 1 : p;
    const e = 1 - Math.pow(1 - Math.min(t / 0.55, 1), 3);
    if (title.current)
      title.current.style.transform = `scale(${(1.3 - 0.3 * e).toFixed(3)}) translateY(${((1 - e) * 80).toFixed(1)}px)`;
    const b = Math.min(Math.max((t - 0.45) / 0.4, 0), 1);
    if (body.current) {
      body.current.style.opacity = String(b);
      body.current.style.transform = `translateY(${((1 - b) * 24).toFixed(1)}px)`;
    }
    if (rule.current) rule.current.style.width = `${(b * 70).toFixed(1)}%`;
    // The scene is the background while the heading is alone, then dims
    // behind the paragraph so the text keeps its contrast.
    if (art.current) {
      art.current.style.opacity = (Math.min(1, 0.35 + e) * (1 - 0.82 * b)).toFixed(3);
      art.current.style.transform = `scale(${(1.12 - 0.12 * e).toFixed(3)})`;
    }
  });
  return (
    <section ref={wrap} className="hm2-about" aria-labelledby="hm2-about-title">
      <div className="hm2-about__stage">
        {withArt ? (
          <div ref={art} className={`hm2-about__art${noTubes ? " hm2-about__art--icons" : ""}`} aria-hidden="true">
            {noTubes ? null : (
              <>
                <Image
                  src={aboutTubes}
                  alt=""
                  fill
                  sizes="(max-width: 767px) 100vw, 560px"
                  placeholder="blur"
                  className="hm2-about__still"
                />
                <TubesCursor autoPilot className="hm2-about__tubes" />
              </>
            )}
            <FloatingGlassIcons />
          </div>
        ) : null}
        <h2 ref={title} id="hm2-about-title" className="hm2-silver hm2-about__title">
          <span>What We&rsquo;re About</span>
        </h2>
        {withArt ? null : <div ref={rule} className="hm2-about__rule" aria-hidden="true" />}
        <p ref={body} className="hm2-about__body">
          {ABOUT}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- Why choose -- */

function Why() {
  const wrap = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(0);
  const n = whyFeatures.length;
  usePinProgress(wrap, (t) => setOpen(Math.min(n - 1, Math.floor(t * n))));
  return (
    <section ref={wrap} className="hm2-why" style={{ "--hm2-cards": n } as CSSProperties} aria-labelledby="hm2-why-title">
      <div className="hm2-why__stage">
        <h2 id="hm2-why-title" className="hm2-silver">
          <span>Why Choose BalloAds?</span>
        </h2>
        <div className="hm2-stack">
          {whyFeatures.map((f, i) => (
            <div key={f.title} className={`hm2-card${i === open ? " is-open" : ""}`}>
              <h3>{f.title}</h3>
              <div className="hm2-card__body">
                <p>{WHY_SHORT[i] ?? f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Who -- */

function Who() {
  const n = industries.length;
  const [i, setI] = useState(0);
  const x0 = useRef<number | null>(null);
  const swiped = useRef(false);
  const go = (d: number) => setI((v) => (v + d + n) % n);

  useEffect(() => {
    const up = (e: PointerEvent) => {
      if (x0.current === null) return;
      const dx = e.clientX - x0.current;
      x0.current = null;
      if (Math.abs(dx) > 30) {
        swiped.current = true;
        window.setTimeout(() => (swiped.current = false), 50);
        setI((v) => (v + (dx < 0 ? 1 : -1) + n) % n);
      }
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, [n]);

  return (
    <section className="hm2-who" aria-labelledby="hm2-who-title">
      <div className="hm2-who__head">
        <h2 id="hm2-who-title" className="hm2-silver">
          <span>Who can use BalloAds?</span>
        </h2>
        <p>Any team that talks to customers.</p>
      </div>
      <div
        className="hm2-fan"
        role="region"
        aria-roledescription="carousel"
        aria-label="Who can use BalloAds, swipe for more"
        tabIndex={0}
        onPointerDown={(e) => (x0.current = e.clientX)}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        {industries.map((ind, k) => {
          let o = k - i;
          if (o > n / 2) o -= n;
          if (o < -n / 2) o += n;
          const a = Math.abs(o);
          return (
            <figure
              key={ind.id}
              className={`hm2-fan__card${o === 0 ? " is-on" : ""}`}
              aria-hidden={o !== 0}
              style={{
                transform: `translateX(${o * 62}px) rotate(${o * 9}deg) scale(${1 - a * 0.08})`,
                zIndex: 10 - a,
                opacity: a > 2 ? 0 : 1,
              }}
              onClick={() => {
                if (swiped.current) return;
                setI(k);
              }}
            >
              <Image src={sized(ind.src, 440, 600)} alt="" width={220} height={300} sizes="220px" draggable={false} />
              <figcaption>
                <b>{ind.name}</b>
                <span>{ind.description}</span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Brutus -- */

function Brutus() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()),
      { threshold: 0.3 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <section className="hm2-brutus" aria-labelledby="hm2-brutus-title">
      <div className="hm2-center">
        <h2 id="hm2-brutus-title" className="hm2-silver">
          <span>Meet Brutus</span>
        </h2>
      </div>
      <div className="hm2-brutus__film">
        <video ref={video} src={BRUTUS_FILM.src} poster={BRUTUS_FILM.poster} muted loop playsInline preload="none" aria-hidden="true" />
      </div>
      <div className="hm2-center hm2-brutus__copy">
        <p className="hm2-brutus__tag">Your AI assistant that never clocks off.</p>
        <p className="hm2-brutus__sub">
          Brutus answers customers, qualifies leads and sends campaigns for you, in a voice that sounds like your brand.
        </p>
      </div>
      <div className="hm2-brutus__acts">
        <Link href="/brutus" className="hm2-btn hm2-btn--white">
          Meet Brutus
        </Link>
        <a href="mailto:lombe.lusale@balloinnovations.com" className="hm2-link">
          Talk to us
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </a>
      </div>
    </section>
  );
}

/* --------------------------------------------------- Testimonials -- */

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function QuoteCard({ t, hidden }: { t: HomeTestimonialItem; hidden?: boolean }) {
  const role = [t.title, t.company].filter(Boolean).join(", ");
  return (
    <blockquote className="hm2-qc" aria-hidden={hidden || undefined}>
      <span className="hm2-qc__mark" aria-hidden="true">
        &ldquo;
      </span>
      <p>{t.quote}</p>
      <footer>
        <span className="hm2-qc__av" aria-hidden="true">
          {initials(t.name)}
        </span>
        <span>
          <b>{t.name}</b>
          {role ? <small>{role}</small> : null}
        </span>
      </footer>
    </blockquote>
  );
}

function Quotes({ items }: { items: HomeTestimonialItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref, 0);
  const [paused, setPaused] = useState(false);
  const half = Math.ceil(items.length / 2);
  const rows = items.length > 1 ? [items.slice(0, half), items.slice(half)] : [items];
  return (
    <section className="hm2-quotes" aria-labelledby="hm2-quotes-title">
      <div className="hm2-center">
        <h2 id="hm2-quotes-title" className="hm2-silver">
          <span>What customers say</span>
        </h2>
      </div>
      <div
        ref={ref}
        className={`hm2-mq${paused || !onScreen ? " is-paused" : ""}`}
        aria-label="Customer quotes. Tap to pause."
        onClick={() => setPaused((p) => !p)}
      >
        {rows.map((row, r) => (
          <div key={r} className={`hm2-mq__track${r === 1 ? " hm2-mq__track--rev" : ""}`}>
            {row.map((t, k) => (
              <QuoteCard key={`a${k}`} t={t} />
            ))}
            {row.map((t, k) => (
              <QuoteCard key={`b${k}`} t={t} hidden />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Logos -- */

function LogoImg({ logo, className }: { logo: HomeLogoItem; className: string }) {
  const [broken, setBroken] = useState(false);
  if (!logo.src || broken) return <span className={`${className} hm2-logo__word`}>{logo.alt}</span>;
  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={120}
      height={48}
      sizes="100px"
      className={`${className}${logo.src === logoBayport ? " hm2-logo--invert" : ""}`}
      onError={() => setBroken(true)}
    />
  );
}

function Trusted({ clients, backers }: { clients: HomeLogoItem[]; backers: HomeLogoItem[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const onScreen = useOnScreen(ref, 0.3);
  const reduced = useReducedMotion();
  // Three slots; slot c cycles through every third logo.
  const slots = [0, 1, 2].map((c) => clients.filter((_, k) => k % 3 === c)).filter((s) => s.length > 0);
  // One step count per column; each tick moves the columns 180ms apart.
  const [steps, setSteps] = useState<number[]>([0, 0, 0]);

  useEffect(() => {
    if (reduced || !onScreen || clients.length <= 3) return;
    let timers: number[] = [];
    const tick = () => {
      timers = [0, 1, 2].map((c) =>
        window.setTimeout(() => setSteps((s) => s.map((v, k) => (k === c ? v + 1 : v))), c * 180),
      );
    };
    const t = window.setInterval(tick, 2600);
    return () => {
      window.clearInterval(t);
      timers.forEach(window.clearTimeout);
    };
  }, [reduced, onScreen, clients.length]);

  return (
    <section className="hm2-trusted" aria-labelledby="hm2-trusted-title">
      <div className="hm2-center">
        <h2 id="hm2-trusted-title" className="hm2-silver">
          <span>Trusted by brands across Zambia</span>
        </h2>
      </div>
      <div ref={ref} className="hm2-lc" role="list" aria-label="Client logos">
        {slots.map((logos, c) => {
          const s = steps[c] ?? 0;
          const cur = s % logos.length;
          const prev = (s + logos.length - 1) % logos.length;
          return (
            <div key={c} className="hm2-lc__slot" role="listitem">
              {logos.map((logo, k) => (
                <span
                  key={logo.alt}
                  className={`hm2-lc__item${k === cur ? " is-on" : k === prev && s > 0 ? " is-out" : ""}`}
                  aria-hidden={k !== cur}
                >
                  <LogoImg logo={logo} className="hm2-lc__img" />
                </span>
              ))}
            </div>
          );
        })}
      </div>
      {backers.length > 0 ? (
        <div className="hm2-backed">
          <p>Backed by</p>
          <ul>
            {backers.map((logo) => (
              <li key={logo.alt}>
                <LogoImg logo={logo} className="hm2-backed__img" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/* --------------------------------------------------------- Closing -- */

function Closing({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const icons = [
    { src: glassShield, cls: "hm2-gi--1" },
    { src: glassMessages, cls: "hm2-gi--2" },
    { src: glassCloud, cls: "hm2-gi--3" },
    { src: glassEmail, cls: "hm2-gi--4" },
  ];
  return (
    <section
      ref={sectionRef}
      className={`hm2-close${isFeatureEnabled("mobileAboutArt") ? " hm2-close--center" : ""}`}
      aria-labelledby="hm2-close-title"
    >
      {icons.map((ic) => (
        <span key={ic.cls} className={`hm2-gi ${ic.cls}`} aria-hidden="true">
          <Image src={ic.src} alt="" sizes="96px" />
        </span>
      ))}
      <span className="hm2-close__eyebrow">Ready when you are</span>
      <h2 id="hm2-close-title" className="hm2-close__title">
        <span>Reach every customer, from one dashboard.</span>
      </h2>
      <p className="hm2-close__lede">
        Build your audience, send across every channel and see what each message earned you. Start free, upgrade
        when it pays for itself.
      </p>
      <div className="hm2-close__acts">
        <ShinyButton href={APP_LINKS.signUp}>Get started free</ShinyButton>
        <Link href="/pricing" className="btn-secondary">
          See pricing
        </Link>
      </div>
      <div className="hm2-close__stores">
        <StoreBadge store="apple" />
        <StoreBadge store="play" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Page -- */

export default function HomeMobileV2({
  christmas = false,
  testimonials,
  partnerLogos,
  backerLogos,
}: {
  christmas?: boolean;
  testimonials: HomeTestimonialItem[];
  partnerLogos: HomeLogoItem[];
  backerLogos: HomeLogoItem[];
}) {
  const christmasOn = useChristmasActive(christmas);
  const clientLogos = withoutBackers(partnerLogos, backerLogos);
  const heroCta = useRef<HTMLDivElement>(null);
  const closing = useRef<HTMLElement>(null);
  // mobileHideDock: no sign-up bar at the bottom (George, 2026-12-24).
  const showDock = !isFeatureEnabled("mobileHideDock");
  const [dock, setDock] = useState(false);
  const [heroCtaOn, setHeroCtaOn] = useState(true);

  // The sign-up bar shows once the hero's button has scrolled away and hides
  // again over the closing section, which has its own buttons.
  useEffect(() => {
    let heroGone = false;
    let closeIn = false;
    const sync = () => setDock(heroGone && !closeIn);
    const a = new IntersectionObserver(([e]) => {
      heroGone = !e.isIntersecting && e.boundingClientRect.top < 0;
      setHeroCtaOn(e.isIntersecting);
      sync();
    });
    const b = new IntersectionObserver(([e]) => {
      closeIn = e.isIntersecting;
      sync();
    });
    if (heroCta.current) a.observe(heroCta.current);
    if (closing.current) b.observe(closing.current);
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, []);

  // The Ask Brutus button would sit on the hero's buttons and on the bar, so
  // it steps aside while either is on screen.
  const hideChat = (showDock && dock) || heroCtaOn;
  useEffect(() => {
    document.documentElement.classList.toggle("hm2-hide-chat", hideChat);
    return () => document.documentElement.classList.remove("hm2-hide-chat");
  }, [hideChat]);

  return (
    <>
      <main className="hm2 relative text-white">
        <PageGradient />
        <Hero christmas={christmasOn} ctaRef={heroCta} />
        <About />
        <Why />
        <Who />
        <Brutus />
        {testimonials.length > 0 ? <Quotes items={testimonials} /> : null}
        <Trusted clients={clientLogos} backers={backerLogos} />
        <Closing sectionRef={closing} />
      </main>
      {showDock ? (
        <div className={`hm2-dock${dock ? " is-on" : ""}`} aria-hidden={!dock}>
          <p>
            <b>BalloAds</b> is free to start
          </p>
          <Link href={APP_LINKS.signUp} className="hm2-btn hm2-btn--white hm2-dock__btn" tabIndex={dock ? 0 : -1}>
            Create account
          </Link>
        </div>
      ) : null}
    </>
  );
}
