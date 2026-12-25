// The scaffold drawing as SVG markup in metres (1 unit = 1 m, y grows downward, ground at y = 0).
// The server renders the example with it, the client script renders every next size.
import { BAY, LIFT, countUp, type Mode } from "./calc.ts";

const RAIL = 1.05;
export const DENSE_FROM = 24;
const n = (v: number) => String(Number(v.toFixed(3)));
const line = (x1: number, y1: number, x2: number, y2: number) => `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`;
const path = (cls: string, d: string) => (d ? `<path class="${cls}" d="${d}"/>` : "");

export interface Plan { width: number; height: number; bays: number; lifts: number; inner: string }

/** One rectangular part of the scaffold: bays b0..b1, lifts l0..l1. */
function part(b0: number, b1: number, l0: number, l1: number, dense: boolean): string {
  let posts = "", decks = "", rails = "", braces = "", feet = "";
  const x0 = b0 * BAY, x1 = b1 * BAY;
  for (let b = b0 === 0 ? 0 : b0 + 1; b <= b1; b++) {
    posts += line(b * BAY, -l0 * LIFT, b * BAY, -l1 * LIFT);
    if (l0 === 0) feet += line(b * BAY - 0.2, 0, b * BAY + 0.2, 0);
  }
  for (let l = l0; l < l1; l++) {
    decks += line(x0 - (b0 === 0 ? 0.17 : 0), -(l + 1) * LIFT, x1 + 0.17, -(l + 1) * LIFT);
    if (dense) continue;
    if (l > 0) rails += line(x0, -l * LIFT - RAIL, x1, -l * LIFT - RAIL);
    for (let b = b0; b < b1; b++) if ((b + l) % 2 === 0) braces += line(b * BAY, -l * LIFT, (b + 1) * BAY, -(l + 1) * LIFT);
  }
  return path("s-brace", braces) + path("s-rail", rails) + path("s-post", posts) + path("s-foot", feet) + path("s-deck", decks);
}

/** `from` is the previous grid: whatever is new against it comes in its own group and can be animated. */
export function facadePlan(length: number, height: number, from: { bays: number; lifts: number } = { bays: 0, lifts: 0 }): Plan {
  const bays = countUp(length, BAY), lifts = countUp(height, LIFT);
  const dense = bays > DENSE_FROM;
  const width = bays * BAY, top = lifts * LIFT;
  const keepB = Math.min(from.bays, bays), keepL = keepB ? Math.min(from.lifts, lifts) : 0;
  let g = `<rect class="s-wall" x="0" y="${n(-height)}" width="${n(length)}" height="${n(height)}"/>`;
  if (keepB && keepL) g += part(0, keepB, 0, keepL, dense);
  let i = 0;
  const group = (markup: string) => `<g class="s-new" style="--i:${i++}">${markup}</g>`;
  if (keepB && keepB < bays && keepL) g += group(part(keepB, bays, 0, keepL, dense));
  for (let l = keepL; l < lifts; l++) g += group(part(0, bays, l, l + 1, dense));
  let crown = "";
  for (let b = 0; b <= bays; b++) crown += line(b * BAY, -top, b * BAY, -top - RAIL);
  g += group(path("s-post", crown) + path("s-rail", line(0, -top - RAIL, width, -top - RAIL)));
  return { width, height: top + RAIL, bays, lifts, inner: g };
}

/** Floor slab: a plain rectangle in plan. No posts, panels or bays are implied. */
export function slabPlan(length: number, width: number): Plan {
  return { width: length, height: width, bays: 0, lifts: 0, inner: `<rect class="s-slab" x="0" y="${n(-width)}" width="${n(length)}" height="${n(width)}"/>` };
}

export const planFor = (mode: Mode, a: number, b: number, from?: { bays: number; lifts: number }): Plan =>
  mode === "facade" ? facadePlan(a, b, from) : slabPlan(a, b);

export const viewBox = (p: Plan): string => `0 ${n(-p.height)} ${n(p.width)} ${n(p.height)}`;
