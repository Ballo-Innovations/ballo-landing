"use client";

import * as React from "react";
import { FeatureChipRows } from "./FeatureChips";
import { motion, useMotionValue, useMotionValueEvent, useTransform } from "framer-motion";

import { Phone3D } from "./Phone3D";
import { StoreBadge } from "./StoreBadge";
import { PhoneOnboardingScreen } from "./PhoneOnboardingScreen";
import {
  ContainerScroll,
  ContainerSticky,
  useContainerScrollContext,
} from "./AnimatedVideoOnScroll";
import { at, clamp01, easeInOut, easeOut, lerp, staggered, type Range } from "@/lib/cinematic";
import { LATCH_FLIP, useLatchedBeat } from "./useLatchedBeat";
import { DustMirrorProvider } from "./DustMirror";
import { PHONE_ASIDE_SCALE_NARROW, asideScaleFor } from "@/lib/heroAsideScale";

/**
 * The hero's handover to the phone.
 *
 * The hero pins, its own elements leave sideways, and the phone rises into the
 * space they vacate. Nothing shrinks and nothing is clipped, which is what
 * makes this simpler than the zoom-out it replaces: that version needed an
 * opaque card so the device could not be seen through the hero's transparent
 * background, and that card was in turn what kept covering the marquee band.
 * With the hero leaving rather than closing, none of it is needed.
 *
 * Which way an element goes is not declared in the markup. Each is measured
 * once and sent toward whichever edge of the stage it already sits nearer, so
 * the copy column travels left and the figure travels right without either of
 * them being told to.
 */

/**
 * The handover, then the five-card sequence, on one track.
 *
 * This pin owns the whole "Why Choose" scene now — heading, phone and all five
 * feature cards — rather than previewing two of them and handing the rest to a
 * section below. Four swaps need the bulk of the scroll, so the handover (the
 * hero leaving, the phone arriving, the copy swapping) is compressed into the
 * opening `HANDOVER_END` of the track and the cards get the rest.
 *
 * Every range below is still written in the numbers it was tuned in — where the
 * handover ran from 0 to `HANDOVER_TUNED_END` — and `hand()` maps them onto
 * their share of the real track. Restating them against the track directly
 * would mean renumbering all six of them every time this split moves, and each
 * one is tuned against the others rather than against the track.
 *
 * The physical scroll the handover gets is unchanged by the split, and stayed
 * unchanged when the card sequence was shortened: it is HANDOVER_END of
 * TRACK_CLASS, which is 432vh at both 0.48/900vh and 0.72/600vh.
 */
/**
 * Track length in vh. The stage is one viewport, so the pin holds for
 * `TRACK_VH - 100` of scroll.
 *
 * 700 → 880 for the Brutus act (ADR 0016). Everything before that act was
 * tuned on the 700vh track and is restated through `TUNED`, so it keeps the
 * scroll it had.
 */
const TRACK_VH = 880;
/** Tailwind needs the class as a literal; keep it in step with `TRACK_VH`. */
const TRACK_CLASS = "h-[880vh]";
const SCROLL_VH = TRACK_VH - 100;
const TUNED = 600 / SCROLL_VH;

// Scaled by 6/7 when the track grew from 600vh to 700vh for the outro
// (ADR 0009), so the handover and the cards keep their physical scroll.
const HANDOVER_END = 0.72 * (6 / 7) * TUNED;
const HANDOVER_TUNED_END = 0.9;
const hand = ([from, to]: Range): Range => [
  (from / HANDOVER_TUNED_END) * HANDOVER_END,
  (to / HANDOVER_TUNED_END) * HANDOVER_END,
];

/**
 * The hero's elements leave over the first stretch of the track.
 *
 * Shortened to match what they actually do: with the per-element speeds below,
 * the last of them is clear well before the old 0.55, so the nominal range was
 * describing a departure that had already finished.
 */
const ITEMS_OUT: Range = hand([0, 0.38]);

/**
 * Gap between one element's departure and the next.
 *
 * Deliberately tiny. Every step of stagger is dead scroll for the elements at
 * the end of the queue: at six elements even a small gap left the last of them
 * waiting through a third of the range before moving at all. The per-element
 * speeds below are what separate the departures now, and they do it while
 * everything is already in motion rather than by making some of it wait.
 */
const ITEM_STAGGER = 0.025;

/**
 * The phone rises from below.
 *
 * Overlapping the departures rather than waiting for them: it starts while the
 * last elements are still on their way out, so there is no stretch of empty
 * stage between the two. Starting it at 0.36 left a visible gap, because the
 * elements were gone by about a quarter of the way through.
 */
const PHONE_IN: Range = hand([0.14, 0.58]);

/**
 * How far below its resting place the phone starts, as a fraction of the stage.
 *
 * A whole stage height, so the device begins genuinely off-stage. It used to
 * travel about half that and rely on its own fade to stay unseen at rest; with
 * the fade gone the top of the phone was left poking into the bottom of the
 * hero before any scrolling. One full height clears it for any device shorter
 * than the stage, without measuring the mockup.
 */
const PHONE_RISE = 1;

/**
 * The band travels to the middle of the stage over the whole handover.
 *
 * Tied to the end of the phone's arrival, so the line settles as the device
 * does. It read as a separate animation when it finished earlier than the rest.
 */
export const BAND_RISE: Range = [0, PHONE_IN[1]];
const BAND_TOP: Range = [86, 50];
const BAND_SCALE: Range = [1, 1.3];

/* ── Act two ──────────────────────────────────────────────────────────────
   Once the device has fully arrived it steps aside and the "What We're
   About" copy comes in beside it. Both live on this pin rather than in the
   section below, which is what lets the copy be placed against the phone
   instead of waiting for a separate section to scroll up under it. */

/**
 * The phone drifts out of the middle to make room, and it goes first.
 *
 * Opened earlier than it was (0.6) to buy the band somewhere to leave. The
 * order of this beat is the device moving, then the tagline going, then the
 * copy arriving — three things one after another rather than two of them
 * happening over each other. Nothing else in the beat had room to give: the
 * copy has to be settled before `TEXT_SWAP`, so the space came from starting
 * the move sooner.
 */
const PHONE_ASIDE: Range = hand([0.54, 0.66]);
/** As a percentage of the stage, so it holds at any viewport width. */
const PHONE_ASIDE_X = -26;
/** Narrow (<=900px) aside scale; wider viewports use `asideScaleFor`. */
const PHONE_ASIDE_SCALE = PHONE_ASIDE_SCALE_NARROW;

/**
 * The copy arrives from the right, into the half the phone just left.
 *
 * Settles well before `TEXT_SWAP` starts, so there is a stretch where "What
 * We're About" is simply sitting there readable rather than arriving and
 * leaving in one movement. The end is what that depends on, so the end is what
 * held still when the start moved out to 0.64 to let `BAND_EXIT` finish first.
 */
const ASIDE_IN: Range = hand([0.64, 0.72]);

/** The halo behind the phone: up only once "What We're About" has arrived. */
const HALO_IN: Range = [ASIDE_IN[1], ASIDE_IN[1] + (ASIDE_IN[1] - ASIDE_IN[0])];

/**
 * Archived 2026-10-15 (docs/adr/0001-archive-why-halo-and-chips.md): the halo
 * is off until it has a new home. Flip to true to bring it back as it was.
 */
const SHOW_PHONE_HALO = false;

/**
 * Archived 2026-10-18 (ADR 0008 update): the feature pills scrolling behind
 * the phone are off. Flip to true to bring them back as they were.
 */
const SHOW_PHONE_CHIPS = false;

/**
 * The band leaves: after the phone has started moving, before the copy lands.
 *
 * It used to fade across `BAND_WORDMARK`, which opens at 0.62 — the same
 * instant `ASIDE_IN` did. The two therefore overlapped: "YOUR DIGITAL
 * MARKETING ASSISTANT" was still legible across the stage while "What We're
 * About" was reading beside the phone, which is the one thing the band leaving
 * was meant to prevent.
 *
 * It then went out ahead of the phone instead, which traded one wrong order
 * for another — the tagline vanishing off a stage nothing had begun to leave.
 * Sitting inside `PHONE_ASIDE` (0.54–0.66) and ending before `ASIDE_IN`
 * (0.64), it now reads as the consequence of the device moving rather than as
 * its own event.
 *
 * Not to be confused with `BAND_OUT` below, which dims the band to `BAND_DIM`
 * late in the pin. That now runs against a band that left long before, and is
 * left in place only because it is part of this file's timeline rather than
 * the band's own.
 */
export const BAND_EXIT: Range = hand([0.57, 0.63]);

/**
 * Act three: "What We're About" hands off to "Why Choose BalloAds" in place,
 * rather than the phone leaving and a second phone arriving beside a second
 * block of copy. The phone that is already on screen stays exactly where it
 * is and its own screen changes what it's showing; the copy column crossfades
 * the same way. Two beats, and the copy leads:
 *
 *   1. "What We're About" 's copy crossfades to "Why Choose" 's heading, in
 *      the same spot
 *   2. only then does the phone's screen crossfade from the onboarding mock to
 *      the feature cards, and go on to run all five of them
 */
/** The copy goes first, and finishes before the phone's screen starts. */
export const TEXT_SWAP: Range = hand([0.76, 0.86]);

/**
 * Where the store badges animate in: once the phone has finished stepping aside.
 *
 * Not before: the device moving left and two pills arriving from the same side
 * at the same time is two pieces of motion crossing each other. Past this
 * point the phone is parked and the badges land on something standing still.
 *
 * A trigger, not a range. The badges used to be scrubbed across the scroll
 * between here and `TEXT_SWAP`, which left them wherever the reader stopped,
 * half on and half off the window. Now scroll only decides whether they are
 * shown; the animation itself runs on its own clock (a CSS transition — see
 * `.hero-store-badges` in cinematic-hero.css).
 */
// With the pills (ADR 0010): the badges ride in on `ASIDE_IN` too, scrubbed
// from the left the same way (see `placeHalo` in HeroPhone).
const BADGES_SHOW_AT = ASIDE_IN[0];
/*
 * There is no matching point where they animate out. They used to leave at
 * `TEXT_SWAP`, then after the fifth feature card; both read as the page losing
 * its call to action. They now stay on the phone through the last card and
 * scroll away with it when the pin releases. The only way they animate out is
 * scrolling back up past `BADGES_SHOW_AT`.
 */

/**
 * While the band holds the wordmark instead of the travelling line.
 *
 * Act two is the one beat where the band had nothing to say: the hero has
 * gone, "What We're About" is being read beside the device, and the tagline
 * kept scrolling past behind it — a second line of moving type competing with
 * the copy for the same attention. So the dust comes to rest as "BalloAds"
 * for the length of that beat. It opens as the copy arrives and closes exactly
 * where `TEXT_SWAP` does, which is where the per-card words take over.
 */
export const BAND_WORDMARK: Range = hand([0.62, 0.86]);
/*
 * The copy swap used to slide too: the outgoing block left 64px to the left
 * and the incoming one arrived from 64px to the right, which is what
 * `TEXT_SWAP_DISTANCE` was. Both are gone. The headings turn over character by
 * character now (`data-flip`), and a block travelling sideways underneath
 * letters that are hinging in place is two transitions playing over each
 * other — the same reason `ASIDE_IN` no longer slides the column in.
 * What is left on these two layers is the crossfade, which is what keeps one
 * from being legible through the other.
 */
/**
 * The whole rest of the track: the five-card sequence (see `WhyCardSequence`)
 * runs here, four swaps and their dwells, holding on the last card until the
 * pin releases. Exported so the sequence can remap the same scroll progress
 * into its own [0, 1].
 */
export const PHONE_CONTENT: Range = [HANDOVER_END, (6 / 7) * TUNED];

/* ── Act four: Brutus (ADR 0016) ───────────────────────────────────────────
   The phone stays. "Why Choose" leaves sideways around it, the device comes
   back to the middle, turns to landscape and plays the Brutus film on its own
   screen, and the Brutus copy rises in from the bottom underneath it. Then
   the copy leaves sideways and the phone is handed to `JourneyPhone`
   (`HANDOFF`, ADR 0017), which carries it on through the Who section that is
   already arriving (see `BrutusSection`) and the rest of the page.

   Stated in vh of scroll after the last card's dwell. */
const WHY_END = PHONE_CONTENT[1];
const act = (from: number, to: number): Range => [
  WHY_END + from / SCROLL_VH,
  WHY_END + to / SCROLL_VH,
];

/**
 * "Why Choose" leaves the way the hero did (ADR 0009): sideways, travel only,
 * the copy to the right and the badges and pills to the left. The badges ride
 * on the phone, so they have to be clear before it starts to turn.
 */
export const WHY_OUT = act(0, 70);
/** The phone returns to the middle of the stage at full size… */
const PHONE_HOME = act(10, 85);
/** …and, overlapping that, turns a quarter to landscape and grows. */
const PHONE_TURN = act(40, 100);
/** The screen swaps from the last card to the film as the turn lands. Latched. */
const FILM_IN = act(78, 100);
/** The Brutus copy rises in from the bottom, under the device. */
const BRUTUS_IN = act(100, 150);
/** Then the copy leaves sideways before the pin releases. */
const BRUTUS_OUT = act(196, 262);

/**
 * Where this pin hands the phone over to `JourneyPhone` (ADR 0017), which
 * carries it through the rest of the page. From here on the hero's own phone
 * is hidden and the journey phone, drawn in the same pose and playing the
 * same film, is the one on screen.
 */
export const HANDOFF = BRUTUS_OUT[0];

/**
 * What the journey phone needs to pick up exactly where this one is: the
 * landscape pose in viewport px (the stage is pinned at the top of the
 * viewport, so stage px are viewport px), and the film, for its playhead.
 * Written by `HeroPhone` whenever it measures; read at the hand-off.
 */
export const PHONE_HANDOFF: {
  pose: { cx: number; cy: number; w: number } | null;
  video: HTMLVideoElement | null;
} = { pose: null, video: null };
/**
 * Just the crossfade — the onboarding mock fading out under the cards.
 *
 * Placed against the point the COPY turns over rather than written as its own
 * pair of numbers, because that is the thing it has to follow and the two are
 * easy to mis-set by eye. Both this and `TEXT_SWAP` are latched beats (see
 * `useLatchedBeat`), and a latched beat turns over at `LATCH_FLIP` of its
 * range, not at its end — so two ranges that look adjacent can turn over a
 * long way apart. They did: at hand([0.86, 0.9]) the copy turned over at 0.652
 * of the track and the screen not until 0.706, and for a quarter of a viewport
 * of scrolling "Why Choose BalloAds?" was being read beside a phone still
 * showing the onboarding mock from "What We're About". Moving the range by eye
 * closed most of that gap and left 65px of it.
 *
 * Ending before `PHONE_CONTENT` opens still holds: the phone is never fading
 * in while its first card is already dwelling. The cards clamp to the first of
 * them below that range, so what this fades up to is the card the sequence is
 * about to start on.
 */
/** How long the crossfade's window is, in track progress. */
const PHONE_SCREEN_SPAN = 0.048;
/**
 * How far after the copy turns over the phone's screen does, in track progress.
 *
 * Zero: they turn over on the same frame. This beat was designed with the copy
 * leading, and it still reads that way — the copy's swap is 0.9s against
 * the screen's 0.32s, so the heading is still changing after the screen has
 * settled — but the LEAD is now in how long each takes rather than in where
 * each is triggered. Any positive value here is a window, however short, in
 * which "Why Choose BalloAds?" is being read beside the onboarding mock, which
 * is the thing this was tuned to get rid of. At 0.005 that window was 20px of
 * scroll, and a reader stopped inside it still saw the stale screen.
 */
const PHONE_SCREEN_LEAD = 0;
const COPY_FLIP = lerp(TEXT_SWAP[0], TEXT_SWAP[1], LATCH_FLIP);
const PHONE_SCREEN_CROSSFADE: Range = [
  COPY_FLIP + PHONE_SCREEN_LEAD - LATCH_FLIP * PHONE_SCREEN_SPAN,
  COPY_FLIP + PHONE_SCREEN_LEAD + (1 - LATCH_FLIP) * PHONE_SCREEN_SPAN,
];

/**
 * The band dissolves once the phone has finished moving aside, not while it
 * is still travelling.
 *
 * It used to be tied to ASIDE_IN, which overlapped `PHONE_ASIDE` almost
 * exactly — and because the band is what lights the middle of the stage, the
 * phone lost its backlight in the middle of its own move and read as fading
 * out, even though its opacity never left 1. Starting the dissolve at the end
 * of the move keeps the device lit the whole way across; it still clears
 * before "Why Choose" arrives, which is what it was tied to ASIDE_IN for.
 */
/*
 * Moved to after the wordmark, not through the middle of it. At
 * hand([0.7, 0.78]) this dimming landed inside `BAND_WORDMARK` — so the dust
 * settled into "BalloAds" and was faded to half strength in the same breath.
 * It now starts where the wordmark hands over to the per-card words, which is
 * the copy this dimming was tuned for.
 */
const BAND_OUT: Range = hand([0.86, 0.9]);
/**
 * What the band dims *to*, rather than out to. It is the one element that runs
 * the whole length of the pin, and it is the only thing keeping the middle of
 * the stage from reading as empty once the phone has stepped aside — so it
 * stays there, quietly, behind "What We're About" and "Why Choose" both.
 *
 * Low enough that the copy in front of it is the thing being read: this is
 * texture at this point in the pin, not type.
 */
const BAND_REST_OPACITY = 0.5;

/**
 * Track length (now `TRACK_VH`, above): the handover, then act two, then the
 * in-place handoff to "Why Choose". `PHONE_CONTENT` needs room to fit an actual card swap (see
 * `WhyPreviewCards`), not just a crossfade.
 *
 * Shortened from 900vh, and the shortening is all in the card sequence. At
 * 900vh the cards had 468vh between five of them — roughly a full viewport of
 * scrolling to advance one card, so a reader had to wheel several times per
 * step and the section read as stuck. They have 168vh now, about 35vh a card,
 * which one ordinary flick clears; the snap finishes the step from there.
 *
 * The handover is untouched by this. It was 0.48 of 900vh and is 0.72 of
 * 600vh — 432vh either way — which is exactly what `HANDOVER_END` and `hand()`
 * are for: the split moves, the beats before it do not.
 */

/**
 * The element's true on-screen extent, its transformed descendants included.
 *
 * `getBoundingClientRect` reports an element's own box; a child's transform
 * does not expand it. That matters here because `.hero-person-stage` holds four
 * stacked figures, each with its own `--person-scale` (up to 1.2) and
 * `--person-x` offset, so an image can reach well past the box that contains
 * it. Sending the stage exactly its own width off screen therefore left the
 * overhang of the wider cutouts still visible at the edge.
 *
 * Each descendant's rect already accounts for its own transforms, so unioning
 * them gives the extent that actually has to clear the stage. Measured once per
 * survey, not per frame.
 */
function visualRect(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  let left = r.left;
  let right = r.right;
  let top = r.top;
  let bottom = r.bottom;

  for (const child of el.querySelectorAll<HTMLElement>("*")) {
    const c = child.getBoundingClientRect();
    // Skip anything with no box: it contributes nothing and an empty rect at
    // the origin would drag the union to the top left of the document.
    if (!c.width && !c.height) continue;
    if (c.left < left) left = c.left;
    if (c.right > right) right = c.right;
    if (c.top < top) top = c.top;
    if (c.bottom > bottom) bottom = c.bottom;
  }

  return { left, right, top, bottom, width: right - left, height: bottom - top };
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mql.matches);
    apply();
    mql.addEventListener("change", apply);
    return () => mql.removeEventListener("change", apply);
  }, []);
  return reduced;
}

/**
 * The App Store and Google Play badges, on the phone.
 *
 * They ride inside `Phone3D`'s `floating` slot, which sits in the tilt rig's
 * `preserve-3d` space — so they lean with the device rather than sliding
 * across a flat pane in front of it, which is what the pointer tilt would make
 * of a sibling layer.
 *
 * Scroll triggers them but does not scrub them. From `BADGES_SHOW_AT` on, the
 * group carries `data-shown`, and CSS transitions take them in (or out, if the
 * reader scrolls back up) on their own clock, so there is no scroll position
 * that leaves a badge frozen halfway across the stage.
 *
 * The attribute is written straight to the DOM from the scroll subscription,
 * the way `HeroAside` and `HeroBand` write their styles. It changes at most
 * once per pass, so it would be cheap as React state too; the DOM write just
 * keeps this component out of React's render cycle entirely.
 */
function HeroStoreBadges() {
  const { scrollYProgress } = useContainerScrollContext();
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const place = () => {
      const el = ref.current;
      if (!el) return;
      const p = scrollYProgress.get();
      el.toggleAttribute("data-shown", p >= BADGES_SHOW_AT);
    };
    const unsub = scrollYProgress.on("change", place);
    place();
    return unsub;
  }, [scrollYProgress]);

  return (
    <div ref={ref} className="hero-store-badges">
      <span className="hero-store-badges__item">
        <StoreBadge store="apple" decorative />
      </span>
      <span className="hero-store-badges__item">
        <StoreBadge store="play" decorative />
      </span>
    </div>
  );
}

/**
 * The phone, rising in from below.
 *
 * Opacity and one translate on Y, nothing else. The zoom-out version had to
 * publish its screen rect for the hero to land on, and then compensate for its
 * own movement so the target did not slide out from under the animation. There
 * is no landing any more, so none of that machinery is here.
 */
/** Where the landscape phone lands, and how large, measured per layout. */
interface TurnGeometry {
  /** The scene's visual centre, relative to the turn wrapper's own centre. */
  ox: number;
  oy: number;
  /** How far that centre travels to its landscape spot, in stage px. */
  tx: number;
  ty: number;
  /** Scale in landscape. */
  k: number;
}

/**
 * Room the header needs above the landscape phone, and the gap between the
 * device and the Brutus copy under it.
 */
const TURN_TOP_RESERVE = 104;
const TURN_GAP = 28;

function HeroPhone({
  screen,
  film,
}: {
  screen?: React.ReactNode;
  film?: { src: string; poster: string };
}) {
  const { scrollYProgress } = useContainerScrollContext();
  const rootRef = React.useRef<HTMLDivElement>(null);
  /**
   * How far below its resting place the phone waits, in px. `null` until the
   * stage has been measured, which cannot happen on the server.
   *
   * It matters that this is not `0`. The rise is the phone's whole entrance,
   * so a rise of nothing puts the device at its ARRIVED position — dead centre
   * of the hero, on top of the headline — and that is the state the server
   * renders and the browser paints before the measuring effect below has run.
   * It showed as a phone flashing over the hero on every cold load. Unmeasured
   * is now its own state, and the phone is not painted at all until the real
   * distance is known (see `visibility` on the stage).
   */
  const [rise, setRise] = React.useState<number | null>(null);
  const measured = rise !== null;
  /**
   * Below 900px the copy comes in *underneath* the phone rather than beside
   * it (see `.hero-aside`), so there is no right-hand half for the device to
   * clear: drifting left there only walks it into the heading. It stays
   * centred and the stack does the separating.
   */
  const [narrow, setNarrow] = React.useState(false);
  React.useEffect(() => {
    const mql = window.matchMedia("(max-width: 900px)");
    const apply = () => setNarrow(mql.matches);
    apply();
    mql.addEventListener("change", apply);
    return () => mql.removeEventListener("change", apply);
  }, []);
  const [wideScale, setWideScale] = React.useState(PHONE_ASIDE_SCALE);
  React.useEffect(() => {
    const apply = () =>
      setWideScale(asideScaleFor(window.innerWidth, window.innerHeight));
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  const asideX = narrow ? 0 : PHONE_ASIDE_X;
  const asideScale = narrow ? PHONE_ASIDE_SCALE : wideScale;

  // Travel only, no opacity. The device arrives at full strength: a fade made
  // it materialise rather than move, and the movement is the point.
  //
  // Stated across the whole [0, 1] domain with the flats spelled out. A range
  // that does not span the source's domain will not hold its end value: it
  // interpolates back toward the first, and the phone would arrive and then
  // sink away again before the track ended.
  // Decelerating, not eased at both ends. The device has a whole stage height
  // to travel and `easeInOut` spent the opening of that almost stationary: it
  // had covered under a twentieth of the distance a fifth of the way through
  // its own range, so it seemed not to be coming at all. This one sets off at
  // once and settles into place.
  const y = useTransform(
    scrollYProgress,
    [0, PHONE_IN[0], PHONE_IN[1], 1],
    [rise ?? 0, rise ?? 0, 0, 0],
    { ease: easeOut },
  );
  const liveY = useMotionValue(rise ?? 0);
  useMotionValueEvent(y, "change", (v) => liveY.set(v));

  // Act two. The phone drifts aside and stays there for the rest of the
  // track — act three changes what's on its screen rather than moving it
  // again.
  // Act four brings it back to the middle at full size, for the turn.
  const x = useTransform(
    scrollYProgress,
    [0, PHONE_ASIDE[0], PHONE_ASIDE[1], PHONE_HOME[0], PHONE_HOME[1], 1],
    ["0%", "0%", `${asideX}%`, `${asideX}%`, "0%", "0%"],
    { ease: easeInOut },
  );
  const scale = useTransform(
    scrollYProgress,
    [0, PHONE_ASIDE[0], PHONE_ASIDE[1], PHONE_HOME[0], PHONE_HOME[1], 1],
    [1, 1, asideScale, asideScale, 1, 1],
    { ease: easeInOut },
  );

  // The onboarding mock crossfades into the feature cards over
  // `PHONE_SCREEN_CROSSFADE`; `screen` then drives its own card swap through
  // the rest of `PHONE_CONTENT`.
  //
  // BOTH sides are written here. Fading only the outgoing one leaves the cards
  // — which are opaque and stacked above — sitting on top of the onboarding
  // screen from the first frame, so the phone shows both at once rather than
  // either of them. Written straight to the DOM, not state, so this doesn't
  // re-render on every scroll frame.
  //
  // Scroll-triggered but self-timed, like the copy's own swap: a crossfade
  // that stops halfway shows the mock through the cards, which is the state
  // this whole block exists to avoid. See `useLatchedBeat`.
  const onboardingRef = React.useRef<HTMLDivElement>(null);
  const screenRef = React.useRef<HTMLDivElement>(null);
  const screenSwap = React.useRef(0);
  const placeScreen = React.useCallback(() => {
    const t = easeOut(screenSwap.current);
    if (onboardingRef.current) {
      onboardingRef.current.style.opacity = String(1 - t);
    }
    if (screenRef.current) {
      screenRef.current.style.opacity = String(t);
      // Nothing to composite while it is entirely one or the other.
      screenRef.current.style.willChange =
        t > 0.001 && t < 0.999 ? "opacity" : "auto";
    }
  }, []);
  useLatchedBeat(
    scrollYProgress,
    PHONE_SCREEN_CROSSFADE,
    screenSwap,
    placeScreen,
    // Shorter than the copy's: this one is only an opacity swap on one small
    // surface, and it follows the copy rather than accompanying it.
    0.32,
  );

  // The halo behind the settled phone: rings and a cyan bloom that come up
  // only once "What We're About" has fully arrived beside it (the end of
  // `ASIDE_IN`), and stay while it shows the feature cards. Inside the phone's
  // own layer, so it travels and scales with it.
  //
  // Written to the DOM by hand rather than passed as a motion value: a
  // scroll-linked opacity gets hardware-accelerated onto a native scroll
  // timeline, which measures the window rather than this pin, and the halo
  // sat at full strength from the first frame.
  const haloRef = React.useRef<HTMLDivElement>(null);
  // The feature pills behind the phone (ADR 0008) share the halo's timing:
  // up once the phone has settled left beside "What We're About".
  const chipsRef = React.useRef<HTMLDivElement>(null);
  const placeHalo = React.useCallback((p: number) => {
    if (haloRef.current) {
      haloRef.current.style.opacity = String(easeOut(at(p, HALO_IN)));
    }
    // With "What We're About", alongside its copy (ASIDE_IN).
    const t = at(p, ASIDE_IN);
    if (chipsRef.current) {
      // In from the left (ADR 0010), each row at its own speed. `left`, not
      // `translate`, which the outro owns.
      chipsRef.current.style.opacity = t > 0 ? "1" : "0";
      const rows = chipsRef.current.querySelectorAll<HTMLElement>(":scope > .mq");
      rows.forEach((row, i) => {
        const a = easeOut(clamp01((t - i * 0.08) * (i === 0 ? 1.5 : 1.15)));
        const x = -(window.innerWidth * 1.2) * (1 - a);
        row.style.position = "relative";
        row.style.left = x < -0.5 ? `${x.toFixed(1)}px` : "";
      });
    }
    // The store badges ride in from the left on the same beat.
    rootRef.current
      ?.querySelectorAll<HTMLElement>(".hero-store-badges__item")
      .forEach((b, i) => {
        const a = easeOut(clamp01((t - i * 0.05) * 1.8));
        const x = -(window.innerWidth * 0.6) * (1 - a);
        b.style.position = "relative";
        b.style.left = x < -0.5 ? `${x.toFixed(1)}px` : "";
      });
  }, []);
  useMotionValueEvent(scrollYProgress, "change", placeHalo);
  React.useEffect(() => placeHalo(scrollYProgress.get()), [placeHalo, scrollYProgress]);

  // ── Act four: the turn to landscape and the film ──────────────────────
  //
  // On a wrapper around the device rather than on `.hero-zoom-phone`, which
  // is stage-sized and owns x/y/scale above: the turn has to pivot on the
  // phone itself. By the end of `PHONE_HOME` that layer is back to identity,
  // so the wrapper's layout box is where the phone really is, and the
  // geometry below can be worked out from layout alone.
  const turnRef = React.useRef<HTMLDivElement>(null);
  const geomRef = React.useRef<TurnGeometry | null>(null);
  const filmRef = React.useRef<HTMLDivElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  // The pointer tilt leans on the device's own axes, which are a quarter turn
  // out once it is landscape; it is switched off for the act.
  const [turning, setTurning] = React.useState(false);

  const placeTurn = React.useCallback(
    (p: number) => {
      setTurning(p > PHONE_HOME[0]);
      const el = turnRef.current;
      const g = geomRef.current;
      if (el && g) {
        // Across with the return to the middle; up only with the turn, so the
        // tall portrait device never rises under the header before it is on
        // its side.
        const m = easeInOut(at(p, PHONE_HOME));
        const r = easeInOut(at(p, PHONE_TURN));
        el.style.transformOrigin = `calc(50% + ${g.ox.toFixed(1)}px) calc(50% + ${g.oy.toFixed(1)}px)`;
        el.style.transform =
          m > 0.0005 || r > 0.0005
            ? `translate(${(g.tx * m).toFixed(1)}px, ${(g.ty * r).toFixed(1)}px) rotate(${(-90 * r).toFixed(2)}deg) scale(${lerp(1, g.k, r).toFixed(4)})`
            : "";
      }
      const video = videoRef.current;
      if (video) {
        // Fetched from the start of the act, so the first frames are in hand
        // by the time the screen swaps; playing only while it can be seen.
        if (p > WHY_OUT[0] && video.preload !== "auto") video.preload = "auto";
        PHONE_HANDOFF.video = video;
        // Until the hand-off; the journey phone plays it from there.
        const live = p >= FILM_IN[0] && p < HANDOFF;
        if (live && video.paused) void video.play().catch(() => {});
        else if (!live && !video.paused) video.pause();
      }
    },
    [],
  );

  /**
   * Measures where the landscape phone goes. Taken with the wrapper's own
   * transform cleared; its ancestors only ever translate and scale, so their
   * scale can be divided back out of the rects.
   */
  const surveyTurn = React.useCallback(() => {
    const el = turnRef.current;
    const scene = el?.querySelector<HTMLElement>(".phone3d-scene");
    const stage = el?.closest<HTMLElement>(".ch-stage");
    if (!el || !scene || !stage) return;
    const prev = el.style.transform;
    el.style.transform = "";
    const wr = el.getBoundingClientRect();
    const sr = scene.getBoundingClientRect();
    el.style.transform = prev;
    const k0 = wr.width / (el.offsetWidth || 1);
    if (!k0) return;
    const ox = (sr.left + sr.width / 2 - (wr.left + wr.width / 2)) / k0;
    const oy = (sr.top + sr.height / 2 - (wr.top + wr.height / 2)) / k0;
    // Portrait size; landscape swaps the two.
    const sw = sr.width / k0;
    const sh = sr.height / k0;

    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const copy = stage.querySelector<HTMLElement>(".hero-brutus");
    const copyTop = copy ? copy.offsetTop : H * 0.62;
    const top = Math.min(TURN_TOP_RESERVE, H * 0.12);
    const availH = Math.max(80, copyTop - TURN_GAP - top);
    const availW = W * (W <= 900 ? 0.92 : 0.72);
    const k = Math.min(availW / sh, availH / sw, 2.4);

    // The wrapper's layout centre, in stage px (`.hero-zoom-phone` fills the
    // stage, and is at identity by the time the turn lands).
    const wcx = el.offsetLeft + el.offsetWidth / 2;
    const wcy = el.offsetTop + el.offsetHeight / 2;
    geomRef.current = {
      ox,
      oy,
      tx: W / 2 - (wcx + ox),
      ty: top + availH / 2 - (wcy + oy),
      k,
    };
    PHONE_HANDOFF.pose = { cx: W / 2, cy: top + availH / 2, w: sh * k };
  }, []);

  React.useEffect(() => {
    const run = () => {
      surveyTurn();
      placeTurn(scrollYProgress.get());
    };
    run();
    window.addEventListener("resize", run);
    // The copy under the phone changes height once the web fonts land.
    void document.fonts?.ready.then(run);
    return () => window.removeEventListener("resize", run);
  }, [surveyTurn, placeTurn, scrollYProgress]);
  useMotionValueEvent(scrollYProgress, "change", placeTurn);

  // The last card hands the screen to the film: latched like the other screen
  // swap, so it never rests half and half.
  const filmSwap = React.useRef(0);
  const placeFilm = React.useCallback(() => {
    if (filmRef.current) {
      filmRef.current.style.opacity = String(easeOut(filmSwap.current));
    }
  }, []);
  useLatchedBeat(scrollYProgress, FILM_IN, filmSwap, placeFilm, 0.4);

  React.useEffect(() => {
    const stage = rootRef.current?.closest(".ch-stage") as HTMLElement | null;
    const apply = () => {
      const next = (stage?.clientHeight || window.innerHeight) * PHONE_RISE;
      setRise(next);
      if (scrollYProgress.get() <= PHONE_IN[0]) liveY.set(next);
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [scrollYProgress, liveY]);

  return (
    <motion.div
      ref={rootRef}
      className="hero-zoom-phone"
      /* Hidden, not just displaced, until the rise is known: the server has no
         stage to measure, so the markup it sends would otherwise place the
         phone at y=0 — over the hero copy — for as long as it takes hydration
         to run. `visibility` rather than a mount gate so the device and its
         screens are in the document from the start and nothing pops in. */
      style={{ x, y: liveY, scale, visibility: measured ? "visible" : "hidden" }}
      aria-hidden="true"
    >
      {/* Pointer tilt is back on. It was off for the zoom-out, which had to
          land on the phone's screen rect and could not follow a rotating
          target. Nothing measures the screen now, so the phone is free to
          lean toward the cursor as it does in "What We're About". */}
      {SHOW_PHONE_HALO ? <div ref={haloRef} className="hero-phone-halo" /> : null}
      {SHOW_PHONE_CHIPS ? (
        <div ref={chipsRef} className="aside-copy-rows hero-phone-chips">
          <FeatureChipRows />
        </div>
      ) : null}
      <div ref={turnRef} className="hero-phone-turn">
      <Phone3D floating={<HeroStoreBadges />} interactive={!turning}>
        {/* Two screens stacked in the same box, crossfading — the onboarding
            mock is what's on the phone at rest, `screen` (the feature-card
            preview) is what it hands off to. Absolute-on-relative rather than
            a mount/unmount swap, so neither screen ever pops during the
            crossfade. */}
        <div ref={onboardingRef} style={{ position: "absolute", inset: 0 }}>
          <PhoneOnboardingScreen />
        </div>
        {screen ? (
          <div ref={screenRef} style={{ position: "absolute", inset: 0, opacity: 0 }}>
            {screen}
          </div>
        ) : null}
        {/* The Brutus film, on the screen once the device is landscape. The
            video is turned back a quarter inside it so it plays upright. */}
        {film ? (
          <div ref={filmRef} className="hero-phone-film" style={{ opacity: 0 }}>
            <video
              ref={videoRef}
              className="hero-phone-film__video"
              src={film.src}
              poster={film.poster}
              muted
              loop
              playsInline
              preload="none"
            />
          </div>
        ) : null}
      </Phone3D>
      </div>
    </motion.div>
  );
}

/** One element's departure: which way, how far, how quickly, and from what. */
interface Departure {
  el: HTMLElement;
  dx: number;
  speed: number;
  /**
   * The transform the element already had, if any.
   *
   * Some of these carry one at rest: `.hero-rings` is centred and scaled by
   * `translate(-50%, -50%) scale(1.45)`. Writing the exit straight onto
   * `transform` would throw that away and the element would jump to its
   * untransformed position on the first frame of the scroll. The exit is
   * composed in front of it instead.
   */
  base: string;
}

/**
 * Range of exit speeds, as a multiplier on the element's own progress.
 *
 * Never below 1, so every element still clears the stage by the end of
 * ITEMS_OUT; the faster ones simply get there sooner. Which element gets which
 * speed is decided by its size: a small line of copy leaves briskly, the
 * figure drifts. Reading it off the measured box rather than the index means
 * the spread follows the composition instead of DOM order.
 */
const SPEED_FAST = 1.85;
const SPEED_SLOW = 1;

/**
 * `data-hero-exit="fast"` and `="slow"` override the size rule.
 *
 * Needed where the sizes do not separate things on their own: the rings and the
 * figure occupy near-identical boxes, so the rule gave them near-identical
 * speeds. They read as different depths, not different sizes, so the depth is
 * stated instead. Nearer travels faster.
 */
const SPEED_HINTS: Record<string, number> = {
  fast: SPEED_FAST,
  slow: SPEED_SLOW,
};

/**
 * The hero, leaving sideways.
 *
 * The hero is passed in as `children` and is otherwise untouched. Anything
 * meant to leave carries `data-hero-exit`; DOM order is order of departure.
 */
/**
 * One side of the outro. Like `HeroParts`, each element leaves on its own:
 * `targets` lists selectors in this layer with a speed each (nearer and
 * smaller leaves faster), so the pieces separate as they go instead of
 * sliding off as one slab.
 *
 * Written to the CSS `translate` property, not `transform`: the phone tilts,
 * the pills are centred and the copy flips, all on `transform`, and
 * `translate` composes with that instead of replacing it.
 */
function OutroLayer({
  side,
  targets,
  range,
  z,
  children,
}: {
  side: "left" | "right";
  targets: Array<[selector: string, speed: number]>;
  range: Range;
  z: number;
  children: React.ReactNode;
}) {
  const { scrollYProgress } = useContainerScrollContext();
  const ref = React.useRef<HTMLDivElement>(null);
  const place = React.useCallback(
    (p: number) => {
      const root = ref.current;
      if (!root) return;
      const u0 = at(p, range);
      const sign = side === "left" ? -1 : 1;
      const dist = window.innerWidth + 120;
      targets.forEach(([sel, speed], i) => {
        // A small stagger in list order, as `ITEM_STAGGER` does for the hero.
        const u = clamp01((u0 - i * 0.04) * speed);
        const t = u * u * (3 - 2 * u);
        root.querySelectorAll<HTMLElement>(sel).forEach((el) => {
          el.style.translate = t > 0.0005 ? `${(sign * dist * t).toFixed(1)}px 0` : "";
        });
      });
    },
    [side, targets, range],
  );
  useMotionValueEvent(scrollYProgress, "change", place);
  React.useEffect(() => place(scrollYProgress.get()), [place, scrollYProgress]);
  return (
    <div ref={ref} className="hero-outro" style={{ zIndex: z }}>
      {children}
    </div>
  );
}

/**
 * Left side: badges and the near pill row first. The phone used to go last;
 * it stays now, for the Brutus act and then the rest of the page (ADR 0017).
 */
const OUTRO_LEFT: Array<[string, number]> = [
  [".hero-store-badges__item:first-child", 2.1],
  [".hero-store-badges__item:last-child", 1.9],
  [".hero-phone-chips .mq:first-child", 1.6],
  [".hero-phone-chips .mq:last-child", 1.35],
];


/** Right side: the button first, then the paragraph, the heading last. */
const OUTRO_RIGHT: Array<[string, number]> = [
  [".aside-copy-cta", 2],
  [".aside-copy > :not(.aside-copy-title):not(.aside-copy-cta)", 1.6],
  [".aside-copy-title", 1.2],
];

/**
 * The Brutus copy, under the landscape phone (ADR 0016).
 *
 * Each piece rises from below the stage at its own speed, heading first, over
 * `BRUTUS_IN`; over `BRUTUS_OUT` they leave sideways, alternating, as the old
 * Brutus stage's pieces did. Both are written to `translate` as one value.
 */
const BRUTUS_PIECES = ".brutus-stage__copy > *, .brutus-stage__cta";
const BRUTUS_EXIT: Array<[dir: 1 | -1, speed: number]> = [
  [-1, 1.9],
  [1, 1.4],
  [-1, 1.7],
  [1, 2],
];

function BrutusAct({ children }: { children: React.ReactNode }) {
  const { scrollYProgress } = useContainerScrollContext();
  const ref = React.useRef<HTMLDivElement>(null);
  const place = React.useCallback((p: number) => {
    const root = ref.current;
    const stage = root?.parentElement;
    if (!root || !stage) return;
    const tIn = at(p, BRUTUS_IN);
    const u0 = at(p, BRUTUS_OUT);
    const rise = stage.clientHeight;
    const dist = window.innerWidth + 120;
    const pieces = root.querySelectorAll<HTMLElement>(BRUTUS_PIECES);
    pieces.forEach((el, i) => {
      const a = easeOut(clamp01((tIn - i * 0.08) * 1.4));
      const [dir, speed] = BRUTUS_EXIT[Math.min(i, BRUTUS_EXIT.length - 1)];
      // Last in, first out.
      const u = clamp01((u0 - (pieces.length - 1 - i) * 0.04) * speed);
      const o = u * u * (3 - 2 * u);
      const x = dir * dist * o;
      const y = rise * (1 - a);
      el.style.translate =
        Math.abs(x) > 0.5 || y > 0.5 ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : "";
    });
    root.style.visibility = tIn > 0 && u0 < 1 ? "visible" : "hidden";
    root.style.pointerEvents = tIn > 0.9 && u0 < 0.1 ? "auto" : "none";
  }, []);
  useMotionValueEvent(scrollYProgress, "change", place);
  React.useEffect(() => place(scrollYProgress.get()), [place, scrollYProgress]);
  return (
    <div ref={ref} className="hero-brutus" style={{ visibility: "hidden" }}>
      {children}
    </div>
  );
}

function HeroParts({ children }: { children: React.ReactNode }) {
  const { scrollYProgress } = useContainerScrollContext();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const partsRef = React.useRef<Departure[]>([]);

  /**
   * Measure each element's resting position and work out its exit.
   *
   * Taken with every transform cleared first. Measuring an element that is
   * already part-way through its departure would fold the current offset into
   * the distance and each pass would send it further than the last.
   */
  const survey = React.useCallback(() => {
    const root = rootRef.current;
    const stage = root?.parentElement;
    if (!root || !stage) return;

    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-exit]"));
    // Cleared before measuring: an element already part-way through its
    // departure would fold the current offset into the distance, and every
    // pass would send it further than the last.
    for (const el of els) el.style.transform = "";

    const s = stage.getBoundingClientRect();
    const mid = s.left + s.width / 2;
    const boxes = els.map((el) => visualRect(el));
    const areas = boxes.map((r) => r.width * r.height);
    const min = Math.min(...areas);
    const max = Math.max(...areas);

    partsRef.current = els.map((el, i) => {
      const r = boxes[i];
      const centre = r.left + r.width / 2;
      // Toward the nearer edge, and far enough that the element's trailing
      // edge clears it, with a little margin for shadows and glows.
      const dx = centre < mid ? -(r.right - s.left) - 40 : s.right - r.left + 40;
      // Bigger elements leave more slowly, unless the markup says otherwise.
      // Normalised across the set actually on the stage, so it holds whatever
      // the hero contains.
      const bulk = max > min ? (areas[i] - min) / (max - min) : 0;
      const hint = SPEED_HINTS[el.dataset.heroExit ?? ""];
      const computed = window.getComputedStyle(el).transform;
      return {
        el,
        dx,
        speed: hint ?? lerp(SPEED_FAST, SPEED_SLOW, bulk),
        base: computed === "none" ? "" : ` ${computed}`,
      };
    });
  }, []);

  const place = React.useCallback(() => {
    // Native scrollY is the source of truth at the top of the page: framer can
    // hold a stale progress after a reload, which would leave the hero
    // part-gone on a page nobody has scrolled.
    const p = window.scrollY < 8 ? 0 : scrollYProgress.get();
    const groupT = at(p, ITEMS_OUT);
    const parts = partsRef.current;
    let allGone = parts.length > 0;

    parts.forEach(({ el, dx, speed, base }, i) => {
      const own = staggered(groupT, i, parts.length, ITEM_STAGGER);
      // Decelerating, not eased at both ends. `easeInOut` spends its opening
      // stretch almost stationary — a tenth of the way in it has covered less
      // than a hundredth of the distance — which read as a delay before
      // anything happened. This leaves at once and settles as it goes.
      const t = easeOut(clamp01(own * speed));
      // Travel only. No blur and no fade: the elements simply move off the
      // stage at their own rate, and they are gone because they have left, not
      // because they dissolved on the way.
      //
      // The exit translate goes IN FRONT of whatever transform the element
      // already had, so it applies in the parent's frame and leaves the
      // element's own centring and scaling intact.
      el.style.transform =
        t > 0.0005 ? `translate3d(${(dx * t).toFixed(1)}px, 0, 0)${base}` : "";
      el.style.willChange = t > 0.0005 && t < 0.999 ? "transform" : "auto";
      if (t < 0.999) allGone = false;
    });

    // Once every part has left, the hero's own boxes (the grid, the section)
    // are still here, empty and invisible, at a higher z-index than the phone,
    // and they would catch every click meant for it (the store badges on the
    // device). Hand the stage through until the hero comes back.
    if (rootRef.current) rootRef.current.style.pointerEvents = allGone ? "none" : "";
  }, [scrollYProgress]);

  React.useEffect(() => {
    survey();
    place();
    const unsub = scrollYProgress.on("change", place);
    const onResize = () => {
      survey();
      place();
    };
    window.addEventListener("resize", onResize);
    // A part can change size without the window doing so: the hero's CTA row
    // gains "Learn More" only on the slides whose page is public, so a row
    // measured while it held just "Sign Up" was sent too short a distance and
    // its second button was left at the screen edge. Layout size ignores
    // transforms, so the exit's own movement never retriggers this.
    const ro = new ResizeObserver(onResize);
    rootRef.current
      ?.querySelectorAll<HTMLElement>("[data-hero-exit]")
      .forEach((el) => ro.observe(el));
    return () => {
      unsub();
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
  }, [scrollYProgress, survey, place]);

  return (
    <div ref={rootRef} className="hero-parts">
      {children}
    </div>
  );
}

/**
 * The copy column: "What We're About" arrives beside the phone once it has
 * stepped aside, then crossfades to "Why Choose" 's heading in the same spot
 * once the phone has started showing its cards.
 *
 * It lives here rather than in the section below because the phone it belongs
 * next to is here: the pin holds both, so the copy can be placed against the
 * device instead of waiting for a separate section to scroll up under it.
 *
 * No `FadeUpReveal` on it, for the same reason the Who tiles could not keep
 * theirs: inside a pinned stage it is in the viewport from the first frame, so
 * a viewport-triggered reveal would fire before the phone had even arrived.
 */
/**
 * Puts a copy layer's HEADING into a flip state, or takes it out of one.
 *
 * The heading rather than the layer, though the layer is what knows: the CSS
 * matches characters at any depth, and the "Why Choose" layer also contains
 * the five per-card sentences, all of them split. Set on the layer, one swap
 * put 636 characters into the same animation on the same frame — four
 * paragraphs' worth of which are invisible and belong to a beat that has not
 * happened yet.
 *
 * Written only when the value changes: assigning the same string is a no-op,
 * but assigning a different one restarts every character.
 */
function setFlip(layer: HTMLElement, state: "in" | "out" | undefined) {
  const heading = layer.querySelector<HTMLElement>(".aside-copy-title");
  if (!heading || heading.dataset.flip === state) return;
  if (state) heading.dataset.flip = state;
  else delete heading.dataset.flip;
}

/**
 * The copy swap is sequenced, not crossfaded: "What We're About" leaves over
 * the first `SWAP_HALF` of the beat and "Why Choose" arrives over the rest, so
 * the two are never on screen at once. They share one grid cell, and when they
 * overlapped, two headings flipping and two blocks of body copy fading through
 * each other read as noise. Twice the old 0.45s crossfade, so each half keeps
 * roughly the time the whole swap used to have.
 */
const SWAP_SECONDS = 0.9;
const SWAP_HALF = 0.5;

/**
 * Per-piece speeds for the copy column, in DOM order (heading, paragraph,
 * button…). The heading leads; each later piece is slower and a step behind.
 */
const COPY_SPEEDS = [1.7, 1.35, 1.1, 1];

/**
 * Places a copy layer's pieces: `inT` 0→1 brings them in from the right,
 * `outT` 0→1 sends them back out to the right. Written to `left` (with
 * `position: relative`) rather than `translate`, which the outro owns.
 */
function slideCopy(layer: HTMLElement, inT: number, outT: number) {
  const pieces = layer.querySelectorAll<HTMLElement>(".aside-copy > *");
  const dist = window.innerWidth;
  pieces.forEach((el, i) => {
    const sp = COPY_SPEEDS[Math.min(i, COPY_SPEEDS.length - 1)];
    const a = easeOut(clamp01((inT - i * 0.05) * sp));
    // Leaving reverses the order: the last piece in is the first out.
    const b = easeInOut(clamp01((outT - (pieces.length - 1 - i) * 0.05) * sp));
    const x = dist * (1 - a) + dist * b;
    el.style.position = "relative";
    el.style.left = x > 0.5 ? `${x.toFixed(1)}px` : "";
  });
}

function HeroAside({
  children,
  whyHeading,
}: {
  children: React.ReactNode;
  /** "Why Choose" 's heading, crossfaded in over `TEXT_SWAP`. */
  whyHeading?: React.ReactNode;
}) {
  const { scrollYProgress } = useContainerScrollContext();
  const ref = React.useRef<HTMLDivElement>(null);
  const oldRef = React.useRef<HTMLDivElement>(null);
  const newRef = React.useRef<HTMLDivElement>(null);

  // Scroll-triggered, self-timed: see `useLatchedBeat`. `place` reads the
  // beat rather than the scroll for the swap, so stopping mid-scroll cannot
  // leave both blocks of copy legible at once.
  const swap = React.useRef(0);
  // Which way the swap last moved, so each heading can turn the right way:
  // on the way back up "What We're About" has to come IN while "Why Choose"
  // goes out, not replay the forward flips under a crossfade running the
  // other way.
  const lastSwap = React.useRef(0);
  const swapDir = React.useRef<1 | -1>(1);

  const place = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const p = scrollYProgress.get();
    const tIn = easeOut(at(p, ASIDE_IN));
    const s = swap.current;
    const tOut = clamp01(s / SWAP_HALF);
    const tIn2 = clamp01((s - SWAP_HALF) / (1 - SWAP_HALF));
    // Travel only (ADR 0010): the copy arrives from the right, piece by
    // piece at its own speed, like the hero leaving; no fade, no flip.
    el.style.opacity = p > ASIDE_IN[0] ? "1" : "0";
    el.style.pointerEvents = tIn > 0.9 && tOut < 0.1 ? "auto" : "none";

    if (oldRef.current) {
      // Headings stay whole: the reveal is on, and no flip state is set.
      if (oldRef.current.dataset.reveal !== "in") oldRef.current.dataset.reveal = "in";
      setFlip(oldRef.current, undefined);
      slideCopy(oldRef.current, at(p, ASIDE_IN), tOut);
    }
    if (newRef.current) {
      if (newRef.current.dataset.morph !== "in") newRef.current.dataset.morph = "in";
      setFlip(newRef.current, undefined);
      newRef.current.style.opacity = "1";
      slideCopy(newRef.current, tIn2, 0);
      newRef.current.style.pointerEvents = tIn2 > 0.9 ? "auto" : "none";
    }
  }, [scrollYProgress]);

  useLatchedBeat(scrollYProgress, TEXT_SWAP, swap, place, SWAP_SECONDS);

  React.useEffect(() => {
    const unsub = scrollYProgress.on("change", place);
    place();
    return unsub;
  }, [scrollYProgress, place]);

  return (
    <div
      ref={ref}
      className={whyHeading ? "hero-aside hero-aside--stack" : "hero-aside"}
      style={{ opacity: 0 }}
    >
      {/* Both crossfade layers occupy the same grid cell, so swapping copy
          never reflows the column and neither layer is taken out of flow.
          They were absolute-on-inset-0, which works only while the column has
          a height of its own to fill: below 900px `.hero-aside` is anchored by
          `bottom` alone, so with both children absolute it collapsed to zero
          height and the copy spilled off the bottom of the stage. A grid
          stack takes its height from the taller layer at every width. */}
      <div ref={oldRef} className="hero-aside-layer">
        {children}
      </div>
      {whyHeading ? (
        <div ref={newRef} className="hero-aside-layer" style={{ opacity: 0 }}>
          {whyHeading}
        </div>
      ) : null}
    </div>
  );
}

/**
 * The scrolling band behind the hero.
 *
 * A sibling of the hero and the phone on the pin. Nothing above it is opaque
 * any more, so it is simply visible for the handover: it starts low, travels
 * to the middle as the hero leaves and the phone arrives, and dims — never
 * all the way out — as the "What We're About" copy comes in beside the device.
 */
function HeroBand({ children }: { children: React.ReactNode }) {
  const { scrollYProgress } = useContainerScrollContext();
  const ref = React.useRef<HTMLDivElement>(null);

  const place = React.useCallback(() => {
    const el = ref.current;
    const stage = el?.parentElement;
    if (!el || !stage) return;
    const p = scrollYProgress.get();
    const m = easeInOut(at(p, BAND_RISE));
    // Folded into the transform rather than written to `top`: `top` is a
    // layout property, and writing it per frame relaid out a band as wide as
    // the viewport on every one of them.
    const y = (stage.clientHeight * lerp(BAND_TOP[0], BAND_TOP[1], m)) / 100;
    el.style.transform =
      `translate(-50%, calc(${y.toFixed(1)}px - 50%)) scale(${lerp(BAND_SCALE[0], BAND_SCALE[1], m).toFixed(3)})`;
    // easeOut to match the aside's arrival, so the band drops as fast as the
    // copy comes up rather than lingering linearly behind already-readable
    // text. It settles at BAND_REST_OPACITY, not at 0.
    el.style.opacity = String(
      lerp(1, BAND_REST_OPACITY, easeOut(at(p, BAND_OUT))),
    );
  }, [scrollYProgress]);

  React.useEffect(() => {
    const unsub = scrollYProgress.on("change", place);
    place();
    window.addEventListener("resize", place);
    return () => {
      unsub();
      window.removeEventListener("resize", place);
    };
  }, [scrollYProgress, place]);

  return (
    <div ref={ref} className="ch-marquee" aria-hidden="true">
      {children}
    </div>
  );
}

export function HeroSideExit({
  children,
  backdrop,
  glow,
  aside,
  whyHeading,
  phoneScreen,
  brutus,
  film,
}: {
  children: React.ReactNode;
  /** Background band on the pin, behind everything. */
  backdrop?: React.ReactNode;
  /**
   * Background washes, above the band and BEHIND the phone.
   *
   * They used to live in the hero section itself, but `children` render in
   * `HeroParts`, which is stacked in front of the phone so the hero can leave
   * across it. A wash there tints the device: the mid-left bloom sits where the
   * phone steps aside to, and turned its white onboarding screen greyish blue.
   * From here it lights the stage around the phone and never covers it.
   */
  glow?: React.ReactNode;
  /** Copy that arrives beside the phone once it has stepped aside. */
  aside?: React.ReactNode;
  /**
   * "Why Choose" 's heading, crossfaded in over the same spot as `aside`
   * once the phone has started showing its cards (`TEXT_SWAP`). The real
   * section below starts already in this pose — see `skipEntrance` on
   * `WhyScrollSection`.
   */
  whyHeading?: React.ReactNode;
  /**
   * "Why Choose" 's feature cards, crossfaded onto the phone's own screen in
   * place of the onboarding mock (`PHONE_CONTENT`/`PHONE_SCREEN_CROSSFADE`) —
   * the phone never leaves or is replaced, only what it's showing changes.
   */
  phoneScreen?: React.ReactNode;
  /** The Brutus copy, risen in under the landscape phone (ADR 0016). */
  brutus?: React.ReactNode;
  /** The film the landscape phone plays. */
  film?: { src: string; poster: string };
}) {
  const reduced = useReducedMotion();

  // No pin and no handover: the hero is just the hero, and the band follows it
  // in normal flow. "Why Choose" gets no preview either — it plays its own
  // entrance once scrolled into view, same as any other section.
  if (reduced) {
    return (
      <div className="cinematic-hero">
        <div className="ch-stage ch-stage--static">
          {children}
          {backdrop}
          {aside ? <div className="hero-aside hero-aside--static">{aside}</div> : null}
          {brutus ? (
            <div className="hero-brutus hero-brutus--static">
              {film ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="hero-brutus__poster" src={film.poster} alt="" />
              ) : null}
              {brutus}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <ContainerScroll className={`cinematic-hero ${TRACK_CLASS}`}>
      {/* The band and the phone's screen are cousins here, and the band draws
          the word it is holding into the screen as well (see `DustMirror`).
          The provider is what lets them find each other. */}
      <DustMirrorProvider>
        <ContainerSticky className="ch-stage h-svh w-full">
          {backdrop ? <HeroBand>{backdrop}</HeroBand> : null}
          {glow ? (
            <div className="hero-glow" aria-hidden="true">
              {glow}
            </div>
          ) : null}
          <OutroLayer side="left" targets={OUTRO_LEFT} range={WHY_OUT} z={2}>
            <HeroPhone screen={phoneScreen} film={film} />
          </OutroLayer>
          {aside ? (
            <OutroLayer side="right" targets={OUTRO_RIGHT} range={WHY_OUT} z={4}>
              <HeroAside whyHeading={whyHeading}>{aside}</HeroAside>
            </OutroLayer>
          ) : null}
          {brutus ? <BrutusAct>{brutus}</BrutusAct> : null}
          <HeroParts>{children}</HeroParts>
        </ContainerSticky>
      </DustMirrorProvider>
    </ContainerScroll>
  );
}
