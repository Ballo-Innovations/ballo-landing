import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Brutus AI assistant",
  description: "Brutus writes your campaigns, answers customers on WhatsApp and tells you what is working.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
