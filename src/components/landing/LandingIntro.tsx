"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { PolaroidCard } from "@/components/clothesline/PolaroidCard";
import { restingTilt, seededRandom } from "@/components/clothesline/seededRandom";
import { SignInForm } from "@/components/auth/SignInForm";
import { landingItems } from "./landingItems";

const CARD_WIDTH = 120;
const STEP_DURATION = 2200;

type Step = 0 | 1 | 2;

/** Loose, scattered resting spot for steps 0/1 — deterministic per item id
 * so the pile doesn't reshuffle on every render. Fans cards out by index
 * first (so near-identical ids like "demo-1"/"demo-2" still land visibly
 * apart — their hashes alone are too close) and only uses the per-item
 * hash for a small within-lane jitter. */
function scatterTransform(id: string, index: number, count: number, spread: number) {
  const jitter = seededRandom(id);
  const b = seededRandom(`${id}-y`);
  const lane = count > 1 ? (index / (count - 1) - 0.5) * 2 * spread : 0;
  return {
    x: lane + (jitter * 2 - 1) * (spread / count),
    y: 40 + b * 30,
    rotate: restingTilt(id, 16),
  };
}

/** Evenly-spaced slot on the pinned clothesline for step 2. */
function pinnedTransform(index: number, count: number) {
  const slotWidth = CARD_WIDTH + 20;
  const totalWidth = count * slotWidth;
  return {
    x: index * slotWidth - totalWidth / 2 + slotWidth / 2,
    y: 0,
    rotate: restingTilt(`pin-${index}`, 5),
  };
}

/**
 * The signed-out landing page: a 3-step sequence per landing-sketch.HEIC —
 * hero → tagline → the scattered cards settle pinned onto a clothesline,
 * which is also the real sign-in screen. Auto-advances on a timer; tap
 * anywhere to skip ahead. Reuses PolaroidCard from the real clothesline UI
 * rather than a separate visual system.
 */
export function LandingIntro() {
  const reducedMotion = useReducedMotion() ?? false;
  const [step, setStep] = useState<Step>(reducedMotion ? 2 : 0);

  useEffect(() => {
    if (reducedMotion || step === 2) return;
    const timer = window.setTimeout(() => {
      setStep((current) => (current === 0 ? 1 : 2));
    }, STEP_DURATION);
    return () => window.clearTimeout(timer);
  }, [step, reducedMotion]);

  function handleSkip() {
    setStep((current) => (current < 2 ? ((current + 1) as Step) : current));
  }

  const lineWidth = CARD_WIDTH * landingItems.length + 80;
  const headline =
    step === 0 ? "Tana's Wishlist" : step === 1 ? "Keep track of price drops & sales" : "Browse the wishlist";

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center gap-10 bg-[var(--color-bg)] px-6 py-12"
      onClick={!reducedMotion && step < 2 ? handleSkip : undefined}
    >
      <div className="flex flex-col items-center gap-2">
        <motion.span
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-accent)]"
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--color-accent)" }} />
          Wishlist
        </motion.span>
        <AnimatePresence mode="wait">
          <motion.h1
            key={step}
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
            className="font-heading text-center text-4xl font-bold text-[var(--color-ink)]"
          >
            {headline}
          </motion.h1>
        </AnimatePresence>
      </div>

      <div className="relative h-48 w-full max-w-sm">
        {step === 2 ? (
          <svg
            className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
            width={lineWidth}
            height={16}
            style={{ overflow: "visible" }}
          >
            <path
              d={`M 0 8 Q ${lineWidth / 2} 24 ${lineWidth} 8`}
              stroke="var(--color-line)"
              strokeWidth={1.5}
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        ) : null}

        {landingItems.map((item, index) => {
          const target =
            step === 2
              ? pinnedTransform(index, landingItems.length)
              : scatterTransform(item.id, index, landingItems.length, step === 0 ? 90 : 50);
          return (
            <motion.div
              key={item.id}
              className="absolute left-1/2 top-6"
              style={{
                width: CARD_WIDTH,
                marginLeft: -CARD_WIDTH / 2,
                ...(reducedMotion
                  ? { transform: `translate(${target.x}px, ${target.y}px) rotate(${target.rotate}deg)` }
                  : {}),
              }}
              animate={reducedMotion ? undefined : { x: target.x, y: target.y, rotate: target.rotate }}
              transition={{ type: "spring", stiffness: 220, damping: 22 }}
            >
              <div className="aspect-[3/4]">
                <PolaroidCard item={item} />
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="w-full max-w-sm">
        {step === 2 ? (
          <div className="flex flex-col gap-4">
            <p className="text-center text-sm text-[var(--color-ink-muted)]">
              Paste a product link. We&apos;ll track its price and let you know when it drops.
            </p>
            <SignInForm />
          </div>
        ) : (
          <p className="text-center text-xs text-[var(--color-ink-muted)]">Tap to skip ahead</p>
        )}
      </div>
    </div>
  );
}
