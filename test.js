import assert from "node:assert/strict";
import { layout, solid } from "./model.js";
function check(arr, dims) {
  const edges = new Map();
  let volume = 0;
  for (let i = 0; i < arr.length; i += 9) {
    const pts = [0, 3, 6].map((j) => arr.slice(i + j, i + j + 3));
    const [[a, b, c], [d, e, f], [g, h, k]] = pts;
    volume +=
      (a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g)) / 6;
    pts.forEach((p, j) => {
      const q = pts[(j + 1) % 3];
      assert.notDeepEqual(p, q);
      const key = p + ">" + q;
      assert(!edges.has(key));
      edges.set(key, true);
    });
  }
  for (let edge of edges.keys())
    assert(edges.has(edge.split(">").reverse().join(">")));
  assert(volume > 0);
  dims.forEach((v, i) => {
    const a = arr.filter((_, j) => j % 3 === i);
    assert(Math.abs(Math.max(...a) - Math.min(...a) - v) < 0.02);
  });
}
for (const work of "ABCDEFGHIJ") {
  const { rooms } = layout({ work });
  for (const room of rooms)
    for (const style of [0, 1, 2]) {
      const w = room.w - 2,
        d = room.d - 2,
        h = Math.min(room.h - 2, 82);
      check(solid({ w, d, h, t: 2.4, style }), [w, d, h]);
    }
}
for (const style of [0, 1, 2])
  check(solid({ w: 60, d: 30, h: 3, t: 5, key: true, style }), [
    60,
    30,
    style === 2 ? 3.8 : 3,
  ]);
assert.equal(
  layout({ work: "A", dims: { W: 300 }, off: { sh: [0, 10, 0] } }).rooms[0].h,
  163,
);
assert.equal(layout({ work: "F", removedParts: ["d1"] }).rooms.length, 3);
for (const [w, d, h, t] of [
  [150, 100, 40, 12],
  [32, 32, 17, 13],
  [199.3, 121.2, 60.5, 1.6],
])
  check(solid({ w, d, h, t, style: 0 }), [w, d, h]);
for (const [w, d, h, t] of [
  [30, 30, 3, 12],
  [45, 15, 2, 6],
  [65, 25, 3, 5],
])
  check(solid({ w, d, h, t, style: 2, key: true }), [w, d, h + 0.8]);
