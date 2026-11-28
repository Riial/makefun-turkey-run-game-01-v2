// GOBBLE RUN — render orchestration: one frame, in order.
// Background, hide spots and hazards, the turkey, the farmer, particles,
// then the HUD and the current screen. Screen shake and the slow-motion
// close-call tint live here too.

import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';

export class Renderer {
  constructor() {
    this.shake = 0; // px of shake left
    this.shakeMag = 0;
    this.flash = 0; // red flash alpha after a hit
    this.flashColor = '214, 40, 40';
  }

  addShake(mag) {
    this.shake = 0.35;
    this.shakeMag = mag;
  }

  addFlash(alpha, color) {
    this.flash = Math.max(this.flash, alpha);
    if (color) this.flashColor = color;
  }

  draw(ctx, g, dt) {
    // g: the whole game state (see main.js).
    ctx.save();

    // Screen shake: a decaying random offset.
    if (this.shake > 0) {
      this.shake -= dt;
      const m = this.shakeMag * (this.shake / 0.35);
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // Scenery (sky, parallax, ground).
    g.scenery.draw(ctx, g.stage, g.distPx, g.time);

    // World items (behind the turkey: hide spots first so the turkey can
    // tuck behind them visually, then hazards/pickups).
    for (const it of g.world.items) {
      if (it.t === 'hide') g.world.drawHide(ctx, it, g.stage);
    }
    for (const it of g.world.items) {
      if (it.t === 'hazard') g.world.drawHazard(ctx, it, g.stage);
      else if (it.t === 'corn') g.world.drawCorn(ctx, it);
      else if (it.t === 'power') g.world.drawPower(ctx, it);
    }

    // The turkey's hidden tail-tip pokes out of its hide spot.
    if (g.turkey.hidden && g.hideSpot) {
      g.turkey.drawHiddenTip(ctx, g.hideSpot.x, GROUND_Y - 88);
    }

    // The farmer (behind the turkey when close, so the chase reads).
    g.farmer.draw(ctx, g.eye >= 1);

    // The turkey.
    g.turkey.draw(ctx);

    // Particles on top of the world.
    g.particles.draw(ctx);

    // Hit flash.
    if (this.flash > 0.01) {
      ctx.fillStyle = `rgba(${this.flashColor}, ${this.flash})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      this.flash = Math.max(0, this.flash - dt * 1.8);
    }

    // Slow-motion tint on close calls.
    if (g.slowmo > 0) {
      ctx.fillStyle = 'rgba(120, 180, 255, 0.08)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    ctx.restore();

    // HUD (not shaken) — only while playing or paused.
    if (g.state === 'playing' || g.state === 'paused') {
      g.hud.draw(ctx, {
        score: g.score,
        distanceM: g.distanceM,
        lives: g.lives,
        combo: g.comboMult,
        dashMeter: g.turkey.dashMeter,
        farmerGap: g.turkey.x - g.farmer.x,
        eye: g.eye,
        shield: g.turkey.shield,
        rushTimer: g.rushTimer,
        stageName: g.stage.name,
        muted: g.sound.muted,
        hardMode: g.hardMode,
        hidden: g.turkey.hidden,
      });
    }

    // Screens.
    if (g.state === 'title') {
      g.buttons = g.screens.title(ctx, g.best, g.hardUnlocked, g.hardMode);
    } else if (g.state === 'paused') {
      g.buttons = g.screens.pause(ctx);
    } else if (g.state === 'caught') {
      g.buttons = g.screens.caught(ctx, g.score, g.best, g.isNewBest);
    } else if (g.state === 'escaped') {
      g.buttons = g.screens.escaped(ctx, g.score, g.best, g.isNewBest, g.hardUnlocked);
    } else {
      g.buttons = [];
    }
  }
}
