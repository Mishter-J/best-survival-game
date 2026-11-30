// Seeded random helpers: one mulberry32 stream per world seed keeps
// generation and staging deterministic.
export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomRange(random, min, max) {
  return min + random() * (max - min);
}

export function randomInt(random, min, maxInclusive) {
  return min + Math.floor(random() * (maxInclusive - min + 1));
}

export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}

export function clampValue(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
