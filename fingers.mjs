// A palm facing the webcam plays five fixed keys on its side of the mirror.
export const tips = [4, 8, 12, 16, 20];
export function fingerBoard() {
  const slots = [null, null];
  function reset() { slots.fill(null); }
  function read(hands, aspect, time, swap = false) {
    const used = new Set();
    const marks = [];
    for (let s = 0; s < 2; s++)
      if (slots[s] && time - slots[s].time > 145) slots[s] = null;
    for (const p of hands) {
      const x = 1 - p[9].x;
      let side = Number(x >= 0.5);
      // Keep a nearby palm assigned through small movements at the centre.
      if (Math.abs(x - 0.5) < 0.07 &&
          Math.abs(x - (slots[1-side]?.x ?? 2)) < Math.abs(x - (slots[side]?.x ?? 2)))
        side = 1 - side;
      if (used.has(side)) continue;
      used.add(side);
      const distance = (i, j) => Math.hypot((p[i].x-p[j].x)*aspect, p[i].y-p[j].y);
      const width = distance(5, 17);
      if (width < 0.045) continue;
      const state = slots[side] ??= { down: new Set(), armed: new Set() };
      state.x = x;
      state.time = time;
      tips.forEach((tip, j) => {
        const key = (side !== Number(swap)) ? 5+j : 4-j;
        // A thumb folds across the palm. Other tips fold toward the wrist.
        const reach = j === 0 ? distance(4,17) / width :
          (distance(tip,0) - distance(tip-2,0)) / width;
        const open = reach > (j === 0 ? 1.08 : 0.22);
        const bent = reach < (j === 0 ? 0.87 : 0.035);
        if (open) {
          state.armed.add(key);
          state.down.delete(key);
        } else if (bent && state.armed.has(key)) state.down.add(key);
        marks.push({point:p[tip], key, active:state.down.has(key), armed:state.armed.has(key)});
      });
    }
    return { marks, notes:slots.flatMap(slot => slot ? [...slot.down] : []) };
  }
  return {read, reset};
}
