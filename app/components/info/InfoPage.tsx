import type { ReactNode } from "react";

import "@/app/styles/components/info-page.css";

// Shared shell for short pages (404, careers, contact): a title, an intro and
// a row of next steps, on the site's dark blue.
export default function InfoPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string;
  title: string;
  intro: ReactNode;
  children?: ReactNode;
}) {
  return (
    <main className="info-page">
      <div className="info-page__inner">
        {eyebrow ? <p className="info-page__eyebrow">{eyebrow}</p> : null}
        <h1 className="info-page__title">{title}</h1>
        <div className="info-page__intro">{intro}</div>
        {children}
      </div>
    </main>
  );
}
