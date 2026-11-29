import { isCircleBoxColliding } from '../engine/Collision.js';

export function createPlayer() {
  return {
    x: 20.5,
    y: 20.5,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: 1,
    walkCycle: 0,
    leanX: 0
  };
}

export function updatePlayer(player, input, boxes, maxW, maxH, maxSpeed, dt) {
  let ix = 0;
  let iy = 0;
  if (input.isDown('KeyA') || input.isDown('ArrowLeft')) ix -= 1;
  if (input.isDown('KeyD') || input.isDown('ArrowRight')) ix += 1;
  if (input.isDown('KeyW') || input.isDown('ArrowUp')) iy -= 1;
  if (input.isDown('KeyS') || input.isDown('ArrowDown')) iy += 1;

  const len = Math.hypot(ix, iy);
  if (len > 0) {
    ix /= len;
    iy /= len;
    player.facingX = ix;
    player.facingY = iy;
  }

  const accel = 26;
  const friction = 15;

  if (len > 0) {
    player.vx += (ix * maxSpeed - player.vx) * Math.min(1, accel * dt);
    player.vy += (iy * maxSpeed - player.vy) * Math.min(1, accel * dt);
  } else {
    player.vx -= player.vx * Math.min(1, friction * dt);
    player.vy -= player.vy * Math.min(1, friction * dt);
    if (Math.hypot(player.vx, player.vy) < 0.02) {
      player.vx = 0;
      player.vy = 0;
    }
  }

  const prevX = player.x;
  const prevY = player.y;
  const radius = 0.26;

  const nextX = Math.max(0.35, Math.min(maxW - 0.35, player.x + player.vx * dt));
  if (!isCircleBoxColliding(nextX, player.y, radius, boxes)) {
    player.x = nextX;
  } else {
    player.vx = 0;
  }

  const nextY = Math.max(0.38, Math.min(maxH - 0.32, player.y + player.vy * dt));
  if (!isCircleBoxColliding(player.x, nextY, radius, boxes)) {
    player.y = nextY;
  } else {
    player.vy = 0;
  }

  const speed = Math.hypot(player.vx, player.vy);
  player.walkCycle = speed > 0.25 ? player.walkCycle + dt * (7 + speed * 1.1) : 0;

  const targetLean = (player.vx / maxSpeed) * 0.14;
  player.leanX += (targetLean - player.leanX) * Math.min(1, 12 * dt);

  return Math.hypot(player.x - prevX, player.y - prevY) > 0.002;
}