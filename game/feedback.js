// feedback.js — every word the game says to the player.
//
// One job: after every entry, say exactly what happened, in plain and
// encouraging language. Accepted links show their full points arithmetic;
// rejected entries name the precise reason and what to try instead. No
// guess is ever met with a bare "wrong".

/** The headline for an accepted link, with its arithmetic shown. */
export function acceptedMessage(word, scored) {
  const parts = [`${scored.base} letter points`];
  if (scored.lengthBonus > 0) parts.push(`+${scored.lengthBonus} length`);
  if (scored.jackpot > 0) parts.push(`+${scored.jackpot} jackpot`);
  const next = word[word.length - 1].toUpperCase();
  return `+${scored.total} — ${word.toUpperCase()}: ${parts.join(' ')} ×${scored.combo}. Next letter: ${next}.`;
}

/** A short encouragement when the combo climbs to a new level. */
export function comboMessage(combo) {
  if (combo >= 5) return 'Combo maxed at ×5 — keep it burning!';
  if (combo === 4) return 'Combo ×4 — you are flying!';
  if (combo === 3) return 'Combo ×3 — the chain is heating up!';
  if (combo === 2) return 'Combo ×2 — nice pace!';
  return '';
}

/** The precise reason an entry was rejected, and the way forward. */
export function rejectedMessage(reason, detail) {
  switch (reason) {
    case 'too-short':
      return 'Words need at least 3 letters — try a longer one.';
    case 'wrong-letter':
      return `That starts with ${detail.got}. The chain needs a word starting with ${detail.need}.`;
    case 'not-a-word':
      return 'Not in the dictionary — try another word.';
    case 'already-used':
      return `${detail.word} is already in the chain — each word plays once.`;
    default:
      return 'That does not link — try again.';
  }
}

/** What a hint reveals: the first two letters and the length of a word. */
export function hintMessage(hintWord) {
  return `Hint: a ${hintWord.length}-letter word starting with ${hintWord.slice(0, 2).toUpperCase()}…`;
}

/** The line under the grade on the round-end screen. */
export function gradeMessage(grade) {
  switch (grade) {
    case 'S': return 'Outstanding — a masterful chain!';
    case 'A': return 'Excellent chaining — fast and brave.';
    case 'B': return 'A strong chain. The next one can be longer.';
    case 'C': return 'A solid start — speed comes with practice.';
    default: return 'Every long chain starts with a single link. Go again!';
  }
}
