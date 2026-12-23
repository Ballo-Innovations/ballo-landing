import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "For my business",
  description: "Reach your customers by SMS, WhatsApp and email from one place, with AI that writes and times your campaigns.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
