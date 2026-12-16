import Module from "manifold-3d";
import wasmBinary from "manifold-3d/manifold.wasm";
import { calculate, unpack } from "./boolean.js";
let editing = true;
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import {
  createIcons,
  Archive,
  KeyRound,
  CircleHelp,
  Download,
  FolderOpen,
  RotateCcw,
  Terminal,
  ArrowRight,
} from "lucide";
import { layout, solid } from "./model.js";
createIcons({
  icons: {
    Archive,
    KeyRound,
    CircleHelp,
    Download,
    FolderOpen,
    RotateCcw,
    Terminal,
    ArrowRight,
  },
});
const $ = (s) => document.querySelector(s),
  on = (id, fn) => ($(id).onclick = fn);
const renderer = new T.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 8000);
const controls = new OrbitControls(cam, renderer.domElement);
controls.enablePan = false;
controls.minZoom = 0.3;
controls.maxZoom = 6;
const sun = new T.DirectionalLight(0xfff8ee, 2.12);
sun.position.set(-4, 8, 5);
sun.position.multiplyScalar(100);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -420,
  right: 420,
  top: 680,
  bottom: -360,
  near: 1,
  far: 2000,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.45;
sun.shadow.bias = -0.00008;
scene.add(sun, new T.HemisphereLight(0xffffff, 0xd5dfee, 1.72));
const wood = new T.Group(),
  piece = new T.Group();
scene.add(wood, piece);
function clean(group) {
  group.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  group.clear();
}
function mesh(group, geo, color, pos, edge) {
  const obj = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color,
      roughness: 0.74,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  obj.castShadow = obj.receiveShadow = true;
  obj.position.set(...pos);
  obj.add(
    new T.LineSegments(
      new T.EdgesGeometry(geo, 23),
      new T.LineBasicMaterial({
        color: edge,
        transparent: true,
        opacity: 0.53,
      }),
    ),
  );
  group.add(obj);
  return obj;
}
function cabinet(data) {
  clean(wood);
  for (const p of data.panels) {
    let geo = new T.BoxGeometry(...p.size);
    if (
      p.cut &&
      ["chamfer", "round"].includes(p.cut.type) &&
      Number.isFinite(p.cut.size)
    ) {
      const h = p.h / 2,
        r = Math.max(0, Math.min(p.cut.size, h, 70)),
        s = new T.Shape();
      s.moveTo(-75, -h);
      s.lineTo(75, -h);
      s.lineTo(75, h - (p.both ? r : 0));
      if (p.both) {
        if (p.cut.type === "round") s.absarc(75 - r, h - r, r, 0, Math.PI / 2);
        else s.lineTo(75 - r, h);
      }
      s.lineTo(-75 + r, h);
      if (p.cut.type === "round")
        s.absarc(-75 + r, h - r, r, Math.PI / 2, Math.PI);
      else s.lineTo(-75, h - r);
      geo.dispose();
      geo = new T.ExtrudeGeometry(s, { depth: 12, bevelEnabled: false })
        .translate(0, 0, -6)
        .rotateY(Math.PI / 2);
    }
    mesh(wood, geo, p.role === "back" ? 0xc49161 : 0xe7b77e, p.pos, 0x86562f);
  }
}
let key = false,
  data,
  room,
  style = 0,
  color = "#20bcb2",
  part,
  custom = false;
const render = () => renderer.render(scene, cam);
function view(i = 0) {
  const bounds =
    editing || key ? new T.Box3().setFromObject(piece) : testBounds();
  const c = bounds.getCenter(new T.Vector3());
  if (editing && bounds.isEmpty()) c.set(0, 20, 0);
  controls.target.copy(c);
  cam.position.copy(c).add(
    new T.Vector3(
      ...[
        [0.58, editing ? 0.85 : 0.48, 1],
        [0, 0, 1],
        [0, 1, 0.00001],
      ][i],
    )
      .normalize()
      .multiplyScalar(2200),
  );
  cam.zoom = 1;
  controls.update();
  Array.from($("#views").children).forEach((b, n) =>
    b.classList.toggle("active", i === n),
  );
  render();
}
renderer.setSize(210, 210);
for (const work of "ABCDEFGHIJ") {
  const example = layout({ work });
  cabinet(example);
  const size = new T.Box3().setFromObject(wood).getSize(new T.Vector3());
  const m =
    Math.max(
      size.x * 0.88 + size.z * 0.51,
      size.y * 0.9 + size.z * 0.37 + size.x * 0.22,
    ) * 0.56;
  Object.assign(cam, { left: -m, right: m, top: m, bottom: -m });
  cam.updateProjectionMatrix();
  controls.target.set(0, size.y / 2, 0);
  cam.position.set(580, 480 + size.y / 2, 1000);
  controls.update();
  render();
  const btn = document.createElement("button");
  btn.innerHTML =
    "<span>" +
    work +
    '</span><img alt="" src="' +
    renderer.domElement.toDataURL() +
    '">';
  btn.onclick = () => fit(example, false);
  $("#gallery").append(btn);
}
const stage = $("#stage");
stage.append(renderer.domElement);
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
controls.addEventListener("change", render);
function testBounds() {
  const b = new T.Box3().setFromObject(wood);
  if (!editing && !key && ready() && room) {
    const { w, d, h } = items[0];
    b.expandByPoint(new T.Vector3(room.x - w / 2, room.y, room.z - d));
    b.expandByPoint(
      new T.Vector3(
        room.x + w / 2,
        room.y + h + (room.top ? room.h : 0),
        room.z + (room.top ? 0 : d),
      ),
    );
  }
  return b;
}
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h);
  const size = (
    editing || key ? new T.Box3().setFromObject(piece) : testBounds()
  ).getSize(new T.Vector3());
  const span = editing
    ? Math.max(310, size.length() * 1.1)
    : key
      ? Math.max(size.x, size.z, size.y) * 1.45
      : Math.max(
          size.x + 0.54 * size.z,
          size.y + 0.45 * size.z + 0.2 * size.x,
        ) * 1.07;
  const scale = Math.max(span / (w * 0.91), span / Math.max(100, h - 125)) / 2;
  Object.assign(cam, {
    left: -scale * w,
    right: scale * w,
    top: scale * h,
    bottom: -scale * h,
  });
  cam.updateProjectionMatrix();
  render();
}
new ResizeObserver(resize).observe(stage);
Array.from($("#views").children).forEach((b, i) => (b.onclick = () => view(i)));
on("#home", () => {
  resize();
  view(key ? 2 : 0);
});
for (const [id, f] of [
  ["#plus", 1.2],
  ["#minus", 1 / 1.2],
])
  on(id, () => {
    cam.zoom = T.MathUtils.clamp(cam.zoom * f, 0.3, 6);
    cam.updateProjectionMatrix();
    render();
  });
const colors = [
  "#20bcb2",
  "#478de9",
  "#ff9654",
  "#ed7189",
  "#9977df",
  "#465365",
  "#eef1f4",
];
for (const [i, c] of colors.entries()) {
  const b = document.createElement("button");
  b.title = ["ミント", "青", "オレンジ", "ピンク", "紫", "紺", "白"][i];
  b.style.background = c;
  b.classList.toggle("active", !i);
  b.onclick = () => {
    color = c;
    $("#colors .active").className = "";
    b.className = "active";
    keyUpdate();
  };
  $("#colors").append(b);
}
const grid = new T.GridHelper(600, 60, 0x328e97, 0xb5cbdc);
grid.position.y = -0.1;
scene.add(grid);
let M,
  items = [],
  selected = -1,
  serial = 0,
  undo = [],
  redo = [],
  drag = null;
data = layout({ work: "A" });
const names = {
  box: "直方体",
  tube: "円柱",
  cross: "横向き円柱",
  group: "合体",
};
const dimensions = {
  w: "幅",
  d: "奥行き",
  h: "高さ",
  x: "左右",
  y: "前後",
  z: "上げる量",
};
const round = (n) => +n.toFixed(4);
const current = () => items[selected];
const ready = () => items.length === 1 && !items[0].hole;
const value = (k) => $("#p-" + k);
const hint = (s) => ($("#hint").textContent = s);
function mode(which) {
  editing = which === "desk";
  key = which === "key";
  const testing = !editing && !key;
  for (const id of ["palette", "inspector"]) $("#" + id).hidden = !editing;
  for (const id of ["works", "fitPanel", "location", "pull"])
    $("#" + id).hidden = !testing;
  for (const id of ["lesson", "keyTools"]) $("#" + id).hidden = !key;
  for (const id of ["desk", "key", "drawer"])
    $("#" + id).classList.toggle("active", id === which);
  $("form").hidden = testing;
  $("#msg").textContent = $("#command").value = "";
  $("#command").placeholder = key ? "例：穴径を6にして" : "例：幅を100にして";
  $("#empty").hidden = true;
  wood.visible = testing;
  grid.visible = editing;
  piece.position.set(0, 0, 0);
  clean(piece);
}
function geometry(points) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return geo;
}
function draw() {
  clean(piece);
  items.forEach((p, i) => {
    const { positions } = calculate(M, [
      { ...p, hole: false, x: 0, y: 0, z: 0 },
    ]);
    const o = mesh(
      piece,
      geometry(positions),
      p.hole
        ? "#708199"
        : { tube: "#4383d7", cross: "#ff9d53" }[p.kind] || "#20bcb2",
      [p.x, p.z, -p.y],
      i === selected ? 0x002d56 : 0x366b75,
    );
    o.rotation.x = -Math.PI / 2;
    o.userData.index = i;
    const line = o.children[0].material;
    line.opacity = i === selected ? 1 : 0.45;
    if (p.hole) {
      Object.assign(o.material, {
        transparent: true,
        opacity: 0.33,
        depthWrite: false,
        side: T.DoubleSide,
      });
      line.depthTest = false;
      o.children[0].renderOrder = 3;
      o.castShadow = false;
    }
  });
  render();
}
function refresh() {
  const p = current();
  $("#empty").hidden = !!items.length;
  $("#props").disabled = !p;
  $("#undo").disabled = !undo.length;
  $("#redo").disabled = !redo.length;
  $("#split").disabled = !p?.children;
  $("#join").disabled = items.length < 2 || items.every((a) => a.hole);
  $("#download").disabled = $("#try").disabled = !ready();
  $("#keep").classList.toggle("active", !!p && !p.hole);
  $("#hole").classList.toggle("active", !!p?.hole);
  for (const k in dimensions) value(k).value = p ? round(p[k]) : "";
  $("#objects").replaceChildren();
  items.forEach((a, i) => {
    const b = document.createElement("button");
    b.textContent = (a.hole ? "◌ 穴　" : "◆　") + names[a.kind] + " " + a.id;
    if (i === selected) b.className = "active";
    b.onclick = () => {
      selected = i;
      refresh();
    };
    $("#objects").append(b);
  });
  hint(
    ready()
      ? "もう一つ置くか、木工作品で試せます。"
      : "穴にした部分が合体時に削られます。",
  );
  draw();
}
function desk() {
  mode("desk");
  refresh();
  resize();
  view();
}
function snapshot() {
  return { items, selected };
}
function change(next, index) {
  undo.push(snapshot());
  if (undo.length > 80) undo.shift();
  redo = [];
  items = next;
  selected = index;
  refresh();
}
function history(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  ({ items, selected } = from.pop());
  refresh();
}
on("#undo", () => history(undo, redo));
on("#redo", () => history(redo, undo));
function add(kind) {
  const size =
    kind === "box"
      ? [60, 50, 40]
      : kind === "cross"
        ? [30, 60, 30]
        : [40, 40, 50];
  const [w, d, h] = size;
  change(
    [
      ...items,
      {
        kind,
        id: ++serial,
        w,
        d,
        h,
        x: items.length ? 40 : 0,
        y: 0,
        z: 0,
        hole: false,
      },
    ],
    items.length,
  );
}
for (const kind of ["box", "tube", "cross"]) on("#" + kind, () => add(kind));
function patch(values) {
  if (!current()) return;
  const p = { ...current(), ...values };
  if (
    Object.keys(dimensions).some(
      (k) =>
        !Number.isFinite(p[k]) ||
        p[k] > 800 ||
        p[k] < ("xy".includes(k) ? -800 : k === "z" ? 0 : 0.1),
    )
  ) {
    refresh();
    hint("大きさは0.1〜800 mm、底は0以上、左右と前後は±800 mm以内です。");
    return;
  }
  change(
    items.map((a, i) => (i === selected ? p : a)),
    selected,
  );
}
for (const [k, name] of Object.entries(dimensions)) {
  const row = document.createElement("label");
  row.innerHTML =
    "<span>" +
    name +
    '</span><input type="number" step="0.1" id="p-' +
    k +
    '"> mm';
  $("wdh".includes(k) ? "#dims" : "#coords").append(row);
  value(k).onchange = () => patch({ [k]: value(k).valueAsNumber });
}
on("#keep", () => patch({ hole: false }));
on("#hole", () => patch({ hole: true }));
on("#duplicate", () =>
  change([...items, { ...current(), id: ++serial }], items.length),
);
on("#remove", () =>
  change(
    items.filter((_, i) => i !== selected),
    Math.min(selected, items.length - 2),
  ),
);
on("#join", () => {
  try {
    const { bounds, volume } = calculate(M, items);
    const missed =
      items.some((a) => a.hole) &&
      Math.abs(
        calculate(
          M,
          items.filter((a) => !a.hole),
        ).volume - volume,
      ) < 1e-7;
    if (missed) {
      hint("穴が立体と重なっていません。位置を変えてみよう。");
      return;
    }
    change(
      [
        {
          ...bounds,
          original: bounds,
          children: items,
          kind: "group",
          id: ++serial,
          hole: false,
        },
      ],
      0,
    );
  } catch (e) {
    hint(e.message);
  }
});
on("#split", () => {
  const parts = unpack(current()).map((a) => ({ ...a, id: ++serial }));
  change(
    [...items.slice(0, selected), ...parts, ...items.slice(selected + 1)],
    selected,
  );
});
const ray = new T.Raycaster(),
  canvas = renderer.domElement;
function pointer(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(
    new T.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    ),
    cam,
  );
}
canvas.addEventListener(
  "pointerdown",
  (e) => {
    if (!editing || drag || e.button !== 0) return;
    pointer(e);
    const hit = ray.intersectObjects(piece.children, false)[0];
    if (!hit) return;
    e.stopImmediatePropagation();
    selected = hit.object.userData.index;
    canvas.setPointerCapture(e.pointerId);
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -hit.point.y);
    drag = { id: e.pointerId, start: hit.point, plane };
    refresh();
  },
  true,
);
canvas.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId || Math.abs(ray.ray.direction.y) < 0.03)
    return;
  pointer(e);
  const point = ray.ray.intersectPlane(drag.plane, new T.Vector3());
  if (!point) return;
  point.sub(drag.start);
  const x = Math.round(current().x + point.x),
    y = Math.round(current().y - point.z);
  if (Math.abs(x) > 800 || Math.abs(y) > 800 || point.length() < 0.75) return;
  drag.next = { x, y };
  piece.children[selected].position.set(x, current().z, -y);
  value("x").value = x;
  value("y").value = y;
  render();
});
canvas.addEventListener("lostpointercapture", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const next = drag.next;
  drag = null;
  if (next && editing) patch(next);
});
function fit(next, loaded) {
  mode("drawer");
  data = next;
  custom = loaded;
  cabinet(data);
  $("#see").checked = false;
  Array.from($("#gallery").children).forEach((b) =>
    b.classList.toggle("active", b.textContent === data.work),
  );
  $("#room").replaceChildren(
    ...data.rooms.map(
      (r) =>
        new Option(
          "作品 " + data.work + (custom ? "（読込）" : "") + "　" + r.name,
        ),
    ),
  );
  $("#download").disabled = !ready();
  if (ready()) {
    const {
      positions,
      bounds: { x, y, z },
    } = calculate(M, items);
    part = mesh(
      piece,
      geometry(positions).translate(-x, -y, -z),
      color,
      [0, 0, 0],
      0x234457,
    );
    part.rotation.x = -Math.PI / 2;
  }
  $("#measure").textContent = ready()
    ? [items[0].w, items[0].d, items[0].h].map(round).join(" × ") + " mm"
    : "作業台で立体を1つにまとめてから試そう。";
  selectRoom();
}
function selectRoom() {
  room = data.rooms[$("#room").selectedIndex];
  $("#space").textContent =
    "内寸　" + [room.w, room.d, room.h].join(" × ") + " mm（幅・奥行・高さ）";
  $("#pull span").textContent = room.top ? "入れる" : "収納";
  $("#pull span:last-child").textContent = room.top ? "持ち上げる" : "引き出す";
  $("#pull input").value = 100;
  $("#offset").value = 0;
  $("#pull").hidden = $("#testFit").disabled = $("#offset").disabled = !ready();
  place();
  resize();
  view();
}
function place() {
  if (!ready()) {
    $("#report").textContent = "";
    return;
  }
  if (!$("#offset").value || Math.abs(+$("#offset").value) > 800) {
    $("#report").textContent = "左右の移動は±800 mm以内です。";
    return;
  }
  const a = items[0],
    pull = +$("#pull input").value / 100,
    offset = +$("#offset").value;
  piece.position.set(
    room.x + offset,
    room.y + (room.top ? pull * room.h : 0),
    room.z - a.d / 2 + (room.top ? 0 : pull * a.d),
  );
  const gaps = [
    (room.w - a.w) / 2 + offset,
    (room.w - a.w) / 2 - offset,
    room.d - a.d,
    room.h - a.h,
  ].map(round);
  const bad = gaps.some((n) => n < 0);
  part.material.color.set(!pull && bad ? "#fa6446" : color);
  $("#report").textContent = pull
    ? "最後まで入れて、すき間を確認しよう。"
    : (bad
        ? "区画からはみ出します。"
        : gaps.includes(0)
          ? "すき間がない面があります。"
          : "区画内に収まります。") +
      " 残り（mm） " +
      gaps.map((n, i) => ["左", "右", "奥", "上"][i] + n).join(" ／ ") +
      (room.top ? " 上から入れるケースです。" : "");
  render();
}
$("#see").onchange = (e) => {
  for (const o of wood.children) {
    o.material.transparent = e.target.checked;
    o.material.opacity = e.target.checked ? 0.24 : 1;
    o.material.depthWrite = !e.target.checked;
    o.material.needsUpdate = true;
  }
  render();
};
$("#pull input").oninput = $("#offset").oninput = place;
$("#room").onchange = selectRoom;
on("#testFit", () => {
  $("#pull input").value = 0;
  place();
});
for (const id of ["#drawer", "#try"]) on(id, () => fit(data, custom));
on("#desk", desk);
on("#back", desk);
on("#help", () => $("dialog").showModal());
on("#read", () => $("#file").click());
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    fit(layout(JSON.parse(await file.text())), true);
  } catch {
    alert("作品A〜Jの設計JSONを確認してください");
  }
  e.target.value = "";
};
const fields = ["w", "d", "h", "t"],
  input = (k) => $("#n" + k);
function keyUpdate() {
  const [w, d, h, t] = fields.map((k) => input(k).valueAsNumber);
  const err =
    ![w, d, h, t].every(Number.isFinite) ||
    Math.max(w, d, h, t) > 800 ||
    w < 30 ||
    d < 14 ||
    w < d ||
    h < 1 ||
    t < 2 ||
    t > d - 4 ||
    t > w - 15 ||
    t > w * 0.46;
  $("#status").className = err ? "bad" : "";
  $("#status").textContent = err
    ? "幅30以上・縦14〜幅・厚み1以上で、穴を小さくしてください"
    : "✓　穴つきで出力できます";
  $("#download").disabled = err;
  clean(piece);
  if (err) {
    render();
    return;
  }
  part = mesh(
    piece,
    geometry(solid({ w, d, h, t, style, key: true })),
    color,
    [0, 0, 0],
    0x234457,
  );
  part.rotation.x = -Math.PI / 2;
  Array.from($("#styles").children).forEach((b, i) =>
    b.classList.toggle("active", style === i),
  );
  resize();
}
fields.forEach((k, i) => {
  const label = document.createElement("label");
  label.innerHTML =
    "<span>" +
    ["幅", "縦", "厚み", "穴の直径"][i] +
    '</span><input id="n' +
    k +
    '" type="number" step=".1" value="' +
    [60, 30, 3, 5][i] +
    '"> mm';
  $("#fields").append(label);
  input(k).oninput = keyUpdate;
});
["角丸", "四角", "★ 星"].forEach((n, i) => {
  const b = document.createElement("button");
  b.textContent = n;
  b.onclick = () => {
    style = i;
    keyUpdate();
  };
  $("#styles").append(b);
});
on("#key", () => {
  mode("key");
  $("#step").textContent = 2;
  $("#styleLabel").textContent = "形と装飾";
  keyUpdate();
  view(2);
});
$("form").onsubmit = (e) => {
  e.preventDefault();
  const s = $("#command").value.normalize("NFKC").replace(/\s/g, "");
  const hits = [],
    values = {};
  const patterns = key
    ? { w: "幅", d: "縦", h: "厚み", t: "穴径|穴の直径" }
    : {
        w: "幅",
        d: "奥行き?",
        h: "高さ",
        z: "上げる量?",
        x: "左右",
        y: "前後",
      };
  if (!/cm|センチ|メートル|インチ/i.test(s))
    for (const [k, n] of Object.entries(patterns)) {
      const m = s.match(
        new RegExp("(" + n + ")(?:を|は|に)?(-?[0-9]+[.]?[0-9]*)"),
      );
      if (m) {
        hits.push(m[1]);
        if (key) input(k).value = m[2];
        else values[k] = +m[2];
      }
    }
  if (key) {
    ["角丸", "四角", "星"].forEach((n, i) => {
      if (s.includes(n)) {
        style = i;
        hits.push(n);
      }
    });
    keyUpdate();
  } else if (current()) {
    if (s === "穴" || s === "立体") {
      values.hole = s === "穴";
      hits.push(s);
    }
    if (hits.length) patch(values);
  } else hits.length = 0;
  $("#msg").textContent = hits.length
    ? "読み取った項目　" + hits.join("・")
    : "立体を選び、使い方の例を試してください";
};
on("#download", () => {
  let geo;
  if (key) geo = part.geometry;
  else {
    const {
      positions,
      bounds: { x, y, z },
    } = calculate(M, items);
    geo = geometry(positions).translate(-x, -y, -z);
  }
  const stl = new STLExporter().parse(new T.Mesh(geo), { binary: true });
  if (!key) geo.dispose();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([stl], { type: "model/stl" }));
  link.download = (key ? "keyholder" : "idea-cad") + ".stl";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
});
desk();
$("main").inert = true;
$("#empty").textContent = "作業台を準備しています…";
Module({ wasmBinary, locateFile: (path) => path })
  .then((lib) => {
    lib.setup();
    M = lib.Manifold;
    $("main").inert = false;
    $("#empty").textContent = "立体を選んで、作業台に置こう";
  })
  .catch(
    () =>
      ($("#empty").textContent =
        "立体演算の初期化に失敗しました。再読み込みしてください。"),
  );
