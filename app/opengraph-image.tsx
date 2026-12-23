import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

// Default share card for every page that does not set its own. Rendered once
// at build time (no request data), so reading the logo from disk is cheap.
export const alt = "BalloAds: AI marketing for SMS, WhatsApp and email";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#020055";

export default async function OpengraphImage() {
  const logo = await readFile(path.join(process.cwd(), "public/BalloAds Logo New/BalloAds-logo-full.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "40px 80px 64px",
          background: "#ffffff",
          color: NAVY,
          fontFamily: "sans-serif",
          borderBottom: `16px solid ${NAVY}`,
        }}
      >
        {/* The PNG has generous transparent margins; 4500x1580 scaled to 420 wide. */}
        <img src={logoSrc} width={420} height={147} alt="" style={{ marginLeft: -56 }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 68, lineHeight: 1.1, letterSpacing: -1.5 }}>
            Reach every customer by SMS, WhatsApp and email
          </div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 32, color: "rgba(2,0,85,0.7)" }}>
            AI that writes, times and measures your campaigns. Built for Zambian businesses.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "rgba(2,0,85,0.6)" }}>balloads.com</div>
      </div>
    ),
    size,
  );
}
