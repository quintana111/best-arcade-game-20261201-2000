// Neon Tide — main.js
// Game loop, state machine (title / playing / paused / gameover), input,
// scoring, combo, waves, and the ?shot=<scene> screenshot scenes.
// Scenes: gameplay | combo | wave | gameover. A shot scene is frozen after
// setup so a screenshot captures the exact same frame every time.

import { AudioEngine } from './audio.js';
import { Player } from './player.js';
import { applyMagnet, burst, checkCollisions, makeMine, makePearl, updateEntities } from './entities.js';
import { SpawnDirector, waveForScore, waveName, waveParams } from './waves.js';
import { draw } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const audio = new AudioEngine();
const director = new SpawnDirector();

const state = {
  mode: 'title', // title | playing | paused | gameover
  score: 0,
  combo: 1,
  bestCombo: 1,
  wave: 1,
  waveName: waveName(1),
  waveBanner: 0,
  shake: 0,
  pearls: [],
  mines: [],
  particles: [],
  bubbles: [],
  player: null,
  time: 0,
  shotMode: false,
};

let W = 0;
let H = 0;
const keys = new Set();

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W;
  canvas.height = H;
}
window.addEventListener('resize', resize);
resize();

function makeBubbles() {
  state.bubbles = [];
  for (let i = 0; i < 26; i++) {
    state.bubbles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 2 + Math.random() * 6,
      speed: 14 + Math.random() * 30,
      alpha: 0.12 + Math.random() * 0.25,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function resetGame() {
  state.score = 0;
  state.combo = 1;
  state.bestCombo = 1;
  state.wave = 1;
  state.waveName = waveName(1);
  state.waveBanner = 0;
  state.shake = 0;
  state.pearls = [];
  state.mines = [];
  state.particles = [];
  state.player.reset(W, H);
  director.reset();
  makeBubbles();
}

function startGame() {
  audio.ensure();
  resetGame();
  state.mode = 'playing';
}

function endGame() {
  state.mode = 'gameover';
  audio.gameOver();
}

function spawnEntity(kind, x) {
  const params = waveParams(state.wave);
  const y = -24;
  if (kind === 'mine') {
    state.mines.push(makeMine(x, y, params.mineSpeed * (0.9 + Math.random() * 0.25), Math.random() * 6));
  } else if (kind === 'golden') {
    state.pearls.push(makePearl(x, y, params.pearlSpeed * 0.9, true, Math.random() * 6));
  } else {
    state.pearls.push(makePearl(x, y, params.pearlSpeed * (0.9 + Math.random() * 0.25), false, Math.random() * 6));
  }
}

function onCatch(pearl) {
  const base = pearl.golden ? 50 : 10;
  const gained = base * state.combo;
  state.score += gained;
  burst(state, pearl.x, pearl.y, pearl.golden ? '#facc15' : '#f0abfc', pearl.golden ? 18 : 10, 170);
  if (pearl.golden) audio.golden();
  else audio.catch(state.combo);
  state.combo = Math.min(8, state.combo + 1);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const newWave = waveForScore(state.score);
  if (newWave > state.wave) {
    state.wave = newWave;
    state.waveName = waveName(newWave);
    state.waveBanner = 2.2;
    audio.fanfare();
  }
}

function onMine(mine) {
  burst(state, mine.x, mine.y, '#fb7185', 22, 220);
  state.shake = 1;
  state.combo = 1;
  audio.explosion();
  const died = state.player.hit();
  if (died && state.player.lives <= 0) endGame();
}

// ---- deterministic screenshot scenes (?shot=...) ----

function setupShot(scene) {
  state.shotMode = true;
  resetGame();
  state.mode = 'playing';
  const cx = W / 2;
  const cy = H * 0.72;
  state.player.x = cx;
  state.player.y = cy;
  // Fixed bubbles so the frame is identical on every load.
  state.bubbles = [];
  for (let i = 0; i < 26; i++) {
    state.bubbles.push({
      x: ((i * 97) % 100) / 100 * W,
      y: ((i * 61) % 100) / 100 * H,
      r: 2 + (i % 4),
      speed: 20,
      alpha: 0.2,
      phase: i * 0.7,
    });
  }
  if (scene === 'gameplay') {
    state.score = 120;
    state.wave = 1;
    state.combo = 2;
    state.pearls = [
      makePearl(cx - 160, 200, 0, false, 0.4),
      makePearl(cx + 40, 130, 0, false, 1.2),
      makePearl(cx + 180, 260, 0, false, 2.0),
      makePearl(cx - 40, 90, 0, true, 0.8),
    ];
    state.mines = [
      makeMine(cx - 260, 180, 0, 0.5),
      makeMine(cx + 260, 320, 0, 1.5),
    ];
  } else if (scene === 'combo') {
    state.score = 240;
    state.wave = 2;
    state.combo = 5;
    state.bestCombo = 5;
    state.pearls = [
      makePearl(cx - 70, cy - 90, 0, false, 0.2),
      makePearl(cx - 20, cy - 140, 0, false, 0.9),
      makePearl(cx + 50, cy - 110, 0, false, 1.6),
      makePearl(cx + 120, cy - 180, 0, true, 0.4),
      makePearl(cx - 140, cy - 180, 0, false, 2.4),
    ];
    state.mines = [makeMine(cx + 230, cy - 220, 0, 1.0)];
    burst(state, cx - 20, cy - 140, '#f0abfc', 8, 120);
  } else if (scene === 'wave') {
    state.score = 450;
    state.wave = 4;
    state.waveName = waveName(4);
    state.waveBanner = 2.2;
    state.combo = 3;
    state.pearls = [
      makePearl(cx - 200, 220, 0, false, 0.3),
      makePearl(cx + 120, 160, 0, false, 1.1),
      makePearl(cx + 240, 300, 0, true, 0.7),
    ];
    state.mines = [
      makeMine(cx - 120, 200, 0, 0.6),
      makeMine(cx + 40, 300, 0, 1.8),
      makeMine(cx + 290, 180, 0, 2.2),
    ];
  } else if (scene === 'gameover') {
    state.score = 830;
    state.wave = 6;
    state.waveName = waveName(6);
    state.combo = 1;
    state.bestCombo = 6;
    state.player.lives = 0;
    state.mode = 'gameover';
    state.pearls = [makePearl(cx - 180, 200, 0, false, 0.5)];
    state.mines = [makeMine(cx + 200, 240, 0, 1.2)];
  } else {
    // Unknown scene name: fall back to plain gameplay.
    setupShot('gameplay');
  }
}

// ---- input ----

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  audio.ensure();
  if (k === 'enter') {
    if (state.mode === 'title' || state.mode === 'gameover') startGame();
    return;
  }
  if (k === 'r') {
    if (state.mode !== 'title') startGame();
    return;
  }
  if (k === 'p') {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
    return;
  }
  if (k === 'm') {
    audio.toggleMute();
    return;
  }
  if (k === ' ' && state.mode === 'playing') {
    state.player.tryPulse(audio);
    return;
  }
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

function pointerPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
canvas.addEventListener('mousemove', (e) => {
  const p = pointerPos(e);
  state.player.setMouse(p.x, p.y);
});
canvas.addEventListener('mousedown', (e) => {
  audio.ensure();
  const p = pointerPos(e);
  state.player.setMouse(p.x, p.y);
  if (state.mode === 'title') startGame();
  else if (state.mode === 'playing') state.player.tryPulse(audio);
});
canvas.addEventListener('mouseleave', () => state.player.clearMouse());

// ---- main loop ----

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  if (!state.shotMode && state.mode === 'playing') {
    state.player.update(dt, keys, W, H);
    applyMagnet(state, state.player, dt);
    const params = waveParams(state.wave);
    director.update(dt, params, W, spawnEntity);
    const missed = updateEntities(state, dt, W, H);
    if (missed.length > 0) {
      // A pearl falling past the bottom breaks the combo.
      state.combo = 1;
    }
    checkCollisions(state, state.player, onCatch, onMine);
    if (state.waveBanner > 0) state.waveBanner -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
  }

  draw(ctx, state, W, H, state.time);
  requestAnimationFrame(frame);
}

// ---- boot ----

state.player = new Player(W, H);
makeBubbles();

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) setupShot(shot);

requestAnimationFrame(frame);
