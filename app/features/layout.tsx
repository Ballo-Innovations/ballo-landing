import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Features",
  description: "Campaigns, audiences, Brutus AI and analytics: everything BalloAds gives you to market by SMS, WhatsApp and email.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
