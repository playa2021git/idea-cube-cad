// A–J definitions adapted from https://github.com/playa2021git/mokko-navi-plus
// © 2026 Masaya Kondo (近藤 昌也), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
const T = 12;
const BZ = -(150 / 2 + T / 2); // 背板の奥行位置（-81）
const FZ = 150 / 2 + T / 2; // 前板の奥行位置（+81）
const chamfer = (s) => ({ type: "chamfer", size: s });
const round_ = (s) => ({ type: "round", size: s });
const none = { type: "none", size: 15 };
/* 立てた板の「前上」＝角の番号3 */
const topFront = (cut) => [none, none, none, cut || none];

function side(id, name, h, x, cut) {
  return {
    id,
    name,
    role: "side",
    posture: "side",
    w: 150,
    h,
    bw: 150,
    la: "h",
    pos: [x, h / 2, 0],
    c: topFront(cut),
  };
}
function flat(id, name, w, yTop, x = 0) {
  return {
    id,
    name,
    role: "flat",
    posture: "flat",
    w,
    h: 150,
    bw: 150,
    la: "w",
    pos: [x, yTop - T / 2, 0],
    c: [none, none, none, none],
  };
}
function divi(id, name, h, x, yBot, cut) {
  return {
    id,
    name,
    role: "side",
    posture: "side",
    w: 150,
    h,
    bw: 150,
    la: "h",
    pos: [x, yBot + h / 2, 0],
    c: topFront(cut),
  };
}
function back(id, name, w, yBot, hh = 60, bw = 60) {
  return {
    id,
    name,
    role: "back",
    posture: "front",
    w,
    h: hh,
    bw,
    la: "w",
    pos: [0, yBot + hh / 2, BZ],
    c: [none, none, none, none],
  };
}

/* 寸法のきまり（10作品で共通）
   外はば W → 側板の中心 x=±(W-T)/2 ／ 底板・棚板のはば W-2T ／ 背板のはば W
   高さ H   → 側板の高さ。いちばん上の背板は上端にそろえる（yBot = H-60）
   def が説明書どおりの寸法。スライダーを動かすとここが変わる。 */
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
const q5 = (v) => Math.round(v / 5) * 5;

const WORKS = {
  A: {
    name: "作品例A",
    manual: 1,
    D: 162,
    desc: "2段の本立て。背板が上と下に1枚ずつ。",
    dims: [
      { k: "W", label: "外はば", min: 150, max: 520, step: 2, def: 284 },
      { k: "H", label: "高さ", min: 130, max: 560, step: 5, def: 315 },
      {
        k: "sh",
        label: "棚板の高さ",
        min: 60,
        max: 520,
        step: 5,
        def: 177,
        lim: (d) => [55, d.H - T - 20],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        sh = clamp(d.sh, 52, d.H - T - 20);
      return [
        side("L", "左側板", d.H, -x, chamfer(50)),
        side("R", "右側板", d.H, x, chamfer(50)),
        flat("bo", "底板", iw, 12),
        flat("sh", "棚板", iw, sh),
        back("b1", "背板（下）", d.W, 0),
        back("b2", "背板（上）", d.W, d.H - 60),
      ];
    },
  },

  B: {
    name: "作品例B",
    manual: 1,
    D: 162,
    desc: "背の高い2段。背板が3枚で、縦に長くてもぐらつかない。",
    dims: [
      { k: "W", label: "外はば", min: 150, max: 520, step: 2, def: 194 },
      { k: "H", label: "高さ", min: 200, max: 560, step: 5, def: 390 },
      {
        k: "sh",
        label: "棚板の高さ",
        min: 60,
        max: 520,
        step: 5,
        def: 192,
        lim: (d) => [85, d.H - 85],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        sh = clamp(d.sh, 84, d.H - 84);
      return [
        side("L", "左側板", d.H, -x, chamfer(50)),
        side("R", "右側板", d.H, x, chamfer(50)),
        flat("bo", "底板", iw, 12),
        flat("sh", "棚板", iw, sh),
        back("b1", "背板（下）", d.W, 0),
        back("b2", "背板（中）", d.W, sh - 12),
        back("b3", "背板（上）", d.W, d.H - 60),
      ];
    },
  },

  C: {
    name: "作品例C",
    manual: 1,
    D: 162,
    desc: "真ん中の仕切板で2つに分ける本立て。",
    dims: [
      { k: "W", label: "外はば", min: 150, max: 520, step: 2, def: 286 },
      { k: "H", label: "高さ", min: 150, max: 560, step: 5, def: 280 },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T;
      const b1 = clamp(q5(((d.H - 60) * 120) / 220), 12, d.H - 120);
      return [
        side("L", "左側板", d.H, -x, chamfer(50)),
        side("R", "右側板", d.H, x, chamfer(50)),
        flat("bo", "底板", iw, 12),
        divi("dv", "仕切板", d.H - T, 0, 12, chamfer(50)),
        back("b1", "背板（下）", d.W, b1),
        back("b2", "背板（上）", d.W, d.H - 60),
      ];
    },
  },

  D: {
    name: "作品例D",
    manual: 2,
    D: 162,
    desc: "下は棚、上は仕切りで2つ。角は丸くしてある。",
    dims: [
      { k: "W", label: "外はば", min: 150, max: 520, step: 2, def: 254 },
      { k: "H", label: "高さ", min: 150, max: 560, step: 5, def: 280 },
      {
        k: "sh",
        label: "棚板の高さ",
        min: 60,
        max: 520,
        step: 5,
        def: 155,
        lim: (d) => [55, d.H - 55],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        sh = clamp(d.sh, 52, d.H - 52);
      return [
        side("L", "左側板", d.H, -x, round_(30)),
        side("R", "右側板", d.H, x, round_(30)),
        flat("bo", "底板", iw, 12),
        flat("sh", "棚板", iw, sh),
        divi("dv", "仕切板", d.H - sh, 0, sh, round_(30)),
        back("b1", "背板（下）", d.W, 0),
        back("b2", "背板（上）", d.W, d.H - 60),
      ];
    },
  },

  E: {
    name: "作品例E",
    manual: 2,
    D: 162,
    desc: "底板・棚板・天板が同じ寸法。角の加工はなし。ふたがある形。",
    dims: [
      { k: "W", label: "外はば", min: 150, max: 520, step: 2, def: 214 },
      { k: "H", label: "高さ", min: 150, max: 560, step: 5, def: 280 },
      {
        k: "sh",
        label: "棚板の高さ",
        min: 60,
        max: 520,
        step: 5,
        def: 146,
        lim: (d) => [85, d.H - T - 40],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        sh = clamp(d.sh, 84, d.H - T - 40);
      return [
        side("L", "左側板", d.H, -x, null),
        side("R", "右側板", d.H, x, null),
        flat("bo", "底板", iw, 12),
        flat("sh", "棚板", iw, sh),
        flat("tp", "天板", iw, d.H),
        back("b1", "背板（下）", d.W, 0),
        back("b2", "背板（上）", d.W, sh - 12),
      ];
    },
  },

  F: {
    name: "作品例F",
    manual: 2,
    D: 162,
    desc: "横に長い4つ仕切り。仕切板が3枚ある。",
    dims: [
      { k: "W", label: "外はば", min: 200, max: 580, step: 2, def: 460 },
      { k: "H", label: "高さ", min: 100, max: 400, step: 5, def: 150 },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        n = 3,
        pitch = (iw + T) / (n + 1);
      const ps = [
        side("L", "左側板", d.H, -x, chamfer(30)),
        side("R", "右側板", d.H, x, chamfer(30)),
        flat("bo", "底板", iw, 12),
      ];
      for (let i = 1; i <= n; i++)
        ps.push(
          divi(
            "d" + i,
            "仕切板" + i,
            d.H - T,
            Math.round((i - (n + 1) / 2) * pitch * 2) / 2,
            12,
            chamfer(30),
          ),
        );
      ps.push(back("b1", "背板", d.W, d.H - 60));
      return ps;
    },
  },

  G: {
    name: "作品例G",
    manual: 2,
    D: 174,
    desc: "前板と取っ手が付く持ち運び箱。取っ手だけは細い板を使う。",
    dims: [
      { k: "W", label: "本体の外はば", min: 200, max: 520, step: 2, def: 280 },
      { k: "H", label: "高さ", min: 162, max: 400, step: 5, def: 190 },
      {
        k: "dv",
        label: "仕切板の位置",
        min: -160,
        max: 160,
        step: 5,
        def: 0,
        lim: (d) => [-(d.W - 2 * T) / 2 + 40, (d.W - 2 * T) / 2 - 40],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        dv = clamp(d.dv, -(iw / 2) + 40, iw / 2 - 40);
      return [
        side("L", "左側板", d.H, -x, round_(30)),
        side("R", "右側板", d.H, x, round_(30)),
        flat("bo", "底板", iw, 12),
        divi("dv", "仕切板", d.H - T, dv, 12, round_(30)),
        {
          id: "bk",
          name: "背板",
          role: "back",
          posture: "front",
          w: d.W,
          h: 150,
          bw: 150,
          la: "w",
          pos: [0, 75, BZ],
          c: [none, none, none, none],
        },
        {
          id: "f1",
          name: "前板（下）",
          role: "front",
          posture: "front",
          w: d.W,
          h: 60,
          bw: 60,
          la: "w",
          pos: [0, 30, FZ],
          c: [none, none, none, none],
        },
        {
          id: "f2",
          name: "前板（上）",
          role: "front",
          posture: "front",
          w: d.W,
          h: 60,
          bw: 60,
          la: "w",
          pos: [0, 120, FZ],
          c: [none, none, none, none],
        },
        {
          id: "h1",
          name: "取っ手（左）",
          role: "part",
          posture: "side",
          w: 50,
          h: 20,
          bw: 20,
          la: "w",
          nestBw: 150,
          pos: [-(d.W / 2 + 6), 140, 0],
          c: [none, none, none, none],
          nestKey: "handle",
          nestLabel: "取っ手×2（糸のこ）",
        },
        {
          id: "h2",
          name: "取っ手（右）",
          role: "part",
          posture: "side",
          w: 50,
          h: 20,
          bw: 20,
          la: "w",
          nestBw: 150,
          pos: [d.W / 2 + 6, 140, 0],
          c: [none, none, none, none],
          nestKey: "handle",
        },
      ];
    },
  },

  H: {
    name: "作品例H",
    manual: 2,
    D: 162,
    desc: "下が2つに分かれた2段。背板が3枚。",
    dims: [
      { k: "W", label: "外はば", min: 150, max: 520, step: 2, def: 194 },
      { k: "H", label: "高さ", min: 180, max: 560, step: 5, def: 280 },
      {
        k: "sh",
        label: "棚板の高さ",
        min: 60,
        max: 520,
        step: 5,
        def: 194,
        lim: (d) => [85, d.H - T - 20],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        sh = clamp(d.sh, 84, d.H - T - 20);
      return [
        side("L", "左側板", d.H, -x, chamfer(30)),
        side("R", "右側板", d.H, x, chamfer(30)),
        flat("bo", "底板", iw, 12),
        flat("sh", "棚板", iw, sh),
        divi("dv", "仕切板", sh - 12 - T, 0, 12, null),
        back("b1", "背板（下）", d.W, 0),
        back("b2", "背板（中）", d.W, sh - 60),
        back("b3", "背板（上）", d.W, d.H - 60),
      ];
    },
  },

  I: {
    name: "作品例I",
    manual: 3,
    D: 162,
    desc: "左だけに棚がある、左右で高さの違う作り。",
    dims: [
      { k: "W", label: "外はば", min: 180, max: 520, step: 2, def: 286 },
      { k: "H", label: "高さ", min: 150, max: 560, step: 5, def: 200 },
      {
        k: "dv",
        label: "仕切板の位置",
        min: -160,
        max: 160,
        step: 5,
        def: 0,
        lim: (d) => [-(d.W - 2 * T) / 2 + 70, (d.W - 2 * T) / 2 - 70],
      },
      {
        k: "sh",
        label: "棚板の高さ",
        min: 60,
        max: 520,
        step: 5,
        def: 150,
        lim: (d) => [55, d.H - T - 20],
      },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T;
      const dv = clamp(d.dv, -(iw / 2) + 70, iw / 2 - 70);
      const sw = dv - T / 2 + (d.W / 2 - T),
        sx = (-(d.W / 2 - T) + (dv - T / 2)) / 2;
      const sh = clamp(d.sh, 52, d.H - T - 20);
      return [
        side("L", "左側板", d.H, -x, chamfer(50)),
        side("R", "右側板", d.H, x, chamfer(50)),
        flat("bo", "底板", iw, 12),
        divi("dv", "仕切板", d.H - T, dv, 12, chamfer(50)),
        flat("sh", "棚板", sw, sh, sx),
        back("b1", "背板（下）", d.W, 0),
        back("b2", "背板（上）", d.W, d.H - 60),
      ];
    },
  },

  J: {
    name: "作品例J",
    manual: 3,
    D: 162,
    desc: "横長の箱。右の部屋は前後にもう1枚仕切りが入る。",
    dims: [
      { k: "W", label: "外はば", min: 340, max: 580, step: 2, def: 436 },
      { k: "H", label: "高さ", min: 100, max: 400, step: 5, def: 162 },
    ],
    make(d) {
      const x = (d.W - T) / 2,
        iw = d.W - 2 * T,
        span = 150;
      const dv = d.W / 2 - T - span - T / 2,
        cx = dv + T / 2 + span / 2;
      return [
        side("L", "左側板", d.H, -x, chamfer(30)),
        side("R", "右側板", d.H, x, chamfer(30)),
        flat("bo", "底板", iw, 12),
        divi("dA", "仕切板A", d.H - T, dv, 12, chamfer(30)),
        {
          id: "dB",
          name: "仕切板B",
          role: "front",
          posture: "front",
          w: span,
          h: d.H - T,
          bw: 150,
          la: "h",
          pos: [cx, 12 + (d.H - T) / 2, 6],
          c: [none, none, none, none],
        },
        {
          id: "fr",
          name: "前板",
          role: "front",
          posture: "front",
          w: span,
          h: 60,
          bw: 60,
          la: "w",
          pos: [cx, 42, 75 - T / 2],
          c: [none, none, none, none],
        },
        back("bk", "背板", d.W, d.H - 60),
      ];
    },
  },
};
export { WORKS };
