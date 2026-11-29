"use client";

import { useState } from "react";
import { Clothesline } from "@/components/clothesline/Clothesline";
import { DEFAULT_PHYSICS, type ClotheslinePhysics } from "@/components/clothesline/types";
import { mockItems } from "./mockItems";

const SLIDERS: Array<{
  key: keyof ClotheslinePhysics;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: "stiffness", label: "Spring stiffness", min: 50, max: 500, step: 10 },
  { key: "damping", label: "Spring damping", min: 5, max: 50, step: 1 },
  { key: "sag", label: "String sag", min: 0, max: 60, step: 2 },
  { key: "swing", label: "Swing amount", min: 0, max: 3, step: 0.1 },
];

export function PlaygroundClient() {
  const [physics, setPhysics] = useState<ClotheslinePhysics>(DEFAULT_PHYSICS);

  return (
    <div className="flex min-h-screen flex-col gap-6 bg-[var(--color-bg)] px-4 py-4">
      <div>
        <h1 className="font-heading text-3xl font-semibold text-[var(--color-ink)]">Clothesline playground</h1>
        <p className="text-sm text-[var(--color-ink-muted)]">
          Dev-only — tune the feel here, then hard-code the numbers you land on as{" "}
          <code>DEFAULT_PHYSICS</code> in <code>src/components/clothesline/types.ts</code>.
        </p>
      </div>

      <Clothesline items={mockItems} physics={physics} />

      <div className="flex flex-col gap-4 rounded-md border border-[var(--color-border)] bg-white p-4">
        {SLIDERS.map(({ key, label, min, max, step }) => (
          <label key={key} className="flex flex-col gap-1 text-sm text-[var(--color-ink)]">
            <span className="flex justify-between">
              <span>{label}</span>
              <span className="font-mono text-[var(--color-ink-muted)]">{physics[key]}</span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={physics[key]}
              onChange={(event) =>
                setPhysics((prev) => ({ ...prev, [key]: Number(event.target.value) }))
              }
            />
          </label>
        ))}
        <button
          type="button"
          onClick={() => setPhysics(DEFAULT_PHYSICS)}
          className="self-start text-sm underline text-[var(--color-ink-muted)]"
        >
          Reset to defaults
        </button>
      </div>
    </div>
  );
}
