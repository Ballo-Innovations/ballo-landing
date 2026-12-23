"use client";

import { BrutusOptions } from "@/app/components/brutus/BrutusOptions";

// Styles: styles/pages/brutus-stage.css and brutus-options.css (via styles/index.css).
export default function BrutusPage() {
  return (
    <main className="brutus-page" data-design="stage">
      <BrutusOptions />
    </main>
  );
}
