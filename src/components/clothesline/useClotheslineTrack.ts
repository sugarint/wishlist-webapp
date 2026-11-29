"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useMotionValueEvent, useVelocity } from "motion/react";
import type { ClotheslinePhysics } from "./types";

export const CARD_WIDTH = 220;
export const CARD_GAP = 28;

/**
 * The shared, track-level physics: horizontal drag position, momentum/snap
 * to the nearest card, and the string's sag curve. Per-card pendulum swing
 * lives in ClotheslineCard.tsx instead (each card needs its own spring
 * instance, which only works as a per-component hook call, not something
 * a shared hook can do for an arbitrary N).
 */
export function useClotheslineTrack(itemCount: number, physics: ClotheslinePhysics) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const x = useMotionValue(0);
  const dragVelocity = useVelocity(x);

  // Track padding lets the first/last card reach the centre of the
  // viewport, same as any "peek a bit, then snap to centre" carousel.
  const padding = Math.max(containerWidth / 2 - CARD_WIDTH / 2, 0);
  const trackWidth = itemCount * CARD_WIDTH + Math.max(itemCount - 1, 0) * CARD_GAP + padding * 2;

  function cardCenter(index: number) {
    return padding + index * (CARD_WIDTH + CARD_GAP) + CARD_WIDTH / 2;
  }

  function snappedX(index: number) {
    return containerWidth / 2 - cardCenter(index);
  }

  const minX = itemCount > 0 ? snappedX(itemCount - 1) : 0;
  const maxX = itemCount > 0 ? snappedX(0) : 0;

  function snapToNearest(velocityX: number) {
    if (itemCount === 0) return;
    const projected = x.get() + velocityX * 0.15;
    let closestIndex = 0;
    let closestDistance = Infinity;
    for (let i = 0; i < itemCount; i++) {
      const distance = Math.abs(projected - snappedX(i));
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = i;
      }
    }
    animate(x, snappedX(closestIndex), {
      type: "spring",
      stiffness: physics.stiffness,
      damping: physics.damping,
    });
  }

  function snapToIndex(index: number) {
    animate(x, snappedX(Math.min(Math.max(index, 0), itemCount - 1)), {
      type: "spring",
      stiffness: physics.stiffness,
      damping: physics.damping,
    });
  }

  // --- String sag ----------------------------------------------------
  const baseSag = useMotionValue(physics.sag + itemCount * 1.5);
  useEffect(() => {
    animate(baseSag, physics.sag + itemCount * 1.5, { duration: 0.3 });
  }, [physics.sag, itemCount, baseSag]);

  const pathD = useRef("");

  function buildPath(width: number, sag: number) {
    const baseY = 24;
    const w = Math.max(width, 1);
    return `M 0 ${baseY} Q ${w / 2} ${baseY + sag} ${w} ${baseY}`;
  }

  // Combine base sag + a velocity-reactive overshoot, then imperatively
  // write the <path d> on every change (more robust than betting on
  // motion.path accepting a MotionValue directly for a non-style
  // attribute like `d`).
  useMotionValueEvent(dragVelocity, "change", (v) => {
    const overshoot = Math.min(Math.abs(v) * 0.05 * physics.swing, 48);
    updatePath(baseSag.get() + overshoot);
  });
  useMotionValueEvent(baseSag, "change", (b) => {
    const overshoot = Math.min(Math.abs(dragVelocity.get()) * 0.05 * physics.swing, 48);
    updatePath(b + overshoot);
  });

  function updatePath(sag: number) {
    const d = buildPath(containerWidth, sag);
    pathD.current = d;
    if (pathRef.current) pathRef.current.setAttribute("d", d);
  }

  useEffect(() => {
    updatePath(baseSag.get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerWidth]);

  /** Nudges the string as if new weight just landed on it. */
  function pulseSag() {
    const current = baseSag.get();
    animate(baseSag, [current, current + 16, current], { duration: 0.5 });
  }

  return {
    containerRef,
    pathRef,
    containerWidth,
    trackWidth,
    padding,
    x,
    dragVelocity,
    minX,
    maxX,
    snapToNearest,
    snapToIndex,
    pulseSag,
    initialPathD: buildPath(containerWidth, physics.sag),
  };
}
