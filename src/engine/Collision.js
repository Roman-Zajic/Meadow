export function rectsOverlap(a, b, pad = 0) {
  return !(
    a.x + a.w + pad <= b.x ||
    b.x + b.w + pad <= a.x ||
    a.y + a.h + pad <= b.y ||
    b.y + b.h + pad <= a.y
  );
}

export function isCircleBoxColliding(px, py, radius, boxes) {
  const pBox = { x: px - radius, y: py - radius, w: radius * 2, h: radius * 2 };
  for (const b of boxes) {
    if (rectsOverlap(pBox, b, 0)) return true;
  }
  return false;
}