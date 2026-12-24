import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { resolveFlag } from "@/lib/featureFlags";
import { SplashPreview } from "./SplashPreview";

/**
 * Review page for the Christmas splash: the scene alone, full screen, with a
 * Replay button. Behind the xmasSplash flag, never indexed.
 */
export const metadata: Metadata = {
  title: "Christmas splash preview",
  robots: { index: false, follow: false },
};

export default function XmasSplashPage() {
  const on = resolveFlag({
    env: process.env.NEXT_PUBLIC_FEATURE_XMAS_SPLASH,
    defaultEnabled: process.env.NODE_ENV === "development",
  });
  if (!on) notFound();
  return <SplashPreview />;
}
