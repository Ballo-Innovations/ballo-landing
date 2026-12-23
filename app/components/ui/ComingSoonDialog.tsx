"use client";

// "Coming soon" popup for the App Store / Google Play badges (design A, chosen
// 2026-12-23): a site-blue card with the photo standing on the right and breaking
// out of its top edge; a bottom sheet on phones.
//
// A native <dialog> opened with showModal(): the browser keeps focus inside,
// closes it on Escape and puts it above everything else. Focus goes back to
// the badge on close.
//
// Rendered into document.body, not where the badge is: the badges on the hero's
// phone sit in an `aria-hidden`, `pointer-events: none`, 3D-transformed stage,
// and a dialog inside it would inherit all three.
//
// Styles: app/styles/components/store-coming-soon.css (`.coming-soon*`).

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X } from "lucide-react";
import { APP_LINKS } from "@/lib/appLinks";
import photo from "@/public/Assets/coming-soon-woman.png";
import "@/app/styles/components/store-coming-soon.css";

export default function ComingSoonDialog({
  store,
  open,
  onClose,
}: {
  /** The store name shown above the heading, e.g. "App Store". */
  store: string;
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // document.body only exists in the browser; the closed dialog shows nothing,
  // so there is nothing for the server to render.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Land on the main action rather than the close button.
      dialog.querySelector<HTMLElement>(".coming-soon__cta")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, mounted]);

  if (!mounted) return null;

  return createPortal(
    <dialog
      ref={ref}
      className="coming-soon"
      aria-labelledby="coming-soon-title"
      // Lenis owns wheel scrolling page-wide; keep it off the dialog.
      data-lenis-prevent
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="coming-soon__card">
        <Image
          src={photo}
          alt=""
          className="coming-soon__photo"
          sizes="(max-width: 640px) 210px, 360px"
          // Fetched with the page (a small resized copy), so the photo is already
          // there when the popup opens instead of popping in a moment later.
          loading="eager"
        />
        <button type="button" className="coming-soon__close" aria-label="Close" onClick={onClose}>
          <X aria-hidden="true" />
        </button>
        <div className="coming-soon__copy">
          <p className="coming-soon__store">{store}</p>
          <h2 id="coming-soon-title" className="coming-soon__title">
            The BalloAds app is coming soon
          </h2>
          <p className="coming-soon__body">
            We&apos;re putting the finishing touches on the phone app. Everything already works
            in your browser.
          </p>
          <div className="coming-soon__actions">
            <a href={APP_LINKS.signUp} className="coming-soon__cta">
              Sign up on the web
            </a>
            <button type="button" className="coming-soon__later" onClick={onClose}>
              Not now
            </button>
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
