import { WORKS } from "./works.js";
import { ShapeUtils, Vector2 } from "three";
export function layout({
  work,
  dims = {},
  off = {},
  removedParts = [],
  handle,
  corner,
  cornerBoth,
}) {
  if (
    !/^[A-J]$/.test(work) ||
    typeof work !== "string" ||
    !Array.isArray(removedParts)
  )
    throw Error();
  const spec = WORKS[work],
    d = {};
  for (const { k, def } of spec.dims) {
    const n = dims[k] ?? def;
    if (!Number.isFinite(n) || Math.abs(n) > 800) throw Error();
    d[k] = n;
  }
  const panels = spec
    .make(d)
    .filter(
      (p) =>
        !removedParts.includes(p.id) &&
        !(work === "D" && p.id === "dv" && removedParts.includes("sh")) &&
        !(work === "I" && p.id === "sh" && removedParts.includes("dv")) &&
        !(handle && p.role === "part"),
    )
    .map((p) => {
      const size =
        p.posture === "flat"
          ? [p.w, 12, p.h]
          : p.posture === "side"
            ? [12, p.h, p.w]
            : [p.w, p.h, 12];
      const pos = p.pos.map((v, i) => v + (off[p.id]?.[i] ?? 0));
      if (
        !pos.every((v) => Number.isFinite(v) && Math.abs(v) < 1000) ||
        Math.min(...size) <= 0
      )
        throw Error();
      const [l, b, a] = pos.map((v, i) => v - size[i] / 2),
        [r, t, z] = pos.map((v, i) => v + size[i] / 2);
      return {
        ...p,
        size,
        pos,
        l,
        b,
        a,
        r,
        t,
        z,
        cut: p.c[3].type === "none" ? null : (corner ?? p.c[3]),
        both: work === "G" && cornerBoth,
      };
    });
  const rooms = [];
  for (const f of panels.filter((p) => p.posture === "flat" && p.id !== "tp")) {
    const y = f.t,
      above = panels.filter((p) => p.t > y && p.z > f.a && p.a < f.z);
    const cuts = [
      f.l,
      f.r,
      ...above
        .filter((p) => p.posture !== "flat" && p.b <= y)
        .flatMap((p) => [p.l, p.r])
        .filter((x) => x > f.l && x < f.r),
    ].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const l = cuts[i - 1],
        r = cuts[i],
        w = r - l;
      if (w < 20) continue;
      const across = above.filter((p) => p.l < r && p.r > l);
      const depths = [
        f.a,
        f.z,
        ...across
          .filter((p) => p.b <= y)
          .flatMap((p) => [p.a, p.z])
          .filter((z) => z > f.a && z < f.z),
      ].sort((a, b) => b - a);
      for (let j = 1; j < depths.length; j++) {
        const z = depths[j - 1],
          a = depths[j],
          depth = z - a;
        if (depth < 18) continue;
        const obstacles = across.filter((p) => p.a < z && p.z > a);
        const h =
          Math.min(
            ...obstacles.map((p) => p.b),
            Math.max(...panels.map((p) => p.t)),
          ) - y;
        const top = panels.some(
          (p) => p.r > l && p.l < r && p.a >= z && p.b <= y && p.t > y,
        );
        if (h >= 15 && !(top && obstacles.length))
          rooms.push({
            x: (l + r) / 2,
            y,
            z,
            w,
            d: depth,
            h,
            top,
            name:
              (f.id === "bo" ? "下段" : "上段") +
              (cuts.length > 2
                ? "・左から" +
                  (1 +
                    new Set(
                      rooms
                        .filter((q) => q.y === y && q.x < (l + r) / 2)
                        .map((q) => q.x),
                    ).size) +
                  "列目"
                : "") +
              (depths.length > 2
                ? rooms.some((q) => q.y === y && q.x === (l + r) / 2)
                  ? " 奥"
                  : " 手前"
                : ""),
          });
      }
    }
  }
  if (!rooms.length) throw Error();
  return { panels, rooms, work };
}

// XY is the print bed. Keep shared vertices identical on both sides of every seam.
export function solid({ w, d, h, t, style, key }) {
  const faces = [];
  function cap(outer, holes, z, up = true) {
    const rings = [outer, ...holes].map((r) =>
      r.map(([x, y]) => new Vector2(x, y)),
    );
    const points = rings.flat().map((p) => [p.x, p.y, z]);
    for (const tri of ShapeUtils.triangulateShape(rings[0], rings.slice(1))) {
      faces.push(...(up ? tri : tri.reverse()).map((i) => points[i]));
    }
  }
  function quad(a, b, c, d) {
    faces.push(a, b, c, a, c, d);
  }
  function walls(r, z, top) {
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length];
      quad([...p, z], [...q, z], [...q, top], [...p, top]);
    });
  }
  if (key) {
    const r = style === 1 ? 2 : d * 0.35;
    const outer = [],
      hole = [],
      badge = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 16; j++) {
        const a = ((i + j / 16) * Math.PI) / 2;
        outer.push([
          (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(a),
          (i < 2 ? 1 : -1) * (d / 2 - r) + r * Math.sin(a),
        ]);
      }
    for (let i = 0; i < 64; i++) {
      const a = (-i * Math.PI) / 32;
      hole.push([
        -w / 2 + 3 + t / 2 + (Math.cos(a) * t) / 2,
        (Math.sin(a) * t) / 2,
      ]);
    }
    if (style === 2)
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 5,
          radius = Math.min(d * 0.36, (w - t - 6) * 0.38) * (i % 2 ? 0.45 : 1);
        badge.push([(t + 2) / 2 + radius * Math.cos(a), radius * Math.sin(a)]);
      }
    walls(outer, 0, h);
    walls(hole, 0, h);
    cap(outer, [hole], 0, false);
    cap(outer, badge.length ? [hole, badge] : [hole], h);
    if (badge.length) {
      walls(badge, h, h + 0.8);
      cap(badge, [], h + 0.8);
    }
  } else {
    const x = w / 2,
      y = d / 2;
    const rectangle = (a, b, c) => [
      [a, -c],
      [b, -c],
      [b, c],
      [a, c],
    ];
    const outer = rectangle(-x, x, y);
    const cavities =
      style === 2
        ? [rectangle(-x + t, -t / 2, y - t), rectangle(t / 2, x - t, y - t)]
        : [rectangle(-x + t, x - t, y - t)];
    cap(outer, [], 0, false);
    for (const inner of cavities) cap(inner, [], t);
    if (style !== 0) {
      walls(outer, 0, h);
      for (const inner of cavities) walls([...inner].reverse(), t, h);
      if (style === 1) cap(outer, cavities, h);
      else {
        const [a, b] = cavities;
        cap([outer[0], outer[1], b[1], b[0], a[1], a[0]], [], h);
        cap([outer[2], outer[3], a[3], a[2], b[3], b[2]], [], h);
        cap([outer[3], outer[0], a[0], a[3]], [], h);
        cap([outer[1], outer[2], b[2], b[1]], [], h);
        cap([a[1], b[0], b[3], a[2]], [], h);
      }
    } else {
      const inner = cavities[0],
        r = Math.min(22, w * 0.26, h * 0.42, (x - t) * 0.85, h - t - 0.5);
      const lip = [[-x, h]];
      for (let i = 0; i <= 32; i++)
        lip.push([
          -r * Math.cos((i * Math.PI) / 32),
          h - r * Math.sin((i * Math.PI) / 32),
        ]);
      lip.push([x, h]);
      function front(ring, z, inward) {
        const [[a, b], [c]] = ring;
        const points = [[a, z], [c, z], ...lip.slice(1, -1).reverse()];
        points.splice(2, 0, [c, h]);
        points.push([a, h]);
        const start = faces.length;
        cap(points, [], b, !inward);
        for (let i = start; i < faces.length; i++) {
          const [X, Z, Y] = faces[i];
          faces[i] = [X, Y, Z];
        }
        for (let i = 1; i < 4; i++) {
          const p = ring[i],
            q = ring[(i + 1) % 4];
          quad([...p, z], [...q, z], [...q, h], [...p, h]);
          if (inward) {
            const last = faces.splice(-6);
            faces.push(...last.reverse());
          }
        }
      }
      front(outer, 0, false);
      front(inner, t, true);
      const rim = (ring) => [
        [...ring[0], h],
        ...lip.slice(1, -1).map(([X, Z]) => [X, ring[0][1], Z]),
        ...ring.slice(1).map((p) => [...p, h]),
      ];
      const a = rim(outer),
        b = rim(inner);
      a.forEach((p, i) => {
        const j = (i + 1) % a.length;
        quad(p, a[j], b[j], b[i]);
      });
    }
  }
  return faces.flat();
}
