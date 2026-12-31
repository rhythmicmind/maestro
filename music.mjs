export const banks = {
  Piano: [53, 57, 61, 65, 69, 73, 77, 81],
  Violin: [60, 64, 67, 69, 72, 76, 79, 81],
  Cello: [36, 40, 43, 50, 53, 57, 60, 64, 67],
  Flute: [60, 64, 69, 72, 76, 81],
  Bansuri: [],
  Timpani: [42, 47, 49, 52],
};
export const base = {
  Piano: 60,
  Violin: 60,
  Cello: 48,
  Flute: 60,
  Bansuri: 60,
  Timpani: 36,
};
export function pitch(name, scale, oct, i) {
  const steps = [
    [0, 2, 4, 5, 7, 9, 11],
    [0, 2, 3, 5, 7, 8, 10],
    [0, 2, 4, 7, 9],
    Array.from({ length: 12 }, (_, j) => j),
  ][scale];
  return (
    base[name] +
    12 * (oct + Math.floor(i / steps.length)) +
    steps[i % steps.length]
  );
}
export function label(n) {
  return (
    "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ")[n % 12] + (Math.floor(n / 12) - 1)
  );
}
export const nearest = (name, n) =>
  banks[name].reduce((a, b) => (Math.abs(n - a) <= Math.abs(n - b) ? a : b));
export const clamp = (x) => Math.min(1, Math.max(0, x));
export function gesture(p, aspect, was) {
  const distance = (a, b) =>
    Math.hypot(aspect * (p[a].x - p[b].x), p[a].y - p[b].y);
  return distance(4, 8) < (was ? 0.56 : 0.34) * distance(5, 17);
}
export function lane(x, last) {
  const pos = clamp((x - 0.15) / 0.7) * 8;
  return last >= 0 && Math.abs(pos - last - 0.5) < 0.63
    ? last
    : Math.min(7, Math.floor(pos));
}
