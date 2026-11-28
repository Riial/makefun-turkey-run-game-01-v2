// GOBBLE RUN — stages and the parallax scenery.
// Each stage paints its own sky, sun or moon, and background layers that scroll
// at different speeds, so the run feels like a real journey from the farmyard
// to the kitchen and out into the moonlight.

import { VIEW_W, VIEW_H, GROUND_Y, STAGES } from './config.js';

export function stageAt(distanceM) {
  let s = STAGES[0];
  for (const st of STAGES) if (distanceM >= st.from) s = st;
  return s;
}

export function stageProgress(distanceM) {
  const st = stageAt(distanceM);
  const next = STAGES.find((x) => x.from > st.from);
  const end = next ? next.from : 2400;
  return Math.min(1, (distanceM - st.from) / (end - st.from));
}

export class Scenery {
  constructor(rng) {
    this.rng = rng;
    // Pre-scattered decor so the parallax layers are stable.
    this.clouds = [];
    for (let i = 0; i < 8; i++) this.clouds.push({ x: rng() * 2400, y: 60 + rng() * 140, s: 0.6 + rng() * 0.9 });
    this.stars = [];
    for (let i = 0; i < 90; i++) this.stars.push({ x: rng() * 2400, y: rng() * 320, r: 0.8 + rng() * 1.8, tw: rng() * 6.28 });
    this.fireflies = [];
    for (let i = 0; i < 22; i++) this.fireflies.push({ x: rng() * 2400, y: 380 + rng() * 180, ph: rng() * 6.28 });
    this.trees = [];
    for (let i = 0; i < 14; i++) this.trees.push({ x: i * 190 + rng() * 90, h: 90 + rng() * 70 });
    this.pumpkins = [];
    for (let i = 0; i < 10; i++) this.pumpkins.push({ x: i * 260 + rng() * 120, s: 0.8 + rng() * 0.5 });
  }

  draw(ctx, stage, distPx, time) {
    const W = VIEW_W;
    const H = VIEW_H;
    const dark = stage.dark;

    // ---- sky ----
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, stage.sky[0]);
    sky.addColorStop(0.55, stage.sky[1]);
    sky.addColorStop(1, stage.sky[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND_Y + 4);

    if (stage.id === 'kitchen') {
      this.drawKitchenRoom(ctx, distPx, time);
    } else {
      this.drawOutdoor(ctx, stage, distPx, time, dark);
    }

    // ---- ground ----
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, W, 14);
    // Dirt speckles.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 173 + distPx * 0.5) % 1400) - 60;
      ctx.beginPath();
      ctx.ellipse(sx, GROUND_Y + 34 + (i % 4) * 18, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawOutdoor(ctx, stage, distPx, time, dark) {
    const W = VIEW_W;

    // Sun or moon (far layer, barely moves).
    if (dark) {
      const mx = 1050 - (distPx * 0.02) % 200;
      ctx.fillStyle = '#f4f1de';
      ctx.beginPath();
      ctx.arc(mx, 110, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(244,241,222,0.25)';
      ctx.beginPath();
      ctx.arc(mx, 110, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d8d3b8';
      ctx.beginPath();
      ctx.arc(mx - 14, 100, 8, 0, Math.PI * 2);
      ctx.arc(mx + 10, 122, 6, 0, Math.PI * 2);
      ctx.fill();
      // Stars.
      for (const s of this.stars) {
        const sx = ((s.x - distPx * 0.06) % 2600 + 2600) % 2600 - 100;
        const a = 0.4 + 0.6 * Math.abs(Math.sin(time * 1.5 + s.tw));
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath();
        ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const sx = 1020 - (distPx * 0.02) % 160;
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(sx, 108, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 243, 176, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, 108, 68, 0, Math.PI * 2);
      ctx.fill();
      // Clouds (slow layer).
      ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
      for (const c of this.clouds) {
        const cx = ((c.x - distPx * 0.08) % 2600 + 2600) % 2600 - 140;
        ctx.beginPath();
        ctx.ellipse(cx, c.y, 56 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 34 * c.s, c.y + 6, 38 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 34 * c.s, c.y + 6, 34 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant hills.
    ctx.fillStyle = dark ? '#2c3a4a' : '#b0713c';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= W; x += 80) {
      const wx = x + distPx * 0.12;
      ctx.lineTo(x, GROUND_Y - 60 - Math.sin(wx * 0.006) * 34 - Math.sin(wx * 0.013) * 18);
    }
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Barn silhouette + trees (mid layer).
    const barnX = 880 - (distPx * 0.25) % 1500;
    ctx.fillStyle = dark ? '#241d2b' : '#7a3b2e';
    ctx.fillRect(barnX, GROUND_Y - 150, 150, 150);
    ctx.beginPath();
    ctx.moveTo(barnX - 14, GROUND_Y - 150);
    ctx.lineTo(barnX + 75, GROUND_Y - 205);
    ctx.lineTo(barnX + 164, GROUND_Y - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark ? '#ffd76a' : '#3a2a1a';
    ctx.fillRect(barnX + 58, GROUND_Y - 84, 34, 84);
    // Trees.
    for (const t of this.trees) {
      const tx = ((t.x - distPx * 0.3) % 2800 + 2800) % 2800 - 120;
      ctx.fillStyle = dark ? '#1d3320' : '#5d7a35';
      ctx.beginPath();
      ctx.arc(tx, GROUND_Y - t.h, 46, 0, Math.PI * 2);
      ctx.arc(tx - 30, GROUND_Y - t.h + 22, 30, 0, Math.PI * 2);
      ctx.arc(tx + 30, GROUND_Y - t.h + 22, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(tx - 6, GROUND_Y - t.h + 30, 12, t.h - 20);
    }

    // Fence (near layer, faster).
    ctx.strokeStyle = '#6e4520';
    ctx.lineWidth = 6;
    const off = distPx * 0.6 % 120;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y - 52);
    ctx.lineTo(W, GROUND_Y - 52);
    ctx.moveTo(0, GROUND_Y - 28);
    ctx.lineTo(W, GROUND_Y - 28);
    ctx.stroke();
    ctx.fillStyle = '#7a4e24';
    for (let x = -off; x < W + 120; x += 120) {
      ctx.fillRect(x, GROUND_Y - 66, 10, 66);
    }

    // Pumpkins on the ground.
    for (const p of this.pumpkins) {
      const px = ((p.x - distPx * 0.6) % 2800 + 2800) % 2800 - 120;
      ctx.fillStyle = '#e8641b';
      ctx.beginPath();
      ctx.ellipse(px, GROUND_Y - 12 * p.s, 22 * p.s, 16 * p.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c44d10';
      ctx.beginPath();
      ctx.ellipse(px, GROUND_Y - 12 * p.s, 8 * p.s, 16 * p.s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d7a35';
      ctx.fillRect(px - 2, GROUND_Y - 32 * p.s, 5, 10);
    }

    // Fireflies at night.
    if (dark) {
      for (const f of this.fireflies) {
        const fx = ((f.x - distPx * 0.5) % 2600 + 2600) % 2600 - 100;
        const fy = f.y + Math.sin(time * 2 + f.ph) * 12;
        const a = 0.3 + 0.7 * Math.abs(Math.sin(time * 2.4 + f.ph));
        ctx.fillStyle = `rgba(190, 255, 120, ${a})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(190, 255, 120, ${a * 0.25})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moonlight wash over the ground.
      ctx.fillStyle = 'rgba(120, 140, 220, 0.10)';
      ctx.fillRect(0, GROUND_Y - 200, W, 200);
    }
  }

  drawKitchenRoom(ctx, distPx, time) {
    const W = VIEW_W;
    // Warm wall with a big window showing the yard outside.
    ctx.fillStyle = '#e8b06a';
    ctx.fillRect(0, 0, W, GROUND_Y);
    // Window.
    ctx.fillStyle = '#7fb3d5';
    ctx.beginPath();
    ctx.roundRect(120, 90, 260, 200, 12);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(300, 250, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d7a35';
    ctx.beginPath();
    ctx.ellipse(250, 290, 130, 26, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 10;
    ctx.strokeRect(120, 90, 260, 200);
    ctx.beginPath();
    ctx.moveTo(250, 90); ctx.lineTo(250, 290);
    ctx.moveTo(120, 190); ctx.lineTo(380, 190);
    ctx.stroke();
    // Wall tiles near the floor.
    ctx.fillStyle = '#f7e0b8';
    ctx.fillRect(0, GROUND_Y - 130, W, 130);
    ctx.strokeStyle = 'rgba(138, 90, 46, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 130); ctx.lineTo(x, GROUND_Y); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y - 66); ctx.lineTo(W, GROUND_Y - 66); ctx.stroke();
    // Hanging pots (slow parallax): a chain, a hook and a pot with a rim.
    for (let i = 0; i < 4; i++) {
      const px = 560 + i * 190 - (distPx * 0.15) % 190;
      ctx.strokeStyle = '#2b1d0e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, 0); ctx.lineTo(px, 62);
      ctx.stroke();
      ctx.fillStyle = '#2b1d0e';
      ctx.beginPath();
      ctx.arc(px, 66, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a5a66';
      ctx.beginPath();
      ctx.ellipse(px, 92, 26, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b7f8c';
      ctx.beginPath();
      ctx.ellipse(px, 78, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(px - 9, 88, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // A long kitchen table at the back.
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(760, GROUND_Y - 118, 420, 18);
    ctx.fillRect(790, GROUND_Y - 100, 14, 100);
    ctx.fillRect(1130, GROUND_Y - 100, 14, 100);
    // A pie and a roast on the table (what the turkey is escaping from).
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(880, GROUND_Y - 132, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b57a3d';
    ctx.beginPath();
    ctx.ellipse(880, GROUND_Y - 134, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Steam over the pie.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    const wob = Math.sin(time * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(880 + wob, GROUND_Y - 148);
    ctx.quadraticCurveTo(872 + wob, GROUND_Y - 168, 880 + wob, GROUND_Y - 184);
    ctx.stroke();
  }
}
