import { getTentDoorTile } from './TentLayoutSystem.js';

export function findClosestInteractable(state) {
  if (state.arrange.active) {
    state.highlightedTarget = null;
    return null;
  }

  const p = state.player;
  const candidates = [];

  if (state.location === 'tent') {
    const door = getTentDoorTile(state.tentSize);
    candidates.push({
      type: 'exit',
      label: 'Exit Tent (E)',
      x: door.x + 0.5,
      y: door.y + 0.65,
      range: 0.95
    });

    for (const obj of state.tentObjects) {
      const cx = obj.x + obj.w * 0.5;
      const cy = obj.y + obj.h * 0.5;
      if (obj.type === 'bed') {
        candidates.push({ type: 'bed', ref: obj, label: 'Rest on Bed (E)', x: cx, y: cy, range: 1.35 });
      } else if (obj.type === 'chest') {
        candidates.push({ type: 'container', ref: obj, label: 'Open Chest (E)', x: cx, y: cy, range: 1.25 });
      } else if (obj.type === 'craft') {
        candidates.push({ type: 'craft', ref: obj, label: 'Crafting Table (E)', x: cx, y: cy, range: 1.25 });
      }
    }
  } else if (state.world) {
    const t = state.world.tent;
    candidates.push({
      type: 'tent',
      ref: t,
      label: 'Enter Tent (E)',
      x: t.x + 1.0,
      y: t.y + 2.15,
      range: 1.15
    });

    for (const s of state.world.stones) {
      if (s.remaining > 0) {
        candidates.push({
          type: 'stone',
          ref: s,
          label: `Mine Stone (E) [${s.remaining}]`,
          x: s.x + 1.0,
          y: s.y + 1.0,
          range: 1.7
        });
      }
    }

    for (const forest of state.world.forests) {
      for (const tree of forest.trees) {
        if (tree.remaining > 0) {
          candidates.push({
            type: 'tree',
            ref: tree,
            label: `Chop Tree (E) [${tree.remaining}]`,
            x: tree.x,
            y: tree.y,
            range: 1.2
          });
        }
      }
    }

    // Fish Ponds (distance to nearest shoreline edge)
    for (const pond of state.world.ponds) {
      const nx = Math.max(pond.x, Math.min(p.x, pond.x + pond.w));
      const ny = Math.max(pond.y, Math.min(p.y, pond.y + pond.h));
      candidates.push({
        type: 'pond',
        ref: pond,
        label: 'Fish (E)',
        x: nx,
        y: ny,
        range: 1.15
      });
    }
  }

  let closest = null;
  let bestDist = Infinity;

  for (const c of candidates) {
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d <= c.range && d < bestDist) {
      bestDist = d;
      closest = c;
    }
  }

  state.highlightedTarget = closest;
  return closest;
}