export class Input {
  constructor() {
    this.keys = new Set();
    this.pressHandlers = new Map();

    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        const cb = this.pressHandlers.get(e.code);
        if (cb) cb(e);
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  isDown(code) {
    return this.keys.has(code);
  }

  onPress(code, callback) {
    this.pressHandlers.set(code, callback);
  }

  clear() {
    this.keys.clear();
  }
}