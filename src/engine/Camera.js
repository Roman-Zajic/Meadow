import { CONFIG } from '../config.js';

export class Camera {
  constructor(x = 20.5, y = 20.5) {
    this.x = x;
    this.y = y;
  }

  follow(targetX, targetY, dt, instant = false) {
    if (instant) {
      this.x = targetX;
      this.y = targetY;
      return;
    }
    const factor = Math.min(1, 8 * dt);
    this.x += (targetX - this.x) * factor;
    this.y += (targetY - this.y) * factor;
  }

  worldToScreen(wx, wy, wz = 0, viewW, viewH) {
    return {
      x: viewW * 0.5 + (wx - this.x) * CONFIG.TILE_W,
      y: viewH * 0.5 + (wy - this.y) * CONFIG.TILE_H - wz * CONFIG.TILE_W
    };
  }

  screenToWorld(sx, sy, viewW, viewH) {
    return {
      x: this.x + (sx - viewW * 0.5) / CONFIG.TILE_W,
      y: this.y + (sy - viewH * 0.5) / CONFIG.TILE_H
    };
  }
}