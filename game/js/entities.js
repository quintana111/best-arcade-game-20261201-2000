// Neon Tide — entities.js
// Pearls, golden pearls, void mines, particles, and collisions.
// Entities are plain objects in arrays on the shared state object:
//   state.pearls, state.mines, state.particles, state.bubbles

export function makePearl(x, y, speed, golden, driftPhase) {
  return {
    x, y,
    r: golden ? 13 : 10,
    speed,
    golden: !!golden,
    drift: golden ? 26 : 18,
    phase: driftPhase || 0,
    baseX: x,
    caught: false,
  };
}

export function makeMine(x, y, speed, driftPhase) {
  return {
    x, y,
    r: 15,
    speed,
    drift: 22,
    phase: driftPhase || 0,
    baseX: x,
    rot: 0,
    rotSpeed: (Math.random() - 0.5) * 2.4,
  };
}

export function makeParticle(x, y, color, count, speed) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 140) * (0.35 + Math.random() * 0.85);
    out.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      life: 0.55 + Math.random() * 0.4,
      maxLife: 0.95,
      r: 2 + Math.random() * 3.2,
      color,
    });
  }
  return out;
}

export function burst(state, x, y, color, count, speed) {
  state.particles.push(...makeParticle(x, y, color, count, speed));
}

// Magnet pulse: pearls inside the radius get pulled toward the ship.
export function applyMagnet(state, player, dt) {
  if (player.pulseTime <= 0) return;
  const pull = 620 * dt;
  for (const p of state.pearls) {
    const dx = player.x - p.x;
    const dy = player.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 4 && d < player.pulseRadius) {
      p.x += (dx / d) * pull;
      p.y += (dy / d) * pull * 0.9;
      p.baseX = p.x;
    }
  }
}

// Move everything down the current; returns 'missed' pearls that fell past the bottom.
export function updateEntities(state, dt, w, h) {
  const missed = [];
  for (const p of state.pearls) {
    p.y += p.speed * dt;
    p.phase += dt * 1.6;
    p.x = p.baseX + Math.sin(p.phase) * p.drift;
    if (p.y - p.r > h) missed.push(p);
  }
  state.pearls = state.pearls.filter((p) => p.y - p.r <= h);

  for (const m of state.mines) {
    m.y += m.speed * dt;
    m.phase += dt * 1.3;
    m.x = m.baseX + Math.sin(m.phase) * m.drift;
    m.rot += m.rotSpeed * dt;
  }
  state.mines = state.mines.filter((m) => m.y - m.r <= h + 40);

  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  for (const b of state.bubbles) {
    b.y -= b.speed * dt;
    b.x += Math.sin(b.phase) * 0.3;
    b.phase += dt;
    if (b.y < -12) {
      b.y = h + 12;
      b.x = Math.random() * w;
    }
  }
  return missed;
}

// Circle collision between the ship and pearls / mines.
// onCatch(pearl) and onMine(mine) are called by main.js, which owns score/lives.
export function checkCollisions(state, player, onCatch, onMine) {
  const px = player.x;
  const py = player.y;
  const pr = player.r + 2;
  for (const p of [...state.pearls]) {
    const d = Math.hypot(p.x - px, p.y - py);
    if (d < p.r + pr) {
      state.pearls = state.pearls.filter((q) => q !== p);
      onCatch(p);
    }
  }
  if (player.invuln > 0) return;
  for (const m of [...state.mines]) {
    const d = Math.hypot(m.x - px, m.y - py);
    if (d < m.r + pr - 3) {
      state.mines = state.mines.filter((q) => q !== m);
      onMine(m);
      break;
    }
  }
}
