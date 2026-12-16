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
  const bounds = new T.Box3().setFromObject(key ? piece : wood);
  const c = bounds.getCenter(new T.Vector3());
  if (!key) c.z += 38;
  controls.target.copy(c);
  cam.position.copy(c).add(
    new T.Vector3(
      ...[
        [0.58, 0.48, 1],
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
  btn.onclick = () => start(example);
  $("#gallery").append(btn);
}
const stage = $("#stage");
stage.append(renderer.domElement);
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
controls.addEventListener("change", render);
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h);
  const size = new T.Box3()
    .setFromObject(key ? piece : wood)
    .getSize(new T.Vector3());
  const span = key
    ? Math.max(size.x, size.z, size.y) * 1.45
    : Math.max(size.x + 130, size.y + 165);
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
on("#home", () => view(key ? 2 : 0));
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
    update();
  };
  $("#colors").append(b);
}
const fields = ["w", "d", "h", "t"],
  input = (k) => $("#n" + k);
function max(k) {
  return Math.floor((room[k] - 2) * 10) / 10;
}
function selectRoom() {
  room = data.rooms[$("#room").selectedIndex];
  $("#space").textContent =
    "内寸　" + [room.w, room.d, room.h].join(" × ") + " mm（幅・奥行・高さ）";
  $("#pull span").textContent = room.top ? "入れる" : "収納";
  $("#pull span:last-child").textContent = room.top ? "持ち上げる" : "引き出す";
  const values = key
    ? [60, 30, 3, 5]
    : [max("w"), max("d"), Math.min(82, max("h")), 2.4];
  fields.forEach((k, i) => (input(k).value = values[i]));
  update();
  resize();
  view(key ? 2 : 0);
}
function start(next, isKey = false, loaded = false) {
  data = next;
  custom = loaded;
  key = isKey;
  $("#location").hidden = $("#pull").hidden = $("#works").hidden = key;
  wood.visible = !key;
  $("#lesson").hidden = !key;
  $("#key").classList.toggle("active", key);
  $("#drawer").classList.toggle("active", !key);
  $("#step").textContent = key ? 2 : 3;
  $("#msg").textContent = $("#command").value = "";
  $("#command").placeholder = key ? "例：穴径を6にして" : "例：幅を180にして";
  $("#styleLabel").textContent = key ? "形と装飾" : "引き出しの形";
  Array.from($("#gallery").children).forEach((b) =>
    b.classList.toggle("active", b.textContent === data.work),
  );
  cabinet(data);
  $("#room").innerHTML = data.rooms
    .map(
      (r) =>
        "<option>作品 " +
        data.work +
        (custom ? "（読込）" : "") +
        "　" +
        r.name +
        "</option>",
    )
    .join("");
  $("#fields").innerHTML = "";
  fields.forEach((k, i) => {
    const label = document.createElement("label");
    const name = (
      key
        ? ["幅", "縦", "厚み", "穴の直径"]
        : ["幅", "奥行き", "高さ", "壁・底厚"]
    )[i];
    label.innerHTML =
      "<span>" +
      name +
      '</span><input type="number" step="0.1" id="n' +
      k +
      '" aria-label="' +
      name +
      '">' +
      (!key && i < 3
        ? '<button type="button">最大' + name + "</button>"
        : "<em></em>");
    $("#fields").append(label);
    input(k).oninput = update;
    if (label.querySelector("button"))
      label.querySelector("button").onclick = () => {
        input(k).value = max(k);
        update();
      };
  });
  style = 0;
  $("#styles").innerHTML = "";
  (key ? ["角丸", "四角", "★ 星"] : ["指かけ", "シンプル", "仕切り"]).forEach(
    (name, i) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => {
        style = i;
        update();
      };
      $("#styles").append(b);
    },
  );
  selectRoom();
}
function place() {
  if (!part) return;
  const pull = +$("#pull input").value / 100;
  const d = +input("d").value;
  piece.position.set(
    ...(key
      ? [0, 0, 0]
      : [
          room.x,
          room.y + (room.top ? pull * room.h : 0),
          room.z - d / 2 + (room.top ? 0 : pull * d),
        ]),
  );
  render();
}
function update() {
  Array.from($("#styles").children).forEach((b, i) =>
    b.classList.toggle("active", style === i),
  );
  const [w, d, h, t] = fields.map((k) => +input(k).value);
  const warn = key
    ? w < 30 ||
      d < 14 ||
      w < d ||
      h < 1 ||
      t < 2 ||
      t > d - 4 ||
      t > w - 15 ||
      t > w * 0.46
      ? "幅30以上・縦14〜幅・厚み1以上で、穴を小さくしてください"
      : ""
    : t < 1 ||
        w <= t * (style === 2 ? 4 : 2) + 3 ||
        d <= 2 * t + 3 ||
        h <= t + 3
      ? "厚みは1 mm以上で、箱より小さくしてください"
      : "";
  const err = fields.some((k) => !Number.isFinite(+input(k).value))
    ? "数字を確認してください"
    : Math.max(w, d, h, t) > 800
      ? "800 mm以内で入力してください"
      : warn;
  const excess = key
    ? []
    : ["w", "d", "h"].filter((k) => +input(k).value > max(k));
  const status = $("#status");
  status.className = err || excess.length ? "bad" : "";
  status.textContent =
    err ||
    (excess.length
      ? "すき間不足　" +
        excess
          .map(
            (k) =>
              ({ w: "幅", d: "奥行き", h: "高さ" })[k] + "は" + max(k) + "まで",
          )
          .join("、")
      : key
        ? "✓　穴つきで出力できます"
        : room.top
          ? "✓　上から入れるケースです"
          : "✓　すき間を残して収まります");
  $("#download").disabled = !!err || !!excess.length;
  clean(piece);
  part = null;
  if (err) {
    render();
    return;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute(solid({ w, d, h, t, style, key }), 3),
  );
  geo.computeVertexNormals();
  part = mesh(
    piece,
    geo,
    excess.length ? "#ff624b" : color,
    [0, 0, 0],
    0x234457,
  );
  part.rotation.x = -Math.PI / 2;
  place();
  if (key) resize();
}
$("#pull input").oninput = place;
$("#room").onchange = selectRoom;
on("#key", () => start(data, true, custom));
on("#drawer", () => start(data, false, custom));
on("#help", () => $("dialog").showModal());
on("#read", () => $("#file").click());
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    start(layout(JSON.parse(await file.text())), false, true);
  } catch {
    $("#msg").textContent = "作品A〜Jの設計JSONを確認してください";
    alert($("#msg").textContent);
  }
  e.target.value = "";
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  const s = $("#command").value.normalize("NFKC").replace(/\s/g, "");
  let hits = [];
  const names = key
    ? ["幅", "縦", "厚み", "穴径|穴の直径"]
    : ["幅", "奥行き?", "高さ", "壁の厚み|厚み|壁厚|底厚|肉厚"];
  if (!/cm|センチ|メートル|インチ|[+\-]/i.test(s))
    names.forEach((n, i) => {
      const m = s.match(
        new RegExp("(?:" + n + ")(?:を|は|に)?([0-9]+[.]?[0-9]*)"),
      );
      if (m || (!key && i < 3 && new RegExp("最大" + n).test(s))) {
        input(fields[i]).value = m ? +m[1] : max(fields[i]);
        hits.push(n.split("|")[0]);
      }
    });
  (key ? ["角丸", "四角", "星"] : ["指かけ", "シンプル", "仕切り"]).forEach(
    (n, i) => {
      if (s.includes(n)) {
        style = i;
        hits.push(n);
      }
    },
  );
  $("#msg").textContent = hits.length
    ? "反映した項目　" + hits.join("・")
    : "「使い方」の指示例を試してください";
  update();
};
on("#download", () => {
  const stl = new STLExporter().parse(new T.Mesh(part.geometry), {
    binary: true,
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([stl], { type: "model/stl" }));
  link.download =
    (key ? "keyholder" : "drawer-" + data.work) +
    "-" +
    fields
      .slice(0, 3)
      .map((k) => input(k).value)
      .join("x") +
    "mm.stl";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
});
start(layout({ work: "E" }));
