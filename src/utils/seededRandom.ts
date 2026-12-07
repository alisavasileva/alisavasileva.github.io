// Random numbers that are the same every time for the same seed, so a
// "random" layout stays put between renders and visits.

/** A generator of numbers in [0, 1): FNV-1a hash of the seed into mulberry32. */
export function seededRandom(seed: string): () => number {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) {
    state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A seeded generator of numbers between min and max. */
export function seededBetween(
  seed: string,
): (min: number, max: number) => number {
  const random = seededRandom(seed)
  return (min, max) => min + random() * (max - min)
}
