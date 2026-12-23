"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";
import logo_1 from "@/public/BalloAds Logo New/BalloAds-logo.png";
import logo_2 from "@/public/BalloAds Logo New/BalloAds-logo-full.png";
import { APP_LINKS } from "@/lib/appLinks";
import { openBookDemo } from "@/lib/demoBooking/open";
import { isFeatureEnabled } from "@/lib/featureFlags";

// Strategy 2 — "Chromium-optimized SVG compositor" (the production technique
// for a global sticky nav over live scrolling DOM). This <filter> is applied
// via CSS `filter: url(#glass-distortion)` on each pill's glass layer, which
// ALSO carries `backdrop-filter: blur()`; that split-layer combo is what makes
// Chromium actually displace the blurred backdrop (declaring the url() inside
// backdrop-filter parses but does not render in Chromium 148 — verified).
//
// Graph: turbulence -> soften -> feDisplacementMap against the backdrop
// (SourceGraphic here resolves to the element's backdrop-blurred sample), so
// it bends whatever is really behind the nav at render time. Uniform SVG
// displacement — no chromatic dispersion / lensing (that is WebGL/Strategy 1
// territory, reserved for hero image elements).
const GlassDistortionFilter = () => (
  <svg aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0 }}>
    <filter
      id="glass-distortion"
      x="-20%"
      y="-20%"
      width="140%"
      height="140%"
      filterUnits="objectBoundingBox"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.012 0.004"
        numOctaves="2"
        seed="17"
        result="noise"
      />
      <feGaussianBlur in="noise" stdDeviation="1.5" result="softNoise" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="softNoise"
        scale="34"
        xChannelSelector="R"
        yChannelSelector="G"
      />
    </filter>
    <filter id="header-pill-glass-filter" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.012 0.004"
        numOctaves="2"
        result="noise"
      />
      <feGaussianBlur in="noise" stdDeviation="1.8" result="softNoise" />
      <feDisplacementMap
        in="SourceGraphic"
        in2="softNoise"
        scale="22"
        xChannelSelector="R"
        yChannelSelector="G"
        result="displaced"
      />
    </filter>
  </svg>
);

type HeaderGlassPillProps = {
  as?: React.ElementType;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement> &
  React.ButtonHTMLAttributes<HTMLButtonElement>;

const HeaderGlassPill = ({
  as: Component = "div",
  className = "",
  contentClassName = "",
  children,
  ...props
}: HeaderGlassPillProps) => (
  <Component className={`header__pill header-glass-pill ${className}`} {...props}>
    <span className="header-glass-pill__refract" aria-hidden="true" />
    <span className="header-glass-pill__rim" aria-hidden="true" />
    <span className={`header-glass-pill__content ${contentClassName}`}>
      {children}
    </span>
  </Component>
);

// --- Navigation model -------------------------------------------------------
// Top-level entries are either a direct link or a group with a hover/tap
// dropdown. Edit here to add or regroup pages; the UI derives everything else.
type NavLink = { name: string; href: string };
type NavGroup = { name: string; children: NavLink[] };
type NavEntry = NavLink | NavGroup;

const isGroup = (entry: NavEntry): entry is NavGroup => "children" in entry;

/** Another site (the developer portal's docs): opens in a new tab. */
const isExternal = (href: string) => /^https?:\/\//.test(href);
const externalProps = (href: string) =>
  isExternal(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};

const NAV: NavEntry[] = [
  { name: "Home", href: "/" },
  { name: "Features", href: "/features" },
  { name: "How It Works", href: "/how-it-works" },
  { name: "Pricing", href: "/pricing" },
  // Hidden until their pages are finished (George, 2026-12-23):
  //   Channels > SMS Marketing (/sms-marketing), Email Marketing
  //   (/email-marketing), WhatsApp Marketing (/whatsapp-marketing);
  //   Resources > Knowledge Base (/knowledge-base), What's New (/whats-new).
  // The pages still exist at those addresses; put the entries back here.
  {
    name: "Solutions",
    children: [
      { name: "For Business", href: "/business" },
      { name: "Professional Services", href: "/professional" },
    ],
  },
  {
    name: "Resources",
    children: [
      { name: "Blog", href: "/blog" },
      { name: "API Docs", href: APP_LINKS.developerDocs },
      { name: "Brutus AI", href: "/brutus" },
    ],
  },
];

/* Auth in the header is a single "Sign in" control that fans out to the two
   surfaces (the business app and the developer portal), so returning users
   pick their destination one click in. Addresses live in lib/appLinks.ts. */
const AUTH_MENU = "__auth";

const SIGN_IN_TARGETS = [
  {
    name: "Business app",
    description: "Campaigns, audiences and reporting",
    href: APP_LINKS.signIn,
  },
  {
    name: "Developer portal",
    description: "API keys, docs and usage",
    href: APP_LINKS.developerSignIn,
  },
];

const Header = () => {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [hasScrolled, setHasScrolled] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Read after mount so the server and first client render agree.
  const [showBookDemo, setShowBookDemo] = useState(false);
  useEffect(() => setShowBookDemo(isFeatureEnabled("bookDemo")), []);
  const [expandedMobile, setExpandedMobile] = useState<string | null>(null);
  const [navHighlight, setNavHighlight] = useState({ x: 0, width: 0, opacity: 0 });
  // Optimistic target of an in-flight navigation: lets the active pill move the
  // instant a link is clicked (predictive UI) instead of waiting for the next
  // page to load, and drives the top loading bar.
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navItemsRef = useRef<HTMLDivElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLElement | null>>({});

  useMotionValueEvent(scrollY, "change", (latest) => {
    setHasScrolled(latest > 12);
  });

  // Any client navigation should dismiss whatever menu is open, and clears the
  // pending state once the new route has actually rendered.
  useEffect(() => {
    setOpenGroup(null);
    setMobileOpen(false);
    setExpandedMobile(null);
    setPendingPath(null);
  }, [pathname]);

  // Escape closes whichever menu is open; closing the mobile sheet hands focus
  // back to the button that opened it, so keyboard users are not stranded.
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!mobileOpen && openGroup === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
      setOpenGroup(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, openGroup]);

  // Safety net: if a navigation stalls, drop the pending state so the loading
  // bar and predictive highlight don't get stuck.
  useEffect(() => {
    if (pendingPath === null) return;
    const t = setTimeout(() => setPendingPath(null), 4000);
    return () => clearTimeout(t);
  }, [pendingPath]);

  // Prefer the optimistic target while a navigation is in flight so the active
  // pill jumps immediately on click.
  const activePath = pendingPath ?? pathname;
  const isActive = (href: string) =>
    href === "/" ? activePath === "/" : activePath.startsWith(href);
  const isEntryActive = (entry: NavEntry) =>
    isGroup(entry) ? entry.children.some((c) => isActive(c.href)) : isActive(entry.href);
  const activeEntryName = NAV.find((entry) => isEntryActive(entry))?.name ?? null;

  useLayoutEffect(() => {
    const navItems = navItemsRef.current;
    const target = activeEntryName ? navItemRefs.current[activeEntryName] : null;

    if (!navItems || !target) {
      setNavHighlight((current) => ({ ...current, opacity: 0 }));
      return;
    }

    const updateHighlight = () => {
      const navRect = navItems.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      setNavHighlight({
        x: targetRect.left - navRect.left,
        width: targetRect.width,
        opacity: 1,
      });
    };

    updateHighlight();
    window.addEventListener("resize", updateHighlight);
    return () => window.removeEventListener("resize", updateHighlight);
  }, [activeEntryName, pathname, pendingPath]);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  // Start the predictive move + loading bar the moment a nav link is clicked.
  const handleNavClick = (href: string) => {
    if (isExternal(href)) return;
    if (href !== pathname) setPendingPath(href);
  };

  const openMenu = (name: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenGroup(name);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    // Small delay bridges the gap between the trigger and the panel so the
    // dropdown doesn't flicker shut as the pointer crosses it.
    closeTimer.current = setTimeout(() => setOpenGroup(null), 160);
  };

  return (
    <header className="header header--sticky">
      <GlassDistortionFilter />
      {/* Predictive loading bar — animates while a nav navigation is in flight. */}
      <div
        className="nav-progress"
        data-active={pendingPath !== null}
        aria-hidden="true"
      />

      {/* Fades page content out behind the floating pills once the page has
          scrolled. Invisible unless the page sets --header-scrim to its
          background colour (see header.css). */}
      <div
        className="header__scrim"
        data-scrolled={hasScrolled ? "true" : undefined}
        aria-hidden="true"
      />

      {/* The bar stays pinned at all times — no hide-on-scroll-down. */}
      <motion.div
        className={`header__bar ${hasScrolled ? "header__bar--scrolled" : ""} ${showBookDemo ? "header__bar--demo" : ""}`}
        style={{ x: "-50%", zIndex: 100 }}
      >
        {/* Pill 1 — Logo */}
        <HeaderGlassPill className="header__pill--logo">
          <Link href="/" className="header__logo" aria-label="BalloAds home">
            <div className="header__logo-container">
              <div className="header__logo-icon">
                <Image
                  src={logo_1}
                  alt=""
                  width={300}
                  height={80}
                  className="header__logo-image header__logo-mark"
                  priority
                />
                <Image
                  src={logo_2}
                  alt="BalloAds"
                  width={300}
                  height={80}
                  className="header__logo-image header__logo-wordmark"
                  priority
                />
              </div>
            </div>
          </Link>
        </HeaderGlassPill>

        {/* Pill 2 — Navigation */}
        <nav
          className="header__pill header__pill--nav glass-surface-nav"
          aria-label="Primary navigation"
        >
          <div
            ref={navItemsRef}
            className="header__nav-items"
          >
            <motion.span
              className="header__nav-highlight"
              animate={navHighlight}
              initial={false}
              transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.65 }}
              aria-hidden="true"
            />
            {NAV.map((entry) => {
              const active = isEntryActive(entry);

              if (!isGroup(entry)) {
                return (
                  <Link
                    key={entry.name}
                    ref={(node) => {
                      navItemRefs.current[entry.name] = node;
                    }}
                    href={entry.href}
                    onClick={() => handleNavClick(entry.href)}
                    className={`header__nav-item ${active ? "header__nav-item--active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="header__nav-label">{entry.name}</span>
                  </Link>
                );
              }

              const open = openGroup === entry.name;
              return (
                <div
                  key={entry.name}
                  className="header__nav-group"
                  onMouseEnter={() => openMenu(entry.name)}
                  onMouseLeave={scheduleClose}
                >
                  <button
                    ref={(node) => {
                      navItemRefs.current[entry.name] = node;
                    }}
                    type="button"
                    className={`header__nav-item ${active ? "header__nav-item--active" : ""}`}
                    aria-haspopup="true"
                    aria-expanded={open}
                    onClick={() => setOpenGroup(open ? null : entry.name)}
                  >
                    <span className="header__nav-label">{entry.name}</span>
                    <ChevronDown
                      className={`header__nav-chevron ${open ? "is-open" : ""}`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence>
                    {open && (
                      <motion.div
                        className="header__dropdown glass-surface-nav"
                        initial={{ opacity: 0, y: 8, x: "-50%" }}
                        animate={{ opacity: 1, y: 0, x: "-50%" }}
                        exit={{ opacity: 0, y: 8, x: "-50%" }}
                        transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                        onMouseEnter={() => openMenu(entry.name)}
                        onMouseLeave={scheduleClose}
                      >
                        {entry.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            {...externalProps(child.href)}
                            onClick={() => handleNavClick(child.href)}
                            className={`header__dropdown-link ${
                              isActive(child.href) ? "header__dropdown-link--active" : ""
                            }`}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          <button
            ref={mobileToggleRef}
            type="button"
            className="header__nav-toggle"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </nav>

        {/* Pill 3 — Auth: a single "Sign in" menu that fans out to the business
            app and the developer portal. */}
        <div className="header__auth">
          {showBookDemo && (
            <Link
              href="/book-demo?from=header"
              className="header__auth-signin header__auth-demo"
              aria-current={pathname === "/book-demo" ? "page" : undefined}
              aria-haspopup={pathname.startsWith("/book-demo") ? undefined : "dialog"}
              onClick={(e) => openBookDemo(e, "header")}
            >
              Book a demo
            </Link>
          )}
          <div
            className="header__auth-menu"
            onMouseEnter={() => openMenu(AUTH_MENU)}
            onMouseLeave={scheduleClose}
          >
            <button
              type="button"
              className="header__auth-signin"
              aria-haspopup="true"
              aria-expanded={openGroup === AUTH_MENU}
              onClick={() => setOpenGroup(openGroup === AUTH_MENU ? null : AUTH_MENU)}
            >
              <span>Sign in</span>
              <ChevronDown
                className={`header__nav-chevron ${openGroup === AUTH_MENU ? "is-open" : ""}`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {openGroup === AUTH_MENU && (
                <motion.div
                  className="header__dropdown header__dropdown--auth glass-surface-nav"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                  onMouseEnter={() => openMenu(AUTH_MENU)}
                  onMouseLeave={scheduleClose}
                >
                  {showBookDemo && (
                    <Link
                      href="/book-demo?from=header"
                      className="header__dropdown-link header__dropdown-link--stacked header__dropdown-link--demo"
                      onClick={(e) => {
                        setOpenGroup(null);
                        openBookDemo(e, "header");
                      }}
                    >
                      <span className="header__dropdown-title">Book a demo</span>
                      <span className="header__dropdown-desc">A 30-minute walkthrough with our team</span>
                    </Link>
                  )}
                  {SIGN_IN_TARGETS.map((target) => (
                    <a
                      key={target.name}
                      href={target.href}
                      className="header__dropdown-link header__dropdown-link--stacked"
                      onClick={() => setOpenGroup(null)}
                    >
                      <span className="header__dropdown-title">{target.name}</span>
                      <span className="header__dropdown-desc">{target.description}</span>
                    </a>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </motion.div>

      {/* Mobile sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className={`header__mobile-sheet glass-surface-nav ${
              hasScrolled ? "header__mobile-sheet--scrolled" : ""
            }`}
            // Lenis smooth scroll would otherwise take the wheel/touch and
            // scroll the page behind the sheet instead of the sheet itself.
            data-lenis-prevent
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          >
            {NAV.map((entry) => {
              if (!isGroup(entry)) {
                return (
                  <Link
                    key={entry.name}
                    href={entry.href}
                    onClick={() => handleNavClick(entry.href)}
                    className={`header__mobile-link ${
                      isEntryActive(entry) ? "is-active" : ""
                    }`}
                  >
                    {entry.name}
                  </Link>
                );
              }

              const expanded = expandedMobile === entry.name;
              return (
                <div key={entry.name} className="header__mobile-group">
                  <button
                    type="button"
                    className="header__mobile-link"
                    aria-expanded={expanded}
                    onClick={() =>
                      setExpandedMobile(expanded ? null : entry.name)
                    }
                  >
                    {entry.name}
                    <ChevronDown
                      className={`header__nav-chevron ${expanded ? "is-open" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        className="header__mobile-sub"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                      >
                        {entry.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            {...externalProps(child.href)}
                            onClick={() => handleNavClick(child.href)}
                            className={`header__mobile-sublink ${
                              isActive(child.href) ? "is-active" : ""
                            }`}
                          >
                            {child.name}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}

            <div className="header__mobile-auth">
              {showBookDemo && (
                <Link
                  href="/book-demo?from=header"
                  className="header__mobile-demo"
                  onClick={(e) => {
                    setMobileOpen(false);
                    openBookDemo(e, "header");
                  }}
                >
                  Book a demo
                </Link>
              )}
              <div className="header__mobile-signin-row">
                {SIGN_IN_TARGETS.map((target) => (
                  <a key={target.name} href={target.href} className="header__mobile-signin">
                    Sign in · {target.name}
                  </a>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
