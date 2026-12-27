import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { LANGUAGES, textIn } from "../src/lib/language.ts";
import { letter } from "../src/lib/mail.ts";

const words = (l) => textIn(JSON.parse(readFileSync(new URL(`../src/i18n/${l}.json`, import.meta.url), "utf8")), l), site = "https://x.test";
const live = (l, city = "Lisbon") => letter(words(l), "live", city, { go: `${site}/lisbon?at=1,2,0,0`, stop: `${site}/wish?w=a&k=b&stop=1`, site, place: "pt/lisbon" });

test("the email about a live city shows its picture, its streets and the way off the list", () => {
  const m = live("en");
  assert.equal(m.subject, "Your wish is here: Lisbon is live");
  for (const x of [`${site}/places/pt/lisbon/preview.jpg`, `${site}/lisbon?at=1,2,0,0`, `${site}/wish?w=a&amp;k=b&amp;stop=1`]) assert.ok(m.html.includes(x), x);
  assert.ok(m.text.includes(`${site}/wish?w=a&k=b&stop=1`));
});
test("the email that asks to confirm has no wish and no city picture", () => {
  const m = letter(words("en"), "confirm", "Lisbon", { go: `${site}/wish?w=a`, stop: `${site}/wish?w=a&stop=1`, site });
  assert.equal(m.subject, "Want an email when Lisbon is live?"); assert.ok(!m.html.includes("preview.jpg")); assert.ok(!m.html.includes("Your wish"));
});
test("a name can't bring its own code into an email", () => { const { html } = live("en", '<img src="x">'); assert.ok(!html.includes('<img src="x">')); });
test("the pictures are ours and exist, and every language fills its gaps", () => {
  for (const l of Object.keys(LANGUAGES)) {
    const { html, subject, text } = live(l), pictures = [...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(!/\{\w+\}|undefined/.test(html + subject + text), l); assert.equal(pictures.length, 3);
    for (const p of pictures) { assert.ok(p.startsWith(`${site}/`), p); if (p.includes("/brand/")) assert.ok(existsSync(new URL(`../public${p.slice(site.length)}`, import.meta.url)), p); }
  }
});
