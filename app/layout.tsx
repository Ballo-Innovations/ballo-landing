import type { Metadata, Viewport } from "next";
import { Ubuntu, Ubuntu_Mono } from "next/font/google";
// Carlito: open-source, metric-compatible substitute for Calibri (proprietary,
// cannot be served on the web). Self-hosted so body copy renders as the brief's
// "Calibri body" on every platform instead of falling back to Arial.
import "@fontsource/carlito/400.css";
import "@fontsource/carlito/400-italic.css";
import "@fontsource/carlito/700.css";
import "@fontsource/carlito/700-italic.css";
import "./styles/index.css";
import "./globals.css";
import Header from "./components/header/Header";
import Footer from "./components/footer/Footer";
import { WaitlistProvider } from "./components/waitlist/WaitlistProvider";
import { BookDemoModal } from "./components/ui/BookDemoModal";
import { SmoothScroll } from "./components/ui/SmoothScroll";
import { PageBgFlag } from "./components/ui/PageBgFlag";
import { ChristmasTheme } from "./components/seasonal/ChristmasTheme";
import { ChristmasSplash } from "./components/seasonal/ChristmasSplash";
import { resolveFlag } from "@/lib/featureFlags";
import { CHRISTMAS_SETTING_KEY, isChristmasSettingOn } from "@/lib/christmasTheme";
import { BrutusChatWidget } from "./components/brutus/BrutusChatWidget";
import { resolveSocialLinks } from "./components/social/socialLinks";
import { getSocialLinks } from "@/lib/socialLinksApi";
import { getSiteSettings } from "@/lib/siteSettingsApi";

const ubuntu = Ubuntu({
  weight: ["300", "400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-ubuntu",
});

const ubuntuMono = Ubuntu_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-ubuntu-mono",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://balloads.com";
const SITE_DESCRIPTION =
  "BalloAds is the AI marketing platform for Zambian businesses: send SMS, WhatsApp and email campaigns to the right audience from one dashboard, with Brutus, your AI assistant, writing and replying for you.";

// Pages set `title: "Pricing"` and get "Pricing"; the home page
// uses the default. Share cards come from app/opengraph-image.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BalloAds | AI marketing for SMS, WhatsApp and email",
    template: "%s | BalloAds",
  },
  description: SITE_DESCRIPTION,
  applicationName: "BalloAds",
  openGraph: {
    type: "website",
    siteName: "BalloAds",
    locale: "en_ZM",
    // No title, description or url here: Next fills og:title and
    // og:description from each page's own metadata when they are absent, so
    // a shared /pricing link shows "Pricing | BalloAds", not the home card.
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [fetchedSocialLinks, siteSettings] = await Promise.all([getSocialLinks(), getSiteSettings()]);
  const socialLinks = resolveSocialLinks(fetchedSocialLinks);

  // Flag defaultPageBg, resolved on the server so the first paint is right.
  // PageBgFlag re-applies it on the client for `?features=` overrides.
  const pageBgOn = resolveFlag({
    env: process.env.NEXT_PUBLIC_FEATURE_DEFAULT_PAGE_BG,
    defaultEnabled: process.env.NODE_ENV === "development",
  });

  // Flag xmasSplash: hat-drop splash on first load, only with the CMS theme on.
  const xmasSplashOn = resolveFlag({
    env: process.env.NEXT_PUBLIC_FEATURE_XMAS_SPLASH,
    defaultEnabled: process.env.NODE_ENV === "development",
  });

  // Flag mobileHome: the stacked phone home page also compacts the footer on
  // phones (home-mobile.css keys off this attribute).
  const mobileHomeOn = resolveFlag({
    env: process.env.NEXT_PUBLIC_FEATURE_MOBILE_HOME,
    defaultEnabled: process.env.NODE_ENV === "development",
  });

  return (
    <html
      lang="en"
      className={`${ubuntu.variable} ${ubuntuMono.variable}`}
      data-page-bg={pageBgOn ? "hero" : undefined}
      data-mobile-home={mobileHomeOn ? "" : undefined}
    >
      <body className="font-sans antialiased">
        <WaitlistProvider>
          <SmoothScroll />
          <PageBgFlag />
          {/* Seasonal decorations on the home route, switched on from the
              CMS (Site settings > Christmas theme). */}
          <ChristmasTheme cmsOn={isChristmasSettingOn(siteSettings[CHRISTMAS_SETTING_KEY])} />
          {xmasSplashOn ? (
            <ChristmasSplash cmsOn={isChristmasSettingOn(siteSettings[CHRISTMAS_SETTING_KEY])} />
          ) : null}
          <Header />
          {children}
          <Footer
            socialLinks={socialLinks}
            contactPhone={siteSettings.contact_phone}
            contactEmail={siteSettings.contact_email}
          />
          {/* Book a demo opens here from any "Book a demo" link (lib/demoBooking/open). */}
          <BookDemoModal />
          {/* Floating "Ask Brutus" assistant. Inside WaitlistProvider so an
              answer it can't ground can hand off to the waitlist form. */}
          <BrutusChatWidget />
        </WaitlistProvider>
      </body>
    </html>
  );
}

