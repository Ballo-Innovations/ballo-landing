import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Pay as you go for SMS, WhatsApp and email campaigns. See BalloAds rates and the bundles that bring the price down.",
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  return <div className="pricing-route">{children}</div>;
}
