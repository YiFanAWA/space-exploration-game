// A small seeded random generator (xorshift32): the same seed gives the same
// survey, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let s = (seed | 0) || 0x9e3779b9;
  return function random() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** A number between min (inclusive) and max (exclusive) from `rnd`. */
export function range(rnd, min, max) {
  return min + rnd() * (max - min);
}

/** An integer between min and max (both inclusive) from `rnd`. */
export function int(rnd, min, max) {
  return min + Math.floor(rnd() * (max - min + 1));
}
