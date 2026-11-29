import { CONFIG } from '../config.js';
import { drawGhostPlayer, drawMoveTarget } from './PlayerRenderer.js';

export function renderPlainScene(ctx, state, camera, viewW, viewH, time) {
  const bg = ctx.createRadialGradient(
    viewW * 0.5, viewH * 0.45, 50,
    viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.78
  );
  bg.addColorStop(0, '#1e2c21');
  bg.addColorStop(1, '#0f1610');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  if (!state.world) return;

  const { GRID_SIZE, TILE_W, TILE_H, SLAB_DEPTH } = CONFIG;
  const topLeft = camera.worldToScreen(0, 0, 0, viewW, viewH);
  const bottomRight = camera.worldToScreen(GRID_SIZE, GRID_SIZE, 0, viewW, viewH);
  const boardW = bottomRight.x - topLeft.x;
  const boardH = bottomRight.y - topLeft.y;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.roundRect(topLeft.x + 8, topLeft.y + SLAB_DEPTH + 12, boardW, boardH, 8);
  ctx.fill();

  const earthGrad = ctx.createLinearGradient(0, bottomRight.y, 0, bottomRight.y + SLAB_DEPTH);
  earthGrad.addColorStop(0, '#4f3b2b');
  earthGrad.addColorStop(1, '#2b1f16');
  ctx.fillStyle = earthGrad;
  ctx.fillRect(topLeft.x, bottomRight.y, boardW, SLAB_DEPTH);

  const minX = Math.max(0, Math.floor(camera.x - viewW / (2 * TILE_W) - 1));
  const maxX = Math.min(GRID_SIZE - 1, Math.ceil(camera.x + viewW / (2 * TILE_W) + 1));
  const minY = Math.max(0, Math.floor(camera.y - viewH / (2 * TILE_H) - 1));
  const maxY = Math.min(GRID_SIZE - 1, Math.ceil(camera.y + viewH / (2 * TILE_H) + 2));

  for (let gy = minY; gy <= maxY; gy++) {
    for (let gx = minX; gx <= maxX; gx++) {
      const detail = state.grassDetails[gy * GRID_SIZE + gx];
      const sx = topLeft.x + gx * TILE_W;
      const sy = topLeft.y + gy * TILE_H;
      const checker = (gx + gy) % 2 === 0;

      const r = Math.round((checker ? 76 : 70) + detail.tone * 0.5);
      const g = Math.round((checker ? 132 : 124) + detail.tone);
      const b = Math.round((checker ? 68 : 63) + detail.tone * 0.4);

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(sx, sy, TILE_W + 0.5, TILE_H + 0.5);

      ctx.strokeStyle = 'rgba(22, 48, 22, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, TILE_W - 1, TILE_H - 1);

      if (detail.hasTuft) {
        const tx = sx + detail.tuftX * TILE_W;
        const ty = sy + detail.tuftY * TILE_H;
        ctx.strokeStyle = 'rgba(130, 198, 108, 0.45)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 2.5, ty - 4.5);
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + 2.5, ty - 4);
        ctx.stroke();
      }
    }
  }

  ctx.fillStyle = '#3b6d35';
  ctx.fillRect(topLeft.x, bottomRight.y, boardW, 4);

  const targetRef = state.highlightedTarget?.ref;
  state.world.ponds.forEach((pond, idx) =>
    drawPond(ctx, pond, idx, targetRef, state.fish, camera, viewW, viewH, time)
  );

  drawMoveTarget(ctx, state.player, camera, viewW, viewH, time);

  const drawList = [];

  for (const patch of state.world.stones) {
    for (const r of patch.rocks) {
      drawList.push({
        y: r.y,
        draw: () => drawStone(ctx, r, targetRef === r, camera, viewW, viewH, time)
      });
    }
  }

  for (const f of state.world.forests) {
    for (const t of f.trees) {
      drawList.push({
        y: t.y,
        draw: () => drawTree(ctx, t, targetRef === t, camera, viewW, viewH, time)
      });
    }
  }

  const tent = state.world.tent;
  drawList.push({
    y: tent.y + 1.9,
    draw: () => drawSimpleTent(ctx, tent, targetRef === tent, camera, viewW, viewH, time)
  });

  drawList.push({
    y: state.player.y,
    draw: () => drawGhostPlayer(ctx, state.player, state.extraction, camera, viewW, viewH, time)
  });

  drawList.sort((a, b) => a.y - b.y);
  for (const item of drawList) item.draw();
}

function drawGlowHalo(ctx, x, y, rx, ry, time) {
  const pulse = 0.55 + Math.sin(time * 5) * 0.2;
  ctx.save();
  ctx.strokeStyle = `rgba(125, 249, 255, ${pulse})`;
  ctx.fillStyle = `rgba(125, 249, 255, ${pulse * 0.18})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRegenBar(ctx, x, y, regenTimer) {
  const total = CONFIG.RESOURCE_REGEN_SECONDS || 60;
  const remaining = Math.max(0, typeof regenTimer === 'number' ? regenTimer : total);
  const pct = Math.max(0, Math.min(1, 1 - remaining / total));
  const w = 40;
  const h = 6;

  ctx.save();
  ctx.fillStyle = 'rgba(12, 18, 14, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5 - 1, y - 1, w + 2, h + 2, 4);
  ctx.fill();

  ctx.fillStyle = '#8ce99a';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y, w * pct, h, 3);
  ctx.fill();

  ctx.fillStyle = '#edf5ee';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(remaining)}s`, x, y - 4);
  ctx.restore();
}

function drawPond(ctx, pond, pondIdx, targetRef, fishList, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(pond.x, pond.y, 0, viewW, viewH);
  const pw = pond.w * CONFIG.TILE_W;
  const ph = pond.h * CONFIG.TILE_H;

  ctx.fillStyle = '#a89670';
  ctx.beginPath();
  ctx.roundRect(tl.x + 2, tl.y + 2, pw - 4, ph - 4, 22);
  ctx.fill();

  const grad = ctx.createLinearGradient(tl.x, tl.y, tl.x, tl.y + ph);
  grad.addColorStop(0, '#2a7da6');
  grad.addColorStop(1, '#3699c4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(tl.x + 7, tl.y + 7, pw - 14, ph - 14, 18);
  ctx.fill();

  for (const f of fishList) {
    if (f.pondIdx !== pondIdx) continue;
    const angle = time * f.speed + f.phase;
    const fx = f.cx + Math.cos(angle) * f.rx;
    const fy = f.cy + Math.sin(angle) * f.ry;
    const pos = camera.worldToScreen(fx, fy, 0, viewW, viewH);
    const dir = Math.atan2(
      Math.cos(angle) * f.ry * f.speed * CONFIG.TILE_H,
      -Math.sin(angle) * f.rx * f.speed * CONFIG.TILE_W
    );

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(dir);
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.lineTo(-8.5, -2.8);
    ctx.lineTo(-8.5, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const spot of pond.spots) {
    drawFishSpot(ctx, spot, targetRef === spot, camera, viewW, viewH, time);
  }
}

function drawFishSpot(ctx, spot, isHighlighted, camera, viewW, viewH, time) {
  const pos = camera.worldToScreen(spot.x, spot.y, 0, viewW, viewH);

  if (isHighlighted) drawGlowHalo(ctx, pos.x, pos.y, 20, 12, time);

  if (spot.remaining <= 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawRegenBar(ctx, pos.x, pos.y - 12, spot.regenTimer);
    return;
  }

  const ripple = (time * 0.9 + spot.x) % 1;
  ctx.strokeStyle = `rgba(210, 245, 255, ${0.65 * (1 - ripple)})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y, 6 + ripple * 10, 3.5 + ripple * 6, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(210, 245, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y, 3.5, 1.8, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawStone(ctx, r, isHighlighted, camera, viewW, viewH, time) {
  const base = camera.worldToScreen(r.x, r.y, 0, viewW, viewH);
  const sc = r.scale || 1;

  if (isHighlighted) drawGlowHalo(ctx, base.x, base.y + 1, 24 * sc, 13 * sc, time);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
  ctx.beginPath();
  ctx.ellipse(base.x + 2, base.y + 2, 18 * sc, 10 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  if (r.remaining <= 0) {
    ctx.fillStyle = '#5c636e';
    ctx.beginPath();
    ctx.ellipse(base.x - 5 * sc, base.y, 7 * sc, 4 * sc, 0, 0, Math.PI * 2);
    ctx.ellipse(base.x + 6 * sc, base.y + 2, 5.5 * sc, 3.5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRegenBar(ctx, base.x, base.y - 12 * sc, r.regenTimer);
    return;
  }

  ctx.fillStyle = '#6f7782';
  ctx.beginPath();
  ctx.moveTo(base.x - 17 * sc, base.y + 2 * sc);
  ctx.lineTo(base.x - 13 * sc, base.y - 13 * sc);
  ctx.lineTo(base.x - 1 * sc, base.y - 19 * sc);
  ctx.lineTo(base.x + 13 * sc, base.y - 12 * sc);
  ctx.lineTo(base.x + 17 * sc, base.y + 3 * sc);
  ctx.lineTo(base.x + 4 * sc, base.y + 7 * sc);
  ctx.lineTo(base.x - 9 * sc, base.y + 6 * sc);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9aa3af';
  ctx.beginPath();
  ctx.moveTo(base.x - 13 * sc, base.y - 13 * sc);
  ctx.lineTo(base.x - 1 * sc, base.y - 19 * sc);
  ctx.lineTo(base.x + 13 * sc, base.y - 12 * sc);
  ctx.lineTo(base.x + 2 * sc, base.y - 6 * sc);
  ctx.lineTo(base.x - 10 * sc, base.y - 8 * sc);
  ctx.closePath();
  ctx.fill();
}

function drawTree(ctx, t, isHighlighted, camera, viewW, viewH, time) {
  const base = camera.worldToScreen(t.x, t.y, 0, viewW, viewH);
  const sc = t.scale || 1;

  if (isHighlighted) drawGlowHalo(ctx, base.x, base.y, 24 * sc, 13 * sc, time);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(base.x + 4, base.y + 2, 16 * sc, 9 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5c402c';
  ctx.beginPath();
  ctx.roundRect(base.x - 4.5 * sc, base.y - (t.remaining > 0 ? 22 : 9) * sc, 9 * sc, (t.remaining > 0 ? 23 : 10) * sc, 3);
  ctx.fill();

  if (t.remaining <= 0) {
    ctx.fillStyle = '#a47148';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - 9 * sc, 4.5 * sc, 2.2 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    drawRegenBar(ctx, base.x, base.y - 19 * sc, t.regenTimer);
    return;
  }

  ctx.fillStyle = '#2d5e36';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y - 28 * sc, 20 * sc, 15 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3c7a47';
  ctx.beginPath();
  ctx.ellipse(base.x - 2 * sc, base.y - 38 * sc, 16 * sc, 13 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4e9658';
  ctx.beginPath();
  ctx.ellipse(base.x - 3 * sc, base.y - 45 * sc, 10 * sc, 8 * sc, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSimpleTent(ctx, tent, isHighlighted, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(tent.x, tent.y, 0, viewW, viewH);
  const br = camera.worldToScreen(tent.x + 2, tent.y + 2, 0, viewW, viewH);
  const cx = (tl.x + br.x) * 0.5;
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  if (isHighlighted) drawGlowHalo(ctx, cx, tl.y + h * 0.65, w * 0.62, h * 0.58, time);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.roundRect(tl.x + 4, tl.y + 8, w - 4, h - 2, 6);
  ctx.fill();

  const peakY = tl.y - 24;
  ctx.fillStyle = '#cfb893';
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(br.x - 10, tl.y + 4);
  ctx.lineTo(br.x - 6, br.y - 4);
  ctx.lineTo(tl.x + 6, br.y - 4);
  ctx.lineTo(tl.x + 10, tl.y + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#efe2c8';
  ctx.beginPath();
  ctx.moveTo(tl.x + 6, br.y - 4);
  ctx.lineTo(cx, peakY);
  ctx.lineTo(br.x - 6, br.y - 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#b55d42';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(tl.x + 6, br.y - 4);
  ctx.lineTo(cx, peakY);
  ctx.lineTo(br.x - 6, br.y - 4);
  ctx.stroke();

  ctx.fillStyle = '#221a14';
  ctx.beginPath();
  ctx.moveTo(cx - 12, br.y - 4);
  ctx.lineTo(cx, br.y - 27);
  ctx.lineTo(cx + 12, br.y - 4);
  ctx.closePath();
  ctx.fill();
}