// GOBBLE RUN — the turkey: physics, states, and its drawing.
// The turkey is the hero: a plump brown bird with a fanned tail, a red wattle,
// and eyes that go wide with panic when the farmer closes in.

import { TURKEY, GROUND_Y } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY.x;
    this.y = GROUND_Y; // feet on the ground
    this.vy = 0;
    this.w = TURKEY.w;
    this.h = TURKEY.h;
    this.onGround = true;
    this.jumps = 0; // 0, 1, 2 (double jump)
    this.sliding = false;
    this.slideTimer = 0;
    this.dashing = false;
    this.dashTimer = 0;
    this.dashMeter = 100;
    this.hidden = false;
    this.invincible = 0; // seconds of flashing after a hit
    this.shield = false; // feather shield power-up
    this.runCycle = 0; // leg animation phase
    this.panic = 0; // 0..1, set by main from farmer distance
    this.sweat = 0; // sweat-drop timer
  }

  get footY() { return this.y; }
  get topY() { return this.y - (this.sliding ? this.h * 0.55 : this.h); }
  get left() { return this.x - this.w / 2; }
  get right() { return this.x + this.w / 2; }

  tryJump(sound) {
    if (this.hidden) return; // can't jump out of a haystack
    if (this.onGround) {
      this.vy = TURKEY.jumpVel;
      this.onGround = false;
      this.jumps = 1;
      this.sliding = false;
      if (sound) sound.jump();
    } else if (this.jumps < 2) {
      this.vy = TURKEY.doubleJumpVel;
      this.jumps = 2;
      if (sound) sound.doubleJump();
    }
  }

  trySlide(sound) {
    if (!this.onGround || this.hidden) return;
    this.sliding = true;
    this.slideTimer = TURKEY.slideTime;
    if (sound) sound.slide();
  }

  tryDash(sound) {
    if (this.dashing || this.dashMeter < TURKEY.dashCost || this.hidden) return false;
    this.dashing = true;
    this.dashTimer = TURKEY.dashTime;
    this.dashMeter -= TURKEY.dashCost;
    if (sound) sound.dash();
    return true;
  }

  update(dt, speed) {
    // Gravity.
    if (!this.onGround) {
      this.vy += TURKEY.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.jumps = 0;
      }
    }
    // Slide timer.
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    // Dash timer.
    if (this.dashing) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) this.dashing = false;
    }
    // Dash meter refills while running.
    if (!this.dashing) {
      this.dashMeter = Math.min(100, this.dashMeter + TURKEY.dashRegen * dt);
    }
    // Invincibility countdown.
    if (this.invincible > 0) this.invincible -= dt;
    // Run cycle drives the legs.
    this.runCycle += dt * (this.onGround ? speed / 34 : 6);
    // Sweat drops when panicked.
    if (this.panic > 0.55) this.sweat -= dt;
  }

  // The turkey's collision box (smaller than the drawing, forgiving by design).
  box() {
    if (this.sliding) {
      return { x: this.x - 34, y: this.y - 34, w: 76, h: 34 };
    }
    return { x: this.x - 30, y: this.y - 88, w: 62, h: 88 };
  }

  draw(ctx) {
    if (this.invincible > 0 && Math.floor(this.invincible * 14) % 2 === 0) return; // flash
    if (this.hidden) return; // tucked inside the hide spot; the spot shows a tail tip instead

    const x = this.x;
    const feetY = this.y;
    const squash = this.sliding ? 0.62 : 1;
    const panic = this.panic;

    ctx.save();
    ctx.translate(x, feetY);
    if (this.dashing) ctx.scale(1.18, 0.92);
    else ctx.scale(1, squash);

    // ---- tail fan: five layered feathers behind the body ----
    const fanColors = ['#8a5a2b', '#a06a33', '#7a4e24', '#b57a3d', '#96652e'];
    for (let i = 0; i < 5; i++) {
      const spread = (i - 2) * 0.42;
      const len = 62 - Math.abs(i - 2) * 7;
      ctx.save();
      ctx.translate(-34, -52);
      ctx.rotate(spread - 0.5);
      ctx.fillStyle = fanColors[i];
      ctx.beginPath();
      ctx.ellipse(0, -len / 2, 13, len / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.ellipse(0, -len + 8, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ---- legs: two orange feet that scissor while running ----
    const step = Math.sin(this.runCycle) * (this.onGround ? 12 : 4);
    ctx.strokeStyle = '#ff9f1c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(-8 + step, 0);
    ctx.moveTo(10, -26);
    ctx.lineTo(10 - step, 0);
    ctx.stroke();
    // Toes.
    ctx.lineWidth = 3;
    for (const [fx, off] of [[-8, step], [10, -step]]) {
      ctx.beginPath();
      ctx.moveTo(fx + off, 0);
      ctx.lineTo(fx + off - 7, -4);
      ctx.moveTo(fx + off, 0);
      ctx.lineTo(fx + off + 7, -4);
      ctx.stroke();
    }

    // ---- body: plump brown oval with a lighter belly ----
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -52, 38, 34, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(6, -44, 24, 20, -0.12, 0, Math.PI * 2);
    ctx.fill();
    // Wing, slightly lifted when dashing.
    ctx.fillStyle = '#6e4520';
    ctx.beginPath();
    ctx.ellipse(-6, -52, 22, 14, this.dashing ? -0.7 : -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#96652e';
    ctx.beginPath();
    ctx.ellipse(-6, -50, 14, 8, this.dashing ? -0.7 : -0.25, 0, Math.PI * 2);
    ctx.fill();

    // ---- neck and head ----
    ctx.fillStyle = '#c98d4e';
    ctx.beginPath();
    ctx.ellipse(24, -82, 11, 20, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Head.
    ctx.fillStyle = '#d98a7a';
    ctx.beginPath();
    ctx.arc(30, -102, 15, 0, Math.PI * 2);
    ctx.fill();
    // Wattle: the red dangle under the beak.
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.ellipse(36, -90, 5, 9, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(42, -106);
    ctx.lineTo(58, -101);
    ctx.lineTo(42, -97);
    ctx.closePath();
    ctx.fill();
    // Snood (the flap over the beak).
    ctx.fillStyle = '#d62828';
    ctx.beginPath();
    ctx.ellipse(46, -104, 4, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // ---- eye: calm dot, or wide panicked white with a tiny pupil ----
    if (panic > 0.5) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(33, -106, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d1d1d';
      ctx.beginPath();
      ctx.arc(35, -106, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // Sweat drop flying off.
      if (this.sweat <= 0) {
        this.sweat = 0.4;
      }
      ctx.fillStyle = '#9fd8ff';
      ctx.beginPath();
      ctx.ellipse(16, -118, 4, 6, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#1d1d1d';
      ctx.beginPath();
      ctx.arc(34, -106, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(35, -107, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- feather shield: a golden ring when the shield power-up is on ----
    if (this.shield) {
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -52, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, -52, 68, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // A little tail-tip that pokes out of a hide spot while hidden.
  drawHiddenTip(ctx, spotX, spotTopY) {
    ctx.save();
    ctx.translate(spotX, spotTopY + 6);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -14, 12, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.ellipse(-3, -26, 4, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
