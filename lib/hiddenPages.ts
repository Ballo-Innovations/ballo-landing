/**
 * Pages that exist but are not finished, so nothing on the site links to them
 * yet (George, 2026-12-23). The header and footer leave them out; buttons that
 * would lead to one ("Read more", "Learn More", "Watch Demo") are not drawn.
 * The pages still open at their address. Remove an entry to link it again.
 */
export const HIDDEN_PAGES = [
  "/sms-marketing",
  "/email-marketing",
  "/whatsapp-marketing",
  "/knowledge-base",
  "/whats-new",
] as const;

export function isHiddenPage(href: string): boolean {
  const path = href.split(/[?#]/)[0].replace(/\/+$/, "");
  return (HIDDEN_PAGES as readonly string[]).includes(path);
}
