export function getSolidBoxes(location, world, tentObjects = []) {
  if (location === 'tent') {
    return (tentObjects || []).map((obj) => ({
      x: obj.x + 0.05,
      y: obj.y + 0.05,
      w: Math.max(0.2, obj.w - 0.1),
      h: Math.max(0.2, obj.h - 0.1)
    }));
  }

  if (!world) return [];
  const boxes = [];
  boxes.push({ x: world.tent.x + 0.08, y: world.tent.y + 0.08, w: 1.84, h: 1.84 });

  for (const patch of world.stones) {
    for (const r of patch.rocks) {
      boxes.push({ x: r.x - 0.26, y: r.y - 0.18, w: 0.52, h: 0.36 });
    }
  }
  for (const p of world.ponds) {
    boxes.push({ x: p.x + 0.1, y: p.y + 0.1, w: p.w - 0.2, h: p.h - 0.2 });
  }
  for (const f of world.forests) {
    for (const t of f.trees) {
      boxes.push({ x: t.x - 0.22, y: t.y - 0.18, w: 0.44, h: 0.36 });
    }
  }
  for (const patch of world.herbs || []) {
    for (const h of patch.bushes) {
      boxes.push({ x: h.x - 0.2, y: h.y - 0.14, w: 0.4, h: 0.28 });
    }
  }
  for (const patch of world.hunting || []) {
    for (const a of patch.animals) {
      boxes.push({ x: a.x - 0.2, y: a.y - 0.14, w: 0.4, h: 0.28 });
    }
  }
  return boxes;
}