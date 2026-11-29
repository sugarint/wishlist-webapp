/**
 * Deterministic "random" number in [0, 1) from a string id — so each
 * card's resting tilt/spring detuning is stable across re-renders (and
 * across server/client) instead of re-randomizing every render.
 */
export function seededRandom(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  // Normalize a 32-bit int hash to [0, 1).
  return (Math.abs(hash) % 10000) / 10000;
}

/** A stable resting tilt in degrees, within [-max, max]. */
export function restingTilt(id: string, max = 5): number {
  return (seededRandom(id) * 2 - 1) * max;
}
