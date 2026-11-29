"use client";

import { motion, useSpring, useTransform, animate, type MotionValue } from "motion/react";
import { PolaroidCard } from "./PolaroidCard";
import { restingTilt } from "./seededRandom";
import { CARD_WIDTH } from "./useClotheslineTrack";
import type { ClotheslineItem, ClotheslinePhysics } from "./types";

const SWING_SCALE = 0.025;
const MAX_SWING = 18;

export function ClotheslineCard({
  item,
  index,
  dragVelocity,
  physics,
  isOpen,
  reducedMotion,
  onOpen,
}: {
  item: ClotheslineItem;
  index: number;
  dragVelocity: MotionValue<number>;
  physics: ClotheslinePhysics;
  isOpen: boolean;
  reducedMotion: boolean;
  onOpen: (id: string) => void;
}) {
  // Same shared drag-velocity signal as every other card, but each card's
  // own spring is nudged by a tiny index-seeded multiplier — same input,
  // slightly different response per card, which is what reads as
  // neighbours swinging slightly out of sync rather than in lockstep.
  const detune = 0.9 + (index % 4) * 0.07;
  const swingSpring = useSpring(dragVelocity, {
    stiffness: physics.stiffness * detune,
    damping: (physics.damping + (index % 3)) * detune,
  });
  const tapWobble = useSpring(0, { stiffness: 300, damping: 12 });
  const tilt = restingTilt(item.id);

  const rotate = useTransform([swingSpring, tapWobble], ([swing, wobble]: number[]) => {
    const clampedSwing = Math.max(
      -MAX_SWING,
      Math.min(MAX_SWING, swing * SWING_SCALE * physics.swing),
    );
    return tilt + clampedSwing + wobble;
  });

  // Framer's native `onClick` fires on whatever element is under the
  // pointer at mouseup regardless of how far it moved — which also fires
  // it after a drag on the parent track. `onTap` is Motion's own gesture,
  // which it cancels once the parent's drag gesture claims the pointer.
  function handleTap() {
    if (isOpen) return;
    if (!reducedMotion) {
      animate(tapWobble, [0, 10, -7, 0], { duration: 0.35 });
      window.setTimeout(() => onOpen(item.id), 120);
    } else {
      onOpen(item.id);
    }
  }

  return (
    <div
      className="relative flex-shrink-0 pt-9"
      style={{ width: CARD_WIDTH }}
    >
      {/* Peg: a small circle + stem, inline (not an <img>-referenced SVG —
          those render in an isolated document and can't pick up currentColor
          from the page, which also makes them fragile: see CLAUDE.md on the
          XML-comment "--" gotcha that cost real debugging time). */}
      <div className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 text-[var(--color-line)]">
        <svg width="14" height="26" viewBox="0 0 14 26" fill="none" aria-hidden>
          <line x1="7" y1="9" x2="7" y2="26" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="7" cy="5" r="5" fill="currentColor" />
        </svg>
        {item.onSale || item.hasUnseenDrop ? (
          <span
            aria-hidden
            className="absolute -right-0.5 top-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white"
            style={{ background: "var(--color-sale)" }}
          />
        ) : null}
      </div>

      <motion.button
        type="button"
        layoutId={`card-${item.id}`}
        layout
        onTap={handleTap}
        aria-label={`Open ${item.title}`}
        className="block aspect-[3/4] w-full origin-top cursor-pointer text-left"
        style={{
          rotate: reducedMotion ? tilt : rotate,
          opacity: reducedMotion ? (isOpen ? 0 : 1) : undefined,
          pointerEvents: isOpen ? "none" : "auto",
        }}
        // New cards drop in from above the peg and settle — this only
        // plays on a card's first mount (a brand new item, or any card on
        // initial page load), never when re-opening/closing an existing one.
        initial={reducedMotion ? false : { y: -40, opacity: 0 }}
        animate={reducedMotion ? undefined : { y: 0, opacity: isOpen ? 0 : 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
      >
        <PolaroidCard item={item} />
      </motion.button>
    </div>
  );
}
