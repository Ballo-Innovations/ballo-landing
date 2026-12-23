import type { Metadata } from "next";
import Link from "next/link";

import InfoPage from "@/app/components/info/InfoPage";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <InfoPage
      eyebrow="404"
      title="We couldn't find that page"
      intro={<p>The link may be old, or the page may have moved. These are good places to start.</p>}
    >
      <div className="info-page__actions">
        <Link href="/" className="info-page__btn info-page__btn--primary">
          Go to the home page
        </Link>
        <Link href="/features" className="info-page__btn">
          See features
        </Link>
        <Link href="/pricing" className="info-page__btn">
          See pricing
        </Link>
        <Link href="/resources" className="info-page__btn">
          Help and FAQs
        </Link>
      </div>
    </InfoPage>
  );
}
