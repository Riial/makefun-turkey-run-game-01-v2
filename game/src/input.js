// GOBBLE RUN — keyboard, mouse and touch input.
// The game reads "pressed" edges (one frame) and "held" states separately so
// jumps, dashes and hides feel instant instead of laggy.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // edges, cleared every frame by consume()
    this.canvas = canvas;
    this.touchY = null;
    this.onTap = null; // called on a click/tap (used for buttons + jump)

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
    });

    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.pressed.add('Pointer');
      this.pointerX = x;
      this.pointerY = y;
      if (this.onTap) this.onTap(x, y);
    });

    canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  // True only on the frame the key went down.
  hit(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  held(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // Call at the end of each frame.
  consume() {
    this.pressed.clear();
    this.pointerX = undefined;
    this.pointerY = undefined;
  }

  get jump() { return this.hit('Space', 'ArrowUp', 'KeyW', 'Pointer'); }
  get slide() { return this.hit('ArrowDown', 'KeyS'); }
  get slideHeld() { return this.held('ArrowDown', 'KeyS'); }
  get dash() { return this.hit('ShiftLeft', 'ShiftRight', 'KeyD'); }
  get hide() { return this.hit('KeyH'); }
  get hideHeld() { return this.held('KeyH', 'ArrowDown', 'KeyS'); }
  get pause() { return this.hit('KeyP', 'Escape'); }
  get mute() { return this.hit('KeyM'); }
  get restart() { return this.hit('KeyR'); }
  get confirm() { return this.hit('Space', 'Enter', 'Pointer'); }
}
