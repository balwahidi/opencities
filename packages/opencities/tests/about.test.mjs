import assert from "node:assert/strict";
import { reads } from "../src/builder/languages.mjs";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fromMap, fromWikidata, insideOf, pieceOf, piecesOf, streetsNear, withoutHomes } from "../src/builder/about.mjs";
import { checkAbout } from "../src/check.mjs";

const claim = (value, more = {}) => ({ rank: "normal", mainsnak: { datavalue: { value } }, ...more }), item = (id, more) => claim({ id }, more);

test("the map's own notes are kept, and people's homes have no address", () => {
  const at = { "addr:housenumber": "10", "addr:street": "Main Street" };
  assert.deepEqual(fromMap({ building: "yes", ...at, fee: "no", opening_hours: "24/7", "ref:GB:nhle": "1236752" }), { address: "10 Main Street", hours: "24/7", entry: "free", record: "https://historicengland.org.uk/listing/the-list/list-entry/1236752" });
  assert.deepEqual(fromMap({ building: "house", ...at }), {});
  assert.deepEqual(fromMap({ building: "house", name: "Keats House", ...at }), { address: "10 Main Street" });
  assert.deepEqual(fromMap({ building: "yes", "addr:street": "Main Street", "ref:nrhp": "about 1990" }), {});
});
test("architects, styles and kinds of protection are left out", () => {
  assert.deepEqual(fromWikidata({ claims: { P84: [item("Q1", { rank: "deprecated" }), item("Q2")], P1435: [item("Q3", { qualifiers: { P582: [{}] } }), item("Q4", { rank: "preferred" }), item("Q5")] } }), {});
});
const scene = { reach: 1000, buildings: [["w1", 30, 0, 0, 40, 0, 40, 40, 0, 40], ["w2", 30, 100, 0, 140, 0, 140, 40, 100, 40]] }, shop = (name, lon) => ({ id: `n${lon}`, name, kind: "cafe", at: [0.00009, lon] });
test("a shop belongs to the building it stands in", () => {
  const inside = insideOf(scene, [0, 0], [shop("In", 0.00009), shop("Next door", 0.00054), shop("On the street", 0.0003)]);
  assert.deepEqual([...inside].map(([id, l]) => [id, l.map((s) => s.name)]), [["w1", ["In"]], ["w2", ["Next door"]]]);
});
test("a named building without an address knows the streets around it", () => {
  const near = streetsNear(scene, { w1: { name: "Hall" }, w2: { name: "Shop" } }, { w2: { address: "10-14 Main Street" } }, new Set(["w1", "w2"]));
  assert.deepEqual(near, { w1: ["Main Street"] });
});
test("each building's piece leaves out architects, and no shop is there twice", () => {
  const folder = mkdtempSync(join(tmpdir(), "about-")), put = (f, o) => writeFileSync(join(folder, f), JSON.stringify(o));
  put("place.json", { center: [0, 0] }); put("scene.json", scene); put("facts.json", { w1: { name: "Cafe One" } });
  put("street.json", { timeZone: "Europe/London", shops: [shop("Cafe One", 0.00009), shop("Books", 0.0001)] });
  const about = { license: "ODbL", read: "2026-12-24", names: { Q1: { en: "Ann", zh: "安" }, Q3: { en: "Cafe Royal" }, Q4: { en: "Stellantis" } }, buildings: { w1: { architect: ["Q1", "Q2"], named: ["Q3", "Q4"], hours: "24/7" } } };
  put("about.json", about);
  assert.deepEqual(checkAbout(about), []);
  assert.deepEqual(piecesOf(folder)[pieceOf("w1")].w1, { hours: "24/7", inside: [{ name: "Books", kind: "cafe" }], zone: "Europe/London" });
  assert.match(checkAbout({ ...about, buildings: { w1: { phone: "1" } } }).join(), /isn't a field/);
});
test("no name, no address: a building without a name keeps everything but its address", () => {
  const kept = withoutHomes({ w1: { address: "1 Main Street", hours: "24/7" }, w2: { address: "2 Main Street", hours: "24/7" }, w3: { address: "3 Main Street" }, w4: { website: "https://example.org" } }, new Set(["w1"]));
  assert.deepEqual(kept, { w1: { address: "1 Main Street", hours: "24/7" }, w2: { hours: "24/7" }, w4: { website: "https://example.org" } });
});
test("the address of a building without a name is nowhere in what the site sends", () => {
  const folder = mkdtempSync(join(tmpdir(), "about-")), put = (f, o) => writeFileSync(join(folder, f), JSON.stringify(o)), square = (id, x) => [id, 30, x, 0, x + 40, 0, x + 40, 40, x, 40];
  for (const kind of ["buildings", "models"]) mkdirSync(join(folder, kind));
  // w1 and w2 have a name on the map, w3 to w5 from a contributor, w6 on the map next door. The others have none: w7 is known by its use, and w8 and w9 only have a house number that isn't a plain one.
  put("place.json", { center: [0, 0], landmarks: [{ id: "w3", name: "Tower" }] }); put("buildings/w4.json", { id: "w4", name: "Hall" }); put("models/w5.json", { building: "w5", name: "Temple" });
  put("scene.json", { reach: 1000, buildings: Array.from({ length: 9 }, (_, i) => square(`w${i + 1}`, i * 50)) });
  put("facts.json", { w1: { name: "Museum" }, w2: { name: "Library" }, w7: { use: "restaurant" } });
  put("street.json", { shops: [{ ...shop("Books", 0.0015), address: "7 Shop Street" }] });
  put("about.json", { buildings: { ...Object.fromEntries([2, 3, 4, 5, 6].map((n) => [`w${n}`, { address: `${n} Known Street` }])), w7: { address: "7 Hidden Street", hours: "24/7" }, w8: { address: "8/3 Hidden Street" }, w9: { address: "A9 Hidden Street" } } });
  const pieces = piecesOf(folder, ["w6"]), all = Object.assign({}, ...pieces);
  assert.deepEqual(["w2", "w3", "w4", "w5", "w6"].map((id) => all[id].address), [2, 3, 4, 5, 6].map((n) => `${n} Known Street`));
  // Two of them share a street, so a named building nearby may know that street, but no number.
  assert.doesNotMatch(JSON.stringify(pieces), /\d Hidden/);
  // It keeps the rest of what is known, and a named building still knows the streets around it.
  assert.equal(all.w7.hours, "24/7");
  assert.deepEqual(all.w1.near, ["Known Street", "Hidden Street"]);
});
test("a building without a name gives its street to a named one, and never its number", () => {
  const near = (...given) => streetsNear({ reach: 1000, buildings: [["w0", 30, 0, 0, 40, 0, 40, 40, 0, 40], ...given.map((_, i) => [`w${i + 1}`, 30, 50 + i, 0, 90 + i, 0, 90 + i, 40, 50 + i, 40])] }, { w0: { name: "Hall" } }, Object.fromEntries(given.map((address, i) => [`w${i + 1}`, { address }])), new Set(["w0"])).w0;
  assert.deepEqual(near("10 Oak Road", "12a Oak Road"), ["Oak Road"]);
  assert.deepEqual(near("350 5th Avenue", "352-354 5th Avenue"), ["5th Avenue"]);
  // One address alone could hold more than a street, such as the name of a house.
  assert.equal(near("10 Rose Cottage Oak Road"), undefined);
  for (const [a, b] of [["8/3 Oak Road", "8/4 Oak Road"], ["A9 Oak Road", "A10 Oak Road"], ["12 B Oak Road", "12-14, 16 Oak Road"]]) assert.deepEqual(near(a, b), ["Oak Road"], a);
  for (const [a, b] of [["1 Block 7 Oak Road", "2 Block 7 Oak Road"], ["Rose Cottage Oak Road", "Rose Cottage Oak Road"], ["10 Oak Road", "10 Oak Road"]]) assert.equal(near(a, b), undefined, a);
});
test("a name in the wrong alphabet isn't used", () => {
  assert.deepEqual([reads("富士山", "he"), reads("富士山", "ja"), reads("BC Place", "ru"), reads("Лондон", "ru"), reads("Лондон", "pl"), reads("Île-de-France", "ko"), reads(undefined, "he")], [false, true, true, true, false, true, true]);
});
