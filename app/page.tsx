import { getTestimonials } from "@/lib/testimonialsApi";
import { getPartnerLogos } from "@/lib/partnerLogosApi";
import { getSiteSettings } from "@/lib/siteSettingsApi";
import { CHRISTMAS_SETTING_KEY, isChristmasSettingOn } from "@/lib/christmasTheme";
import HomeClient, { type HomeTestimonialItem, type HomeLogoItem } from "./HomeClient";
import HomeMobile from "./components/home-mobile/HomeMobile";
import HomeMobileV2 from "./components/home-mobile/HomeMobileV2";
import HomeResponsive, { MOBILE_HOME_QUERY, TABLET_HOME_QUERY } from "./components/home-mobile/HomeResponsive";
import { isFeatureEnabled } from "@/lib/featureFlags";
import { headers } from "next/headers";

import logoMakhulu from "@/public/Client Logos/Makhulu High Res Logo white.png";
import logoParamount from "@/public/Client Logos/paramount-1 white.png";
import logoOmphile from "@/public/Client Logos/Omphile-White.png";
import logoInsizwe from "@/public/Client Logos/logo-2 white.png";
import logoMudenda from "@/public/Client Logos/Mudenda Capital Logo to send-03.png";
import logoFI from "@/public/Client Logos/Financial Insights Logo white.png";
import logoTinge from "@/public/Client Logos/Tinge logo white.png";
import logoIVLounge from "@/public/Client Logos/iv1.png";
import logoSWR from "@/public/Client Logos/SWR Logo white.png";
import logoShane from "@/public/Client Logos/Shane Investments logo.png";
import logoShreeji from "@/public/Client Logos/Shreeji.png";
import logoBayport from "@/public/Client Logos/bayport color.png";
import logoSeneca from "@/public/Client Logos/seneca-logo new-02.png";
import logo9 from "@/public/Client Logos/9.png";

// "Backed by" marks. Each is the brand's own primary logo, sourced from its
// official/canonical asset rather than redrawn:
//   airtel.svg — the Airtel mark (Wikimedia Commons, #ed1d24)
//   mtn.svg    — MTN's 2022 mark, filled with MTN's brand yellow because the
//                published file carries no fill and would render black on this
//                page's dark background
//   meta.svg   — Meta's infinity mark (svgl.app library)
//   zicta-white.png — ZICTA's own white-on-dark logo, from zicta.zm, trimmed
//                and downscaled from its 4726px original
// A CMS "Backed by" row with an uploaded logo still overrides all of these.
import backerAirtel from "@/public/Backer Logos/airtel.svg";
import backerMtn from "@/public/Backer Logos/mtn.svg";
import backerMeta from "@/public/Backer Logos/meta.svg";
import backerZicta from "@/public/Backer Logos/zicta-white.png";

// No `force-dynamic`. The page still renders per-request (both CMS helpers read
// headers() to pick the environment's API base), but force-dynamic additionally
// forced `no-store` onto every fetch in this route, which overrode the
// revalidate window on the testimonial and partner-logo lookups and put two
// blocking round-trips in front of every visitor's first byte.

// Fallback content — shown until the CMS has testimonial rows published.
// Keep this array (never delete it): getTestimonials() returns [] both on
// fetch failure and on a genuinely empty (unseeded) CMS table, so this is
// what keeps the carousel from regressing to empty.
const FALLBACK_TESTIMONIALS: HomeTestimonialItem[] = [
  {
    quote: "Undoubtedly one of the best decisions I've made for my company. This platform is a game changer and I'm grateful for the impact it has had on our business.",
    name: "Maybin Mudenda",
    title: "Board Chairperson",
    company: "Insizwe Private Brokers",
  },
  {
    quote: "BalloAds made it incredibly easy to reach thousands of customers with a single campaign. Our response rate doubled within the first month.",
    name: "Sarah Nkosi",
    title: "Marketing Director",
    company: "Paramount Logistics",
  },
  {
    quote: "The targeted messaging feature is unlike anything we've used before. We saw a measurable uplift in foot traffic after our very first campaign.",
    name: "James Okafor",
    title: "CEO",
    company: "Horizon Capital",
  },
  {
    quote: "From setup to launch took less than an afternoon. The dashboard is intuitive and the results speak for themselves.",
    name: "Tendai Moyo",
    title: "Head of Growth",
    company: "Tinge Technology",
  },
  {
    quote: "We've tried other platforms but nothing compares to the reach and affordability BalloAds offers for small businesses like ours.",
    name: "Linda Phiri",
    title: "Founder",
    company: "Shane Investments",
  },
];

// Fallback content — shown until the CMS has partner-logo rows published.
// Keep this array (never delete it): getPartnerLogos() returns [] both on
// fetch failure and on a genuinely empty (unseeded) CMS table, so this is
// what keeps the marquee from regressing to empty. HomeClient doubles
// whichever list (CMS or this one) it receives for the seamless loop.
const FALLBACK_PARTNER_LOGOS: HomeLogoItem[] = [
  { src: logoMakhulu, alt: "Makhulu Investments" },
  { src: logoParamount, alt: "Paramount Logistics" },
  { src: logoOmphile, alt: "Omphile Visual Direction" },
  { src: logoInsizwe, alt: "Insizwe" },
  { src: logoMudenda, alt: "Mudenda Capital" },
  { src: logoFI, alt: "Financial Insights" },
  { src: logoTinge, alt: "Tinge Technology" },
  { src: logoIVLounge, alt: "The IV Lounge" },
  { src: logoSWR, alt: "SWR" },
  { src: logoShane, alt: "Shane Investments" },
  { src: logoShreeji, alt: "Shreeji" },
  { src: logoBayport, alt: "Bayport" },
  { src: logoSeneca, alt: "Seneca" },
  { src: logo9, alt: "Client" },
];

// What each backer is to BalloAds. The "Backed by" band prints this under the
// partner's name, so it is the section's actual content rather than a caption —
// a mark with no role here reveals as a bare name.
//
// This is now only the FALLBACK wording. The partner-logo table carries a
// `role` per row, so the live copy is edited in the CMS; this map is what the
// section says before the CMS has rows, and what fills in a seeded row whose
// role was left empty. Names match case-insensitively; an unknown name simply
// has no role.
//
// The wording is deliberately descriptive rather than relational. "Digital
// partner" and "Technology provider" said nothing a reader could use, and
// under a "Backed by" heading they read as claims of endorsement by companies
// that have not made one — which Meta's brand terms in particular do not allow.
// Naming what each organisation IS carries the same recognition without
// borrowing anyone's approval.
const BACKER_ROLES: Record<string, string> = {
  Airtel: "Mobile network",
  MTN: "Mobile network",
  Meta: "WhatsApp Business Platform",
  ZICTA: "ICT regulator",
};

function roleFor(name: string): string | undefined {
  const key = Object.keys(BACKER_ROLES).find(
    (k) => k.toLowerCase() === name.trim().toLowerCase(),
  );
  return key ? BACKER_ROLES[key] : undefined;
}

// Fallback content — shown until the CMS has "Backed by" logo rows published
// (a partner-logo row with "Backed by" switched on). These ship as real logo
// files, so the row renders the marks themselves; `src: null` is still
// honoured by HomeClient and renders the name as a wordmark instead, which is
// what a CMS row with no uploaded image falls back to.
const FALLBACK_BACKER_LOGOS: HomeLogoItem[] = [
  { src: backerAirtel, alt: "Airtel", role: BACKER_ROLES.Airtel },
  { src: backerMtn, alt: "MTN", role: BACKER_ROLES.MTN },
  { src: backerMeta, alt: "Meta", role: BACKER_ROLES.Meta },
  { src: backerZicta, alt: "ZICTA", role: BACKER_ROLES.ZICTA },
];

export default async function Home() {
  // Site settings are the same cached request the layout makes, so this adds
  // no extra round-trip. They carry the CMS Christmas switch.
  const [cmsTestimonials, cmsPartnerLogos, siteSettings] = await Promise.all([
    getTestimonials(),
    getPartnerLogos(),
    getSiteSettings(),
  ]);

  const testimonials: HomeTestimonialItem[] =
    cmsTestimonials.length > 0
      ? cmsTestimonials.map((t) => ({
          quote: t.quote,
          name: t.authorName,
          title: t.authorTitle ?? "",
          company: t.authorCompany ?? "",
        }))
      : FALLBACK_TESTIMONIALS;

  // One CMS list feeds two strips: rows flagged "Backed by" go to the backers
  // section, everything else stays in the client marquee. Each side falls back
  // independently, so seeding one does not blank the other.
  const cmsBackers = cmsPartnerLogos.filter((p) => p.isBacker);
  const cmsPartners = cmsPartnerLogos.filter((p) => !p.isBacker);

  const partnerLogos: HomeLogoItem[] =
    cmsPartners.length > 0
      ? cmsPartners.map((p) => ({ src: p.logoUrl, alt: p.name }))
      : FALLBACK_PARTNER_LOGOS;

  const backerLogos: HomeLogoItem[] =
    cmsBackers.length > 0
      ? cmsBackers.map((p) => ({
          src: p.logoUrl,
          alt: p.name,
          // The row's own role, then the fallback map for rows seeded before
          // the field existed or left empty in the CMS.
          role: p.role ?? roleFor(p.name),
        }))
      : FALLBACK_BACKER_LOGOS;

  const christmas = isChristmasSettingOn(siteSettings[CHRISTMAS_SETTING_KEY]);
  const desktop = (
    <HomeClient
      christmas={christmas}
      testimonials={testimonials}
      partnerLogos={partnerLogos}
      backerLogos={backerLogos}
    />
  );

  // Phones get the stacked page (option B, 2026-12-23) while `mobileHome` is
  // on; with it off every width keeps the scroll story, as before.
  if (!isFeatureEnabled("mobileHome")) return desktop;

  // A first guess only (phones vs everything else); HomeResponsive corrects
  // it from the real width after hydration. Tablets and unknown agents
  // (crawlers included) start on the desktop page.
  const ua = (await headers()).get("user-agent") ?? "";
  const phone = /iPhone|iPod|Android.+Mobile|Mobile.+Firefox|Windows Phone|Opera Mini/i.test(ua);
  // tabletHome stretches the stacked page to tablets. Android tablets say so
  // in their agent; iPads since iPadOS 13 claim to be a Mac, so they start on
  // the desktop page and switch after hydration.
  const tablets = isFeatureEnabled("tabletHome");
  const tablet = tablets && /iPad|Android(?!.*Mobile)|Tablet|Silk|Kindle/i.test(ua);

  return (
    <HomeResponsive
      initial={phone || tablet ? "mobile" : "desktop"}
      query={tablets ? TABLET_HOME_QUERY : MOBILE_HOME_QUERY}
      desktop={desktop}
      mobile={
        isFeatureEnabled("mobileHomeV2") ? (
          <HomeMobileV2
            christmas={christmas}
            testimonials={testimonials}
            partnerLogos={partnerLogos}
            backerLogos={backerLogos}
          />
        ) : (
          <HomeMobile
            christmas={christmas}
            testimonials={testimonials}
            partnerLogos={partnerLogos}
            backerLogos={backerLogos}
          />
        )
      }
    />
  );
}
