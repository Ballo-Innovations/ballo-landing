import type { Metadata } from "next";

import InfoPage from "@/app/components/info/InfoPage";
import { getContentPage } from "@/lib/pagesApi";
import { sanitizeBlogHtml } from "@/lib/contentFormat";

// No `force-dynamic`: this route already renders per-request because its CMS
// helpers read headers() to pick the environment's API base. All force-dynamic
// added was forcing `no-store` onto every fetch in the route, which overrode the
// revalidate window in lib/cmsFetch.ts and put an uncached upstream round-trip
// in front of every visitor.

export const metadata: Metadata = {
  title: "Careers",
  description: "Work at BalloAds and help Zambian businesses reach their customers by SMS, WhatsApp and email.",
};

export default async function CareersPage() {
  const page = await getContentPage("careers");

  if (!page) {
    return (
      <InfoPage
        eyebrow="Careers"
        title="Work with us"
        intro={
          <>
            <p>
              BalloAds helps businesses across Zambia reach their customers by SMS, WhatsApp and
              email. We are a small team in Zambia building the product, the AI behind it and the
              relationships with the networks that deliver it.
            </p>
            <p>
              We have no open roles listed right now. If you would like to be considered for the
              next one, send us your CV and a few lines about what you would like to work on.
            </p>
          </>
        }
      >
        <div className="info-page__actions">
          <a
            href="mailto:hello@balloads.com?subject=Careers%20at%20BalloAds"
            className="info-page__btn info-page__btn--primary"
          >
            Email hello@balloads.com
          </a>
          <a
            href="https://www.linkedin.com/company/balloads/"
            className="info-page__btn"
            target="_blank"
            rel="noopener noreferrer"
          >
            Follow us on LinkedIn
          </a>
        </div>
      </InfoPage>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--dark-blue)] text-white pt-32 pb-20 px-4">
      <div className="container mx-auto">
        <h1 className="text-5xl font-bold mb-8">{page.title}</h1>
        <div
          className="prose prose-invert max-w-none text-white/80"
          dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(page.body) }}
        />
      </div>
    </main>
  );
}
