// Coordinates in mm: X right, Y towards the back, Z up. z is bottom elevation.
export function calculate(M, items) {
  const allocated = [];
  function own(m) {
    allocated.push(m);
    return m;
  }
  function build(p) {
    let shape;
    if (p.children) {
      const base = combine(p.children);
      const { min, max } = base.boundingBox();
      shape = own(
        base.translate([
          -(min[0] + max[0]) / 2,
          -(min[1] + max[1]) / 2,
          -min[2],
        ]),
      );
      shape = own(
        shape.scale([p.w, p.d, p.h].map((n, i) => n / (max[i] - min[i]))),
      );
    } else if (p.kind === "box") {
      shape = own(
        own(M.cube([p.w, p.d, p.h], true)).translate([0, 0, p.h / 2]),
      );
    } else {
      const cylinder = own(M.cylinder(1, 0.5, 0.5, 64, true));
      const axial =
        p.kind === "cross" ? own(cylinder.rotate([90, 0, 0])) : cylinder;
      shape = own(own(axial.scale([p.w, p.d, p.h])).translate([0, 0, p.h / 2]));
    }
    return own(shape.translate([p.x, p.y, p.z]));
  }
  function combine(list) {
    const solids = list.filter((p) => !p.hole).map(build);
    if (!solids.length) throw Error("残す立体が必要です");
    const body = solids.length === 1 ? solids[0] : own(M.union(solids));
    const holes = list.filter((p) => p.hole).map(build);
    return holes.length ? own(M.difference([body, ...holes])) : body;
  }
  try {
    const shape = combine(items);
    if (shape.isEmpty() || shape.volume() <= 0)
      throw Error("全体が削られます。穴の位置や寸法を見直そう");
    const { min, max } = shape.boundingBox();
    const [w, d, h] = max.map((n, i) => n - min[i]);
    const x = (max[0] + min[0]) / 2,
      y = (max[1] + min[1]) / 2,
      z = min[2];
    const { triVerts, vertProperties } = shape.getMesh();
    const positions = new Float32Array(triVerts.length * 3);
    triVerts.forEach((v, i) =>
      positions.set(vertProperties.subarray(v * 3, v * 3 + 3), i * 3),
    );
    return { bounds: { w, d, h, x, y, z }, positions, volume: shape.volume() };
  } finally {
    allocated.reverse().forEach((m) => m.delete());
  }
}
export function unpack(p) {
  const a = p.original;
  return p.children.map((q) => {
    const item = { ...q };
    for (const [pos, size] of [
      ["x", "w"],
      ["y", "d"],
      ["z", "h"],
    ]) {
      const scale = p[size] / a[size];
      item[pos] = p[pos] + (q[pos] - a[pos]) * scale;
      item[size] = q[size] * scale;
    }
    return item;
  });
}
