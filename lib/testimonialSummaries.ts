/**
 * Short versions of the home page testimonials for the cards on the moving
 * wall. A card holds about five lines, and every current quote runs past that,
 * so the wall showed quotes cut off mid-word. Each summary uses the quote's own
 * words and ends in an ellipsis; clicking the card opens the full quote.
 *
 * Keyed by author name because the CMS has no field for a short version yet.
 * A quote without an entry falls back to `excerpt`.
 */
const SUMMARIES: Record<string, string> = {
  "Natasha Phiri": "BalloAds has made reaching our customers much simpler. Everything is easier to manage now…",
  "Chanda Mulenga": "BalloAds brings everything together. Managing campaigns feels less stressful…",
  "Mwila Banda": "We can reach customers, share updates and manage our campaigns without switching between platforms…",
  "Brian Tembo": "Being able to manage our communications from one dashboard saves us a lot of back and forth…",
  "Ruth Chileshe": "BalloAds is particularly useful for keeping our customers informed…",
  "Kelvin Zulu": "BalloAds gives us a more organised way to stay connected with our customers…",
  "Chola Mwansa": "The platform is straightforward to use. We can focus more on our campaigns…",
  "Patrick Phiri": "Having different communication channels available in one place is a big advantage…",
  "Mwaka Chileshe": "BalloAds has been a welcome change to how we approach our campaigns…",
  "Joseph Banda": "What stands out is how easy it is to get started…",
  "Lydia Mwape": "BalloAds has helped us become more organised with our messaging…",
  "Andrew Musonda": "I particularly like having a central place to manage campaigns…",
  "Grace Phiri": "We've had a much easier time coordinating our messages. It's practical and straightforward…",
  "Daniel Mumba": "Having multiple channels available makes different campaigns easier…",
  "Monica Zulu": "BalloAds has made managing our customer communication feel less complicated…",
  "Chimwemwe Sakala": "We needed a reliable and organised way to manage our messages. BalloAds has been helpful…",
  "Francis Lungu": "I get a better picture of how our communications are performing. It makes planning much easier…",
  "Esther Phiri": "Having our communication tools in one place has made our workflow more convenient…",
  "Peter Chanda": "We wanted to reach our customers without unnecessary complexity. BalloAds has been a good fit…",
  "Mirriam Bwalya": "I appreciate managing different types of customer communications from a single platform…",
  "Tapiwa Mulenga": "Now we have a more structured way of handling our communications…",
  "Benson Mwila": "BalloAds makes it easier to approach customer communication in a coordinated way…",
  "Faith Tembo": "It gives us a much clearer way to organise our marketing activities…",
  "Michael Phiri": "BalloAds keeps things simple, which makes it easier to focus on reaching our customers…",
  "Natasha Mwape": "BalloAds has given us another practical way to stay connected and share information…",
  "Samuel Chileshe": "The dashboard makes a difference. It helps us stay on top of things…",
  "Doreen Banda": "We can approach different audiences through different channels…",
  "Emmanuel Zulu": "A platform that brings these tools together has been helpful…",
  "Margaret Phiri": "BalloAds gives us a more convenient starting point for our campaigns…",
  "Collins Mwansa": "We can manage our campaigns and see how our messages are performing…",
};

/** Longest card text that fits the five-line card. */
export const CARD_QUOTE_MAX = 125;

/** Whole leading sentences that fit, with an ellipsis when some are left out. */
export function excerpt(quote: string, max = CARD_QUOTE_MAX): string {
  const text = quote.trim();
  if (text.length <= max) return text;
  const sentences = text.split(/(?<=[.!?])\s+/);
  let out = "";
  for (const s of sentences) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  if (!out) {
    const cut = text.slice(0, max);
    out = cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "");
  }
  return `${out.replace(/[.!?]$/, "")}…`;
}

/** What a card on the wall shows for this testimonial. */
export function cardQuote(name: string, quote: string): string {
  const summary = SUMMARIES[name.trim()];
  if (summary && quote.trim().length > CARD_QUOTE_MAX) return summary;
  return excerpt(quote);
}
