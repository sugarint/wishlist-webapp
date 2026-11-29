"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ClotheslineCard } from "./ClotheslineCard";
import { PolaroidCard } from "./PolaroidCard";
import { ItemDetailCard } from "./ItemDetailCard";
import { useClotheslineTrack, CARD_WIDTH } from "./useClotheslineTrack";
import { DEFAULT_PHYSICS, type ClotheslineItem, type ClotheslinePhysics } from "./types";

const CARD_ASPECT = 4 / 3; // height / width, matches PolaroidCard's aspect-[3/4] photo + text area allowance
const TOP_SLACK = 40; // room for the peg above each card

export function Clothesline({
  items,
  physics = DEFAULT_PHYSICS,
}: {
  items: ClotheslineItem[];
  physics?: ClotheslinePhysics;
}) {
  const reducedMotion = useReducedMotion() ?? false;
  const [openId, setOpenId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);

  const {
    containerRef,
    pathRef,
    x,
    dragVelocity,
    minX,
    maxX,
    snapToNearest,
    pulseSag,
    initialPathD,
  } = useClotheslineTrack(items.length, physics);

  // New-item drop-in: give the string a little extra sag when the list grows.
  const prevCountRef = useRef(items.length);
  useEffect(() => {
    if (items.length > prevCountRef.current && !reducedMotion) pulseSag();
    prevCountRef.current = items.length;
  }, [items.length, pulseSag, reducedMotion]);

  // Subscribes to a one-off timer per open item (the "grow, then flip"
  // two-stage choreography) — the actual "reset to unflipped" happens in
  // handleOpen below, as part of the user's tap, not as a derived effect.
  useEffect(() => {
    if (!openId || reducedMotion) return;
    const timer = window.setTimeout(() => setFlipped(true), 320);
    return () => window.clearTimeout(timer);
  }, [openId, reducedMotion]);

  function handleOpen(id: string) {
    setFlipped(false);
    setOpenId(id);
  }

  const openItem = items.find((item) => item.id === openId) ?? null;
  const effectiveFlipped = reducedMotion ? Boolean(openId) : flipped;
  const areaHeight = Math.round(CARD_WIDTH * CARD_ASPECT) + TOP_SLACK;

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        className="relative w-full overflow-visible"
        style={{ height: areaHeight }}
      >
        <svg
          className="pointer-events-none absolute left-0 top-0 w-full"
          height={TOP_SLACK + 8}
          style={{ overflow: "visible" }}
        >
          <path
            ref={pathRef}
            d={initialPathD}
            stroke="var(--color-line)"
            strokeWidth={1.5}
            fill="none"
            strokeLinecap="round"
          />
        </svg>

        {reducedMotion ? (
          <div
            className="flex h-full gap-7 overflow-x-auto px-4"
            style={{ scrollSnapType: "x mandatory", paddingTop: TOP_SLACK }}
          >
            {items.map((item, index) => (
              <div key={item.id} style={{ scrollSnapAlign: "center" }}>
                <ClotheslineCard
                  item={item}
                  index={index}
                  dragVelocity={x}
                  physics={physics}
                  isOpen={openId === item.id}
                  reducedMotion
                  onOpen={handleOpen}
                />
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            drag={items.length > 1 ? "x" : false}
            dragConstraints={{ left: minX, right: maxX }}
            dragElastic={0.12}
            dragMomentum={false}
            onDragEnd={(_event, info) => snapToNearest(info.velocity.x)}
            style={{ x }}
            className="absolute left-0 top-0 flex h-full gap-7"
          >
            {items.map((item, index) => (
              <ClotheslineCard
                key={item.id}
                item={item}
                index={index}
                dragVelocity={dragVelocity}
                physics={physics}
                isOpen={openId === item.id}
                reducedMotion={false}
                onOpen={handleOpen}
              />
            ))}
          </motion.div>
        )}
      </div>

      {items.length === 0 ? (
        <p className="px-4 text-sm text-[var(--color-ink-muted)]">Nothing on the line yet.</p>
      ) : null}

      <AnimatePresence>
        {openItem ? (
          <motion.div
            key="overlay"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpenId(null)}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_event, info) => {
              if (info.offset.y > 80) setOpenId(null);
            }}
          >
            <motion.div
              {...(reducedMotion ? {} : { layoutId: `card-${openItem.id}`, layout: true })}
              onClick={(event) => event.stopPropagation()}
              className="relative h-[70vh] max-h-[560px] w-full max-w-sm"
              style={{ perspective: 1200 }}
            >
              {reducedMotion ? (
                <ItemDetailCard item={openItem} onClose={() => setOpenId(null)} />
              ) : (
                <div
                  className="absolute inset-0 transition-transform duration-300 ease-out"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: effectiveFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
                    <PolaroidCard item={openItem} />
                  </div>
                  <div
                    className="absolute inset-0"
                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                  >
                    <ItemDetailCard item={openItem} onClose={() => setOpenId(null)} />
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export type { ClotheslineItem, ClotheslinePhysics };
export { DEFAULT_PHYSICS };
