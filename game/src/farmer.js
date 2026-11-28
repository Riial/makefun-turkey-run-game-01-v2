// GOBBLE RUN — the farmer: chase AI with three moods, and his drawing.
// He CHASES when he can see the turkey, SEARCHES (slow, looking around) when
// he loses it, and CORNERS it when he reaches its hiding spot. His face tells
// you which mood he is in: angry while chasing, puzzled while searching.

import { FARMER, GROUND_Y } from './config.js';

export const FARMER_MODE = {
  CHASE: 'chase',
  SEARCH: 'search',
  CORNER: 'corner',
};

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 0; // set by main relative to the turkey
    this.y = GROUND_Y;
    this.w = 78;
    this.h = 118;
    this.mode = FARMER_MODE.CHASE;
    this.modeTimer = 0;
    this.searchDir = 1;
    this.walkCycle = 0;
    this.angry = 0; // 0..1, face heat
    this.bubble = null; // '!' or '?'
    this.bubbleTimer = 0;
  }

  // gap = px between farmer and turkey. Returns nothing; main reads mode.
  update(dt, gap, turkeyHidden, hideSpotX, speed) {
    // Mode transitions.
    if (this.mode === FARMER_MODE.CHASE) {
      if (turkeyHidden) {
        this.mode = FARMER_MODE.SEARCH;
        this.modeTimer = 2.6;
        this.bubble = '?';
        this.bubbleTimer = 1.6;
      }
    } else if (this.mode === FARMER_MODE.SEARCH) {
      this.modeTimer -= dt;
      // He wanders toward where he last saw the turkey: the hide spot.
      if (hideSpotX !== null && Math.abs(this.x - hideSpotX) < 90) {
        this.mode = FARMER_MODE.CORNER;
        this.modeTimer = 0.9;
        this.bubble = '!';
        this.bubbleTimer = 0.9;
      } else if (this.modeTimer <= 0) {
        // Gave up searching: back to the chase, annoyed.
        this.mode = FARMER_MODE.CHASE;
        this.angry = 1;
      }
    } else if (this.mode === FARMER_MODE.CORNER) {
      this.modeTimer -= dt;
      if (this.modeTimer <= 0) {
        // Lunge done: if the turkey is still there he grabs it (main checks
        // the catch), otherwise he is winded and drops back to a search.
        this.mode = FARMER_MODE.SEARCH;
        this.modeTimer = 1.4;
      }
    }

    // Movement per mode (main adds the world scroll; the farmer moves in
    // world space, so his screen speed is his speed minus scroll).
    let v = 0;
    if (this.mode === FARMER_MODE.CHASE) v = FARMER.baseSpeed;
    else if (this.mode === FARMER_MODE.SEARCH) v = FARMER.searchSpeed;
    else v = FARMER.cornerSpeed;
    this.walkCycle += dt * (v / 26);

    if (this.bubbleTimer > 0) this.bubbleTimer -= dt;
    else this.bubble = null;
    if (this.angry > 0) this.angry = Math.max(0, this.angry - dt * 0.4);

    return v;
  }

  // The farmer's reach: he grabs the turkey when his hand gets this close.
  get grabX() { return this.x + 44; }

  draw(ctx, spotted) {
    const x = this.x;
    const feetY = this.y;
    const step = Math.sin(this.walkCycle) * 10;
    const searching = this.mode === FARMER_MODE.SEARCH;
    const cornering = this.mode === FARMER_MODE.CORNER;

    ctx.save();
    ctx.translate(x, feetY);

    // ---- shadow ----
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // ---- legs: dark trousers, scissoring walk ----
    ctx.strokeStyle = '#2b3a55';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -52);
    ctx.lineTo(-10 + step, 0);
    ctx.moveTo(10, -52);
    ctx.lineTo(10 - step, 0);
    ctx.stroke();
    // Boots.
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-18 + step, -8, 18, 8);
    ctx.fillRect(2 - step, -8, 18, 8);

    // ---- overalls: blue bib over a red shirt ----
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.roundRect(-26, -104, 52, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#2e5fa3';
    ctx.beginPath();
    ctx.roundRect(-24, -84, 48, 36, 6);
    ctx.fill();
    // Straps.
    ctx.fillStyle = '#2e5fa3';
    ctx.fillRect(-20, -108, 8, 26);
    ctx.fillRect(12, -108, 8, 26);
    // Buttons.
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(-16, -82, 3, 0, Math.PI * 2);
    ctx.arc(16, -82, 3, 0, Math.PI * 2);
    ctx.fill();

    // ---- arms: one holds the knife/pitchfork, one pumps while running ----
    const pump = Math.sin(this.walkCycle) * 12;
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 9;
    // Back arm (pumping).
    ctx.beginPath();
    ctx.moveTo(-24, -96);
    ctx.lineTo(-38, -70 + pump);
    ctx.stroke();
    // Front arm reaching forward with the blade.
    ctx.beginPath();
    ctx.moveTo(24, -96);
    ctx.lineTo(46, -78);
    ctx.stroke();

    // ---- carving knife in the front hand ----
    ctx.save();
    ctx.translate(48, -80);
    ctx.rotate(cornering ? -0.9 : -0.5);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-2, 0, 7, 22); // handle
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(9, -30);
    ctx.lineTo(5, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- head: skin, moustache, angry brows ----
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(0, -124, 20, 0, Math.PI * 2);
    ctx.fill();
    // Nose.
    ctx.fillStyle = '#e8b184';
    ctx.beginPath();
    ctx.arc(12, -122, 5, 0, Math.PI * 2);
    ctx.fill();
    // Moustache.
    ctx.fillStyle = '#4a2c14';
    ctx.beginPath();
    ctx.ellipse(6, -114, 12, 4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Brows: angled down when angry, raised and round when searching.
    ctx.strokeStyle = '#4a2c14';
    ctx.lineWidth = 3;
    if (searching) {
      ctx.beginPath();
      ctx.arc(-7, -134, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(9, -134, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-13, -136);
      ctx.lineTo(-2, -131);
      ctx.moveTo(13, -136);
      ctx.lineTo(2, -131);
      ctx.stroke();
    }
    // Eyes.
    ctx.fillStyle = '#1d1d1d';
    if (searching) {
      // Darting eyes: pupils shift side to side.
      const look = Math.sin(this.walkCycle * 0.7) * 2.5;
      ctx.beginPath();
      ctx.arc(-7 + look, -129, 2.6, 0, Math.PI * 2);
      ctx.arc(9 + look, -129, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-7, -129, 2.8, 0, Math.PI * 2);
      ctx.arc(9, -129, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mouth: open shout while chasing, flat line while searching.
    ctx.fillStyle = '#7a1f1f';
    if (searching) {
      ctx.fillRect(-6, -110, 12, 2);
    } else {
      ctx.beginPath();
      ctx.ellipse(6, -109, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- straw hat ----
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(0, -140, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -146, 17, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#b5893c';
    ctx.fillRect(-17, -146, 34, 4);

    // ---- mood bubble: "!" when he spots or corners, "?" while searching ----
    if (this.bubble) {
      const bob = Math.sin(this.walkCycle * 2) * 3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(34, -168 + bob, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(24, -156 + bob);
      ctx.lineTo(18, -144);
      ctx.lineTo(32, -154 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = this.bubble === '!' ? '#d62828' : '#2e5fa3';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.bubble, 34, -167 + bob);
    }

    // ---- red glow when the eye meter is full (SPOTTED) ----
    if (spotted) {
      ctx.strokeStyle = 'rgba(214, 40, 40, 0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -96, 74, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
