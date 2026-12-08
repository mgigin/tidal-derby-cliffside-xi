// Boot, input and the match loop. Keyboard and mouse both play a move;
// ?scene=1..4 stages the four dossier frames from the same code.
import { MOVES, newMatch, playMove, stagedScene } from './world.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const staged = Number(params.get('scene') || 0);

const images = {};
for (const name of ['kickoff', 'attack', 'shot', 'goal']) {
  const img = new Image();
  img.src = `assets/${name}.jpg`;
  images[name] = img;
}

let state = staged >= 1 && staged <= 4 ? stagedScene(staged) : newMatch();
let audio = null;

function beep(freq, dur = 0.12, gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.frequency.value = freq;
    amp.gain.value = gain;
    osc.connect(amp).connect(audio.destination);
    osc.start();
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is decoration; the match plays silent */ }
}

function choose(i) {
  state.choice = (i + MOVES.length) % MOVES.length;
  draw();
}

function play(i) {
  if (staged) return;
  const before = state.score[0] + state.score[1];
  playMove(state, MOVES[i]);
  const after = state.score[0] + state.score[1];
  beep(after > before ? 880 : 440, after > before ? 0.35 : 0.1);
  draw();
}

function draw() {
  if (Object.values(images).every((img) => img.complete && img.naturalWidth)) {
    drawScene(ctx, state, images);
  }
}

for (const img of Object.values(images)) img.addEventListener('load', draw);

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') choose(state.choice - 1);
  else if (e.key === 'ArrowRight' || e.key === 'd') choose(state.choice + 1);
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); play(state.choice); }
  else if (e.key >= '1' && e.key <= '3') play(Number(e.key) - 1);
  else if (e.key === 'p' || e.key === 'P') { state.paused = !state.paused; draw(); }
  else if (e.key === 'r' || e.key === 'R') { state = newMatch(); draw(); }
});

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 1280;
  const y = ((e.clientY - rect.top) / rect.height) * 800;
  if (y >= 640 && y <= 698) {
    const i = Math.floor((x - 262) / 262);
    if (i >= 0 && i < MOVES.length && x >= 262 + i * 262 && x <= 502 + i * 262) play(i);
  }
});

draw();
