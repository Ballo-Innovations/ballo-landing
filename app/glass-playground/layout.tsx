import { notFound } from "next/navigation";
import type { ReactNode } from "react";

// Design workbench for the liquid-glass effect: local development only.
export const metadata = { robots: { index: false, follow: false } };

export default function GlassWorkbenchLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return children;
}
