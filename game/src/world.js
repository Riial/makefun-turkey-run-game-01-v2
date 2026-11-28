// GOBBLE RUN — the world: obstacles, pickups, power-ups and hide spots.
// Everything the turkey runs into, jumps over, slides under or hides behind
// lives here: spawning by stage, movement, drawing and collision.

// What clears each hazard: 'jump' (be airborne), 'slide' (be sliding), or
// 'either' (airborne or sliding both work).
export const HAZARDS = {
  fence:      { kind: 'jump',  w: 34, h: 74,  label: 'Fence' },
  puddle:     { kind: 'either', w: 96, h: 22, label: 'Puddle' },
  haybale:    { kind: 'jump',  w: 84, h: 62,  label: 'Hay bale' },
  crate:      { kind: 'jump',  w: 76, h: 66,  label: 'Crate' },
  lantern:    { kind: 'slide', w: 46, h: 96,  label: 'Lantern' },
  oven:       { kind: 'jump',  w: 92, h: 88,  label: 'Oven' },
  pot:        { kind: 'slide', w: 70, h: 78,  label: 'Pot' },
  knife:      { kind: 'slide', w: 60, h: 110, label: 'Knife' },
  fallingpot: { kind: 'either', w: 64, h: 60, label: 'Falling pot' },
};

export const POWERUPS = {
  shield: { label: 'FEATHER SHIELD', color: '#ffd700' },
  rush:   { label: 'CORN RUSH', color: '#ff9f1c' },
  gobble: { label: 'GOBBLE!', color: '#ff5d8f' },
};

export class World {
  constructor(rng) {
    this.rng = rng;
    this.items = []; // obstacles, pickups, power-ups, hide spots
    this.nextSpawnAt = 45; // distance (m) of the next spawn: hazards from the start
    this.nextPowerAt = 260; // first power-up distance
    this.nextCornAt = 60;
  }

  reset() {
    this.items = [];
    this.nextSpawnAt = 45;
    this.nextPowerAt = 260;
    this.nextCornAt = 60;
  }

  // distanceM: metres run so far. stage: current stage def. hard: hard mode.
  spawn(distanceM, stage, hard) {
    const gapMul = hard ? 0.82 : 1;
    while (distanceM * 10 + 1280 > this.nextSpawnAt * 10) {
      // The item's own distance, captured before advancing: its screen x
      // comes from how far ahead of the turkey it is (300 = the turkey's
      // base screen x, 10 px = 1 m), so items land spread out along the
      // course instead of bunching at the right edge. Never spawn closer
      // than 400 px ahead of the turkey.
      const itemDist = this.nextSpawnAt;
      const x = Math.max(700, 300 + (itemDist - distanceM) * 10);
      const roll = this.rng();
      if (roll < 0.62) {
        const type = stage.hazards[Math.floor(this.rng() * stage.hazards.length)];
        this.items.push({ t: 'hazard', type, x, passed: false, hit: false, wobble: this.rng() * 6.28 });
      } else if (roll < 0.78) {
        // A hide spot for the stage (haystack / crate / pot).
        const type = stage.hides[0];
        this.items.push({ t: 'hide', type, x, used: false });
      } else {
        // A little arc of corn.
        const n = 3 + Math.floor(this.rng() * 3);
        for (let i = 0; i < n; i++) {
          this.items.push({ t: 'corn', x: x + i * 46, yOff: -Math.sin((i / (n - 1)) * Math.PI) * 70, taken: false });
        }
      }
      const [lo, hi] = stage.spawnGap;
      // Advance from THIS item's distance, not from the current distance:
      // advancing from distanceM would never move past the window and the
      // loop would spin forever.
      this.nextSpawnAt = itemDist + (lo + this.rng() * (hi - lo)) / 10 * gapMul;
      // Safety: never let two spawns land on the same metre.
      if (this.nextSpawnAt <= itemDist + 0.5) this.nextSpawnAt = itemDist + 0.5;
    }
    // Power-ups on their own schedule, rarer and regular.
    if (distanceM >= this.nextPowerAt) {
      const kinds = ['shield', 'rush', 'gobble'];
      const kind = kinds[Math.floor(this.rng() * kinds.length)];
      this.items.push({ t: 'power', kind, x: 1280 + 80, bob: 0, taken: false });
      this.nextPowerAt = distanceM + 300 + this.rng() * 160;
    }
  }

  update(dt, scrollPx) {
    for (const it of this.items) {
      it.x -= scrollPx;
      if (it.t === 'power') it.bob += dt * 3;
      if (it.t === 'hazard' && it.type === 'fallingpot') it.wobble += dt * 2;
    }
    // Drop anything far behind.
    this.items = this.items.filter((it) => it.x > -220);
  }

  // The nearest hide spot the turkey could duck behind right now.
  hideSpotNear(turkeyX, range) {
    let best = null;
    let bestD = Infinity;
    for (const it of this.items) {
      if (it.t !== 'hide' || it.used) continue;
      const d = Math.abs(it.x - turkeyX);
      if (d < range && d < bestD) { best = it; bestD = d; }
    }
    return best;
  }

  // ---- collision helpers ----
  // Returns the hazard the turkey overlaps (or null).
  hazardHit(box, airborne, sliding) {
    for (const it of this.items) {
      if (it.t !== 'hazard' || it.hit || it.passed) continue;
      const def = HAZARDS[it.type];
      const hx = it.x - def.w / 2;
      const hy = this.hazardTop(it, def);
      const overlap = box.x < hx + def.w && box.x + box.w > hx &&
                      box.y < hy + def.h && box.y + box.h > hy;
      if (!overlap) continue;
      const cleared = def.kind === 'jump' ? airborne : def.kind === 'slide' ? sliding : (airborne || sliding);
      if (!cleared) return it;
    }
    return null;
  }

  // A hazard the turkey just cleared closely (for the close-call bonus).
  hazardCloseCall(box, airborne, sliding) {
    for (const it of this.items) {
      if (it.t !== 'hazard' || it.passed || it.hit) continue;
      const def = HAZARDS[it.type];
      const hx = it.x - def.w / 2;
      const hy = this.hazardTop(it, def);
      // Just passed the right edge, within a small window, and cleared it.
      const cleared = def.kind === 'jump' ? airborne : def.kind === 'slide' ? sliding : (airborne || sliding);
      const justPassed = hx + def.w < box.x && hx + def.w > box.x - 26;
      const nearMiss = Math.abs((box.y + box.h) - hy) < 46 || Math.abs(box.y - (hy + def.h)) < 46;
      if (justPassed && cleared && nearMiss) {
        it.passed = true;
        return it;
      }
      if (hx + def.w < box.x - 26) it.passed = true;
    }
    return null;
  }

  hazardTop(it, def) {
    // Falling pots bob up and down; lanterns hang from above; the rest sit on the ground.
    if (it.type === 'lantern') return 612 - 190; // hangs: top is high, bottom near the ground
    if (it.type === 'knife') return 612 - 190;
    if (it.type === 'fallingpot') return 612 - def.h - Math.abs(Math.sin(it.wobble)) * 60;
    return 612 - def.h;
  }

  takeCorn(box) {
    let got = 0;
    for (const it of this.items) {
      if (it.t !== 'corn' || it.taken) continue;
      const cx = it.x;
      const cy = 612 - 46 + (it.yOff || 0);
      if (Math.abs(cx - (box.x + box.w / 2)) < 52 && Math.abs(cy - (box.y + box.h / 2)) < 60) {
        it.taken = true;
        got++;
      }
    }
    return got;
  }

  takePower(box) {
    for (const it of this.items) {
      if (it.t !== 'power' || it.taken) continue;
      const cx = it.x;
      const cy = 612 - 90 + Math.sin(it.bob) * 10;
      if (Math.abs(cx - (box.x + box.w / 2)) < 60 && Math.abs(cy - (box.y + box.h / 2)) < 70) {
        it.taken = true;
        return it.kind;
      }
    }
    return null;
  }

  // ---- drawing ----
  draw(ctx, stage) {
    for (const it of this.items) {
      if (it.t === 'hazard') this.drawHazard(ctx, it, stage);
      else if (it.t === 'corn') this.drawCorn(ctx, it);
      else if (it.t === 'power') this.drawPower(ctx, it);
      else if (it.t === 'hide') this.drawHide(ctx, it, stage);
    }
  }

  drawHazard(ctx, it, stage) {
    const def = HAZARDS[it.type];
    const x = it.x;
    const top = this.hazardTop(it, def);
    ctx.save();
    ctx.translate(x, top);
    if (it.type === 'fence') {
      ctx.fillStyle = '#7a4e24';
      ctx.fillRect(-17, 0, 8, 74);
      ctx.fillRect(9, 0, 8, 74);
      ctx.fillStyle = '#96652e';
      ctx.fillRect(-22, 12, 44, 9);
      ctx.fillRect(-22, 38, 44, 9);
      ctx.fillStyle = '#b57a3d';
      ctx.beginPath();
      ctx.moveTo(-17, 0); ctx.lineTo(-13, -8); ctx.lineTo(-9, 0);
      ctx.moveTo(9, 0); ctx.lineTo(13, -8); ctx.lineTo(17, 0);
      ctx.fill();
    } else if (it.type === 'puddle') {
      ctx.fillStyle = stage.dark ? '#3a5a8a' : '#5a9bd4';
      ctx.beginPath();
      ctx.ellipse(0, 11, 48, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(-12, 8, 18, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (it.type === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(0, 31, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b57a3d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 31, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 31, 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (it.type === 'crate') {
      ctx.fillStyle = '#a9713d';
      ctx.fillRect(-38, 0, 76, 66);
      ctx.strokeStyle = '#7a4e24';
      ctx.lineWidth = 4;
      ctx.strokeRect(-38, 0, 76, 66);
      ctx.beginPath();
      ctx.moveTo(-38, 0); ctx.lineTo(38, 66);
      ctx.moveTo(38, 0); ctx.lineTo(-38, 66);
      ctx.stroke();
    } else if (it.type === 'lantern') {
      // Hanging lantern: chain from above, glowing lamp near the ground.
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -190);
      ctx.lineTo(0, -96);
      ctx.stroke();
      ctx.fillStyle = '#2b2b2b';
      ctx.beginPath();
      ctx.moveTo(-16, -96); ctx.lineTo(16, -96); ctx.lineTo(12, -64); ctx.lineTo(-12, -64);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = stage.dark ? '#ffd76a' : '#ffb347';
      ctx.beginPath();
      ctx.arc(0, -80, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
      ctx.beginPath();
      ctx.arc(0, -80, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (it.type === 'oven') {
      // A hot oven with a glowing door and steam.
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(-46, 0, 92, 88);
      ctx.fillStyle = '#3e2723';
      ctx.fillRect(-46, 0, 92, 14);
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.roundRect(-34, 22, 68, 48, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.arc(0, 46, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, -6); ctx.quadraticCurveTo(-28, -22, -18, -34);
      ctx.moveTo(8, -6); ctx.quadraticCurveTo(16, -24, 6, -36);
      ctx.stroke();
      ctx.fillStyle = '#ff8c42';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', 0, -44);
    } else if (it.type === 'pot') {
      // A big pot hanging low: slide under it.
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, -190); ctx.lineTo(-20, -78);
      ctx.moveTo(20, -190); ctx.lineTo(20, -78);
      ctx.stroke();
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.ellipse(0, -52, 35, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#546e7a';
      ctx.beginPath();
      ctx.ellipse(0, -72, 35, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-8, -74, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (it.type === 'knife') {
      // A carving knife hanging from a hook above, blade pointing down:
      // slide under it, or it catches a standing turkey.
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -190);
      ctx.lineTo(0, -152);
      ctx.stroke();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-7, -152, 14, 30); // handle
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath();
      ctx.moveTo(-9, -122);
      ctx.lineTo(9, -122);
      ctx.lineTo(5, 96);
      ctx.lineTo(0, 110);
      ctx.lineTo(-5, 96);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.moveTo(-5, -118);
      ctx.lineTo(5, -118);
      ctx.lineTo(3, 60);
      ctx.lineTo(-3, 60);
      ctx.closePath();
      ctx.fill();
    } else if (it.type === 'fallingpot') {
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.ellipse(0, 30, 32, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#546e7a';
      ctx.beginPath();
      ctx.ellipse(0, 8, 32, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5d5d';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -14);
    }
    ctx.restore();
  }

  drawCorn(ctx, it) {
    if (it.taken) return;
    const x = it.x;
    const y = 612 - 46 + (it.yOff || 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.5);
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -12); ctx.lineTo(-5, 12);
    ctx.moveTo(0, -14); ctx.lineTo(0, 14);
    ctx.moveTo(5, -12); ctx.lineTo(5, 12);
    ctx.stroke();
    ctx.fillStyle = '#7fae4c';
    ctx.beginPath();
    ctx.ellipse(0, 18, 7, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPower(ctx, it) {
    if (it.taken) return;
    const x = it.x;
    const y = 612 - 90 + Math.sin(it.bob) * 10;
    const def = POWERUPS[it.kind];
    ctx.save();
    ctx.translate(x, y);
    // Glow ring.
    ctx.strokeStyle = def.color;
    ctx.globalAlpha = 0.5 + Math.sin(it.bob * 2) * 0.2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    if (it.kind === 'shield') {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 16, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.ellipse(-2, -8, 3, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (it.kind === 'rush') {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -12); ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.fillStyle = '#7fae4c';
      ctx.beginPath();
      ctx.ellipse(0, 16, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Gobble horn.
      ctx.fillStyle = '#ff5d8f';
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(14, -16);
      ctx.lineTo(14, 16);
      ctx.lineTo(-14, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(14, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawHide(ctx, it, stage) {
    const x = it.x;
    ctx.save();
    ctx.translate(x, 612);
    if (it.type === 'haystack') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(-52, 0);
      ctx.quadraticCurveTo(-40, -84, 0, -88);
      ctx.quadraticCurveTo(40, -84, 52, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b57a3d';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 16, -14);
        ctx.quadraticCurveTo(i * 16 + 6, -50, i * 16, -76);
        ctx.stroke();
      }
    } else if (it.type === 'crate') {
      ctx.fillStyle = '#a9713d';
      ctx.fillRect(-44, -72, 88, 72);
      ctx.strokeStyle = '#7a4e24';
      ctx.lineWidth = 4;
      ctx.strokeRect(-44, -72, 88, 72);
      ctx.beginPath();
      ctx.moveTo(-44, -72); ctx.lineTo(44, 0);
      ctx.moveTo(44, -72); ctx.lineTo(-44, 0);
      ctx.stroke();
    } else {
      // A stack of pots to crouch behind.
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.ellipse(0, -22, 42, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-14, -58, 30, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(16, -56, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#546e7a';
      ctx.beginPath();
      ctx.ellipse(-14, -74, 30, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
