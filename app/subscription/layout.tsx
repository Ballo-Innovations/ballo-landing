import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { isFeatureEnabled } from "@/lib/featureFlags";

// The subscription pages save sign-ups to the visitor's own browser only and
// show placeholder channels, so they stay hidden until a real subscribe API
// backs them (NEXT_PUBLIC_FEATURE_SUBSCRIPTION_PAGES).
export default function SubscriptionLayout({ children }: { children: ReactNode }) {
  if (!isFeatureEnabled("subscriptionPages")) notFound();
  return children;
}
