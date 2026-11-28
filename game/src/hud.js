// GOBBLE RUN — the HUD: score, distance, lives, meters and banners.
// Everything the player needs at a glance, drawn on the canvas so screenshots
// and the game always agree.

import { VIEW_W, VIEW_H, TOTAL_DISTANCE } from './config.js';

export class Hud {
  constructor() {
    this.banner = null; // { text, color, timer, max }
    this.stageToast = null; // { text, timer }
  }

  showBanner(text, color, seconds = 1.1) {
    this.banner = { text, color, timer: seconds, max: seconds };
  }

  showStage(text) {
    this.stageToast = { text, timer: 2.2 };
  }

  update(dt) {
    if (this.banner) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) this.banner = null;
    }
    if (this.stageToast) {
      this.stageToast.timer -= dt;
      if (this.stageToast.timer <= 0) this.stageToast = null;
    }
  }

  draw(ctx, s) {
    // s: { score, distanceM, lives, combo, dashMeter, farmerGap, eye, shield,
    //      rushTimer, stageName, muted, hardMode }
    ctx.save();

    // ---- top bar: a dark strip so text reads over any sky ----
    ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, 74);

    // Score (top left).
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('SCORE', 20, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(this.fmt(s.score), 20, 56);
    if (s.combo > 1) {
      ctx.fillStyle = '#ff9f1c';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('x' + s.combo.toFixed(2).replace(/0$/, '') + ' COMBO', 150, 52);
    }

    // Distance bar (top centre) with stage ticks.
    const barX = 420;
    const barW = 440;
    const barY = 26;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 20, 10);
    ctx.fill();
    const frac = Math.min(1, s.distanceM / TOTAL_DISTANCE);
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#ffb703');
    grad.addColorStop(1, '#fb8500');
    ctx.fillStyle = grad;
    if (frac > 0.005) {
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, Math.max(8, (barW - 4) * frac), 16, 8);
      ctx.fill();
    }
    // Stage ticks at 600/1200/1800 m.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const m of [600, 1200, 1800]) {
      const tx = barX + (m / TOTAL_DISTANCE) * barW;
      ctx.fillRect(tx - 1, barY - 4, 2, 28);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.floor(s.distanceM) + ' / ' + TOTAL_DISTANCE + ' m', barX + barW / 2, 64);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAGE: ' + s.stageName, barX, 24);
    if (s.hardMode) {
      ctx.fillStyle = '#ff5d8f';
      ctx.fillText('THANKSGIVING EVE', barX + barW - 150, 24);
    }

    // Lives (top right): hearts.
    for (let i = 0; i < 3; i++) {
      const hx = VIEW_W - 190 + i * 40;
      const hy = 36;
      this.heart(ctx, hx, hy, 15, i < s.lives ? '#ff4d6d' : 'rgba(255,255,255,0.25)');
    }
    // Mute + pause buttons (drawn; clicks are handled by main via coordinates).
    this.iconButton(ctx, VIEW_W - 72, 36, s.muted ? 'MUTE' : 'SOUND');
    this.iconButton(ctx, VIEW_W - 24, 36, 'II');

    // ---- bottom-left: dash meter ----
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DASH [SHIFT]', 20, VIEW_H - 34);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(20, VIEW_H - 28, 190, 14, 7);
    ctx.fill();
    ctx.fillStyle = s.dashMeter >= 34 ? '#7ec8ff' : '#5a7a9a';
    ctx.beginPath();
    ctx.roundRect(22, VIEW_H - 26, Math.max(4, 186 * (s.dashMeter / 100)), 10, 5);
    ctx.fill();

    // ---- bottom-right: farmer proximity meter ----
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('FARMER', VIEW_W - 20, VIEW_H - 34);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.roundRect(VIEW_W - 210, VIEW_H - 28, 190, 14, 7);
    ctx.fill();
    const closeness = Math.max(0, Math.min(1, 1 - s.farmerGap / 420));
    ctx.fillStyle = closeness > 0.75 ? '#ff4d4d' : closeness > 0.45 ? '#ff9f1c' : '#ff5d5d';
    ctx.beginPath();
    ctx.roundRect(VIEW_W - 208, VIEW_H - 26, Math.max(4, 186 * closeness), 10, 5);
    ctx.fill();

    // ---- eye meter (stealth): only when it matters ----
    if (s.eye > 0.04) {
      const ex = VIEW_W / 2 - 90;
      const ey = 118;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.roundRect(ex, ey, 180, 16, 8);
      ctx.fill();
      ctx.fillStyle = s.eye > 0.8 ? '#ff4d4d' : '#ffd76a';
      ctx.beginPath();
      ctx.roundRect(ex + 2, ey + 2, Math.max(6, 176 * s.eye), 12, 6);
      ctx.fill();
      // The eye icon.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex - 22, ey + 8, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d1d1d';
      ctx.beginPath();
      ctx.arc(ex - 22, ey + 8, 4, 0, Math.PI * 2);
      ctx.fill();
      if (s.eye > 0.8) {
        ctx.fillStyle = '#ff4d4d';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('SPOTTED!', ex + 190, ey + 14);
      }
    }

    // ---- active power-ups ----
    let py = 96;
    ctx.textAlign = 'left';
    if (s.shield) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('SHIELD READY', 20, py);
      py += 22;
    }
    if (s.rushTimer > 0) {
      ctx.fillStyle = '#ff9f1c';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('CORN RUSH x2 — ' + Math.ceil(s.rushTimer) + 's', 20, py);
      py += 22;
    }
    if (s.hidden) {
      ctx.fillStyle = '#9fd8ff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('HIDDEN — hold still…', 20, py);
    }

    // ---- centre banner (SPOTTED! / CLOSE! / stage names) ----
    if (this.banner) {
      const a = Math.min(1, this.banner.timer / (this.banner.max * 0.4));
      ctx.globalAlpha = a;
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(this.banner.text, VIEW_W / 2, 190);
      ctx.fillStyle = this.banner.color;
      ctx.fillText(this.banner.text, VIEW_W / 2, 190);
      ctx.globalAlpha = 1;
    }
    if (this.stageToast) {
      const a = Math.min(1, this.stageToast.timer / 0.8);
      ctx.globalAlpha = a;
      ctx.font = 'bold 30px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(this.stageToast.text, VIEW_W / 2, 250);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(this.stageToast.text, VIEW_W / 2, 250);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  heart(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 12, s / 12);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-11, -6, -6, -14, 0, -7);
    ctx.bezierCurveTo(6, -14, 11, -6, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  iconButton(ctx, cx, cy, label) {
    ctx.fillStyle = 'rgba(255, 240, 200, 0.92)';
    ctx.beginPath();
    ctx.roundRect(cx - 20, cy - 20, 40, 40, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#3a2a1a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);
    ctx.textBaseline = 'alphabetic';
  }

  fmt(n) {
    return Math.floor(n).toLocaleString('en-US');
  }
}
