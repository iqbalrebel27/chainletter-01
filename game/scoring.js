// scoring.js — how a link earns its points, and how the heat rises.
//
// Three ingredients, all shown to the player on every link:
//   base     — the word's letter values summed
//   length   — +1 for every letter past five
//   jackpot  — +5 for ending on a dead-end letter (J Q X Z K V Y): the
//              folk chain-game power move, priced in the open. You bank
//              the bonus, then you must start the next link on that letter.
// The sum is multiplied by the combo, which grows while links land inside
// the fuse — and the fuse itself shrinks as the chain grows, so a long
// chain is played at a higher heat than a short one.

const LETTER_VALUES = {
  a: 1, e: 1, i: 1, o: 1, n: 1, r: 1, t: 1, l: 1, s: 1, u: 1,
  d: 2, g: 2, b: 2, c: 2, m: 2, p: 2,
  f: 3, h: 3, v: 3, w: 3, y: 3,
  k: 4, j: 4, x: 4, q: 4, z: 4,
};

// Letters that end words rarely and start them painfully. Ending on one
// pays the jackpot; starting the next link on one is the price.
export const JACKPOT_LETTERS = new Set(['j', 'q', 'x', 'z', 'k', 'v', 'y']);
export const JACKPOT_POINTS = 5;

export const ROUND_SECONDS = 90;
export const MAX_COMBO = 5;

/** The point value of one letter (0 for anything unexpected). */
export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 0;
}

/** True when a word ends on a dead-end letter and earns the jackpot. */
export function endsOnJackpot(word) {
  return JACKPOT_LETTERS.has(word[word.length - 1]);
}

/**
 * Score one accepted link.
 * Returns the full breakdown so the game can show its arithmetic:
 * { base, lengthBonus, jackpot, combo, total }.
 */
export function scoreLink(word, combo) {
  let base = 0;
  for (const letter of word) base += letterValue(letter);
  const lengthBonus = Math.max(0, word.length - 5);
  const jackpot = endsOnJackpot(word) ? JACKPOT_POINTS : 0;
  const total = (base + lengthBonus + jackpot) * combo;
  return { base, lengthBonus, jackpot, combo, total };
}

/**
 * Seconds on the combo fuse for the next link, given how many links the
 * chain already holds. Starts generous (6s) and tightens as the chain
 * grows, to a 3-second floor: the longer you survive, the faster you
 * must think. This is the game's difficulty ramp.
 */
export function fuseSecondsForLink(linksSoFar) {
  const FUSE_START = 6;   // seconds for the opening links
  const FUSE_FLOOR = 3;   // the tightest the fuse ever burns
  const FUSE_STEP = 0.5;  // shaved off every four links
  const step = Math.floor(linksSoFar / 4);
  return Math.max(FUSE_FLOOR, FUSE_START - FUSE_STEP * step);
}

/** The combo after a link: up by one when it landed in time, capped. */
export function comboAfterLink(combo, landedInTime) {
  if (!landedInTime) return 1;
  return Math.min(MAX_COMBO, combo + 1);
}

/**
 * Round grades, by score. Thresholds assume a strong round chains
 * roughly one word every four seconds at a healthy combo.
 */
export function gradeForScore(score) {
  if (score >= 700) return 'S';
  if (score >= 500) return 'A';
  if (score >= 350) return 'B';
  if (score >= 200) return 'C';
  return 'D';
}
