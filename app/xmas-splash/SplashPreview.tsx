"use client";

import { useEffect, useRef, useState } from "react";
import type { SantaHatLogoApi } from "@/app/components/ui/santa-hat-logo";
import { ChristmasSplashScene } from "@/app/components/seasonal/ChristmasSplash";
import "@/app/components/seasonal/christmas.css";

export function SplashPreview() {
  const api = useRef<SantaHatLogoApi | null>(null);
  const [round, setRound] = useState(0);

  // Hold the page still under the full-screen scene.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, []);

  return (
    <div className="xmas-preview">
      <ChristmasSplashScene apiRef={api} round={round} interactive loopAfterMs={6500} />
      <div className="xmas-preview__foot">
        <button
          type="button"
          className="xmas-preview__button"
          onClick={() => {
            setRound((n) => n + 1);
            api.current?.replay();
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
          </svg>
          Replay
        </button>
      </div>
    </div>
  );
}
