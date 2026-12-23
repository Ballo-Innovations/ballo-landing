import type { Metadata } from "next";
import type { ReactNode } from "react";

// Applies to the API documentation pages only; route handlers under /api have no layout.
export const metadata: Metadata = {
  title: "API docs",
  description: "Send SMS, WhatsApp and email from your own systems with the BalloAds API.",
};

export default function ApiDocsLayout({ children }: { children: ReactNode }) {
  return children;
}
