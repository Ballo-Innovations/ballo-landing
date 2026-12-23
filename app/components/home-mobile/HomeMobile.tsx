"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { features as whyFeatures } from "@/app/components/sections/WhyScrollSection";
import { industries } from "@/app/components/sections/WhoCinematicSection";
import { BRUTUS_FILM } from "@/app/components/sections/BrutusSection";
import { FinalCta } from "@/app/components/sections/FinalCta";
import { useChristmasActive } from "@/app/components/seasonal/ChristmasTheme";
import type { HomeLogoItem, HomeTestimonialItem } from "@/app/HomeClient";
import { APP_LINKS } from "@/lib/appLinks";
import { withoutBackers } from "@/lib/trustedLockScreen";
import { PageGradient } from "@/app/components/ui/PageGradient";
import { ShinyButton } from "@/app/components/ui/ShinyButton";

import logoBayport from "@/public/Client Logos/bayport color.png";

import heroImage from "@/public/Assets/10.png";
import heroImageXmas from "@/public/Assets/christmas/woman-phone-santa.png";
import screenBrutus from "@/public/Assets/features-phone/screen-brutus.webp";
import screenSms from "@/public/Assets/features-phone/screen-sms.webp";
import screenAnalytics from "@/public/Assets/features-phone/screen-analytics.webp";
import screenHome from "@/public/Assets/features-phone/screen-home.webp";
import screenWhatsapp from "@/public/Assets/features-phone/screen-whatsapp.webp";

/**
 * The home page on phones (under 768px), option B of the 2026-12-23 mobile
 * review: ordinary stacked sections and sideways swipe rows instead of the
 * pinned, scroll-scrubbed story the desktop page tells. Same copy, photos,
 * colours and buttons as the desktop page; nothing here pins or parks
 * off-screen, which is also what let iOS Safari zoom the old page out.
 *
 * Rendered by HomeResponsive only while `mobileHome` is on.
 */

const WHY_SCREENS: { src: StaticImageData; alt: string }[] = [
  { src: screenBrutus, alt: "Brutus suggesting an audience in the BalloAds app" },
  { src: screenSms, alt: "An SMS campaign with a personalised message" },
  { src: screenAnalytics, alt: "Campaign analytics in the BalloAds app" },
  { src: screenHome, alt: "The BalloAds dashboard home screen" },
  { src: screenWhatsapp, alt: "A WhatsApp campaign in the BalloAds app" },
];

const ABOUT =
  "BalloAds is an AI-powered digital advertising platform designed to help businesses and " +
  "organisations connect with the right audience through bulk SMS, targeted message ads, and " +
  "data-driven campaign management. Whether you\u2019re a startup, an enterprise, or a service " +
  "provider, BalloAds gives you the tools to launch impactful marketing campaigns with ease.";

/**
 * "What We're About", option 9 of the mobile about review (pinned zoom): the
 * heading is pinned under the header and settles from 1.45x to its own size
 * as the visitor scrolls, then the paragraph and a cyan rule fade up beneath
 * it. Driven by scroll position, one rAF per frame. Reduced motion shows the
 * finished state.
 */
function AboutZoom() {
  const wrap = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLParagraphElement>(null);
  const rule = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = wrap.current;
      if (!el || !title.current || !body.current || !rule.current) return;
      const r = el.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const t = still || run <= 0 ? 1 : Math.min(Math.max(-r.top / run, 0), 1);
      const e = 1 - Math.pow(1 - Math.min(t / 0.55, 1), 3);
      title.current.style.transform = `translateY(${((1 - e) * 80).toFixed(1)}px) scale(${(1.45 - 0.45 * e).toFixed(3)})`;
      const b = Math.min(Math.max((t - 0.45) / 0.4, 0), 1);
      body.current.style.opacity = String(b);
      body.current.style.transform = `translateY(${((1 - b) * 24).toFixed(1)}px)`;
      rule.current.style.width = `${(b * 70).toFixed(1)}%`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <section ref={wrap} className="hm-zoom" aria-labelledby="hm-about-title">
      <div className="hm-zoom__stage hm-pad">
        <h2 ref={title} id="hm-about-title" className="hm-zoom__title">
          <span>What We&apos;re About.</span>
        </h2>
        <div ref={rule} className="hm-zoom__rule" aria-hidden="true" />
        <p ref={body} className="hm-zoom__body">
          {ABOUT}
        </p>
      </div>
    </section>
  );
}

/** More items than this and a row shows "3 / 12" with arrows instead of dots. */
const MAX_DOTS = 8;

/** A sideways swipe row with snap points and dots that follow the scroll. */
function SwipeRow({
  label,
  count,
  children,
  className = "",
}: {
  label: string;
  count: number;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const onScroll = () => {
      const first = row.firstElementChild as HTMLElement | null;
      if (!first) return;
      const step = first.offsetWidth + parseFloat(getComputedStyle(row).columnGap || "0");
      setActive(Math.min(count - 1, Math.max(0, Math.round(row.scrollLeft / step))));
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => row.removeEventListener("scroll", onScroll);
  }, [count]);

  const goTo = (i: number) => {
    const row = ref.current;
    const item = row?.children[i] as HTMLElement | undefined;
    if (!row || !item) return;
    row.scrollTo({ left: item.offsetLeft - row.offsetLeft - 20, behavior: "smooth" });
  };

  return (
    <>
      <div ref={ref} className={`hm-swipe ${className}`} role="region" aria-label={label} tabIndex={0}>
        {children}
      </div>
      {count > MAX_DOTS ? (
        // A long list (the CMS can hold dozens of testimonials) would squeeze
        // its dots below a usable size, so it gets a counter and arrows.
        <div className="hm-counter">
          <button
            type="button"
            className="hm-counter__btn"
            aria-label={`Previous in ${label}`}
            disabled={active === 0}
            onClick={() => goTo(active - 1)}
          >
            <span aria-hidden="true">&#8249;</span>
          </button>
          <span className="hm-counter__text" aria-live="polite">
            {active + 1} / {count}
          </span>
          <button
            type="button"
            className="hm-counter__btn"
            aria-label={`Next in ${label}`}
            disabled={active === count - 1}
            onClick={() => goTo(active + 1)}
          >
            <span aria-hidden="true">&#8250;</span>
          </button>
        </div>
      ) : count > 1 ? (
        <div className="hm-dots">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              className={`hm-dot${i === active ? " is-active" : ""}`}
              aria-label={`Show ${i + 1} of ${count}`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

/** A partner mark that falls back to the name if the file will not load. */
function LogoMark({ logo, className, width, height, sizes }: {
  logo: HomeLogoItem;
  className: string;
  width: number;
  height: number;
  sizes: string;
}) {
  const [broken, setBroken] = useState(false);
  if (!logo.src || broken) return <span className="hm-logo__word">{logo.alt}</span>;
  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={width}
      height={height}
      className={className}
      sizes={sizes}
      onError={() => setBroken(true)}
    />
  );
}

/** The Brutus film: plays only while on screen, never under reduced motion. */
function BrutusFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.4 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      className="hm-brutus__film"
      src={BRUTUS_FILM.src}
      poster={BRUTUS_FILM.poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}

export default function HomeMobile({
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
  // Backers have their own row below, so they are not repeated as clients.
  const clientLogos = withoutBackers(partnerLogos, backerLogos);

  return (
    <main className="hm relative text-white">
      <PageGradient />
      {/* ---- Hero ---- */}
      <section className="hm-hero">
        <p className="hm-eyebrow">AI-Powered Performance Marketing</p>
        <h1 className="hm-hero__title">Reach every customer on SMS, WhatsApp and email</h1>
        <p className="hm-lede">Build audiences, write with AI and send from one dashboard.</p>
        <div className="hm-actions">
          <ShinyButton href={APP_LINKS.signUp}>Sign Up</ShinyButton>
          <Link href="/how-it-works" className="btn-secondary">
            Learn More
          </Link>
        </div>
        <div className="hm-hero__art">
          <span className="hm-hero__rings" aria-hidden="true" />
          <Image
            key={christmasOn ? "christmas" : "standard"}
            src={christmasOn ? heroImageXmas : heroImage}
            alt=""
            className="hm-hero__photo"
            sizes="(max-width: 767px) 80vw, 1px"
            priority
          />
        </div>
      </section>

      {/* ---- What we're about ---- */}
      <AboutZoom />

      {/* ---- Why choose ---- */}
      <section className="hm-section">
        <div className="hm-pad">
          <h2 className="hm-h2">Why Choose BalloAds?</h2>
          <p className="hm-hint">Swipe for all {whyFeatures.length}</p>
        </div>
        <SwipeRow label="Why choose BalloAds" count={whyFeatures.length}>
          {whyFeatures.map((f, i) => (
            <article key={f.title} className="hm-why">
              <div className="hm-why__stage">
                <Image
                  src={WHY_SCREENS[i % WHY_SCREENS.length].src}
                  alt={WHY_SCREENS[i % WHY_SCREENS.length].alt}
                  className="hm-why__screen"
                  sizes="160px"
                />
              </div>
              <p className="hm-why__num">
                {String(i + 1).padStart(2, "0")} / {String(whyFeatures.length).padStart(2, "0")}
              </p>
              <h3 className="hm-why__title">{f.title}</h3>
              <p className="hm-why__body">{f.blurb}</p>
            </article>
          ))}
        </SwipeRow>
        <div className="hm-pad hm-actions">
          <ShinyButton href={APP_LINKS.signUp}>Get Started</ShinyButton>
          <Link href="/how-it-works" className="btn-secondary">
            Learn More
          </Link>
        </div>
      </section>

      {/* ---- Who can use ---- */}
      <section className="hm-section">
        <div className="hm-pad">
          <h2 className="hm-h2">Who can use BalloAds?</h2>
        </div>
        <SwipeRow label="Who can use BalloAds" count={industries.length} className="hm-swipe--who">
          {industries.map((ind) => (
            <figure key={ind.id} className="hm-who">
              <Image src={ind.src} alt="" width={420} height={420} className="hm-who__img" sizes="210px" />
              <figcaption>
                <span className="hm-who__name">{ind.name}</span>
                <span className="hm-who__desc">{ind.description}</span>
              </figcaption>
            </figure>
          ))}
        </SwipeRow>
      </section>

      {/* ---- Brutus ---- */}
      <section className="hm-section hm-pad">
        <div className="hm-brutus">
          <BrutusFilm />
          <div className="hm-brutus__copy">
            <p className="hm-eyebrow">Meet Brutus</p>
            <h2 className="hm-h2 hm-h2--sm">Your AI assistant that never clocks off.</h2>
            <p className="hm-body">
              Brutus answers customers, qualifies leads and sends campaigns for you, across WhatsApp,
              SMS, email and the web, in a voice that sounds like your brand.
            </p>
            <div className="hm-actions">
              <ShinyButton href="/brutus">Meet Brutus</ShinyButton>
              <a href="mailto:lombe.lusale@balloinnovations.com" className="btn-secondary">
                Talk to us
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---- Testimonials ---- */}
      {testimonials.length > 0 ? (
        <section className="hm-section">
          <div className="hm-pad">
            <h2 className="hm-h2 hm-h2--sm">Hear from those who have tried and tested</h2>
          </div>
          <SwipeRow label="Testimonials" count={testimonials.length} className="hm-swipe--quotes">
            {testimonials.map((t) => (
              <blockquote key={`${t.name}-${t.quote.slice(0, 12)}`} className="hm-quote">
                <p>&ldquo;{t.quote}&rdquo;</p>
                <footer>
                  <span className="hm-quote__name">{t.name}</span>
                  {t.title || t.company ? (
                    <span className="hm-quote__role">{[t.title, t.company].filter(Boolean).join(", ")}</span>
                  ) : null}
                </footer>
              </blockquote>
            ))}
          </SwipeRow>
        </section>
      ) : null}

      {/* ---- Trusted by / backed by ---- */}
      <section className="hm-section hm-pad hm-trust">
        <h2 className="hm-h2 hm-h2--sm">The brands that trust BalloAds</h2>
        <ul className="hm-logos">
          {clientLogos.map((logo) => (
            <li key={logo.alt} className="hm-logo">
              <LogoMark
                logo={logo}
                width={120}
                height={48}
                sizes="100px"
                className={`hm-logo__img${logo.src === logoBayport ? " hm-logo__img--invert" : ""}`}
              />
            </li>
          ))}
        </ul>
        {backerLogos.length > 0 ? (
          <div className="hm-backers">
            <p className="hm-backers__label">Backed by</p>
            <ul className="hm-backers__row">
              {backerLogos.map((logo) => (
                <li key={logo.alt}>
                  <LogoMark logo={logo} width={72} height={32} sizes="72px" className="hm-backer__img" />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <FinalCta />
    </main>
  );
}
