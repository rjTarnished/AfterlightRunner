export const GRAVITY = 1800;
export const JUMP_SPEED = -710;
export function overlaps(a,b) { return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y; }
export function speedAt(distance) { return Math.min(470, 285 + distance * .055); }
export function nextRoof(previous, random = Math.random) {
  const gap = 75 + random() * 55;
  return { x: previous.x + previous.w + gap, w: 650 + random()*350, y: previous.y, gap };
}
