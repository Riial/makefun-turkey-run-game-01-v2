// GOBBLE RUN — the game loop, state machine and wiring.
// Title -> playing -> paused / caught / escaped, plus the ?shot= modes the
// screenshots use. This file owns the rules; the other files own the pieces.

import {
  VIEW_W, VIEW_H, GROUND_Y, TOTAL_DISTANCE, STAGE_LENGTH,
  TURKEY, FARMER, SCORE, DIFFICULTY, LIVES, HARD_MODE,
} from './config.js';
import { makeRng } from './rng.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer, FARMER_MODE } from './farmer.js';
import { World } from './world.js';
import { Scenery, stageAt } from './stages.js';
import { Particles } from './particles.js';
import { Hud } from './hud.js';
import { Screens } from './screens.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

class Game {
  constructor() {
    this.sound = new SoundBank();
    this.input = new Input(canvas);
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(makeRng(1));
    this.scenery = new Scenery(makeRng(7));
    this.particles = new Particles();
    this.hud = new Hud();
    this.screens = new Screens();
    this.renderer = new Renderer();
    this.state = 'title';
    this.buttons = [];
    this.time = 0;
    this.distPx = 0;
    this.distanceM = 0;
    this.score = 0;
    this.lives = LIVES;
    this.combo = 0;
    this.comboMult = 1;
    this.comboTimer = 0;
    this.rushTimer = 0;
    this.eye = 0;
    this.spotted = false;
    this.spottedTimer = 0; // SPOTTED is a burst, not a permanent state
    this.slowmo = 0;
    this.hideSpot = null;
    this.stage = stageAt(0);
    this.stageShown = '';
    this.hardMode = false;
    this.hardUnlocked = false;
    this.isNewBest = false;
    this.best = 0;
    this.frozen = false; // shot modes: render once, don't advance
    this.rng = makeRng(1);
    this.leafTimer = 0;
    try {
      this.best = Number(localStorage.getItem('gobble-run-best') || 0) || 0;
      this.hardUnlocked = localStorage.getItem('gobble-run-hard') === '1';
    } catch (e) { /* storage unavailable: best stays 0 */ }

    this.input.onTap = (x, y) => this.onTap(x, y);
    window.__game = this; // test handle (headless playtests read state here)
  }

  saveBest() {
    this.isNewBest = this.score > this.best;
    if (this.isNewBest) this.best = Math.floor(this.score);
    try {
      localStorage.setItem('gobble-run-best', String(this.best));
      if (this.hardUnlocked) localStorage.setItem('gobble-run-hard', '1');
    } catch (e) { /* ignore */ }
  }

  startRun() {
    this.turkey.reset();
    this.farmer.reset();
    this.world.reset();
    this.world.rng = makeRng((Math.random() * 1e9) | 0);
    this.particles.reset();
    this.state = 'playing';
    this.time = 0;
    this.distPx = 0;
    this.distanceM = 0;
    this.score = 0;
    this.lives = LIVES;
    this.combo = 0;
    this.comboMult = 1;
    this.comboTimer = 0;
    this.rushTimer = 0;
    this.eye = 0;
    this.spotted = false;
    this.spottedTimer = 0;
    this.slowmo = 0;
    this.hideSpot = null;
    this.stage = stageAt(0);
    this.stageShown = 'FARMYARD';
    this.isNewBest = false;
    this.farmer.x = this.turkey.x - FARMER.startGap - (this.hardMode ? HARD_MODE.gapPenalty : 0);
    this.hud.showStage('FARMYARD — RUN!');
    this.sound.ensure();
  }

  toTitle() {
    this.state = 'title';
  }

  onTap(x, y) {
    // Buttons on the current screen first.
    for (const b of this.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        this.pressButton(b.id);
        return;
      }
    }
    // HUD buttons while playing.
    if (this.state === 'playing') {
      if (x >= VIEW_W - 92 && x <= VIEW_W - 52 && y >= 16 && y <= 56) {
        this.sound.setMuted(!this.sound.muted);
        return;
      }
      if (x >= VIEW_W - 44 && x <= VIEW_W - 4 && y >= 16 && y <= 56) {
        this.state = 'paused';
        return;
      }
      // A tap anywhere else is a jump.
      this.turkey.tryJump(this.sound);
    }
  }

  pressButton(id) {
    this.sound.click();
    if (id === 'start' || id === 'restart') this.startRun();
    else if (id === 'resume') this.state = 'playing';
    else if (id === 'mute') this.sound.setMuted(!this.sound.muted);
    else if (id === 'hard') {
      if (this.hardUnlocked) this.hardMode = !this.hardMode;
    }
  }

  // ---- the frame ----
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const dt0 = Math.min(0.033, (now - (this.lastNow || now)) / 1000 || 0.016);
    this.lastNow = now;
    if (this.frozen) {
      this.renderer.draw(ctx, this, 0);
      this.input.consume();
      return;
    }
    const dt = this.slowmo > 0 ? dt0 * 0.35 : dt0;
    if (this.slowmo > 0) this.slowmo -= dt0;
    this.time += dt;

    // Global keys.
    if (this.input.mute) this.sound.setMuted(!this.sound.muted);
    if (this.input.restart && this.state !== 'title') this.startRun();

    if (this.state === 'title') {
      if (this.input.confirm) this.startRun();
      if (this.input.hit('KeyH') && this.hardUnlocked) this.hardMode = !this.hardMode;
      this.updateTitleScene(dt);
    } else if (this.state === 'playing') {
      this.updatePlaying(dt);
      if (this.input.pause) this.state = 'paused';
    } else if (this.state === 'paused') {
      if (this.input.pause || this.input.confirm) this.state = 'playing';
    } else if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.confirm) this.startRun();
      this.particles.update(dt);
    }

    this.hud.update(dt0);
    this.renderer.draw(ctx, this, dt0);
    this.input.consume();
  }

  updateTitleScene(dt) {
    // A gentle idle scene behind the title: the turkey runs in place.
    this.distPx += 60 * dt;
    this.turkey.runCycle += dt * 10;
    this.turkey.panic = 0.25 + Math.sin(this.time * 1.2) * 0.2;
    this.farmer.x = 70; // fully in frame at the left, mid-chase
    this.farmer.walkCycle += dt * 8;
    this.leafTimer -= dt;
    if (this.leafTimer <= 0) {
      this.leafTimer = 0.7;
      this.particles.drift(VIEW_W + 20, 120 + Math.random() * 300);
    }
    this.particles.update(dt);
  }

  updatePlaying(dt) {
    const t = this.turkey;

    // ---- speed & distance ----
    let speed = TURKEY.runSpeed + Math.min(DIFFICULTY.maxExtraSpeed, this.distanceM * DIFFICULTY.speedPerMetre);
    if (this.hardMode) speed += HARD_MODE.speedBonus;
    if (t.dashing) speed += TURKEY.dashBoost;
    if (t.hidden) speed = 0; // crouched behind cover: the world waits
    const scroll = speed * dt;
    this.distPx += scroll;
    this.distanceM += scroll / 10;

    // ---- score trickles in with distance ----
    const mult = this.comboMult * (this.rushTimer > 0 ? SCORE.rushMultiplier : 1) * (this.hardMode ? HARD_MODE.scoreBonus : 1);
    this.score += SCORE.perMetre * (scroll / 10) * mult;
    if (this.rushTimer > 0) this.rushTimer -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.combo = 0; this.comboMult = 1; }
    }

    // ---- stage changes ----
    const st = stageAt(this.distanceM);
    if (st.id !== this.stage.id) {
      this.stage = st;
      this.hud.showStage(st.name + ' — IT GETS HARDER!');
      this.hud.showBanner(st.name, '#ffd76a', 1.4);
      this.sound.powerup();
    }

    // ---- input: jump / slide / dash / hide ----
    if (this.input.jump) t.tryJump(this.sound);
    if (this.input.slide) t.trySlide(this.sound);
    if (this.input.dash) t.tryDash(this.sound);
    if (this.input.hide) this.toggleHide();

    // Hiding only works while holding down near a spot; stepping out ends it.
    if (t.hidden) {
      if (this.input.jump || this.input.dash) {
        t.hidden = false;
        this.hideSpot = null;
        if (this.input.dash) t.tryDash(this.sound);
      }
    }

    t.update(dt, speed);
    t.panic = Math.max(0, Math.min(1, 1 - (t.x - this.farmer.x) / 420));

    // ---- spawning & world ----
    this.world.spawn(this.distanceM, this.stage, this.hardMode);
    this.world.update(dt, t.hidden ? 0 : scroll);

    // ---- the farmer ----
    const gap = t.x - this.farmer.x;
    const fSpeed = this.farmer.update(dt, gap, t.hidden, this.hideSpot ? this.hideSpot.x : null, speed);
    // He sprints only while he can see the turkey: hiding breaks the sprint
    // and he drops to a searching walk instead.
    const farmerAdvance = (this.spotted && !t.hidden) ? FARMER.sprintSpeed : fSpeed;
    this.farmer.x += (farmerAdvance - (t.hidden ? 0 : speed)) * dt;
    // He never falls off the left edge entirely.
    this.farmer.x = Math.max(-60, this.farmer.x);

    // ---- the eye meter (line of sight) ----
    if (t.hidden) {
      this.eye = Math.max(0, this.eye - dt * 0.5);
      if (this.eye < 0.6 && this.spotted) {
        this.spotted = false;
        this.farmer.angry = 1;
      }
    } else {
      const closeness = Math.max(0, 1 - gap / 420);
      this.eye = Math.min(1, this.eye + dt * (0.10 + closeness * 0.30));
      if (this.eye >= 1 && !this.spotted) {
        this.spotted = true;
        this.spottedTimer = 1.6; // a sprint burst, then he is winded
        this.hud.showBanner('SPOTTED!', '#ff4d4d', 1.2);
        this.renderer.addFlash(0.22, '214, 40, 40');
        this.sound.spotted();
        this.farmer.bubble = '!';
        this.farmer.bubbleTimer = 1.2;
      }
    }
    // The sprint burst ends on its own: he is winded, the eye drops, and
    // the player gets a breather before the pressure builds again.
    if (this.spotted) {
      this.spottedTimer -= dt;
      if (this.spottedTimer <= 0) {
        this.spotted = false;
        this.eye = 0.45;
        this.farmer.angry = 1;
      }
    }

    // ---- found you! ----
    // Hiding is not forever: when the farmer corners the turkey's hide spot
    // and his hand reaches the turkey, he drags it out. The turkey gets a
    // brief moment of invincibility to dash away.
    if (t.hidden && this.farmer.mode === FARMER_MODE.CORNER &&
        Math.abs(this.farmer.grabX - t.x) < 70) {
      t.hidden = false;
      this.hideSpot = null;
      t.invincible = 0.8;
      this.eye = 1;
      this.spotted = true;
      this.spottedTimer = 1.6;
      this.hud.showBanner('FOUND YOU!', '#ff4d4d', 1.1);
      this.renderer.addFlash(0.22, '214, 40, 40');
      this.sound.spotted();
      this.farmer.bubble = '!';
      this.farmer.bubbleTimer = 1.2;
    }

    // ---- collisions ----
    const box = t.box();
    const airborne = !t.onGround;
    const sliding = t.sliding;
    if (!t.hidden && t.invincible <= 0) {
      const hit = this.world.hazardHit(box, airborne, sliding);
      if (hit) {
        hit.hit = true;
        this.onHit(hit);
      } else {
        const close = this.world.hazardCloseCall(box, airborne, sliding);
        if (close) {
          this.score += SCORE.closeCall * mult;
          this.slowmo = 0.32;
          this.hud.showBanner('CLOSE!', '#7ec8ff', 0.7);
          this.particles.stars(t.x + 40, t.y - 60, 8);
          this.sound.closeCall();
        }
      }
    }
    // Corn.
    const corn = this.world.takeCorn(box);
    if (corn > 0) {
      this.combo += corn;
      this.comboTimer = 4;
      this.comboMult = Math.min(SCORE.comboMax, 1 + this.combo * SCORE.comboStep);
      this.score += corn * SCORE.corn * mult;
      this.particles.stars(t.x, t.y - 70, 4);
      this.sound.corn();
    }
    // Power-ups.
    const power = this.world.takePower(box);
    if (power) this.applyPower(power);

    // ---- caught? ----
    // The feather shield blocks one grab too: it shatters, the farmer is
    // shoved back, and the turkey gets a moment to run.
    if (!t.hidden && t.invincible <= 0 && t.x - this.farmer.x <= FARMER.catchGap) {
      if (t.shield) {
        t.shield = false;
        t.invincible = 1.5;
        this.farmer.x -= 320;
        this.renderer.addFlash(0.18, '255, 215, 0');
        this.sound.shieldBreak();
        this.hud.showBanner('SHIELD BLOCKED IT!', '#ffd700', 1.0);
        this.particles.stars(t.x, t.y - 60, 12);
      } else {
        this.onCaught();
      }
    }

    // ---- escaped? ----
    if (this.distanceM >= TOTAL_DISTANCE) {
      this.onEscaped();
    }

    // Ambient leaves.
    this.leafTimer -= dt;
    if (this.leafTimer <= 0) {
      this.leafTimer = 0.9;
      this.particles.drift(VIEW_W + 20, 100 + Math.random() * 320);
    }
    this.particles.update(dt);
  }

  toggleHide() {
    const t = this.turkey;
    if (t.hidden) {
      t.hidden = false;
      this.hideSpot = null;
      return;
    }
    if (!t.onGround) return;
    const spot = this.world.hideSpotNear(t.x, TURKEY.hideRange);
    if (spot) {
      t.hidden = true;
      this.hideSpot = spot;
      spot.used = true;
      this.sound.hide();
      this.hud.showBanner('HIDDEN', '#9fd8ff', 0.8);
    }
  }

  applyPower(kind) {
    const t = this.turkey;
    if (kind === 'shield') {
      t.shield = true;
      this.hud.showBanner('FEATHER SHIELD!', '#ffd700', 1.1);
    } else if (kind === 'rush') {
      this.rushTimer = SCORE.rushSeconds;
      this.hud.showBanner('CORN RUSH x2!', '#ff9f1c', 1.1);
    } else if (kind === 'gobble') {
      this.farmer.x -= 320;
      this.eye = Math.max(0, this.eye - 0.6);
      this.spotted = false;
      this.hud.showBanner('GOBBLE! HE RAN!', '#ff5d8f', 1.1);
      this.sound.gobble();
      this.particles.feathers(this.farmer.x + 40, this.farmer.y - 90, 10);
      return;
    }
    this.sound.powerup();
    this.particles.stars(t.x, t.y - 70, 10);
  }

  onHit(hazard) {
    const t = this.turkey;
    if (t.shield) {
      t.shield = false;
      t.invincible = 1.2;
      this.farmer.x -= 60;
      this.renderer.addFlash(0.18, '255, 215, 0');
      this.sound.shieldBreak();
      this.hud.showBanner('SHIELD BLOCKED IT!', '#ffd700', 1.0);
      this.particles.stars(t.x, t.y - 60, 12);
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.comboMult = 1;
    t.invincible = 2;
    t.vy = -520; // knocked up
    t.onGround = false;
    this.farmer.x -= FARMER.catchShove * 0.4;
    this.renderer.addShake(16);
    this.renderer.addFlash(0.3, '214, 40, 40');
    this.particles.feathers(t.x, t.y - 60, 16);
    this.sound.hit();
    if (this.lives <= 0) {
      this.onCaught();
    } else {
      this.hud.showBanner('OUCH! ' + this.lives + (this.lives === 1 ? ' LIFE' : ' LIVES') + ' LEFT', '#ff6b6b', 1.0);
    }
  }

  onCaught() {
    this.state = 'caught';
    this.saveBest();
    this.sound.caught();
    this.particles.feathers(this.turkey.x, this.turkey.y - 60, 20);
  }

  onEscaped() {
    this.state = 'escaped';
    this.score += 1000; // escape bonus
    this.hardUnlocked = true;
    this.saveBest();
    this.sound.escaped();
    this.particles.stars(this.turkey.x, this.turkey.y - 80, 24);
    this.particles.leaves(this.turkey.x, this.turkey.y - 40, 12);
  }

  // ---- screenshot modes (?shot=title|farmyard|kitchen|escaped) ----
  applyShot(shot) {
    this.frozen = true;
    const seedRng = makeRng(1);
    this.world.rng = seedRng;
    if (shot === 'title') {
      this.state = 'title';
      this.best = 12450;
      this.updateTitleScene(0.016);
      // updateTitleScene puts the farmer at x=70 (fully in frame); do not
      // move him back behind the turkey.
      return;
    }
    if (shot === 'farmyard') {
      this.state = 'playing';
      this.distanceM = 320;
      this.distPx = 3200;
      this.score = 2450;
      this.lives = 3;
      this.stage = stageAt(320);
      this.turkey.dashMeter = 80;
      this.turkey.panic = 0.7;
      this.eye = 0.55;
      this.farmer.x = this.turkey.x - 130;
      this.farmer.bubble = '!';
      this.farmer.bubbleTimer = 99;
      this.world.items = [
        { t: 'hazard', type: 'fence', x: 620, passed: false, hit: false, wobble: 0 },
        { t: 'hazard', type: 'puddle', x: 860, passed: false, hit: false, wobble: 0 },
        { t: 'hide', type: 'haystack', x: 1010, used: false },
        { t: 'corn', x: 700, yOff: -40, taken: false },
        { t: 'corn', x: 746, yOff: -70, taken: false },
        { t: 'corn', x: 792, yOff: -40, taken: false },
        { t: 'power', kind: 'shield', x: 1120, bob: 0.5, taken: false },
      ];
      this.hud.showBanner('Farmer close!', '#ff6b6b', 99);
      return;
    }
    if (shot === 'kitchen') {
      this.state = 'playing';
      this.distanceM = 1350;
      this.distPx = 13500;
      this.score = 8200;
      this.lives = 2;
      this.stage = stageAt(1350);
      this.turkey.dashMeter = 55;
      this.turkey.panic = 0.55;
      this.eye = 0.7;
      this.farmer.x = this.turkey.x - 210;
      this.world.items = [
        { t: 'hazard', type: 'oven', x: 640, passed: false, hit: false, wobble: 0 },
        { t: 'hazard', type: 'pot', x: 900, passed: false, hit: false, wobble: 0 },
        { t: 'hazard', type: 'knife', x: 1080, passed: false, hit: false, wobble: 0 },
        { t: 'hide', type: 'pot', x: 760, used: false },
        { t: 'corn', x: 560, yOff: -30, taken: false },
        { t: 'corn', x: 606, yOff: -60, taken: false },
        { t: 'power', kind: 'rush', x: 1180, bob: 1.2, taken: false },
      ];
      this.hud.showBanner('KITCHEN — HOT!', '#ff9f1c', 99);
      return;
    }
    if (shot === 'escaped') {
      this.state = 'escaped';
      this.score = 18400;
      this.best = 18400;
      this.isNewBest = true;
      this.hardUnlocked = true;
      return;
    }
    // Unknown shot: just the title.
    this.state = 'title';
  }
}

const game = new Game();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  game.applyShot(shot);
  game.renderer.draw(ctx, game, 0);
  game.input.consume();
} else {
  requestAnimationFrame((t) => game.frame(t));
}
