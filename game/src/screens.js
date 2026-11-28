// GOBBLE RUN — title, pause and end screens.
// Each screen draws itself and reports its buttons (rect + id) so main can
// route clicks. All art is canvas-drawn; no images.

import { VIEW_W, VIEW_H } from './config.js';

function panel(ctx, x, y, w, h, fill = 'rgba(20, 12, 6, 0.82)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bigButton(ctx, x, y, w, h, label, sub) {
  ctx.fillStyle = '#fb8500';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#3a1c00';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 - (sub ? 8 : 0));
  if (sub) {
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(sub, x + w / 2, y + h - 20);
  }
  ctx.textBaseline = 'alphabetic';
  return { x, y, w, h };
}

function smallButton(ctx, x, y, w, h, label) {
  ctx.fillStyle = 'rgba(255, 240, 200, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return { x, y, w, h };
}

export class Screens {
  title(ctx, best, hardUnlocked, hardMode) {
    const buttons = [];
    ctx.save();
    ctx.textAlign = 'center';

    // Title.
    ctx.font = 'bold 104px sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#4a2c14';
    ctx.strokeText('GOBBLE RUN', VIEW_W / 2, 148);
    ctx.fillStyle = '#ffd60a';
    ctx.fillText('GOBBLE RUN', VIEW_W / 2, 148);
    ctx.font = 'bold 26px sans-serif';
    // Dark outline so the tagline stays readable over white clouds.
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#4a2c14';
    ctx.strokeText('A turkey escape game — run 2,400 m or become dinner.', VIEW_W / 2, 196);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('A turkey escape game — run 2,400 m or become dinner.', VIEW_W / 2, 196);

    // Controls card.
    panel(ctx, VIEW_W / 2 - 330, 232, 660, 196);
    ctx.textAlign = 'left';
    ctx.font = 'bold 19px sans-serif';
    const rows = [
      ['JUMP', 'Space / Up / W / click — twice for a double jump'],
      ['SLIDE', 'Down / S — duck under lanterns, pots & knives'],
      ['DASH', 'Shift — a burst of speed (costs dash meter)'],
      ['HIDE', 'H — duck behind a haystack, crate or pots'],
      ['PAUSE', 'P / Esc — M mute, R restart'],
    ];
    rows.forEach(([k, v], i) => {
      const y = 266 + i * 34;
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(k, VIEW_W / 2 - 306, y);
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(v, VIEW_W / 2 - 196, y);
    });

    // Best score.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('BEST SCORE  ' + best.toLocaleString('en-US'), VIEW_W / 2, 468);

    // Start button.
    buttons.push({ ...bigButton(ctx, VIEW_W / 2 - 150, 492, 300, 74, 'START', 'or press Space'), id: 'start' });

    // Hard mode toggle (locked until the first escape).
    const hy = 590;
    if (hardUnlocked) {
      buttons.push({
        ...smallButton(ctx, VIEW_W / 2 - 190, hy, 380, 46,
          hardMode ? 'THANKSGIVING EVE: ON  (click to turn off)' : 'THANKSGIVING EVE: OFF  (harder run)'),
        id: 'hard',
      });
    } else {
      ctx.fillStyle = 'rgba(255, 243, 214, 0.65)';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Escape once to unlock THANKSGIVING EVE (hard mode)', VIEW_W / 2, hy + 28);
    }

    // Power-up legend.
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Golden feather = shield  •  Glowing corn = 2x score  •  Pink horn = scare the farmer', VIEW_W / 2, 664);
    ctx.restore();
    return buttons;
  }

  pause(ctx) {
    const buttons = [];
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 2, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, VIEW_W / 2 - 260, 200, 520, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, 262);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('The farmer waits for no turkey.', VIEW_W / 2, 300);
    buttons.push({ ...bigButton(ctx, VIEW_W / 2 - 130, 330, 260, 60, 'RESUME', ''), id: 'resume' });
    buttons.push({ ...smallButton(ctx, VIEW_W / 2 - 130, 404, 126, 44, 'RESTART'), id: 'restart' });
    buttons.push({ ...smallButton(ctx, VIEW_W / 2 + 4, 404, 126, 44, 'MUTE'), id: 'mute' });
    ctx.restore();
    return buttons;
  }

  caught(ctx, score, best, isNewBest) {
    const buttons = [];
    ctx.save();
    ctx.fillStyle = 'rgba(40, 8, 4, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, VIEW_W / 2 - 320, 130, 640, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 200);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('The farmer got you. Tonight, you are dinner.', VIEW_W / 2, 244);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('SCORE  ' + score.toLocaleString('en-US'), VIEW_W / 2, 306);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('BEST  ' + best.toLocaleString('en-US'), VIEW_W / 2, 342);
    if (isNewBest) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('NEW BEST!', VIEW_W / 2, 378);
    }
    buttons.push({ ...bigButton(ctx, VIEW_W / 2 - 150, 410, 300, 66, 'RUN AGAIN', 'or press Space'), id: 'restart' });
    ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Tip: hide behind haystacks to break his line of sight.', VIEW_W / 2, 522);
    ctx.restore();
    return buttons;
  }

  escaped(ctx, score, best, isNewBest, hardUnlocked) {
    const buttons = [];
    ctx.save();
    ctx.fillStyle = 'rgba(10, 26, 8, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, VIEW_W / 2 - 320, 110, 640, 460);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 180);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('2,400 m of running, and the farmer is still in the yard.', VIEW_W / 2, 224);
    ctx.fillText('You are free — this Thanksgiving, at least.', VIEW_W / 2, 254);
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('SCORE  ' + score.toLocaleString('en-US'), VIEW_W / 2, 312);
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('BEST  ' + best.toLocaleString('en-US'), VIEW_W / 2, 348);
    if (isNewBest) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('NEW BEST!', VIEW_W / 2, 386);
    }
    if (hardUnlocked) {
      ctx.fillStyle = '#ff5d8f';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('THANKSGIVING EVE (hard mode) UNLOCKED!', VIEW_W / 2, 420);
    }
    buttons.push({ ...bigButton(ctx, VIEW_W / 2 - 150, 448, 300, 66, 'RUN AGAIN', 'or press Space'), id: 'restart' });
    ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('The farmer is already planning next year.', VIEW_W / 2, 544);
    ctx.restore();
    return buttons;
  }
}
