import type { MetadataRoute } from "next";
import { headers } from "next/headers";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://balloads.com";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // Decided by host, not VERCEL_ENV: balloads.com is served by promoting a
  // preview build, so a build-time check would hide the live site from search.
  const host = (await headers()).get("host") ?? "";
  const isPublicSite = host === "balloads.com" || host === "www.balloads.com";
  if (!isPublicSite) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/waitlist", "/api/demo/", "/api/brutus-chat", "/book-demo/manage"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
