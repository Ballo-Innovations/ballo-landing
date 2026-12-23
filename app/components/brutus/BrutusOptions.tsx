"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { BrutusRobot, type BrutusMood, type BrutusRobotHandle } from "./BrutusRobot";
import { openBrutus } from "./brutusAsk";
import { APP_LINKS } from "@/lib/appLinks";

/**
 * /brutus page (flag: brutusStage). One site-blue screen: the headline across the top, the live robot on the left
 * and the four things Brutus does as big numbers on the right, then an arched section with the calls to action.
 */

type Cap = { title: string; text: string; mood: BrutusMood };

const CAPS: Cap[] = [
  {
    title: "Writes your campaigns",
    text: "SMS, WhatsApp and email in your voice, with each customer's name in it.",
    mood: "typing",
  },
  {
    title: "Picks the right people",
    text: "Lapsed customers, regulars or new sign-ups. Brutus finds who should hear from you.",
    mood: "thinking",
  },
  {
    title: "Answers on WhatsApp",
    text: "Replies to customers day and night, and hands over to your team when it should.",
    mood: "speaking",
  },
  { title: "Tells you what worked", text: "Your results in plain words, and what to try next time.", mood: "happy" },
];

/** Robot size for the viewport: the live robot draws at a fixed pixel size. */
function useBotSize(desktop: number, phone: number) {
  const [size, setSize] = useState(desktop);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = () => setSize(mq.matches ? phone : desktop);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [desktop, phone]);
  return size;
}

/** Robot that settles into a mood for a moment, then back to idle. */
function useMood() {
  const [mood, setMood] = useState<BrutusMood>("idle");
  const timer = useRef<number | undefined>(undefined);
  const flash = (m: BrutusMood, ms = 2400) => {
    window.clearTimeout(timer.current);
    setMood(m);
    timer.current = window.setTimeout(() => setMood("idle"), ms);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { mood, setMood, flash };
}

function Numbers({ onPick }: { onPick?: (c: Cap) => void }) {
  return (
    <ol className="bo-num">
      {CAPS.map((c, i) => (
        <li key={c.title} onMouseEnter={() => onPick?.(c)}>
          <span className="bo-num__n" aria-hidden="true">
            0{i + 1}
          </span>
          <div>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function BrutusOptions() {
  const robot = useRef<BrutusRobotHandle>(null);
  const { mood, setMood, flash } = useMood();
  const size = useBotSize(380, 230);
  const router = useRouter();
  return (
    <div className="bo bo-b bo--b5">
      <section className="bo-b__hero">
        <span className="bo-b__mark" aria-hidden="true">
          Brutus
        </span>
        <div className="bo-frame">
          <h1 className="bo-b__title bo-b__title--home bo-b__title--wide">
            Meet <span className="bo-hl-cyan">Brutus.</span> Marketing
            <br />
            that <span className="bo-hl-sky">writes itself.</span>
          </h1>
        </div>
        <div className="bo-frame bo-b__grid">
          <div className="bo-b__bot">
            <span className="bo-b__disc" aria-hidden="true" />
            <button
              type="button"
              className="bo-botbtn"
              aria-label="Say hello to Brutus"
              onClick={() => {
                robot.current?.poke();
                flash("happy");
              }}
            >
              <BrutusRobot key={size} ref={robot} size={size} mood={mood} />
            </button>
          </div>
          <div className="bo-b__copy">
            <Numbers onPick={(c) => flash(c.mood)} />
          </div>
        </div>
      </section>

      <section className="bo-b__arc bo-b__arc--cta">
        <div className="bo-frame">
          <h2 className="section-h2 bo-b__cta-title">Ready to meet Brutus?</h2>
          <p className="bo-lead">Sign up free and ask it for your first campaign.</p>
          <div className="bo-b__ctas">
            <a href={APP_LINKS.signUp} className="btn-primary group">
              Get Started <ArrowRight size={18} aria-hidden="true" style={{ marginLeft: 8 }} />
            </a>
            <button
              type="button"
              className="btn-secondary group"
              onClick={() => {
                setMood("listening");
                if (!openBrutus()) router.push("/live-chat");
              }}
            >
              Ask Brutus a question
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
