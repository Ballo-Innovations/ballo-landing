import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "How it works",
  description: "Sign up, import your contacts, write your message with Brutus and send. See how a BalloAds campaign comes together.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
