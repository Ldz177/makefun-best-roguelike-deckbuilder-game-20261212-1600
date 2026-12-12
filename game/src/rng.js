// rng.js — deterministic seeded randomness for a whole run.
// Every shuffle, map, reward and enemy choice draws from one stream, so a
// seed shown on screen fully reproduces a descent (and screenshots stage
// the exact same states every time).

export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32: tiny, fast, good enough distribution for card draws.
export function makeRng(seed) {
  let state = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0;
  if (state === 0) state = 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    shuffle(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    // Pick n distinct items, optionally weighted by weightFn(item).
    sample(list, n, weightFn) {
      const pool = [...list];
      const out = [];
      while (out.length < n && pool.length) {
        let idx = 0;
        if (weightFn) {
          let total = 0;
          for (const item of pool) total += weightFn(item);
          let roll = next() * total;
          for (let i = 0; i < pool.length; i++) {
            roll -= weightFn(pool[i]);
            if (roll <= 0) { idx = i; break; }
          }
        } else {
          idx = Math.floor(next() * pool.length);
        }
        out.push(pool.splice(idx, 1)[0]);
      }
      return out;
    },
  };
}
