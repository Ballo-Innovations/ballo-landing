"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Send, X } from "lucide-react";

import { useRouter } from "next/navigation";
import { isFeatureEnabled } from "@/lib/featureFlags";
import type { BrutusChatSource } from "@/lib/brutusChat";
import { MAX_MESSAGE_CHARS } from "@/lib/brutusChat";
import { splitContactLinks } from "@/lib/contactLinks";
import { BrutusRobot } from "./BrutusRobot";
import { BRUTUS_ASK_EVENT, BRUTUS_OPEN_EVENT, type BrutusAskDetail } from "./brutusAsk";
import { LAUNCHER_TUCK_QUERY, nextTucked } from "@/lib/launcherTuck";

/**
 * The "Ask Brutus" chat widget: answers visitor questions from content already
 * published on this site.
 *
 * Styled as a liquid-glass card carrying the header dropdowns' own material,
 * rather than as a generic chat bubble, so it reads as part of the site. Styles
 * live in styles/components/brutus-chat.css.
 *
 * Performance, per the home page's rules: no animation library, no per-frame
 * JS, no backdrop-filter, and the panel's markup is only mounted once the
 * visitor opens it, so a closed widget is a single button.
 */

type Message = {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: BrutusChatSource[];
  followUps?: string[];
  /** Shows the "talk to our team" button under the bubble. */
  offerHandoff?: boolean;
  isError?: boolean;
};

const GREETING: Message = {
  id: 0,
  role: "assistant",
  content:
    "Hi, I'm Brutus. BalloAds lets you send messages straight to your own customers on SMS, WhatsApp, and email, all from one place. Tell me what kind of business you run and I'll show you what you could send.",
  // Kept in step with STARTER_QUESTIONS in brutus's site-assistant-smalltalk.ts.
  // Both are verified to retrieve an answer: a chip that dead-ends is worse
  // than no chip at all.
  followUps: ["How do I send my first campaign?", "How much does SMS cost?"],
};

export function BrutusChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const nextId = useRef(1);
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const router = useRouter();

  // Read the flag after mount so the server and client render the same markup.
  // The flag also honours a localStorage override, which only exists client side.
  const [enabled, setEnabled] = useState(false);
  const [launcherHover, setLauncherHover] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => {
    setEnabled(isFeatureEnabled("siteAssistant"));
  }, []);

  // Questions handed over by the page (the ask box on /brutus).
  useEffect(() => {
    if (!enabled) return;
    const onAsk = (event: Event) => {
      const detail = (event as CustomEvent<BrutusAskDetail>).detail;
      if (!detail?.question) return;
      detail.handled = true;
      setIsOpen(true);
      setPending(detail.question);
    };
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ handled: boolean }>).detail;
      if (detail) detail.handled = true;
      setIsOpen(true);
    };
    window.addEventListener(BRUTUS_ASK_EVENT, onAsk);
    window.addEventListener(BRUTUS_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener(BRUTUS_ASK_EVENT, onAsk);
      window.removeEventListener(BRUTUS_OPEN_EVENT, onOpen);
    };
  }, [enabled]);

  // Phones: the button sits over the end of the text lines, so it tucks away
  // while the visitor scrolls down and returns on the way up or near either
  // end of the page (lib/launcherTuck.ts). One passive listener, coalesced to
  // a frame, and React only re-renders when the answer flips.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    if (!enabled || isOpen) return;
    const mq = window.matchMedia(LAUNCHER_TUCK_QUERY);
    let lastY = window.scrollY;
    let current = false;
    let frame = 0;
    const decide = () => {
      frame = 0;
      const y = window.scrollY;
      const next = mq.matches
        ? nextTucked({
            tucked: current,
            lastY,
            y,
            viewport: window.innerHeight,
            page: document.documentElement.scrollHeight,
          })
        : false;
      if (next !== current || Math.abs(y - lastY) >= 8 || !mq.matches) lastY = y;
      if (next !== current) {
        current = next;
        setTucked(next);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(decide);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    mq.addEventListener("change", decide);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", decide);
      if (frame) cancelAnimationFrame(frame);
      setTucked(false);
    };
  }, [enabled, isOpen]);

  // Other pages (the contact page) open the panel with this event.
  useEffect(() => {
    if (!enabled) return;
    const open = () => setIsOpen(true);
    window.addEventListener("open-site-assistant", open);
    return () => window.removeEventListener("open-site-assistant", open);
  }, [enabled]);

  // Keep the newest turn in view. `scrollTop` on the thread only, never the
  // page, so opening the widget cannot pull the visitor out of a section.
  useEffect(() => {
    if (!isOpen) return;
    const thread = threadRef.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [isOpen, messages, isSending]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
    // Closing removes the focused control, so keyboard users go back to the button.
    else if (wasOpen.current) launcherRef.current?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const handoff = useCallback(() => {
    setIsOpen(false);
    router.push("/live-chat");
  }, [router]);

  const send = useCallback(
    async (raw: string) => {
      const message = raw.trim().slice(0, MAX_MESSAGE_CHARS);
      if (!message || isSending) return;

      // History for the request, taken before this turn. The greeting is left
      // out: it is local copy, not part of the conversation upstream.
      const history = messages
        .filter((m) => m.id !== 0 && !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, { id: nextId.current++, role: "user", content: message }]);
      setInput("");
      setIsSending(true);

      try {
        const res = await fetch("/api/brutus-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, history }),
        });
        const data = await res.json().catch(() => null);

        if (!res.ok) {
          // Put the question back so trying again is one tap.
          setInput((typed) => typed || message);
          setMessages((prev) => [
            ...prev,
            {
              id: nextId.current++,
              role: "assistant",
              content:
                typeof data?.error === "string"
                  ? data.error
                  : "Something went wrong at my end. Please try again.",
              isError: true,
              // A rate limit fixes itself in a few seconds, so it needs no hand-off.
              offerHandoff: res.status !== 429,
            },
          ]);
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: nextId.current++,
            role: "assistant",
            content: String(data?.reply ?? ""),
            sources: Array.isArray(data?.sources) ? data.sources : [],
            followUps: Array.isArray(data?.followUps) ? data.followUps : [],
            offerHandoff: data?.escalate === true,
          },
        ]);
      } catch {
        setInput((typed) => typed || message);
        setMessages((prev) => [
          ...prev,
          {
            id: nextId.current++,
            role: "assistant",
            content: "I couldn't reach Brutus just then. Please try again.",
            isError: true,
            offerHandoff: true,
          },
        ]);
      } finally {
        setIsSending(false);
        inputRef.current?.focus();
      }
    },
    [isSending, messages],
  );

  useEffect(() => {
    if (!pending || !isOpen || isSending) return;
    setPending(null);
    void send(pending);
  }, [pending, isOpen, isSending, send]);

  if (!enabled) return null;

  const last = messages[messages.length - 1];
  const suggestions = !isSending && last?.role === "assistant" ? (last.followUps ?? []) : [];

  return (
    <>
      {/* Hidden while the panel is open: the panel has its own close button, and
          a second one sitting on top of the card is just clutter. */}
      {!isOpen ? (
        <button
          ref={launcherRef}
          type="button"
          className="brutus-widget__launcher brutus-widget__launcher--robot"
          onClick={() => setIsOpen(true)}
          onMouseEnter={() => setLauncherHover(true)}
          onMouseLeave={() => setLauncherHover(false)}
          onFocus={() => setLauncherHover(true)}
          onBlur={() => setLauncherHover(false)}
          aria-expanded={false}
          aria-controls="brutus-widget-panel"
          data-tucked={tucked ? "true" : undefined}
        >
          {/* The shiny button's rotating rim (see `.shiny-btn__ring` in
              styles/components/buttons.css), recoloured for a pale pill. */}
          <span className="brutus-widget__launcher-ring" aria-hidden="true" />
          {/* Animates only while hovered or focused: a live robot on every page
              would break this widget's no-per-frame-JS rule. */}
          <BrutusRobot size={36} animate={launcherHover} mood="happy" className="brutus-widget__launcher-bot" />
          <span className="brutus-widget__launcher-label">Ask Brutus</span>
        </button>
      ) : null}

      {isOpen ? (
        <section id="brutus-widget-panel" className="brutus-widget__panel" aria-label="Ask Brutus">
          <header className="brutus-widget__header">
            <span className="brutus-widget__avatar brutus-widget__avatar--robot">
              <BrutusRobot size={34} mood={isSending ? "thinking" : "idle"} />
            </span>
            <div className="brutus-widget__identity">
              <p className="brutus-widget__title">Brutus</p>
              <p className="brutus-widget__subtitle">New here? Ask me what BalloAds can do for you</p>
            </div>
            <button
              type="button"
              className="brutus-widget__close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </header>

          {/* data-lenis-prevent is required, not decorative: Lenis runs page-wide
              (components/ui/SmoothScroll.tsx) and intercepts wheel input, so
              without this the thread's own overflow never sees the wheel and
              scrolling up inside the chat scrolls the page instead. */}
          <div
            className="brutus-widget__thread"
            ref={threadRef}
            data-lenis-prevent
            role="log"
            aria-live="polite"
            aria-atomic="false"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`brutus-widget__row brutus-widget__row--${
                  message.role === "user" ? "out" : "in"
                }`}
              >
                <div
                  className={`brutus-widget__bubble${message.isError ? " brutus-widget__bubble--error" : ""}`}
                >
                  <p>
                    {message.role === "user"
                      ? message.content
                      : splitContactLinks(message.content).map((part, i) =>
                          part.href ? (
                            <a key={i} href={part.href}>
                              {part.text}
                            </a>
                          ) : (
                            part.text
                          ),
                        )}
                  </p>
                </div>

                {message.sources && message.sources.length > 0 ? (
                  <div className="brutus-widget__sources">
                    <p className="brutus-widget__sources-label">Read more</p>
                    <ul>
                      {message.sources.map((source, i) => (
                        <li key={`${source.title}-${i}`}>
                          {source.url ? (
                            <Link href={source.url} onClick={() => setIsOpen(false)}>
                              {source.title}
                              <ArrowUpRight size={12} aria-hidden="true" />
                            </Link>
                          ) : (
                            <span>{source.title}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {message.offerHandoff ? (
                  <button type="button" className="brutus-widget__handoff" onClick={handoff}>
                    Talk to our team
                  </button>
                ) : null}
              </div>
            ))}

            {isSending ? (
              <div className="brutus-widget__row brutus-widget__row--in">
                <div className="brutus-widget__bubble brutus-widget__bubble--typing">
                  <span className="brutus-widget__typing">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="sr-only">Brutus is typing</span>
                </div>
              </div>
            ) : null}
          </div>

          <div className="brutus-widget__footer">
            {suggestions.length > 0 ? (
              <div className="brutus-widget__suggestions">
                {suggestions.slice(0, 2).map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="brutus-widget__suggestion"
                    onClick={() => send(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : null}

            <form
              className="brutus-widget__composer"
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask a question"
                maxLength={MAX_MESSAGE_CHARS}
                aria-label="Your question"
              />
              <button
                type="submit"
                disabled={isSending || input.trim() === ""}
                aria-label="Send question"
              >
                <Send size={15} aria-hidden="true" />
              </button>
            </form>

            <p className="brutus-widget__fineprint">
              Answers come from this site.{" "}
              {/* The link is here for the in-between case: a grounded answer can
                  still end in "the team can quote that", and then the visitor needs
                  somewhere to go. Dropped when the bubble above already offers it,
                  so the same button never shows twice. */}
              {last?.offerHandoff ? (
                "If Brutus is not sure, our team can help."
              ) : (
                <>
                  <button
                    type="button"
                    className="brutus-widget__fineprint-link"
                    onClick={handoff}
                  >
                    Talk to our team
                  </button>{" "}
                  any time.
                </>
              )}
            </p>
          </div>
        </section>
      ) : null}
    </>
  );
}
