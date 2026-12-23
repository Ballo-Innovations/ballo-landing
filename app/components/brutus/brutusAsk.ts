/**
 * Lets any part of the page hand a question to the Ask Brutus widget.
 * Returns false when no widget is listening (flag off), so callers can fall back.
 */
export const BRUTUS_ASK_EVENT = "brutus:ask";

export type BrutusAskDetail = { question: string; handled: boolean };

export function askBrutus(question: string): boolean {
  const detail: BrutusAskDetail = { question, handled: false };
  window.dispatchEvent(new CustomEvent<BrutusAskDetail>(BRUTUS_ASK_EVENT, { detail }));
  return detail.handled;
}

/** Opens the Ask Brutus widget without sending anything. Returns false when no widget is listening. */
export const BRUTUS_OPEN_EVENT = "brutus:open";

export function openBrutus(): boolean {
  const detail = { handled: false };
  window.dispatchEvent(new CustomEvent(BRUTUS_OPEN_EVENT, { detail }));
  return detail.handled;
}
