import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Professional services",
  description: "How banks, insurers, retailers, schools, clinics and more use BalloAds to keep customers informed and coming back.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
