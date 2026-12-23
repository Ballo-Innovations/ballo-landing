"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { WaitlistModal } from "./WaitlistModal";

/**
 * WaitlistProvider — mounts the single shared WaitlistModal and exposes
 * `openWaitlist()` / `closeWaitlist()` to any descendant via `useWaitlist()`.
 *
 * Mounted once in app/layout.tsx so the header and every page can trigger the
 * same waitlist form (the real, backend-wired CTA) instead of dead anchors.
 */

type WaitlistContextValue = {
  openWaitlist: () => void;
  closeWaitlist: () => void;
};

const WaitlistContext = createContext<WaitlistContextValue | null>(null);

export function WaitlistProvider({ children }: { children: React.ReactNode }) {
  // The modal owns its open state and listens for these window events, the
  // same contract the rest of the site (and Brutus' hand-off) already uses.
  const openWaitlist = useCallback(() => window.dispatchEvent(new Event("open-waitlist")), []);
  const closeWaitlist = useCallback(() => window.dispatchEvent(new Event("close-waitlist")), []);

  const value = useMemo(
    () => ({ openWaitlist, closeWaitlist }),
    [openWaitlist, closeWaitlist]
  );

  return (
    <WaitlistContext.Provider value={value}>
      {children}
      <WaitlistModal />
    </WaitlistContext.Provider>
  );
}

export function useWaitlist(): WaitlistContextValue {
  const ctx = useContext(WaitlistContext);
  if (!ctx) {
    throw new Error("useWaitlist must be used within a <WaitlistProvider>");
  }
  return ctx;
}
