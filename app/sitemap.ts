import type { MetadataRoute } from "next";

import { getPublishedPosts } from "@/lib/blogApi";
import { isFeatureEnabled } from "@/lib/featureFlags";
import { getLegalDocuments } from "@/lib/legalApi";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://balloads.com";

// Public marketing pages. Keep in step with the header and footer menus: the
// channel pages, Knowledge Base and What's New stay out while #73 hides them.
const STATIC_PAGES = [
  "/features",
  "/how-it-works",
  "/pricing",
  "/business",
  "/professional",
  "/brutus",
  "/resources",
  "/careers",
  "/live-chat",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data: posts } = await getPublishedPosts({ pageSize: 500 });

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.publishedAt ?? undefined,
  }));

  const legalEntries: MetadataRoute.Sitemap = isFeatureEnabled("legalPages")
    ? [
        { url: `${SITE_URL}/legal` },
        ...(await getLegalDocuments()).map((doc) => ({
          url: `${SITE_URL}/legal/${doc.slug}`,
          lastModified: doc.publishedAt ?? undefined,
        })),
      ]
    : [];

  const pageEntries: MetadataRoute.Sitemap = [
    ...STATIC_PAGES,
    ...(isFeatureEnabled("bookDemo") ? ["/book-demo"] : []),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));

  return [
    { url: SITE_URL },
    ...pageEntries,
    { url: `${SITE_URL}/blog` },
    ...postEntries,
    ...legalEntries,
  ];
}
