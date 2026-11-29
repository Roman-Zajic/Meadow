import { CONFIG } from '../config.js';
import { rectsOverlap } from '../engine/Collision.js';

function randomResourceAmount() {
  return 1 + Math.floor(Math.random() * 10); // 1 to 10 resources
}

export function generateGrassDetails() {
  const count = CONFIG.GRID_SIZE * CONFIG.GRID_SIZE;
  const arr = new Array(count);
  for (let i = 0; i < count; i++) {
    arr[i] = {
      tone: (Math.random() - 0.5) * 10,
      hasTuft: Math.random() < 0.2,
      tuftX: 0.2 + Math.random() * 0.6,
      tuftY: 0.25 + Math.random() * 0.55
    };
  }
  return arr;
}

function placeRandomRect(occupied, w, h, margin = 2, pad = 2) {
  for (let tries = 0; tries < 400; tries++) {
    const x = margin + Math.floor(Math.random() * (CONFIG.GRID_SIZE - w - margin * 2));
    const y = margin + Math.floor(Math.random() * (CONFIG.GRID_SIZE - h - margin * 2));
    const candidate = { x, y, w, h };
    if (occupied.every((occ) => !rectsOverlap(candidate, occ, pad))) {
      occupied.push(candidate);
      return candidate;
    }
  }
  return { x: margin, y: margin, w, h };
}

export function generateWorld(keepCenterClear = true) {
  const occupied = keepCenterClear ? [{ x: 18, y: 18, w: 5, h: 5 }] : [];

  const tent = placeRandomRect(occupied, 2, 3, 3, 2);
  tent.h = 2;

  const rockOffsets = [
    { dx: 0.75, dy: 0.85, scale: 1.0 },
    { dx: 2.2,  dy: 0.75, scale: 1.1 },
    { dx: 3.3,  dy: 1.2,  scale: 0.92 },
    { dx: 1.1,  dy: 2.15, scale: 1.12 },
    { dx: 2.55, dy: 2.35, scale: 1.02 },
    { dx: 0.85, dy: 3.3,  scale: 0.95 },
    { dx: 3.15, dy: 3.35, scale: 1.06 }
  ];

  const stones = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    const rocks = rockOffsets.map((off, rIdx) => ({
      id: `stone_${i}_${rIdx}`,
      x: r.x + off.dx + (Math.random() - 0.5) * 0.2,
      y: r.y + off.dy + (Math.random() - 0.5) * 0.2,
      scale: off.scale,
      remaining: randomResourceAmount(),
      regenTimer: 0
    }));
    stones.push({ x: r.x, y: r.y, w: 4, h: 4, rocks });
  }

  const fishSpotOffsets = [
    { dx: 1.0,  dy: 0.65 },
    { dx: 2.8,  dy: 0.65 },
    { dx: 0.65, dy: 1.9 },
    { dx: 3.35, dy: 2.0 },
    { dx: 0.9,  dy: 3.3 },
    { dx: 2.1,  dy: 3.35 },
    { dx: 3.2,  dy: 3.25 }
  ];

  const ponds = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    const spots = fishSpotOffsets.map((off, sIdx) => ({
      id: `fish_${i}_${sIdx}`,
      x: r.x + off.dx,
      y: r.y + off.dy,
      remaining: randomResourceAmount(),
      regenTimer: 0
    }));
    ponds.push({ x: r.x, y: r.y, w: 4, h: 4, spots });
  }

  const forests = [];
  const treeOffsets = [
    { dx: 0.7, dy: 0.8, scale: 1.0 },
    { dx: 2.1, dy: 0.7, scale: 1.12 },
    { dx: 3.3, dy: 1.1, scale: 0.95 },
    { dx: 1.1, dy: 2.1, scale: 1.15 },
    { dx: 2.6, dy: 2.3, scale: 1.05 },
    { dx: 0.8, dy: 3.3, scale: 0.92 },
    { dx: 3.1, dy: 3.4, scale: 1.08 }
  ];

  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    const trees = treeOffsets.map((off, tIdx) => ({
      id: `tree_${i}_${tIdx}`,
      x: r.x + off.dx + (Math.random() - 0.5) * 0.2,
      y: r.y + off.dy + (Math.random() - 0.5) * 0.2,
      scale: off.scale,
      remaining: randomResourceAmount(),
      regenTimer: 0
    }));
    forests.push({ x: r.x, y: r.y, w: 4, h: 4, trees });
  }

  return { tent, stones, ponds, forests };
}