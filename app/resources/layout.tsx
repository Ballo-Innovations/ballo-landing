import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Resources and FAQs",
  description: "Answers to common questions about BalloAds, plus guides and help to get your first campaign out.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
