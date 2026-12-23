"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";

/**
 * Brutus as the web app draws him: a live 3D robot from @chatwoot/captain-avatar
 * in the BalloAds sky theme (same values as the web app's brutus-robot-theme.ts),
 * with the still render shown until it draws or when WebGL2 is not available.
 *
 * Browsers allow roughly 16 live WebGL contexts per page, so small robots stay
 * still (as in the web app) and the launcher only animates while hovered.
 */

export const BRUTUS_ROBOT_THEME = {
  name: "balloads-sky",
  color: "#3B8FD9",
  trimColor: "#2B6FB3",
  headsetColor: "#3a3d42",
  screenColor: "#ffffff",
};
const ANIMATED_MIN_SIZE = 32;

export type BrutusMood =
  | "idle"
  | "listening"
  | "typing"
  | "thinking"
  | "working"
  | "speaking"
  | "happy"
  | "sleeping"
  | "error";

export type BrutusRobotHandle = { setMood: (mood: BrutusMood) => void; poke: () => void };

type AvatarHandle = {
  supported?: boolean;
  update?: (opts: { state?: string }) => void;
  poke?: () => void;
  on?: (event: string, cb: () => void) => void;
  destroy: () => void;
};

function supportsWebGl2(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

type Props = {
  size: number;
  mood?: BrutusMood;
  /** false keeps the still render (for repeated or tiny robots). */
  animate?: boolean;
  className?: string;
  style?: CSSProperties;
};

export const BrutusRobot = forwardRef<BrutusRobotHandle, Props>(function BrutusRobot(
  { size, mood = "idle", animate = true, className = "", style },
  ref,
) {
  const host = useRef<HTMLSpanElement>(null);
  const avatar = useRef<AvatarHandle | null>(null);
  const [live, setLive] = useState(false);
  const moodRef = useRef(mood);
  moodRef.current = mood;

  useImperativeHandle(ref, () => ({
    setMood: (m) => avatar.current?.update?.({ state: m }),
    poke: () => avatar.current?.poke?.(),
  }));

  useEffect(() => {
    if (!animate || size < ANIMATED_MIN_SIZE || !supportsWebGl2()) return;
    let cancelled = false;
    void import("@chatwoot/captain-avatar")
      .then((m) => {
        if (cancelled || !host.current) return;
        const a = m.createCaptainAvatar(host.current, {
          size,
          state: moodRef.current,
          theme: BRUTUS_ROBOT_THEME,
          label: "Brutus",
          states: m.allStates,
        } as Parameters<typeof m.createCaptainAvatar>[1]) as unknown as AvatarHandle;
        if (a.supported === false) return;
        avatar.current = a;
        a.on?.("unsupported", () => setLive(false));
        setLive(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      avatar.current?.destroy();
      avatar.current = null;
      setLive(false);
    };
  }, [size, animate]);

  useEffect(() => {
    avatar.current?.update?.({ state: mood });
  }, [mood]);

  return (
    <span className={`brutus-robot ${className}`} style={{ width: size, height: size, ...style }} aria-hidden="true">
      {live ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={size > 64 ? "/brutus/brutus-robot-256.webp" : "/brutus/brutus-robot-64.webp"}
          alt=""
          width={size}
          height={size}
          draggable={false}
        />
      )}
      <span ref={host} className="brutus-robot__live" />
    </span>
  );
});
