// Deterministic random numbers: mulberry32, seeded once per world. The game never
// uses unseeded or wall-clock randomness anywhere in game/src, so a fixed seed replays
// identically.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed array of values in [0, 1), drawn once from `seed`: rain drops, wall speckles. */
export function fixedValues(seed, count) {
  const next = createRandom(seed);
  const values = new Array(count);
  for (let i = 0; i < count; i += 1) values[i] = next();
  return values;
}
