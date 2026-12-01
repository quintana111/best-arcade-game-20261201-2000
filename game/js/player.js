// Neon Tide — player.js
// The lantern-ship: keyboard + mouse steering, magnet pulse, lives.
// Movement only; drawing lives in render.js.

export class Player {
  constructor(w, h) {
    this.x = w / 2;
    this.y = h * 0.72;
    this.r = 16;
    this.speed = 430;
    this.lives = 3;
    this.maxLives = 3;
    this.invuln = 0; // seconds of post-hit protection
    this.magnetCooldown = 0; // seconds until the pulse is ready again
    this.magnetCooldownMax = 3;
    this.pulseTime = 0; // seconds left on the active pulse visual
    this.pulseRadius = 240;
    this.mouseActive = false;
    this.mouseX = this.x;
    this.mouseY = this.y;
    this.tilt = 0;
  }

  reset(w, h) {
    this.x = w / 2;
    this.y = h * 0.72;
    this.lives = 3;
    this.invuln = 0;
    this.magnetCooldown = 0;
    this.pulseTime = 0;
    this.mouseActive = false;
  }

  setMouse(x, y) {
    this.mouseActive = true;
    this.mouseX = x;
    this.mouseY = y;
  }

  clearMouse() {
    this.mouseActive = false;
  }

  // Returns true when a pulse actually fired.
  tryPulse(audio) {
    if (this.magnetCooldown > 0) return false;
    this.magnetCooldown = this.magnetCooldownMax;
    this.pulseTime = 0.55;
    if (audio) audio.pulse();
    return true;
  }

  get magnetReady() {
    return this.magnetCooldown <= 0;
  }

  get magnetFraction() {
    if (this.magnetCooldownMax <= 0) return 1;
    return 1 - Math.max(0, this.magnetCooldown) / this.magnetCooldownMax;
  }

  hit() {
    if (this.invuln > 0) return false;
    this.lives = Math.max(0, this.lives - 1);
    this.invuln = 1.6;
    return true;
  }

  update(dt, keys, w, h) {
    if (this.invuln > 0) this.invuln -= dt;
    if (this.magnetCooldown > 0) this.magnetCooldown -= dt;
    if (this.pulseTime > 0) this.pulseTime -= dt;

    let dx = 0;
    let dy = 0;
    if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
    if (keys.has('arrowright') || keys.has('d')) dx += 1;
    if (keys.has('arrowup') || keys.has('w')) dy -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      // Keyboard steering wins while a key is held; it also drops mouse mode
      // so the ship does not snap back to the last mouse position.
      this.mouseActive = false;
      const len = Math.hypot(dx, dy) || 1;
      this.x += (dx / len) * this.speed * dt;
      this.y += (dy / len) * this.speed * dt;
      this.tilt = dx * 0.22;
    } else if (this.mouseActive) {
      // Mouse steering: ease toward the pointer, faster when far away.
      const mx = this.mouseX - this.x;
      const my = this.mouseY - this.y;
      const dist = Math.hypot(mx, my);
      if (dist > 2) {
        const step = Math.min(dist, this.speed * 1.35 * dt);
        this.x += (mx / dist) * step;
        this.y += (my / dist) * step;
        this.tilt = Math.max(-0.3, Math.min(0.3, mx * 0.0012));
      } else {
        this.tilt *= 0.9;
      }
    } else {
      this.tilt *= 0.9;
    }

    const m = this.r + 4;
    this.x = Math.max(m, Math.min(w - m, this.x));
    this.y = Math.max(m + 56, Math.min(h - m, this.y));
  }
}
