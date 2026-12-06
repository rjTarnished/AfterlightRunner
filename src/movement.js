export const MOVES = Object.freeze({
  jump: { impulse: 730, gravity: 1700, label: 'HIGH JUMP' },
  hop: { impulse: 440, gravity: 1700, label: 'QUICK HOP' },
  vault: { impulse: 570, gravity: 1700, label: 'HOP OVER' },
});
export function flightTime(move) { return 2 * MOVES[move].impulse / MOVES[move].gravity; }
export function heightAt(move, time) {
  const { impulse, gravity } = MOVES[move];
  return Math.max(0, impulse * time - .5 * gravity * time * time);
}
export function frameAt(move, time, count) {
  return Math.min(count - 1, Math.max(0, Math.floor(time / flightTime(move) * count)));
}
