import { CONFIG } from '../config.js';
import { QUALITY_COLORS } from '../data/items.js';
import { getTentDoorTile } from '../systems/TentLayoutSystem.js';
import { drawGhostPlayer, drawMoveTarget } from './PlayerRenderer.js';

export function renderTentScene(ctx, state, camera, viewW, viewH, time) {
  const bg = ctx.createRadialGradient(
    viewW * 0.5, viewH * 0.45, 30,
    viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.65
  );
  bg.addColorStop(0, '#2a2018');
  bg.addColorStop(1, '#120d09');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  const tw = state.tentSize?.w ?? 4;
  const th = state.tentSize?.h ?? 4;
  const { TILE_W, TILE_H } = CONFIG;
  const tl = camera.worldToScreen(0, 0, 0, viewW, viewH);
  const br = camera.worldToScreen(tw, th, 0, viewW, viewH);
  const bw = br.x - tl.x;
  const bh = br.y - tl.y;

  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(tl.x + 6, tl.y + 18, bw, bh);
  ctx.fillStyle = '#3a2b1f';
  ctx.fillRect(tl.x, br.y, bw, 18);

  ctx.fillStyle = '#a88c64';
  ctx.fillRect(tl.x - 8, tl.y - 34, 8, bh + 34);
  ctx.fillRect(br.x, tl.y - 34, 8, bh + 34);

  for (let gy = 0; gy < th; gy++) {
    for (let gx = 0; gx < tw; gx++) {
      const sx = tl.x + gx * TILE_W;
      const sy = tl.y + gy * TILE_H;
      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#78583e' : '#6b4d35';
      ctx.fillRect(sx, sy, TILE_W + 0.5, TILE_H + 0.5);

      ctx.strokeStyle = state.arrange.active
        ? 'rgba(255, 255, 255, 0.35)'
        : 'rgba(28, 16, 8, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, TILE_W - 1, TILE_H - 1);
    }
  }

  ctx.fillStyle = '#cfb38a';
  ctx.fillRect(tl.x, tl.y - 34, bw, 34);
  ctx.strokeStyle = '#9c7d54';
  ctx.lineWidth = 2;
  ctx.strokeRect(tl.x, tl.y - 34, bw, 34);

  ctx.strokeStyle = '#f0dfc0';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(tl.x, tl.y, bw, bh);

  const door = getTentDoorTile({ w: tw, h: th });
  const doorTL = camera.worldToScreen(door.x, door.y, 0, viewW, viewH);
  if (state.arrange.active) {
    ctx.fillStyle = 'rgba(255, 107, 107, 0.28)';
    ctx.fillRect(doorTL.x + 2, doorTL.y + 2, TILE_W - 4, TILE_H - 4);
  }
  if (state.highlightedTarget?.type === 'exit') {
    drawInteriorGlow(ctx, doorTL.x + TILE_W * 0.5, doorTL.y + TILE_H * 0.5, 24, 12, time);
  }
  ctx.fillStyle = '#b55d42';
  ctx.beginPath();
  ctx.roundRect(doorTL.x + 5, doorTL.y + TILE_H - 15, TILE_W - 10, 12, 4);
  ctx.fill();

  drawMoveTarget(ctx, state.player, camera, viewW, viewH, time);

  const hlRef = state.highlightedTarget?.ref;
  const movingId = state.arrange.movingObj?.id;
  const drawList = [];

  for (const obj of state.tentObjects) {
    if (obj.id === movingId) continue;
    drawList.push({
      y: obj.y + obj.h - 0.1,
      draw: () => drawFurniture(ctx, obj, hlRef === obj, state, camera, viewW, viewH, time)
    });
  }

  const activeBar = state.extraction.active ? state.extraction : state.craftTask;
  drawList.push({
    y: state.player.y,
    draw: () => drawGhostPlayer(ctx, state.player, activeBar, camera, viewW, viewH, time)
  });

  drawList.sort((a, b) => a.y - b.y);
  for (const it of drawList) it.draw();

  if (state.arrange.active && (state.arrange.mode?.startsWith('place_') || state.arrange.movingObj)) {
    const arr = state.arrange;
    const objW = arr.mode === 'move' ? arr.movingObj.w : 1;
    const objH = arr.mode === 'move' ? arr.movingObj.h : 1;
    const gTL = camera.worldToScreen(arr.hoverX, arr.hoverY, 0, viewW, viewH);

    ctx.save();
    ctx.fillStyle = arr.valid ? 'rgba(105, 219, 124, 0.38)' : 'rgba(255, 107, 107, 0.42)';
    ctx.strokeStyle = arr.valid ? '#69db7c' : '#ff6b6b';
    ctx.lineWidth = 2;
    ctx.fillRect(gTL.x + 2, gTL.y + 2, objW * TILE_W - 4, objH * TILE_H - 4);
    ctx.strokeRect(gTL.x + 2, gTL.y + 2, objW * TILE_W - 4, objH * TILE_H - 4);
    ctx.restore();
  }
}

function drawInteriorGlow(ctx, x, y, rx, ry, time) {
  const pulse = 0.55 + Math.sin(time * 5) * 0.2;
  ctx.strokeStyle = `rgba(125, 249, 255, ${pulse})`;
  ctx.fillStyle = `rgba(125, 249, 255, ${pulse * 0.18})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawFurniture(ctx, obj, isHighlighted, state, camera, viewW, viewH, time) {
  if (obj.type === 'bed') drawBed(ctx, obj, isHighlighted, camera, viewW, viewH, time);
  else if (obj.type === 'chest') drawChest(ctx, obj, isHighlighted, camera, viewW, viewH, time);
  else if (obj.type === 'craft') drawCraftingTable(ctx, obj, isHighlighted, state.craftingTableLevel || 1, camera, viewW, viewH, time);
  else if (obj.type === 'stove') drawStove(ctx, obj, isHighlighted, (state.stoveLevel || 1) >= 2, camera, viewW, viewH, time);
  else if (obj.type === 'anvil') drawAnvil(ctx, obj, isHighlighted, state.anvilLevel || 1, camera, viewW, viewH, time);
  else if (obj.type === 'alchemy_table') drawAlchemyTable(ctx, obj, isHighlighted, (state.alchemyTableLevel || 1) >= 2, camera, viewW, viewH, time);
  else if (obj.type === 'tanning_rack') drawTanningRack(ctx, obj, isHighlighted, (state.tanningRackLevel || 1) >= 2, camera, viewW, viewH, time);
}

function drawBed(ctx, obj, isHighlighted, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.08, obj.y + 0.08, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + obj.w - 0.08, obj.y + obj.h - 0.08, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  if (isHighlighted) drawInteriorGlow(ctx, tl.x + w * 0.5, tl.y + h * 0.5, w * 0.58, h * 0.72, time);

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(tl.x + 3, tl.y + 4, w, h + 3);
  ctx.fillStyle = '#4a3221';
  ctx.beginPath();
  ctx.roundRect(tl.x, tl.y - 10, w, h + 10, 4);
  ctx.fill();
  ctx.fillStyle = '#d95f76';
  ctx.beginPath();
  ctx.roundRect(tl.x + 4, tl.y - 7, w - 8, h + 3, 3);
  ctx.fill();
  ctx.fillStyle = '#f1f3f5';
  ctx.beginPath();
  ctx.roundRect(tl.x + 7, tl.y - 5, 22, h - 4, 4);
  ctx.fill();
}

function drawChest(ctx, obj, isHighlighted, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.14, obj.y + 0.16, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + 0.86, obj.y + 0.86, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  if (isHighlighted) drawInteriorGlow(ctx, tl.x + w * 0.5, tl.y + h * 0.5, w * 0.75, h * 0.8, time);

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(tl.x + 2, tl.y + 4, w, h + 2);
  ctx.fillStyle = '#7c5333';
  ctx.beginPath();
  ctx.roundRect(tl.x, tl.y - 12, w, h + 12, 3);
  ctx.fill();
  ctx.fillStyle = '#996842';
  ctx.beginPath();
  ctx.roundRect(tl.x - 1, tl.y - 14, w + 2, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#fcc419';
  ctx.fillRect(tl.x + w * 0.5 - 3, tl.y - 5, 6, 6);
}

function drawCraftingTable(ctx, obj, isHighlighted, level, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.1, obj.y + 0.2, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + 0.9, obj.y + 0.86, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;
  const cx = tl.x + w * 0.5;
  const isUpgraded = level >= 2;
  const accent = QUALITY_COLORS[level] || QUALITY_COLORS[1];

  if (isHighlighted) drawInteriorGlow(ctx, cx, tl.y + h * 0.45, w * 0.72, h * 0.85, time);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + 1, br.y + 2, w * 0.5, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs + crossbar
  ctx.fillStyle = isUpgraded ? '#3b424c' : '#583721';
  ctx.fillRect(tl.x + 3, tl.y - 2, 5, h + 2);
  ctx.fillRect(br.x - 8, tl.y - 2, 5, h + 2);
  ctx.fillRect(tl.x + 6, br.y - 6, w - 12, 3.5);

  // Tabletop front edge
  ctx.fillStyle = isUpgraded ? '#495057' : '#6e4526';
  ctx.beginPath();
  ctx.roundRect(tl.x, tl.y - 5, w, h, 3);
  ctx.fill();

  // Tabletop
  ctx.fillStyle = isUpgraded ? '#8d99ae' : '#b88354';
  ctx.strokeStyle = isUpgraded ? accent : '#4a2c18';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(tl.x, tl.y - 15, w, h, 3);
  ctx.fill();
  ctx.stroke();

  // Simple blueprint sheet
  ctx.fillStyle = '#f8f4e6';
  ctx.beginPath();
  ctx.roundRect(tl.x + 5, tl.y - 12, 13, 10, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#339af0';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(tl.x + 7, tl.y - 9);
  ctx.lineTo(tl.x + 15, tl.y - 9);
  ctx.moveTo(tl.x + 7, tl.y - 6);
  ctx.lineTo(tl.x + 13, tl.y - 6);
  ctx.stroke();
}

function drawStove(ctx, obj, isHighlighted, isUpgraded, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.14, obj.y + 0.16, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + 0.86, obj.y + 0.86, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  if (isHighlighted) drawInteriorGlow(ctx, tl.x + w * 0.5, tl.y + h * 0.5, w * 0.76, h * 0.8, time);

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(tl.x + 2, tl.y + 4, w, h + 2);
  ctx.fillStyle = isUpgraded ? '#495057' : '#3d4450';
  ctx.beginPath();
  ctx.roundRect(tl.x, tl.y - 14, w, h + 14, 4);
  ctx.fill();
  ctx.fillStyle = isUpgraded ? '#6c757d' : '#525b68';
  ctx.beginPath();
  ctx.roundRect(tl.x - 1, tl.y - 15, w + 2, h - 4, 4);
  ctx.fill();
  ctx.fillStyle = '#2b303a';
  ctx.fillRect(tl.x + 4, tl.y - 22, 6, 9);

  const glow = 0.75 + Math.sin(time * 5) * 0.25;
  ctx.fillStyle = isUpgraded ? `rgba(125, 249, 255, ${glow})` : `rgba(255, 146, 43, ${glow})`;
  ctx.beginPath();
  ctx.ellipse(tl.x + w * 0.55, tl.y - 6, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ff922b';
  ctx.beginPath();
  ctx.roundRect(tl.x + 7, tl.y + 5, w - 14, 7, 2);
  ctx.fill();
}

function drawAnvil(ctx, obj, isHighlighted, level, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.12, obj.y + 0.22, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + 0.88, obj.y + 0.86, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;
  const cx = tl.x + w * 0.5;
  const isUpgraded = level >= 2;
  const accent = QUALITY_COLORS[level] || QUALITY_COLORS[1];

  if (isHighlighted) drawInteriorGlow(ctx, cx, tl.y + h * 0.45, w * 0.72, h * 0.85, time);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(cx + 1, br.y + 2, w * 0.46, h * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden stump
  ctx.fillStyle = '#5a3b24';
  ctx.beginPath();
  ctx.roundRect(tl.x + 5, tl.y - 2, w - 10, h + 2, 4);
  ctx.fill();
  ctx.fillStyle = '#8c5e3c';
  ctx.beginPath();
  ctx.ellipse(cx, tl.y - 1, (w - 10) * 0.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anvil base + waist
  ctx.fillStyle = '#2b303a';
  ctx.beginPath();
  ctx.moveTo(tl.x + 7, tl.y + 1);
  ctx.lineTo(br.x - 7, tl.y + 1);
  ctx.lineTo(cx + 5, tl.y - 4);
  ctx.lineTo(cx + 5, tl.y - 12);
  ctx.lineTo(cx - 5, tl.y - 12);
  ctx.lineTo(cx - 5, tl.y - 4);
  ctx.closePath();
  ctx.fill();

  // Anvil body + horn
  ctx.fillStyle = isUpgraded ? '#6c757d' : '#495057';
  ctx.strokeStyle = isUpgraded ? accent : '#1b2028';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tl.x - 4, tl.y - 19);
  ctx.lineTo(br.x + 1, tl.y - 19);
  ctx.lineTo(br.x, tl.y - 12);
  ctx.lineTo(cx - 5, tl.y - 12);
  ctx.quadraticCurveTo(tl.x + 2, tl.y - 13.5, tl.x - 4, tl.y - 19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top face highlight
  ctx.fillStyle = isUpgraded ? '#dee2e6' : '#adb5bd';
  ctx.beginPath();
  ctx.roundRect(tl.x + 5, tl.y - 21.5, w - 4, 4, 1.5);
  ctx.fill();
}

function drawAlchemyTable(ctx, obj, isHighlighted, isUpgraded, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.12, obj.y + 0.15, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + 0.88, obj.y + 0.85, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  if (isHighlighted) drawInteriorGlow(ctx, tl.x + w * 0.5, tl.y + h * 0.5, w * 0.78, h * 0.82, time);

  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(tl.x + 2, tl.y + 4, w, h + 2);
  ctx.fillStyle = '#4a3221';
  ctx.fillRect(tl.x + 3, tl.y - 4, 6, h + 4);
  ctx.fillRect(br.x - 9, tl.y - 4, 6, h + 4);

  ctx.fillStyle = isUpgraded ? '#5f4b66' : '#7c5333';
  ctx.beginPath();
  ctx.roundRect(tl.x, tl.y - 12, w, h, 3);
  ctx.fill();

  const glow = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.fillStyle = `rgba(190, 75, 219, ${glow})`;
  ctx.beginPath();
  ctx.arc(tl.x + w * 0.36, tl.y - 12, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(125, 249, 255, ${glow})`;
  ctx.beginPath();
  ctx.arc(tl.x + w * 0.68, tl.y - 10, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawTanningRack(ctx, obj, isHighlighted, isUpgraded, camera, viewW, viewH, time) {
  const tl = camera.worldToScreen(obj.x + 0.14, obj.y + 0.16, 0, viewW, viewH);
  const br = camera.worldToScreen(obj.x + 0.86, obj.y + 0.86, 0, viewW, viewH);
  const w = br.x - tl.x;
  const h = br.y - tl.y;

  if (isHighlighted) drawInteriorGlow(ctx, tl.x + w * 0.5, tl.y + h * 0.5, w * 0.78, h * 0.82, time);

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(tl.x + 3, tl.y + 6, w - 6, h);

  ctx.strokeStyle = isUpgraded ? '#a47148' : '#6c492d';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tl.x + 4, br.y);
  ctx.lineTo(tl.x + 8, tl.y - 14);
  ctx.moveTo(br.x - 4, br.y);
  ctx.lineTo(br.x - 8, tl.y - 14);
  ctx.moveTo(tl.x + 5, tl.y - 12);
  ctx.lineTo(br.x - 5, tl.y - 12);
  ctx.stroke();

  ctx.fillStyle = isUpgraded ? '#e6ccb2' : '#c89b6e';
  ctx.beginPath();
  ctx.moveTo(tl.x + 9, tl.y - 10);
  ctx.lineTo(br.x - 9, tl.y - 10);
  ctx.lineTo(br.x - 7, tl.y + 6);
  ctx.lineTo(tl.x + w * 0.5, tl.y + 3);
  ctx.lineTo(tl.x + 7, tl.y + 6);
  ctx.closePath();
  ctx.fill();
}