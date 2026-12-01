// Neon Tide — render.js
// All drawing: deep-sea background, bubbles, ship, pearls, mines, particles,
// HUD, and the title / pause / game-over overlays. Canvas 2D only.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, w, h, bubbles, t) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#04122e');
  g.addColorStop(0.55, '#062a4d');
  g.addColorStop(1, '#020617');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Faint light rays from the surface.
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#67e8f9';
  for (let i = 0; i < 4; i++) {
    const x = ((i * 0.27 + 0.08) * w + Math.sin(t * 0.2 + i) * 18);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 70, 0);
    ctx.lineTo(x + 170, h);
    ctx.lineTo(x + 30, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Parallax bubbles drifting up.
  for (const b of bubbles) {
    ctx.globalAlpha = b.alpha;
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = b.alpha * 0.7;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, player, t) {
  const blink = player.invuln > 0 && Math.floor(t * 12) % 2 === 0;
  if (blink) return;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.tilt);
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  // Hull: a small lantern-ship, cyan body with a warm glowing lamp.
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(13, 6);
  ctx.lineTo(7, 16);
  ctx.lineTo(-7, 16);
  ctx.lineTo(-13, 6);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.arc(0, -2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(0, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  // Fin.
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(-5, 26);
  ctx.lineTo(5, 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Magnet pulse ring.
  if (player.pulseTime > 0) {
    const f = 1 - player.pulseTime / 0.55;
    ctx.save();
    ctx.globalAlpha = 0.85 * (1 - f);
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 30 + f * (player.pulseRadius - 30), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPearl(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.golden) {
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(-3, -3, p.r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    // Sparkle points.
    ctx.strokeStyle = '#fefce8';
    ctx.lineWidth = 1.6;
    const s = p.r + 5 + Math.sin(t * 6 + p.phase) * 2;
    ctx.beginPath();
    ctx.moveTo(-s, 0); ctx.lineTo(-p.r - 2, 0);
    ctx.moveTo(s, 0); ctx.lineTo(p.r + 2, 0);
    ctx.moveTo(0, -s); ctx.lineTo(0, -p.r - 2);
    ctx.moveTo(0, s); ctx.lineTo(0, p.r + 2);
    ctx.stroke();
  } else {
    ctx.shadowColor = '#e879f9';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f0abfc';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fdf4ff';
    ctx.beginPath();
    ctx.arc(-3, -3, p.r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMine(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot);
  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#881337';
  ctx.beginPath();
  ctx.arc(0, 0, m.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Spikes: eight short lines so the mine reads as a threat at a glance.
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (m.r - 2), Math.sin(a) * (m.r - 2));
    ctx.lineTo(Math.cos(a) * (m.r + 7), Math.sin(a) * (m.r + 7));
    ctx.stroke();
  }
  ctx.fillStyle = '#fda4af';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, w) {
  const player = state.player;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // Score, top center, large.
  ctx.fillStyle = '#ecfeff';
  ctx.font = '700 44px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 12;
  ctx.fillText(String(state.score), w / 2, 12);
  ctx.shadowBlur = 0;

  // Combo just under the score.
  if (state.combo > 1) {
    ctx.fillStyle = state.combo >= 5 ? '#facc15' : '#f0abfc';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('COMBO x' + state.combo, w / 2, 62);
  }

  // Lives, top-left: three lantern hearts.
  ctx.textAlign = 'left';
  for (let i = 0; i < player.maxLives; i++) {
    const x = 28 + i * 34;
    const y = 30;
    ctx.fillStyle = i < player.lives ? '#fb7185' : '#3f3f46';
    ctx.beginPath();
    ctx.arc(x - 5, y - 2, 7, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x, y + 11);
    ctx.lineTo(x + 11, y);
    ctx.closePath();
    ctx.fill();
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#a5f3fc';
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE ' + state.wave, w - 24, 16);

  // Magnet cooldown: small bar under the wave label.
  const bw = 110;
  const bx = w - 24 - bw;
  const by = 50;
  ctx.fillStyle = '#164e63';
  roundRect(ctx, bx, by, bw, 10, 5);
  ctx.fill();
  ctx.fillStyle = player.magnetReady ? '#22d3ee' : '#0e7490';
  roundRect(ctx, bx, by, bw * player.magnetFraction, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#a5f3fc';
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(player.magnetReady ? 'MAGNET READY [Space]' : 'MAGNET...', w - 24, 64);

  // Wave announcement banner.
  if (state.waveBanner > 0) {
    const a = Math.min(1, state.waveBanner);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 16;
    ctx.fillText('WAVE ' + state.wave, w / 2, 130);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ecfeff';
    ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.waveName, w / 2, 178);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function overlayPanel(ctx, w, h, title, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(0, 0, w, h);
  const pw = Math.min(560, w - 48);
  const ph = 92 + lines.length * 34;
  const px = (w - pw) / 2;
  const py = (h - ph) / 2;
  ctx.fillStyle = 'rgba(8, 47, 73, 0.92)';
  ctx.strokeStyle = accent || '#22d3ee';
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = accent || '#67e8f9';
  ctx.font = '700 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(title, w / 2, py + 22);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '400 19px "Segoe UI", system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, py + 82 + i * 34);
  });
  ctx.restore();
}

export function draw(ctx, state, w, h, t) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake * 10;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, w, h, state.bubbles, t);
  for (const p of state.pearls) drawPearl(ctx, p, t);
  for (const m of state.mines) drawMine(ctx, m);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (state.mode === 'title') {
    drawShip(ctx, state.player, t);
    overlayPanel(ctx, w, h, 'NEON TIDE', [
      'Catch pearls. Dodge the void mines.',
      'Arrows / WASD / Mouse to steer  •  Space or Click: magnet pulse',
      'P pause  •  R restart  •  M mute',
      'Press Enter to dive in',
    ], '#22d3ee');
  } else if (state.mode === 'playing' || state.mode === 'paused') {
    drawShip(ctx, state.player, t);
    drawHud(ctx, state, w);
    if (state.mode === 'paused') {
      overlayPanel(ctx, w, h, 'PAUSED', [
        'Press P to keep playing',
        'Press R to restart',
      ], '#a5f3fc');
    }
  } else if (state.mode === 'gameover') {
    drawHud(ctx, state, w);
    overlayPanel(ctx, w, h, 'GAME OVER', [
      'SCORE  ' + state.score,
      'Wave reached: ' + state.wave + '   •   Best combo: x' + state.bestCombo,
      'Press R to play again',
    ], '#fb7185');
  }
  ctx.restore();
}
