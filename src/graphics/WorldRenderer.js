import { CONFIG } from '../config.js';
import { ANIMAL_TIERS } from '../data/items.js';
import { getBestToolTier } from '../systems/SkillsSystem.js';
import { getEffectiveSkillLevel, isSkillUnlocked } from '../systems/MasterySystem.js';
import { drawGhostPlayer, drawMoveTarget } from './PlayerRenderer.js';

function getDisplayedHuntTier(state) {
  if (!isSkillUnlocked(state, 'hunting')) return 1;
  const weaponTier = getBestToolTier(state, 'hunting');
  if (weaponTier < 1) return 1;
  const lvl = getEffectiveSkillLevel(state, 'hunting');
  let tier = 1;
  for (const a of ANIMAL_TIERS) {
    if (a.unlockLevel <= lvl && a.tier <= weaponTier) tier = a.tier;
  }
  return tier;
}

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
  for (const patch of state.world.hunting || []) {
    drawHuntingGround(ctx, patch, camera, viewW, viewH);
  }

  drawMoveTarget(ctx, state.player, camera, viewW, viewH, time);

  const huntTier = getDisplayedHuntTier(state);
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

  for (const patch of state.world.herbs || []) {
    for (const h of patch.bushes) {
      drawList.push({
        y: h.y,
        draw: () => drawHerbBush(ctx, h, targetRef === h, camera, viewW, viewH, time)
      });
    }
  }

  for (const patch of state.world.hunting || []) {
    for (const a of patch.animals) {
      drawList.push({
        y: a.y,
        draw: () => drawHuntAnimal(ctx, a, huntTier, targetRef === a, camera, viewW, viewH, time)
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

function drawHuntingGround(ctx, patch, camera, viewW, viewH) {
  const tl = camera.worldToScreen(patch.x, patch.y, 0, viewW, viewH);
  const pw = patch.w * CONFIG.TILE_W;
  const ph = patch.h * CONFIG.TILE_H;

  ctx.fillStyle = 'rgba(138, 122, 74, 0.34)';
  ctx.beginPath();
  ctx.roundRect(tl.x + 4, tl.y + 4, pw - 8, ph - 8, 18);
  ctx.fill();

  ctx.strokeStyle = 'rgba(176, 152, 92, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHuntAnimal(ctx, a, tier, isHighlighted, camera, viewW, viewH, time) {
  const base = camera.worldToScreen(a.x, a.y, 0, viewW, viewH);
  const sc = a.scale || 1;
  const animalDef = ANIMAL_TIERS[tier - 1] || ANIMAL_TIERS[0];
  const c = animalDef.color;
  const acc = animalDef.accent;
  const phase = a.x * 2.1 + a.y * 3.7;

  if (a.remaining <= 0) {
    if (isHighlighted) drawGlowHalo(ctx, base.x, base.y + 1, 18 * sc, 10 * sc, time);
    ctx.fillStyle = 'rgba(58, 42, 26, 0.45)';
    ctx.beginPath();
    ctx.arc(base.x - 4 * sc, base.y, 1.8 * sc, 0, Math.PI * 2);
    ctx.arc(base.x + 3 * sc, base.y + 2 * sc, 1.8 * sc, 0, Math.PI * 2);
    ctx.fill();
    drawRegenBar(ctx, base.x, base.y - 12 * sc, a.regenTimer);
    return;
  }

  const wanderX = Math.sin(time * 1.1 + phase) * 5 * sc;
  const dir = Math.cos(time * 1.1 + phase) >= 0 ? 1 : -1;
  const hop = tier === 1
    ? Math.max(0, Math.sin(time * 3.6 + phase)) * 5 * sc
    : Math.abs(Math.sin(time * 3.2 + phase)) * 2.5 * sc;

  const ax = base.x + wanderX;
  const ay = base.y - hop;

  if (isHighlighted) drawGlowHalo(ctx, ax, base.y + 1, 20 * sc, 11 * sc, time);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.beginPath();
  ctx.ellipse(ax, base.y + 2, (tier === 1 ? 10 : 14) * sc * (1 - hop * 0.03), 5.5 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(dir * sc, sc);

  if (tier === 1) {
    // Rabbit
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(-8, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(-1, -5, 7.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(6.5, -9, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(4.5, -16, 1.8, 5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(7.5, -16.5, 1.8, 5, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.arc(8.2, -9.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 2 || tier === 5 || tier === 9) {
    // Fox / Wolf / Direwolf
    ctx.fillStyle = c;
    ctx.fillRect(-7, -4, 2.5, 5);
    ctx.fillRect(4, -4, 2.5, 5);

    ctx.beginPath();
    ctx.ellipse(-10, -8, 6, 2.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(-14, -10, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(0, -7, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(8.5, -11, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(7.5, -19);
    ctx.lineTo(9.5, -14.5);
    ctx.moveTo(9, -14);
    ctx.lineTo(11, -18.5);
    ctx.lineTo(12, -13);
    ctx.fill();

    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.arc(11, -11, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (tier === 4 || tier === 8) {
    // Boar / Bear
    ctx.fillStyle = c;
    ctx.fillRect(-8, -4, 3.5, 5);
    ctx.fillRect(4.5, -4, 3.5, 5);

    ctx.beginPath();
    ctx.ellipse(0, -8, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(9, -9.5, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(7, -14.5, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = acc;
    if (tier === 4) {
      ctx.beginPath();
      ctx.moveTo(12, -8);
      ctx.lineTo(15.5, -10.5);
      ctx.lineTo(13, -7);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(7, -14.5, 1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.arc(11, -10.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Deer / Stag / Elk / Starstag
    const graze = Math.sin(time * 2 + phase) > 0.65 ? 2 : 0;
    ctx.fillStyle = c;
    ctx.fillRect(-7, -5, 2.2, 6);
    ctx.fillRect(4.5, -5, 2.2, 6);

    ctx.beginPath();
    ctx.ellipse(0, -8.5, 9.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5, -9);
    ctx.lineTo(9, -16 + graze);
    ctx.lineTo(12, -15 + graze);
    ctx.lineTo(8, -7);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(11, -16 + graze, 4.2, 2.8, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = acc;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(9.5, -18 + graze);
    ctx.lineTo(7, -25 + graze);
    ctx.moveTo(8, -22 + graze);
    ctx.lineTo(11, -24 + graze);
    ctx.stroke();

    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.arc(12.5, -16.5 + graze, 1, 0, Math.PI * 2);
    ctx.fill();
  }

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

function drawHerbBush(ctx, h, isHighlighted, camera, viewW, viewH, time) {
  const base = camera.worldToScreen(h.x, h.y, 0, viewW, viewH);
  const sc = h.scale || 1;

  if (isHighlighted) drawGlowHalo(ctx, base.x, base.y + 1, 20 * sc, 11 * sc, time);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.ellipse(base.x + 2, base.y + 2, 14 * sc, 8 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  if (h.remaining <= 0) {
    ctx.strokeStyle = '#52796f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(base.x - 4 * sc, base.y);
    ctx.lineTo(base.x - 6 * sc, base.y - 5 * sc);
    ctx.moveTo(base.x + 3 * sc, base.y + 1);
    ctx.lineTo(base.x + 5 * sc, base.y - 4 * sc);
    ctx.stroke();
    drawRegenBar(ctx, base.x, base.y - 12 * sc, h.regenTimer);
    return;
  }

  ctx.fillStyle = '#2b7a4b';
  ctx.beginPath();
  ctx.ellipse(base.x - 5 * sc, base.y - 3 * sc, 8 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
  ctx.ellipse(base.x + 5 * sc, base.y - 3 * sc, 8 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#40916c';
  ctx.beginPath();
  ctx.ellipse(base.x, base.y - 7 * sc, 10 * sc, 7 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#74c69d';
  ctx.beginPath();
  ctx.ellipse(base.x - 1 * sc, base.y - 9 * sc, 6 * sc, 4 * sc, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(base.x - 5 * sc, base.y - 8 * sc, 2.2 * sc, 0, Math.PI * 2);
  ctx.arc(base.x + 4 * sc, base.y - 6 * sc, 2 * sc, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b197fc';
  ctx.beginPath();
  ctx.arc(base.x, base.y - 11 * sc, 2.3 * sc, 0, Math.PI * 2);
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