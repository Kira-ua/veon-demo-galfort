import { test } from "node:test";
import assert from "node:assert/strict";
import { areaOf, calculate, canSend, countUp, formatNumber, letter, mailto, metaText, parseSize, plural, type Result } from "./calc.ts";
import { DENSE_FROM, facadePlan, slabPlan } from "./drawing.ts";

const ok = (r: Result) => { assert.equal(r.status, "ok"); return r as Extract<Result, { status: "ok" }>; };

test("example 24 x 10 m", () => {
  const r = ok(calculate("facade", "24", "10"));
  assert.deepEqual([r.area, r.bays, r.lifts, r.high], [240, 8, 5, false]);
  assert.equal(metaText(r).replace(/\u00a0/g, " "), "8 секцій уздовж стіни, 5 ярусів заввишки.");
});
test("6.3 m is exactly 3 lifts, 6.31 m is 4", () => {
  assert.equal(countUp(6.3, 2.1), 3);
  assert.equal(ok(calculate("facade", "9", "6,3")).lifts, 3);
  assert.equal(ok(calculate("facade", "9", "6.31")).lifts, 4);
  for (let k = 1; k <= 47; k++) assert.equal(countUp(Number((k * 2.1).toFixed(1)), 2.1), k);
});
test("comma and dot are equal", () => {
  assert.deepEqual(parseSize("12,5"), { kind: "ok", value: 12.5 });
  assert.deepEqual(parseSize(" 12.5 "), { kind: "ok", value: 12.5 });
  assert.equal(ok(calculate("facade", "12,5", "3,3")).area, 41.3);
  assert.equal(areaOf(1.1, 1.1), 1.2);
});
test("empty, zero and text", () => {
  assert.equal(calculate("facade", "", "10").status, "empty");
  assert.equal(calculate("facade", "", "").status, "empty");
  for (const bad of ["0", "0,0", "-5", "abc", "1,2,3", "1e3", "."]) assert.equal(calculate("facade", bad, "10").status, "invalid", bad);
  assert.equal(calculate("facade", "", "0").status, "invalid");
});
test("limits", () => {
  for (const [a, b] of [["1", "1"], ["200", "100"]] as const) ok(calculate("facade", a, b));
  for (const [a, b] of [["0,99", "10"], ["200,1", "10"], ["24", "100,1"], ["24", "0,5"]] as const) assert.equal(calculate("facade", a, b).status, "limit");
  ok(calculate("slab", "200", "200"));
  assert.equal(calculate("slab", "24", "201").status, "limit");
  assert.equal(ok(calculate("facade", "24", "40")).high, false);
  assert.equal(ok(calculate("facade", "24", "40,1")).high, true);
  assert.equal(ok(calculate("slab", "24", "60")).high, false);
});
test("word forms", () => {
  const f = (n: number) => plural(n, "секція", "секції", "секцій");
  assert.deepEqual([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 67].map(f), ["секція", "секції", "секції", "секцій", "секцій", "секцій", "секцій", "секція", "секції", "секцій", "секцій"]);
  assert.equal(metaText(ok(calculate("facade", "3", "2,1"))).replace(/\u00a0/g, " "), "1 секція уздовж стіни, 1 ярус заввишки.");
});
test("numbers in Ukrainian", () => {
  assert.equal(formatNumber(20000), "20\u00a0000");
  assert.equal(formatNumber(1234.5), "1\u00a0234,5");
  assert.equal(formatNumber(6.31, 2), "6,31");
});
test("letter and mailto encoding", () => {
  const r = ok(calculate("facade", "24", "10"));
  assert.equal(letter(r).subject, "Розрахунок оренди: фасад 24 × 10 м");
  assert.ok(!letter(r).body.includes("Місто"));
  assert.ok(!letter(r, { city: "  " }).body.includes("Місто"));
  const href = mailto(r, { city: "Львів & область?", term: "2 місяці" });
  assert.ok(href.startsWith("mailto:fortesya@gmail.com?subject="));
  assert.ok(!/[\s+²×]/.test(href));
  assert.equal(href.split("&").length, 2);
  const body = new URLSearchParams(href.split("?")[1]).get("body") ?? "";
  assert.match(body, /Місто: Львів & область\?/);
  assert.match(body, /Термін оренди: 2 місяці/);
  assert.match(body, /Площа: 240 м²\./);
  assert.match(letter(ok(calculate("slab", "12", "8"))).body, /опалубка на перекриття[\s\S]*Ширина: 8 м/);
});
test("the untouched example cannot be sent", () => {
  const r = calculate("facade", "24", "10");
  assert.equal(canSend(r, false), false);
  assert.equal(canSend(r, true), true);
  assert.equal(canSend(calculate("facade", "", "10"), true), false);
});
test("drawing follows the grid", () => {
  const p = facadePlan(25, 10);
  assert.deepEqual([p.bays, p.width, p.lifts], [9, 27, 5]);
  assert.match(p.inner, /s-brace/);
  assert.doesNotMatch(facadePlan(DENSE_FROM * 3 + 1, 10).inner, /s-brace/);
  assert.equal((facadePlan(30, 12, { bays: 8, lifts: 5 }).inner.match(/s-new/g) ?? []).length, 3);
  assert.doesNotMatch(slabPlan(24, 10).inner, /s-post|s-deck/);
});
