// main.js — Chainletter's flow: menu → play → round end, and back again.
//
// The round: 90 seconds on the clock. A starter word opens the chain;
// every link must start with the last letter of the word before it. A
// combo fuse burns down between links — link in time and the combo
// climbs (×1…×5), let it lapse or mistype a word and it resets. The fuse
// itself shrinks as the chain grows (see scoring.js), so the longer a
// chain survives, the faster it must be fed.

import { isWord, findHintWord, pickStarterWord, dictionarySize } from './dictionary.js';
import { scoreLink, fuseSecondsForLink, comboAfterLink, gradeForScore, ROUND_SECONDS } from './scoring.js';
import { acceptedMessage, comboMessage, rejectedMessage, hintMessage, gradeMessage } from './feedback.js';
import { soundAccept, soundJackpot, soundReject, soundFuseOut, soundRoundEnd, toggleMute } from './sound.js';

const $ = (id) => document.getElementById(id);
const screens = { menu: $('screen-menu'), play: $('screen-play'), end: $('screen-end') };
const els = {
  bestLine: $('best-line'), chainZone: $('chain-zone'), nextPrompt: $('next-prompt'),
  feedback: $('feedback'), input: $('word-input'), entryRow: $('entry-row'),
  timeValue: $('time-value'), timeFill: $('time-fill'), scoreValue: $('score-value'),
  comboValue: $('combo-value'), fuseFill: $('fuse-fill'), linksValue: $('links-value'),
  hintButton: $('hint-button'),
};

const G = {
  state: 'menu',           // 'menu' | 'play' | 'over'
  chain: [],               // words played, starter first
  used: new Set(),
  score: 0,
  combo: 1,
  bestCombo: 1,
  timeLeft: ROUND_SECONDS,
  fuseLeft: 0,
  fuseMax: 1,
  hintsLeft: 3,
  bestLink: null,          // { word, total }
  best: 0,
};

try { G.best = Number(localStorage.getItem('chainletter-best')) || 0; } catch { G.best = 0; }

function neededLetter() {
  const last = G.chain[G.chain.length - 1];
  return last[last.length - 1];
}

function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('active', key === name);
  }
}

/* ---------------- rendering ---------------- */

function chipFor(word, isStarter) {
  const chip = document.createElement('span');
  chip.className = 'word-chip' + (isStarter ? ' starter' : '');
  [...word].forEach((letter, i) => {
    const cell = document.createElement('span');
    cell.className = 'letter';
    cell.textContent = letter.toUpperCase();
    chip.appendChild(cell);
  });
  return chip;
}

function renderChain() {
  els.chainZone.innerHTML = '';
  G.chain.forEach((word, i) => {
    if (i > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      els.chainZone.appendChild(arrow);
    }
    const chip = chipFor(word, i === 0);
    if (i === G.chain.length - 1) {
      chip.lastChild.classList.add('tail');
    }
    els.chainZone.appendChild(chip);
  });
}

function renderHud() {
  els.timeValue.textContent = Math.ceil(G.timeLeft);
  els.timeValue.classList.toggle('low', G.timeLeft <= 15);
  els.timeFill.style.width = `${(G.timeLeft / ROUND_SECONDS) * 100}%`;
  els.timeFill.classList.toggle('low', G.timeLeft <= 15);
  els.scoreValue.textContent = G.score;
  els.comboValue.textContent = `×${G.combo}`;
  els.fuseFill.style.width = `${Math.max(0, (G.fuseLeft / G.fuseMax) * 100)}%`;
  els.fuseFill.classList.toggle('hot', G.fuseLeft / G.fuseMax < 0.35);
  els.linksValue.textContent = G.chain.length - 1;
  els.nextPrompt.innerHTML =
    `Next word starts with <span class="next-letter">${neededLetter().toUpperCase()}</span>`;
  els.hintButton.textContent = `Hint (${G.hintsLeft})`;
  els.hintButton.disabled = G.hintsLeft <= 0;
}

function setFeedback(html, kind) {
  els.feedback.innerHTML = html;
  els.feedback.className = 'feedback-line' + (kind ? ` ${kind}` : '');
}

function floatPopup(text) {
  const popup = document.createElement('div');
  popup.className = 'score-popup';
  popup.textContent = text;
  popup.style.left = '50%';
  popup.style.top = '-14px';
  els.entryRow.appendChild(popup);
  setTimeout(() => popup.remove(), 950);
}

/* ---------------- the round ---------------- */

function startRound() {
  const starter = pickStarterWord();
  G.chain = [starter];
  G.used = new Set([starter]);
  G.score = 0;
  G.combo = 1;
  G.bestCombo = 1;
  G.timeLeft = ROUND_SECONDS;
  G.hintsLeft = 3;
  G.bestLink = null;
  G.fuseMax = fuseSecondsForLink(0);
  G.fuseLeft = G.fuseMax;
  G.state = 'play';
  showScreen('play');
  renderChain();
  renderHud();
  setFeedback(`The chain opens with ${starter.toUpperCase()}. Your word starts with ${neededLetter().toUpperCase()} — go!`, '');
  els.input.value = '';
  els.input.focus();
}

function reject(reason, detail) {
  G.combo = 1;
  setFeedback(rejectedMessage(reason, detail) + ' Combo reset.', 'bad');
  els.entryRow.classList.remove('shake');
  void els.entryRow.offsetWidth; // restart the shake animation
  els.entryRow.classList.add('shake');
  soundReject();
  renderHud();
}

function submitWord(raw) {
  if (G.state !== 'play') return;
  const word = raw.trim().toLowerCase();
  if (word.length === 0) return; // an accidental Enter costs nothing
  if (word.length < 3) return reject('too-short', {});
  if (word[0] !== neededLetter()) {
    return reject('wrong-letter', { got: word[0].toUpperCase(), need: neededLetter().toUpperCase() });
  }
  if (!isWord(word)) return reject('not-a-word', {});
  if (G.used.has(word)) return reject('already-used', { word: word.toUpperCase() });

  const landedInTime = G.fuseLeft > 0;
  const scored = scoreLink(word, G.combo);
  G.score += scored.total;
  G.chain.push(word);
  G.used.add(word);
  if (!G.bestLink || scored.total > G.bestLink.total) G.bestLink = { word, total: scored.total };

  const comboBefore = G.combo;
  G.combo = comboAfterLink(G.combo, landedInTime);
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  G.fuseMax = fuseSecondsForLink(G.chain.length - 1);
  G.fuseLeft = G.fuseMax;

  let message = acceptedMessage(word, scored);
  const cheer = comboMessage(G.combo);
  if (G.combo > comboBefore && cheer) message += `<small>${cheer}</small>`;
  setFeedback(message, 'good');
  floatPopup(`+${scored.total}`);
  soundAccept(scored.combo);
  if (scored.jackpot > 0) soundJackpot();

  els.input.value = '';
  renderChain();
  renderHud();
}

function useHint() {
  if (G.state !== 'play' || G.hintsLeft <= 0) return;
  const hint = findHintWord(neededLetter(), G.used);
  if (!hint) {
    setFeedback(`No hint left in the dictionary for ${neededLetter().toUpperCase()} — trust yourself!`, '');
    return;
  }
  G.hintsLeft -= 1;
  G.combo = 1;
  setFeedback(hintMessage(hint) + ' Combo reset.', '');
  renderHud();
  els.input.focus();
}

function endRound() {
  G.state = 'over';
  const links = G.chain.slice(1);
  const longest = links.reduce((a, b) => (b.length > (a?.length ?? 0) ? b : a), null);
  const grade = gradeForScore(G.score);
  const isBest = G.score > G.best;
  if (isBest) {
    G.best = G.score;
    try { localStorage.setItem('chainletter-best', String(G.best)); } catch { /* private mode */ }
  }
  $('final-score').textContent = G.score;
  $('final-grade').textContent = grade;
  $('final-grade-line').textContent = gradeMessage(grade);
  $('new-best').textContent = isBest && G.score > 0 ? '★ New best score! ★' : '';
  $('stat-links').textContent = links.length;
  $('stat-longest').textContent = longest ? `${longest.toUpperCase()} (${longest.length})` : '—';
  $('stat-best-link').textContent = G.bestLink ? `${G.bestLink.word.toUpperCase()} +${G.bestLink.total}` : '—';
  $('stat-best-combo').textContent = `×${G.bestCombo}`;
  $('end-chain').innerHTML = G.chain
    .map((w) => `<b>${w.toUpperCase()}</b>`)
    .join(' <span class="joiner">→</span> ');
  showScreen('end');
  soundRoundEnd();
}

/* ---------------- the clock ---------------- */

let lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min((ts - lastTs) / 1000 || 0, 1 / 20);
  lastTs = ts;
  if (G.state !== 'play' || document.hidden) return;
  G.timeLeft -= dt;
  G.fuseLeft -= dt;
  if (G.fuseLeft <= 0) {
    if (G.combo > 1) {
      G.combo = 1;
      setFeedback('The fuse burned out — combo reset. Link quickly to rebuild it!', '');
      soundFuseOut();
    }
    G.fuseLeft = G.fuseMax;
  }
  if (G.timeLeft <= 0) {
    G.timeLeft = 0;
    renderHud();
    endRound();
    return;
  }
  renderHud();
}
requestAnimationFrame(frame);

/* ---------------- input ---------------- */

$('play-button').addEventListener('click', startRound);
$('again-button').addEventListener('click', startRound);
$('link-button').addEventListener('click', () => submitWord(els.input.value));
els.hintButton.addEventListener('click', useHint);
els.input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitWord(els.input.value);
});
document.addEventListener('keydown', (e) => {
  if (e.key === '?' && G.state === 'play') { e.preventDefault(); useHint(); }
  if ((e.key === 'r' || e.key === 'R') && G.state === 'over') startRound();
  if (e.key === 'Enter' && G.state === 'menu') startRound();
  if (e.key === 'm' || e.key === 'M') {
    if (document.activeElement !== els.input) toggleMute();
  }
});

document.addEventListener('visibilitychange', () => { lastTs = 0; });

/* ---------------- menu dressing ---------------- */

els.bestLine.innerHTML =
  `Best score: <strong>${G.best}</strong> · the dictionary holds <strong>${dictionarySize().toLocaleString('en-US')}</strong> words`;

/* ---------------- screenshot scenes (?shot=…) ----------------
   The maker's own renders for the entry's screenshots: each scene is a
   real state of this same code, built through the scoring path itself. */

function playDemoChain(words) {
  startRound();
  // Replace the random starter with the demo's, then link for real.
  G.chain = [words[0]];
  G.used = new Set([words[0]]);
  G.score = 0;
  G.combo = 1;
  renderChain();
  for (const word of words.slice(1)) {
    els.input.value = word;
    submitWord(word);
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'play') {
  playDemoChain(['planet', 'tiger', 'rabbit', 'turtle', 'eagle', 'echo']);
  G.timeLeft = 63;
  G.fuseLeft = G.fuseMax / 2;
  renderHud();
} else if (shot === 'end') {
  playDemoChain(['planet', 'tiger', 'rabbit', 'turtle', 'eagle', 'echo',
    'orange', 'egg', 'giraffe', 'elephant', 'tornado', 'octopus']);
  endRound();
}

/* Debug handle for the maker's headless checks. */
window.__game = { G, startRound, submitWord, useHint, endRound, neededLetter };
