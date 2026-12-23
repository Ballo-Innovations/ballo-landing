// Where the site's action buttons go. The business web app and the developer
// portal are separate sites; these are their production addresses. Override per
// Vercel environment with NEXT_PUBLIC_APP_URL / NEXT_PUBLIC_DEVELOPER_PORTAL_URL
// (inlined at build time, so redeploy after changing them).

const trimSlash = (url: string) => url.replace(/\/+$/, "");

const APP_URL = trimSlash(process.env.NEXT_PUBLIC_APP_URL || "https://app.balloads.com");
const DEVELOPER_PORTAL_URL = trimSlash(
  process.env.NEXT_PUBLIC_DEVELOPER_PORTAL_URL || "https://developer.balloads.com",
);

export const APP_LINKS = {
  /** Create a business account in the web app. */
  signUp: `${APP_URL}/signup`,
  /** Sign in to the business web app. */
  signIn: `${APP_URL}/login`,
  /** Sign in to the developer portal. */
  developerSignIn: `${DEVELOPER_PORTAL_URL}/login`,
  /** Create a developer portal account. */
  developerSignUp: `${DEVELOPER_PORTAL_URL}/register`,
  /** API documentation, reached through the developer portal. */
  // Production API docs. The portal's /docs redirects to the dev docs site.
  developerDocs: trimSlash(
    process.env.NEXT_PUBLIC_API_DOCS_URL || "https://ballo-ads-docs-live.web.app",
  ),
} as const;
