# Chainletter

**Every word begins with the last letter of the word before it. How long
can you keep the chain alive?**

Chainletter is a 90-second solo score attack on the classic last-letter
word chain. A starter word opens the chain (PLANET); you link the next
word from its last letter (T → TIGER), then from that word's last letter
(R → RABBIT), and so on, against the clock.

## The twists

- **The combo fuse.** Each link lights a fuse. Link before it burns out
  and your combo climbs ×1 → ×2 → ×3 → ×4 → ×5; let it lapse, or mistype
  a word, and the combo resets. The fuse **shrinks as the chain grows** —
  6 seconds for the first links, tightening to 3 — so a long chain is
  played at a higher heat.
- **Dead-End Jackpot.** End a word on J, Q, X, Z, K, V or Y and you bank
  +5 bonus points — but the next word must start with that letter. The
  richer the tail, the harder the next link: a gamble you take in the
  open, with the price printed on the tin.
- **Honest feedback.** Every entry gets an instant verdict: accepted,
  with its full points arithmetic shown, or rejected with the exact
  reason (wrong starting letter / not in the dictionary / already in
  the chain / too short). Three hints per round reveal a real dictionary
  word's first two letters — at the cost of your combo.

## Scoring

Link points = letter values (common letters 1, mid 2, uncommon 3, rare 4)
+ 1 per letter past five + jackpot, all × your combo. Grades run S
(700+) down to D. Your best score is kept between visits.

## Play it

```
node serve.ts        # then open http://localhost:8080
```

Desktop Chrome, keyboard and mouse. Type a word, Enter links it, `?`
asks for a hint, R restarts from the round-end screen. The game makes no
network requests and needs nothing beyond the files in `game/`.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | The page: menu and rules, the play screen, the round-end screen |
| `game/styles.css` | The whole look — ink, amber and coral, one type family |
| `game/dictionary.js` | The word list (2,300+ common words) and starter words |
| `game/scoring.js` | Pure scoring rules: letter values, combo, fuse curve, grades |
| `game/feedback.js` | Every message the game shows, with the reason for every rejection |
| `game/sound.js` | All sound, synthesized with WebAudio — no audio files |
| `game/main.js` | The flow: state, the clock and fuse loop, input, screenshot scenes |
| `main.ts` | The hand-in: copies `game/` + `screenshots/` out and writes the dossier |
| `vendor/makefun-game.ts` | The make.fun dossier library, vendored |

An original game, written for the make.fun "Build a Word Game People
Want to Play" competition. MIT licensed.
