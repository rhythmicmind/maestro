import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { banks, pitch, gesture, lane, label, nearest } from "../music.mjs";
test("each playable key resolves to a bundled sample", () => {
  for (const name of Object.keys(banks)) {
    for (const n of banks[name])
      assert.ok(
        existsSync(
          new URL("../samples/" + name + "-" + n + ".mp3", import.meta.url),
        ),
      );
    for (let s = 0; s < 4; s++)
      for (let o = -1; o <= 1; o++)
        for (let i = 0; i < 8; i++) {
          const n = pitch(name, s, o, i);
          assert.ok(banks[name].includes(nearest(name, n)));
          if (i) assert.ok(n > pitch(name, s, o, i - 1));
        }
  }
});
test("scale degrees and octave boundaries", () => {
  assert.equal(label(pitch("Piano", 0, 0, 7)), "C5");
  assert.equal(label(pitch("Cello", 1, 0, 2)), "D♯3");
  assert.equal(pitch("Flute", 2, 0, 5), 72);
  assert.equal(pitch("Violin", 3, 0, 7), 67);
});
test("pitch lanes reject boundary jitter", () => {
  assert.equal(lane(0.501, 3), 3);
  assert.equal(lane(0.499, 4), 4);
  assert.equal(lane(0.54, 3), 4);
  assert.equal(lane(1, -1), 7);
  assert.equal(lane(0, -1), 0);
});
test("pinch opens at a wider threshold than it closes", () => {
  const p = Array.from({ length: 21 }, () => ({ x: 0, y: 0 }));
  p[17].x = 0.2;
  p[8].x = 0.08;
  assert.equal(gesture(p, 1.33, false), false);
  assert.equal(gesture(p, 1.33, true), true);
  p[8].x = 0.04;
  assert.ok(gesture(p, 1, false));
  p[8].x = 0.16;
  assert.ok(!gesture(p, 1, true));
});
