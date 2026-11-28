// GOBBLE RUN — particles: feathers, stars, leaves and dust.
// Little bursts that make hits, pickups and close calls feel physical.

export class Particles {
  constructor() {
    this.list = [];
  }

  reset() { this.list = []; }

  burst(x, y, kind, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 220;
      this.list.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        life: 0.5 + Math.random() * 0.5,
        max: 1,
        size: 4 + Math.random() * 7,
        kind,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 10,
      });
    }
  }

  feathers(x, y, n = 14) { this.burst(x, y, 'feather', n); }
  stars(x, y, n = 10) { this.burst(x, y, 'star', n); }
  leaves(x, y, n = 8) { this.burst(x, y, 'leaf', n); }
  dust(x, y, n = 5) { this.burst(x, y, 'dust', n); }

  // Ambient leaves drifting past while running (called sparsely by main).
  drift(x, y) {
    this.list.push({
      x, y,
      vx: -60 - Math.random() * 60,
      vy: 20 + Math.random() * 40,
      life: 2.5, max: 2.5,
      size: 5 + Math.random() * 5,
      kind: 'leaf',
      rot: Math.random() * 6.28,
      vr: (Math.random() - 0.5) * 3,
    });
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt; // gentle gravity (feathers flutter: low)
      if (p.kind === 'feather') p.vy = Math.min(p.vy, 90);
      p.vx *= (1 - dt * 1.2);
      p.rot += p.vr * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = a;
      if (p.kind === 'feather') {
        ctx.fillStyle = '#e8dcc0';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.5, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath();
        ctx.ellipse(0, -p.size * 0.4, p.size * 0.2, p.size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
          const ang2 = ang + Math.PI / 5;
          ctx.lineTo(Math.cos(ang) * p.size, Math.sin(ang) * p.size);
          ctx.lineTo(Math.cos(ang2) * p.size * 0.45, Math.sin(ang2) * p.size * 0.45);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'leaf') {
        ctx.fillStyle = ['#e8641b', '#d9a441', '#c0392b'][Math.floor(p.rot * 10) % 3] || '#e8641b';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#cbb98f';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}
