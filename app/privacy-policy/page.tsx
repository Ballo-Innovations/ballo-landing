import { redirect } from "next/navigation";

import { isFeatureEnabled } from "@/lib/featureFlags";
import { getContentPage } from "@/lib/pagesApi";
import { sanitizeBlogHtml } from "@/lib/contentFormat";

// No `force-dynamic`: this route already renders per-request because its CMS
// helpers read headers() to pick the environment's API base. All force-dynamic
// added was forcing `no-store` onto every fetch in the route, which overrode the
// revalidate window in lib/cmsFetch.ts and put an uncached upstream round-trip
// in front of every visitor.

export default async function PrivacyPolicyPage() {
  // The CMS copy is superseded by the full policy under /legal once that ships.
  if (isFeatureEnabled("legalPages")) redirect("/legal/privacy");

  const page = await getContentPage("privacy-policy");

  if (!page) {
    return (
      <main className="min-h-screen bg-[var(--dark-blue)] text-white pt-32 pb-20 px-4">
        <div className="container mx-auto">
          <h1 className="text-5xl font-bold mb-8">Privacy Policy</h1>
          <p className="text-xl text-white/80">
            Learn how we protect and handle your personal information and data.
          </p>
        </div>
      </main>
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
