// Petra's rock-cut landmarks, drawn in code and put on the map: the Royal Tombs and the Theater.
// Positions are from OpenStreetMap. Dimensions checked on 2026-12-27:
// Urn Tomb 16.49 m wide and 26 m high: https://universes.art/en/art-destinations/jordan/petra/royal-tombs/urn-tomb-2
// Silk Tomb 10.8 m wide and 19 m high: https://visitpetra.jo/en/Location/118
// Corinthian Tomb 27.55 m wide and 28 m high: https://www.visitpetra.jo/en/Location/117
// Palace Tomb 49 m wide and 46 m high: https://pdtra.gov.jo/EN/ListDetails/Historical_Location/1234/12
// Theater shape and 6,000 seats: https://www.visitpetra.jo/en/Location/8 and OpenStreetMap way 41022807.
// Details and colors are simplified from https://commons.wikimedia.org/wiki/File:Nabataean_Royal_Tombs,_Petra.jpg
// and https://commons.wikimedia.org/wiki/File:Amphitheatre,_Petra,_Jordan1.jpg
// Run with: node site/scripts/art/petra.mjs GITHUB_USERNAME [royal-tombs|theater]. Run it after npm run new.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin } = Math, folder = fileURLToPath(new URL("../../../places/jo/petra/", import.meta.url));
const by = process.argv[2], wanted = process.argv[3], KY = 111320, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/petra.mjs";
if (!by) throw new Error("Give your GitHub username.");
const place = JSON.parse(readFileSync(`${folder}place.json`, "utf8")), scene = JSON.parse(readFileSync(`${folder}scene.json`, "utf8"));
const ground = groundFrom(scene.hills), center = place.center;
const en = ([lat, lon]) => [(lon - center[1]) * KY * cos((center[0] * PI) / 180), (lat - center[0]) * KY];
const groundAt = ([lat, lon]) => { const [e, n] = en([lat, lon]); return ground([e * 2, n * 2]); };
const es = (bearing) => [sin((bearing * PI) / 180), -cos((bearing * PI) / 180)]; // east, south
const geo = (at, origin) => { const [e, n] = en(at), [oe, on] = en(origin); return [e - oe, -(n - on)]; }; // east, south from origin
const move = (c, u, k) => [c[0] + u[0] * k, c[1] + u[1] * k];
const xy = (c, u, f, along, out) => [c[0] + u[0] * along + f[0] * out, c[1] + u[1] * along + f[1] * out];
const p3 = (x, y, z) => [x, y, z];

/** A box whose width runs along u and depth along f. Coordinates are east, up, south. */
function obox(s, m, c, u, f, width, depth, y0, y1) {
  const a = xy(c, u, f, -width / 2, -depth / 2), b = xy(c, u, f, width / 2, -depth / 2), d = xy(c, u, f, width / 2, depth / 2), e = xy(c, u, f, -width / 2, depth / 2);
  const low = [a, b, d, e].map(([x, z]) => p3(x, y0, z)), high = [a, b, d, e].map(([x, z]) => p3(x, y1, z));
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; s.quad(m, low[i], low[n], high[n], high[i]); }
  s.quad(m, high[0], high[1], high[2], high[3]); s.quad(m, low[3], low[2], low[1], low[0]);
}

/** A triangular prism, its ridge across the middle of a facade. */
function pediment(s, m, c, u, f, width, depth, y0, y1) {
  for (const out of [-depth / 2, depth / 2]) {
    const l = xy(c, u, f, -width / 2, out), r = xy(c, u, f, width / 2, out), mid = xy(c, u, f, 0, out);
    s.tri(m, p3(l[0], y0, l[1]), p3(r[0], y0, r[1]), p3(mid[0], y1, mid[1]));
  }
  const lf = xy(c, u, f, -width / 2, depth / 2), lb = xy(c, u, f, -width / 2, -depth / 2), rf = xy(c, u, f, width / 2, depth / 2), rb = xy(c, u, f, width / 2, -depth / 2), mf = xy(c, u, f, 0, depth / 2), mb = xy(c, u, f, 0, -depth / 2);
  s.quad(m, p3(lb[0], y0, lb[1]), p3(lf[0], y0, lf[1]), p3(mf[0], y1, mf[1]), p3(mb[0], y1, mb[1]));
  s.quad(m, p3(rf[0], y0, rf[1]), p3(rb[0], y0, rb[1]), p3(mb[0], y1, mb[1]), p3(mf[0], y1, mf[1]));
  s.quad(m, p3(lb[0], y0, lb[1]), p3(rb[0], y0, rb[1]), p3(rf[0], y0, rf[1]), p3(lf[0], y0, lf[1]));
}

/** A small vertical round body. */
/** A rock backing with an uneven, sloping top. Heights are absolute model heights at its four corners. */
function crag(s, m, c, u, f, width, depth, y0, tops) {
  const a = xy(c, u, f, -width / 2, -depth / 2), b = xy(c, u, f, width / 2, -depth / 2), d = xy(c, u, f, width / 2, depth / 2), e = xy(c, u, f, -width / 2, depth / 2);
  const low = [a, b, d, e].map(([x, z]) => p3(x, y0, z)), high = [a, b, d, e].map(([x, z], i) => p3(x, tops[i], z));
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; s.quad(m, low[i], low[n], high[n], high[i]); }
  s.tri(m, high[0], high[1], high[2]); s.tri(m, high[0], high[2], high[3]);
}

function lathe(s, m, c, rings, n = 10) {
  const pts = rings.map(([y, r]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [c[0] + r * cos(a), y, c[1] + r * sin(a)]; }));
  s.skin(m, pts, { base: true });
}

function royalTombs() {
  const s = shape(), STONE = "stone #c98865", LIGHT = "stone #d5a77e", DARKSTONE = "stone #a96c54", RED = "stone #b86f55", BAND = "stone #d0b088", DOOR = "paint #3f2b25";
  const urnLine = [[30.3274374, 35.449227], [30.3276646, 35.449297]], silkLine = [[30.3279916, 35.4492462], [30.328086, 35.4492752]], corinthianLine = [[30.3284074, 35.4495082], [30.328648, 35.4495824]], palaceLine = [[30.3288925, 35.4498477], [30.3293205, 35.4499797]];
  const mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], urnAt = mid(urnLine), originGround = groundAt(urnAt);
  const tombs = [
    { key: "urn", line: urnLine, width: 16.49, height: 26, axis: 15 },
    { key: "silk", line: silkLine, width: 10.8, height: 19, axis: 15 },
    { key: "corinthian", line: corinthianLine, width: 27.55, height: 28, axis: 25 },
    { key: "palace", line: palaceLine, width: 49, height: 46, axis: 31 },
  ];
  const spots = tombs.map((t) => {
    const at = mid(t.line), c = geo(at, urnAt), base = groundAt(at) - originGround;
    return { t, at, c, base, u: es(t.axis), f: es(t.axis - 90) };
  });

  // The tombs are cut into one rock wall. Recessed pieces join their separate frames without hiding the facades.
  for (let i = 0; i + 1 < spots.length; i++) {
    const a = spots[i], b = spots[i + 1], dx = b.c[0] - a.c[0], dz = b.c[1] - a.c[1], long = Math.hypot(dx, dz);
    const bearing = (Math.atan2(dx, -dz) * 180) / PI, u = es(bearing), f = es(bearing - 90), c = [(a.c[0] + b.c[0]) / 2, (a.c[1] + b.c[1]) / 2];
    const low = Math.min(a.base, b.base) - 15, ah = a.base + a.t.height, bh = b.base + b.t.height;
    crag(s, "stone #b9785d", xy(c, u, f, 0, -4), u, f, long + 6, 5, low, [ah + 7, bh + 7, bh + 1, ah + 1]);
  }

  for (const { t, c, base, u, f } of spots) {
    const depth = 0.6, front = depth;
    const part = (m, along, out, width, thick, y0, y1) => obox(s, m, xy(c, u, f, along, out), u, f, width, thick, base + y0, base + y1);
    // A simple uneven mass of the rock the facade is cut into. Its front stays just behind the carved wall.
    crag(s, "stone #b9785d", xy(c, u, f, 0, -3.55), u, f, t.width + 7, 7, base - 15, [base + t.height + 11, base + t.height + 14, base + t.height + 3, base + t.height + 5]);
    if (t.key === "silk") {
      // Banded sandstone is the tomb's distinguishing feature.
      const colors = [RED, LIGHT, BAND, STONE, DARKSTONE], heights = [3.2, 4.1, 4.2, 4.0, 3.5];
      let y = -5;
      heights.forEach((h, i) => { part(colors[i], 0, depth / 2, t.width, depth, y, y + h); y += h; });
    } else part(t.key === "palace" ? LIGHT : STONE, 0, depth / 2, t.width, depth, -5, t.height);
    const pilaster = (x, w, y0, y1, color = DARKSTONE, out = front + 0.18) => part(color, x, out, w, 0.45, y0, y1);
    const opening = (x, w, y0, y1) => part(DOOR, x, front + 0.1, w, 0.16, y0, y1);
    const beam = (y, h = 0.8, color = DARKSTONE) => part(color, 0, front + 0.16, t.width, 0.35, y, y + h);
    if (t.key === "urn") {
      opening(0, 3.1, 0.1, 6.5);
      for (const x of [-6.8, 6.8]) pilaster(x, 1.1, 0, 18);
      for (const x of [-2.7, 2.7]) pilaster(x, 0.8, 0, 17.2, LIGHT);
      for (const x of [-3.8, 0, 3.8]) opening(x, 1.35, 10.6, 13.3);
      beam(16.8, 1.1); beam(19.1, 0.75, LIGHT);
      pediment(s, STONE, xy(c, u, f, 0, front * 0.52), u, f, t.width, depth, base + 19.8, base + 26);
      lathe(s, LIGHT, xy(c, u, f, 0, front * 0.55), [[base + 25.6, 0.55], [base + 26.5, 0.75], [base + 27.1, 0.35]], 8);
    } else if (t.key === "silk") {
      opening(0, 2.1, 0.1, 4.2); opening(0, 2.5, 8.4, 13.8);
      for (const x of [-4.5, -2.0, 2.0, 4.5]) pilaster(x, 0.55, 0, 15.5, LIGHT);
      beam(15.5, 0.8, LIGHT);
    } else if (t.key === "corinthian") {
      for (const x of [-9.5, -3.2, 3.2, 9.5]) opening(x, 2.4, 0.1, 5.6);
      for (let i = 0; i < 8; i++) pilaster(-12 + i * 3.45, 0.75, 0, 10.7, LIGHT);
      beam(10.8, 0.9);
      for (let i = 0; i < 8; i++) pilaster(-12 + i * 3.45, 0.55, 11.7, 17.1, DARKSTONE);
      beam(17.1, 0.8, LIGHT);
      for (let i = 0; i < 6; i++) pilaster(-9 + i * 3.6, 0.8, 18, 25.5, LIGHT);
      opening(0, 4.4, 18.5, 24.4); beam(25.5, 0.8);
    } else {
      // The Palace Tomb's broad lower order, four entrances, and dense upper colonnade.
      for (const x of [-15, -5, 5, 15]) opening(x, x === -15 || x === 15 ? 3.4 : 4.4, 0.1, 7.4);
      for (let i = 0; i < 12; i++) pilaster(-22 + i * 4, 0.75, 0, 12.2, i % 2 ? STONE : LIGHT);
      beam(12.3, 1.1, LIGHT);
      for (let i = 0; i < 18; i++) pilaster(-22.5 + i * 2.65, 0.48, 13.3, 23.8, DARKSTONE);
      beam(23.8, 1.0, LIGHT);
      for (let i = 0; i < 12; i++) pilaster(-21.5 + i * 3.9, 0.55, 25, 32, STONE);
      beam(32, 1.0, LIGHT); beam(39, 1.0, DARKSTONE);
      part(LIGHT, 0, front + 0.05, t.width * 0.86, 0.25, 40, 46);
    }
  }
  return { s, at: urnAt };
}

function theater() {
  const s = shape(), SEAT = "stone #cf9a76", RISER = "stone #a96c54", STAIR = "stone #d9b48c", FLOOR = "stone #c99a78", WALL = "stone #b9785d", DARK = "paint #4a3028";
  const at = [30.324820437492686, 35.44701846649416], originGround = groundAt(at), inner = 12.3, outer = 41.5, rows = 15, segments = 36;
  const heightAt = ([x, z]) => groundAt([at[0] - z / KY, at[1] + x / (KY * cos((at[0] * PI) / 180))]) - originGround;
  const polar = (r, bearing) => { const a = (bearing * PI) / 180; return [r * sin(a), -r * cos(a)]; };
  const up = ([x, z], lift = 0.22) => heightAt([x, z]) + lift;
  const point = (r, bearing, lift) => { const [x, z] = polar(r, bearing); return p3(x, up([x, z], lift), z); };

  // The flat orchestra.
  const middle = p3(0, 0.45, 0), ring = [];
  for (let i = 0; i < 32; i++) { const [x, z] = polar(inner, (i / 32) * 2 * PI); ring.push(p3(x, 0.45, z)); }
  for (let i = 0; i < 32; i++) s.tri(FLOOR, middle, ring[i], ring[(i + 1) % 32]);

  // Fifteen broad rows stand for the forty-five shallow rows, following the carved slope.
  const aisle = 1.2, depth = (outer - inner - aisle * 2) / rows;
  let r = inner;
  const spans = [];
  for (let row = 0; row < rows; row++) {
    const r0 = r, r1 = r + depth; spans.push([r0, r1]); r = r1 + (row === 4 || row === 9 ? aisle : 0);
    for (let k = 0; k < segments; k++) {
      const a0 = 135 + ((350 - 135) * k) / segments, a1 = 135 + ((350 - 135) * (k + 1)) / segments;
      const p00 = point(r0, a0), p01 = point(r0, a1), p10 = point(r1, a0), p11 = point(r1, a1);
      s.quad(SEAT, p00, p01, p11, p10);
      const q00 = p3(p00[0], p00[1] - 0.55, p00[2]), q01 = p3(p01[0], p01[1] - 0.55, p01[2]);
      s.quad(RISER, q00, q01, p01, p00);
    }
  }
  // Radial stairs, lighter strips over the rows.
  for (const b of [160, 201, 242.5, 284, 325]) for (const [r0, r1] of spans) {
    const p00 = point(r0, b - 1.1, 0.34), p01 = point(r0, b + 1.1, 0.34), p10 = point(r1, b - 1.1, 0.34), p11 = point(r1, b + 1.1, 0.34);
    s.quad(STAIR, p00, p01, p11, p10);
  }

  // The Roman stage and its broken backdrop in the open northeastern gap.
  const widthAxis = es(152.5), depthAxis = es(62.5), stageCenter = polar(16.2, 62.5), stageGround = heightAt(stageCenter);
  const part = (m, along, out, width, deep, y0, y1) => obox(s, m, xy(stageCenter, widthAxis, depthAxis, along, out), widthAxis, depthAxis, width, deep, stageGround + y0, stageGround + y1);
  part(WALL, 0, 0, 50, 7, 0, 1.4);
  part(DARK, 0, -3.65, 47, 0.18, 1.2, 2.1);
  for (const [x, h] of [[-18, 4.8], [-8, 5.7], [4, 4.2], [15, 3.4]]) part(WALL, x, -2.4, 1.1, 1.1, 1.2, 1.2 + h);
  for (const x of [-23, 23]) part(WALL, x, -1.5, 4.5, 2.2, 1.2, 4.0);
  return { s, at };
}

const MODELS = {
  "royal-tombs": [royalTombs, { id: "royal-tombs", name: "Royal Tombs", building: "w115515462", notes: "Drawn in code. Positions are from OpenStreetMap. Facade sizes are the official or cited dimensions in this script; columns, doors, pediments, erosion and colors are simplified from openly licensed photos." }],
  theater: [theater, { id: "petra-theater", name: "The Theater", building: "w41022807", notes: "Drawn in code. The horseshoe plan is from OpenStreetMap. Its rows are simplified into fifteen broad steps on the carved slope; the orchestra, radial stairs, stage wall and colors are estimated from openly licensed photos." }],
};
for (const [key, [draw, about]] of Object.entries(MODELS)) {
  if (wanted && wanted !== key) continue;
  const { s, at } = draw(), out = mkdtempSync(join(tmpdir(), "petra-")), file = join(out, "model.glb");
  try { writeFileSync(file, glb(s)); await addLandmark(folder, file, { ...about, at, by, source: SELF, license: "ODbL-1.0", credit: "OpenCities, Petra landmarks drawn in code" }, console.log); }
  finally { rmSync(out, { recursive: true }); }
}
