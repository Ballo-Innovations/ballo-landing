"use client";

// How it works: the launch ad in the video spotlight.
//
// Shows a poster with a play mark. Nothing is downloaded until the visitor
// presses play (preload="none"), then the video plays in place with sound and
// native controls. Phones get the 720p file through <source media>.
//
// Styles: app/styles/pages/how-it-works.css (`.hiw-video*`).

import { useRef, useState } from "react";
import Image from "next/image";
import poster from "@/public/Assets/hiw-launch-poster.jpg";

const SRC_1080 = "/videos/balloads-launch-1080.mp4";
const SRC_720 = "/videos/balloads-launch-720.mp4";

export default function HowItWorksVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  const play = () => {
    setStarted(true);
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => {
      // Autoplay with sound refused: the controls are showing, the visitor can press play.
    });
    video.focus();
  };

  return (
    <div className="hiw-video" data-started={started ? "true" : undefined}>
      <video
        ref={videoRef}
        className="hiw-video__media"
        poster={poster.src}
        preload="none"
        playsInline
        controls={started}
        tabIndex={started ? 0 : -1}
        aria-hidden={started ? undefined : true}
        aria-label="BalloAds launch video"
      >
        <source src={SRC_720} type="video/mp4" media="(max-width: 767px)" />
        <source src={SRC_1080} type="video/mp4" />
      </video>
      {!started && (
        <>
          <Image
            src={poster}
            alt=""
            className="hiw-video__thumb"
            sizes="(max-width: 1024px) 100vw, 1024px"
          />
          <button
            type="button"
            className="hiw-video__play"
            aria-label="Play the BalloAds launch video"
            onClick={play}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-7 w-7">
              <path d="M8 5v14l11-7z" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
