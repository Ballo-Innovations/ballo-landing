export type TextPart = { text: string; href?: string };

const CONTACT = /([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)|(\+\d[\d ]{7,16}\d)/g;

/** Splits a reply so phone numbers and email addresses in it can be tapped. */
export function splitContactLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let from = 0;
  for (const match of text.matchAll(CONTACT)) {
    if (match.index > from) parts.push({ text: text.slice(from, match.index) });
    parts.push({
      text: match[0],
      href: match[1] ? `mailto:${match[1]}` : `tel:${match[0].replace(/ /g, "")}`,
    });
    from = match.index + match[0].length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}
