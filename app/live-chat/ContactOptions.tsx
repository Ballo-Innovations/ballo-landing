"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { isFeatureEnabled } from "@/lib/featureFlags";
import { openBookDemo } from "@/lib/demoBooking/open";

const PHONE = "+260979611334";
const PHONE_LABEL = "+260 97 961 1334";
const EMAIL = "hello@balloads.com";

export default function ContactOptions() {
  // Read flags after mount: they honour a localStorage override that only
  // exists in the browser, so server and client render the same first markup.
  const [assistant, setAssistant] = useState(false);
  const [bookDemo, setBookDemo] = useState(false);
  useEffect(() => {
    setAssistant(isFeatureEnabled("siteAssistant"));
    setBookDemo(isFeatureEnabled("bookDemo"));
  }, []);

  return (
    <>
      <div className="info-page__actions">
        {assistant ? (
          <button
            type="button"
            className="info-page__btn info-page__btn--primary"
            onClick={() => window.dispatchEvent(new Event("open-site-assistant"))}
          >
            Chat with Brutus now
          </button>
        ) : null}
        <a
          href={`mailto:${EMAIL}`}
          className={`info-page__btn${assistant ? "" : " info-page__btn--primary"}`}
        >
          Email us
        </a>
        <a href={`tel:${PHONE}`} className="info-page__btn">
          Call us
        </a>
      </div>

      <ul className="info-page__list">
        {assistant ? (
          <li className="info-page__item">
            <h2>Ask Brutus, any time</h2>
            <p>
              Brutus is our AI assistant. It answers questions about features, pricing and getting
              started straight away, and passes you to the team when it can&apos;t help.
            </p>
          </li>
        ) : null}
        <li className="info-page__item">
          <h2>Email</h2>
          <p>
            Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a> and the team will get back to you.
          </p>
        </li>
        <li className="info-page__item">
          <h2>Phone</h2>
          <p>
            Call <a href={`tel:${PHONE}`}>{PHONE_LABEL}</a> to speak to the team.
          </p>
        </li>
        {bookDemo ? (
          <li className="info-page__item">
            <h2>See it with the team</h2>
            <p>
              <Link href="/book-demo?from=contact" onClick={(e) => openBookDemo(e, "contact")}>
                Book a 30-minute demo
              </Link>{" "}
              and we will walk you through a campaign for your business.
            </p>
          </li>
        ) : null}
        <li className="info-page__item">
          <h2>Help articles</h2>
          <p>
            Answers to common questions are in <Link href="/resources">Resources</Link>.
          </p>
        </li>
      </ul>
    </>
  );
}
