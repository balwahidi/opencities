// Rebuild Petra's five landmarks with node site/scripts/art/petra.mjs USERNAME.
// See places/jo/petra/SOURCES.md for the measurements, photographs and estimates.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { noise } from "./crags.mjs";
import { glb, round, shape } from "./tools.mjs";

const folder = fileURLToPath(new URL("../../../places/jo/petra/", import.meta.url));
const by = process.argv[2], wanted = process.argv[3];
if (!by) throw new Error("Give your GitHub username.");
const read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
const place = read("place.json"), ground = groundFrom(read("scene.json").hills);
const map = project(place.center), spot = ([lat, lon]) => map.exact({ lat, lon });
const { PI, sin, cos } = Math;
const ROSE = "stone #cd896d", SAND = "stone #d5a079", TRIM = "stone #e1af88";
const RED = "stone #b27158", SHADE = "stone #945e4c", DARK = "paint #422b25";

// Local +Z points out of the facade. Turn the whole carving, including its rock, together.
function column(s, x, z, foot, top, radius, material) {
  const rings = [[foot, 1.3], [foot + radius * 0.5, 1.3], [foot + radius, 1],
    [top - radius * 1.5, 0.86], [top - radius * 1.3, 1], [top - radius * 0.35, 1.42]];
  s.skin(material, rings.map(([y, scale]) => round(radius * scale, y, 14, x, z)));
  s.box(TRIM, x, z, radius * 3, radius * 3, top - radius * 0.35, top);
}

// A continuous, irregular sandstone outcrop. The front is recessed behind the carving.
// Stagger the horizontal beds and taper the sides back down to the surrounding slope.
function cliff(s, width, height, depth) {
  const layers = [RED, ROSE, RED, "stone #bd7e62", "stone #c68a6b", "stone #b9775b"];
  const count = 44, half = width / 2;
  const profile = Array.from({ length: count + 1 }, (_, i) => {
    const x = (i / count - 0.5) * width * 1.95, edge = Math.max(0, Math.abs(x) / half - 1);
    const peak = height + 3 + noise(x / 7, 1) * 8 - edge ** 2 * height;
    const face = -1 - noise(x / 4, 3) * 2 + Math.min(1, edge * 3) * (3 + noise(x / 8, 2) * 6);
    return [x, peak, face];
  });
  const bands = [-0.55, 0, 0.13, 0.3, 0.33, 0.5, 0.58, 0.75, 0.8, 0.96, 1];
  const lines = bands.map((t, j) => profile.map(([x, h, z]) =>
    [x, t < 0 ? -24 : h * t, z - noise(x / 3, j) * 1.6]));
  for (const [rise, back] of [[0.8, 0.3], [0.6, 0.65], [-0.6, 1]]) {
    lines.push(profile.map(([x, h]) => [x, rise * h + 6 * noise(x / 6, back), -depth * back]));
  }
  for (let j = 1; j < lines.length; j++) {
    const a = lines[j - 1], b = lines[j];
    for (let i = 0; i < count; i++) s.quad(layers[j % layers.length], a[i], a[i + 1], b[i + 1], b[i]);
  }
  for (const i of [0, count]) {
    const edge = lines.map((line) => line[i]);
    if (i === 0) edge.reverse();
    for (let j = 2; j < edge.length; j++) s.tri(RED, edge[0], edge[j - 1], edge[j]);
  }
}

function gable(s, x, z, half, base, left, right) {
  const l = [x - half, left, z], r = [x + half, right, z];
  s.quad(SAND, [x - half, base, z], [x + half, base, z], r, l);
  s.bar(TRIM, l, r, 0.42);
  s.bar(TRIM, [x - half, base, z], [x + half, base, z], 0.4);
}

function carving(monastery) {
  const s = shape(), width = monastery ? 46.77 : 25, height = monastery ? 48.3 : 39.5;
  const stone = monastery ? SAND : ROSE, half = width / 2;
  const belt = monastery ? 18 : 17, drum = width * 0.123, crown = height - (monastery ? 8 : 7);
  cliff(s, width, height, width);
  s.box(stone, 0, -3, width, 6, -15, height - 3);
  // A level threshold over the falling rock. The wings of Ad-Deir project farther forward.
  const front = monastery ? 6 : 3;
  s.box(stone, 0, front / 2, width + 1, front + 1, -14, 0.5);
  for (let i = 0; i < (monastery ? 12 : 6); i++) s.box(SAND, 0, front + 0.7 + i * 0.48, width * 0.68, 0.51, -12, 0.5 - i * 0.32);
  const door = monastery ? 4 : 3.2;
  s.box(DARK, 0, 0.1, door, 0.2, 0.5, monastery ? 8.5 : 7);
  for (const sign of [-1, 1]) {
    s.box(stone, sign * (door / 2 + 0.35), 0.38, 0.7, 0.78, 0.5, 9);
    gable(s, sign * 1.9, 0.9, 1.9, 9, sign < 0 ? 9 : 10, sign < 0 ? 10 : 9);
    const axes = monastery ? [0.22, 0.38, 0.62, 0.78, 0.95] : [0.26, 0.62, 0.91];
    for (const k of axes) column(s, sign * half * k, front * 0.65, 0.5, belt - 1.5, monastery ? 1.1 : 0.76, stone);
    const niche = sign * half * 0.5;
    s.box(monastery ? RED : DARK, niche, 0.1, width * 0.089, 0.23, monastery ? 4 : 0.5, 10);
    s.box(TRIM, niche, 0.5, width * 0.11, 1.1, 10, 10.45);
    const wing = width * 0.21, x = sign * width * 0.31;
    s.box(stone, x, front * 0.32, wing, front * 0.65, belt, crown);
    s.box(RED, x, front * 0.66, wing * 0.42, 0.2, belt + 2, crown - 2.6);
    for (const side of [-1, 1]) column(s, x + side * wing * 0.39, front * 0.78, belt, crown - 1, width * 0.022, stone);
    s.box(TRIM, x, front / 2, wing * 1.2, front + 0.6, crown - 1, crown);
    gable(s, x, front + 0.3, wing * 0.6, crown, sign < 0 ? crown + 0.2 : height - 2, sign < 0 ? height - 2 : crown + 0.2);
    if (!monastery) gable(s, sign * half / 2, front + 0.2, half / 2, belt, sign < 0 ? belt : belt + 3, sign < 0 ? belt + 3 : belt);
  }
  s.box(stone, 0, front / 2, width, front, belt - 1.5, belt);
  for (const y of [belt - 1.45, belt]) s.box(TRIM, 0, front / 2, width + 0.8, front + 0.9, y, y + 0.35);
  // The circular tholos, projecting cornice, conical cap and urn.
  const rings = [[belt, 0.87], [crown - 1, 0.87], [crown - 0.7, 1.12], [crown, 1.16],
    [crown + 0.4, 1.22], [height - 3.8, 0.23], [height - 3, 0.2], [height - 2, 0.37],
    [height - 1.3, 0.37], [height - 0.7, 0.18], [height, 0.1]];
  s.skin(stone, rings.map(([y, r]) => round(drum * r, y, 28, 0, front * 0.5)));
  for (const angle of [-1.3, -0.59, 0.59, 1.3]) {
    column(s, sin(angle) * drum, front * 0.5 + cos(angle) * drum, belt, crown - 1, drum * 0.14, stone);
  }
  // Ground along Ad-Deir's facade rises 6.24 m above the model origin.
  if (monastery) {
    for (const points of s.sets.values()) {
      for (let i = 1; i < points.length; i += 3) points[i] += 6.5;
    }
  }
  return s.turn(180 - (monastery ? 238 : 69));
}

function tombs(origin) {
  const group = shape(), [east, north] = spot(origin);
  const tombs = [
    // OSM nodes 2437205310, 2437205299, 2437205269 and 2437205291.
    ["urn", origin, 285, 16.49, 26],
    ["silk", [30.328039, 35.449261], 285, 10.8, 19],
    ["corinthian", [30.328528, 35.449545], 295, 27.55, 28],
    ["palace", [30.329106, 35.449914], 301, 49, 46],
  ];
  for (const [name, at, bearing, width, height] of tombs) {
    const s = shape(), [e, n] = spot(at);
    const lintel = (y) => s.box(TRIM, 0, 0.5, width, 1.2, y, y + 0.48);
    const row = (count, span, bottom, top, r) => {
      for (let i = 0; i < count; i++) column(s, (i / (count - 1) - 0.5) * span, 0.4, bottom, top, r, SAND);
      lintel(top);
    };
    const door = (x, w, y, h) => s.box(DARK, x, 0.06, w, 0.24, y, y + h);
    cliff(s, Math.max(33, width + 7), height + 1, 24);
    s.box(name === "palace" ? SAND : ROSE, 0, -2.5, width, 5, -20, height);
    s.box(RED, 0, 1, width + 1, 2.5, -22, 0);
    if (name === "urn") {
      // Colonnaded court over vaulted rooms.
      s.box(ROSE, 0, 6, 18, 12, -14, 0);
      for (const x of [-6, -2, 2, 6]) {
        doorArch(s, x, 12.05, -6.4, 1.42);
      }
      for (let i = 0; i < 5; i++) column(s, -8, 2 + 2.3 * i, 0, 4.6, 0.46, SAND);
      s.box(SAND, -8, 6, 1.3, 12, 4.6, 5.3);
      for (const x of [-7, -2.7, 2.7, 7]) column(s, x, 0.38, 0, 17, 0.62, ROSE);
      door(0, 3.1, 0, 6.5);
      for (const x of [-4.8, 0, 4.8]) door(x, 1.4, 11, 2.7);
      lintel(17);
      row(4, 13.8, 18, 20.8, 0.32);
      gable(s, -4, 0.85, 4, 21.4, 21.5, 24.1);
      gable(s, 4, 0.85, 4, 21.4, 24.1, 21.5);
      s.skin(SAND, [round(0.4, 24, 12, 0, 0.8), round(0.73, 25, 12, 0, 0.8), round(0.24, 26, 12, 0, 0.8)]);
    } else if (name === "silk") {
      for (const y of [1, 4, 8, 12, 13, 16]) s.bar(y % 2 ? RED : SAND, [-5.4, y, 0], [5.4, y + 1.1, 0], 0.14, 0.63);
      row(4, 9, 0, 15.5, 0.35);
      door(0, 2.1, 0, 4.2);
      door(0, 2.5, 8.4, 5.4);
    } else if (name === "corinthian") {
      row(8, 24, 0, 11, 0.51);
      row(8, 24, 11.5, 17, 0.34);
      row(6, 18, 17.5, 25, 0.52);
      for (const x of [-10.3, -3.43, 3.43, 10.3]) door(x, 2.25, 0, 5.6);
      s.skin(SAND, [round(2.1, 17.5), round(2.1, 25.6), round(0.3, 27.8)]);
    } else {
      for (const x of [-16.5, -5.5, 5.5, 16.5]) {
        door(x, 4, 0, 7);
        for (const side of [-1, 1]) {
          column(s, x + side * 3, 0.7, 0, 8.2, 0.5, SAND);
          gable(s, x + side * 1.9, 1, 1.9, 8.2, side < 0 ? 8.3 : 10, side < 0 ? 10 : 8.3);
        }
      }
      lintel(12.3);
      row(18, 45, 13, 24, 0.47);
      row(12, 43, 25, 32, 0.48);
      lintel(39);
    }
    s.turn(180 - bearing);
    // Fit the threshold to the highest ground along the doorway line, keeping each tomb level.
    const angle = bearing * PI / 180;
    const levels = [-0.5, 0, 0.5].map((k) => ground([e + 2 * width * k * cos(angle), n - 2 * width * k * sin(angle)]));
    const base = Math.max(...levels) - ground([east, north]) + 0.6;
    for (const [material, points] of s.sets) {
      if (!group.sets.has(material)) group.sets.set(material, []);
      const target = group.sets.get(material);
      for (let i = 0; i < points.length; i += 3) target.push(points[i] + (e - east) / 2, points[i + 1] + base, points[i + 2] + (north - n) / 2);
    }
  }
  return group;
}

function doorArch(s, x, z, y, r) {
  s.box(DARK, x, z, 2 * r, 0.16, y, y + 2 * r);
  const edge = (i, radius) => [x + radius * cos(i * PI / 16), y + 2 * r + radius * sin(i * PI / 16), z + 0.08];
  for (let i = 0; i < 16; i++) {
    s.tri(DARK, [x, y + 2 * r, z + 0.08], edge(i, r), edge(i + 1, r));
    s.quad(SAND, edge(i, r), edge(i, r + 0.36), edge(i + 1, r + 0.36), edge(i + 1, r));
  }
}

function theater() {
  const s = shape(), floor = 9.5, inner = 12.3, outer = 41.5;
  const aisle = 1.2, tread = (outer - inner - 2 * aisle) / 45;
  const point = (r, i, y) => [r * cos(i * PI / 64), y, -r * sin(i * PI / 64)];
  // One flat orchestra with a continuous edge against the first riser.
  s.skin(ROSE, [round(inner, -12, 128), round(inner, floor, 128)]);
  for (let i = 0; i < 64; i++) {
    // Seven radial staircases and two concentric walkways divide the cavea.
    const stair = i % 8 === 0 && i > 0;
    let radius = inner, y = floor;
    for (let row = 0; row < 45; row++) {
      const next = radius + tread + (row === 14 || row === 29 ? aisle : 0);
      const top = y + 0.44;
      s.quad(stair ? SAND : RED, point(radius, i, y), point(radius, i, top), point(radius, i + 1, top), point(radius, i + 1, y));
      s.quad(stair ? TRIM : ROSE, point(radius, i, top), point(next, i, top), point(next, i + 1, top), point(radius, i + 1, top));
      if (i === 0 || i === 63) {
        const a = i === 0 ? radius : next, b = i === 0 ? next : radius, end = i === 0 ? 0 : 64;
        s.quad(RED, point(a, end, -12), point(b, end, -12), point(b, end, top), point(a, end, top));
      }
      radius = next;
      y = top;
    }
    s.quad(RED, point(outer, i, -12), point(outer, i + 1, -12), point(outer, i + 1, y), point(outer, i, y));
  }
  // The stage foundation extends below the low side of the slope. Broken columns flank three entrances.
  s.box(ROSE, 0, 6.2, 52, 12.42, -14, floor - 0.04);
  s.box(SAND, 0, 15.7, 50, 7, -14, floor + 1.2);
  for (const x of [-21, -8, 8, 21]) s.box(ROSE, x, 17, 8, 3, floor + 1.2, floor + (x < 0 ? 3.5 : 3));
  for (const x of [-15, -5, 5, 15]) column(s, x, 13.4, floor + 1.2, floor + (x < 0 ? 6.4 : 5), 0.45, TRIM);
  for (const x of [-31, 31]) {
    s.box(ROSE, x, 2, 10, 4, -12, floor + 6);
    doorArch(s, x, 4.05, floor - 0.1, 1.65);
  }
  return s.turn(180 - 56);
}

function temple() {
  const s = shape(), podium = 5, wall = "ashlar #c59075", band = "ashlar #d7a78c";
  // The southwest corner is 4.2 m uphill. Raise the 3 m podium by 2 m and start all walls on it.
  s.box(wall, 0, 0, 27.9, 27.62, -8, podium);
  s.box(band, 0, 0, 28.3, 28, podium - 0.45, podium);
  for (let i = 0; i < 27; i++) {
    const z = 14.2 + i * 0.35 + (i >= 8 ? 1.5 : 0);
    s.box(band, 0, z, 22, i === 8 ? 3.4 : 0.4, -10, podium - (i + 1) * 0.28);
  }
  for (const side of [-1, 1]) {
    const x = side * 12.5;
    for (const [z, depth, h] of [[-8, 10, 18], [-1, 4, 15], [4, 6, 19], [9, 4, 13], [12, 2, 10]]) {
      s.box(wall, x, z, 2, depth, podium, podium + h);
    }
    s.box(band, x, 0, 2.5, 26.2, podium + 4, podium + 4.6);
    s.box(wall, 7 * side, 5, 9, 2.4, podium, podium + 12);
    s.box(wall, 5 * side, -8, 1.6, 8, podium, podium + 10);
  }
  s.box(wall, 0, -12, 23, 2, podium, podium + 14);
  for (const x of [-9, 0, 9]) s.box(wall, x, -12, 5, 2, podium + 14, podium + 17);
  for (const x of [-9, -3, 3, 9]) s.skin(band, [round(1.15, podium, 16, x, 11), round(1.15, podium + 0.6, 16, x, 11)]);
  return s.turn(180 - 17);
}

const models = [
  ["treasury", "w488848937", [30.322076, 35.451525], () => carving(false),
    "The Treasury's 25 m wide, 39.5 m high facade extends past the small mapped chamber. The outcrop, portico, carving depth, urn and approach steps are approximations."],
  ["monastery", "w41032088", [30.338207, 35.430978], () => carving(true),
    "The 46.77 by 48.3 m facade faces southwest. The rock apron and carving are raised 6.5 m above center ground so the uphill columns clear the slope. The split pediment, urn, niches, columns and cliffs are simplified."],
  ["royal-tombs", "w115515462", [30.327551, 35.449262], tombs,
    "The Urn, Silk, Corinthian and Palace tombs use separate mapped positions and level thresholds above the slope. The court, vaults, erosion, color bands and carving depths are estimates."],
  ["petra-theater", "w41022807", [30.32482, 35.447018], theater,
    "The mapped semicircle has 45 rows, two walkways and seven stairways. The level orchestra is raised 9.5 m above the center of the sloping terrain grid to clear the uphill edge. Row rise, stage fragments and arches are estimates."],
  ["qasr-al-bint", "w115512688", [30.329483, 35.440129], temple,
    "The podium top is 5 m above the map center ground instead of the real 3 m so the uphill corner clears the slope. The walls start there. Their broken profiles, stair treads, interior partitions and column bases are estimated."],
];
for (const [id, building, at, draw, notes] of models) {
  if (wanted && wanted !== id) continue;
  const { name } = place.landmarks.find((l) => l.id === building);
  const out = mkdtempSync(join(tmpdir(), "petra-")), file = join(out, "model.glb");
  try {
    writeFileSync(file, glb(draw(at)));
    await addLandmark(folder, file, {
      id, name, building, by, at, notes,
      source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/petra.mjs",
      license: "ODbL-1.0", credit: "OpenCities, Petra landmarks drawn in code",
    }, console.log);
  } finally {
    rmSync(out, { recursive: true });
  }
}
