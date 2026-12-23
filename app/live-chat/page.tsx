import type { Metadata } from "next";

import InfoPage from "@/app/components/info/InfoPage";
import ContactOptions from "./ContactOptions";

export const metadata: Metadata = {
  title: "Contact and live chat",
  description: "Talk to BalloAds: chat with Brutus, email hello@balloads.com or call the team.",
};

export default function LiveChatPage() {
  return (
    <InfoPage
      eyebrow="Support"
      title="Talk to us"
      intro={<p>Questions about BalloAds, your account or a campaign? Pick whichever suits you.</p>}
    >
      <ContactOptions />
    </InfoPage>
  );
}
