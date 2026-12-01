// Neon Tide — waves.js
// Wave patterns and difficulty escalation, plus the spawn director.
// A new wave begins every 150 points: wave = floor(score / 150) + 1.
// Higher waves mean a faster current, denser mines, and wider drift.

export const POINTS_PER_WAVE = 150;

export function waveForScore(score) {
  return Math.floor(Math.max(0, score) / POINTS_PER_WAVE) + 1;
}

// Difficulty parameters for a wave. All values are tuned so wave 1 is gentle
// and later waves stay readable: the nearest threat is always visible.
export function waveParams(wave) {
  const w = Math.max(1, wave);
  return {
    wave: w,
    pearlSpeed: 82 + w * 13, // base fall speed of pearls
    mineSpeed: 74 + w * 11,
    spawnInterval: Math.max(0.42, 0.95 - w * 0.055), // seconds between spawns
    mineChance: Math.min(0.42, 0.14 + w * 0.03), // chance a spawn is a mine
    goldenChance: 0.07, // rare golden pearls, roughly 1 in 14 spawns
    drift: 16 + w * 2.5, // sideways sway of falling objects
    burst: w >= 3 ? 2 : 1, // wave 3+ sometimes spawns a pair
  };
}

export function waveName(wave) {
  const names = [
    'Shallow Glow', 'Drifting Bloom', 'Cross Current', 'Deep Surge',
    'Golden Rush', 'Abyssal Pull', 'Neon Storm', 'Tide Master',
  ];
  return names[Math.min(wave - 1, names.length - 1)];
}

export class SpawnDirector {
  constructor() {
    this.timer = 0;
    this.spawnCount = 0;
  }

  reset() {
    this.timer = 0.55;
    this.spawnCount = 0;
  }

  // Called every frame while playing; spawns pearls/mines on a timer.
  // spawn(kind, x) is supplied by main.js so this file stays free of canvas code.
  update(dt, params, w, spawn) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = params.spawnInterval * (0.85 + Math.random() * 0.3);
    this.spawnCount++;
    const n = params.burst > 1 && this.spawnCount % 3 === 0 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const roll = Math.random();
      if (roll < params.mineChance) {
        spawn('mine', 30 + Math.random() * (w - 60));
      } else if (roll < params.mineChance + params.goldenChance) {
        // Golden pearls drift toward the edges, near mines: the risk/reward catch.
        const edge = Math.random() < 0.5;
        const x = edge
          ? 24 + Math.random() * 110
          : w - 134 + Math.random() * 110;
        spawn('golden', Math.max(24, Math.min(w - 24, x)));
        // A mine often shadows a golden pearl.
        if (Math.random() < 0.55) spawn('mine', Math.max(30, Math.min(w - 30, x + (Math.random() < 0.5 ? -70 : 70))));
      } else {
        spawn('pearl', 30 + Math.random() * (w - 60));
      }
    }
  }
}
