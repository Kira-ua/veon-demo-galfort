// Pure calculation behind the drawing (design/concept.md, "rozrakhunok"). No DOM here: the page, the client script and the tests share it.
export type Mode = "facade" | "slab";
export type Parsed = { kind: "empty" } | { kind: "invalid" } | { kind: "ok"; value: number };

/** Professional frame scaffold, client.json C-052. */
export const BAY = 3;
export const LIFT = 2.1;
export const HIGH_FROM = 40;
export const LIMITS: Record<Mode, { a: [number, number]; b: [number, number] }> = {
  facade: { a: [1, 200], b: [1, 100] },
  slab: { a: [1, 200], b: [1, 200] },
};
export const EXAMPLE: Record<Mode, { a: string; b: string }> = {
  facade: { a: "24", b: "10" },
  slab: { a: "24", b: "10" },
};
export const EMAIL = "fortesya@gmail.com";

export const TEXT = {
  invalid: "Вкажіть число більше нуля",
  empty: { facade: "Введіть довжину й висоту", slab: "Введіть довжину й ширину" },
  limit: "Для таких розмірів зателефонуйте: схему підготує менеджер.",
  high: "За висоти понад 40 м допустиме навантаження на настил менше. Конструкцію підбирає менеджер.",
  own: "Спершу впишіть свої розміри на кресленні.",
};

/** Accepts a comma or a dot as the decimal separator. */
export function parseSize(raw: string): Parsed {
  const s = raw.replace(/[\s\u00a0]/g, "").replace(",", ".");
  if (!s) return { kind: "empty" };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return { kind: "invalid" };
  const value = Number(s);
  return value > 0 && Number.isFinite(value) ? { kind: "ok", value } : { kind: "invalid" };
}

/** 1e-9 keeps 6.3 / 2.1 at exactly 3 instead of 3.0000000000000004 → 4. */
export const countUp = (size: number, step: number): number => Math.max(1, Math.ceil(size / step - 1e-9));
export const areaOf = (a: number, b: number): number => Math.round(a * b * 10 + 1e-6) / 10;

/** Ukrainian number: comma, non-breaking thousands. */
export function formatNumber(n: number, digits = 1): string {
  const [int = "0", frac] = String(Number(n.toFixed(digits))).split(".");
  return int.replace(/\B(?=(\d{3})+$)/g, "\u00a0") + (frac ? `,${frac}` : "");
}

export function plural(n: number, one: string, few: string, many: string): string {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return one;
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few;
  return many;
}

export type Result =
  | { status: "ok"; mode: Mode; a: number; b: number; area: number; bays: number; lifts: number; high: boolean }
  | { status: "empty" | "invalid" | "limit"; mode: Mode; a: Parsed; b: Parsed };

export function calculate(mode: Mode, rawA: string, rawB: string): Result {
  const a = parseSize(rawA), b = parseSize(rawB);
  if (a.kind === "invalid" || b.kind === "invalid") return { status: "invalid", mode, a, b };
  if (a.kind === "empty" || b.kind === "empty") return { status: "empty", mode, a, b };
  const lim = LIMITS[mode];
  const out = (v: number, [min, max]: [number, number]) => v < min || v > max;
  if (out(a.value, lim.a) || out(b.value, lim.b)) return { status: "limit", mode, a, b };
  return {
    status: "ok", mode, a: a.value, b: b.value,
    area: areaOf(a.value, b.value),
    bays: countUp(a.value, BAY),
    lifts: countUp(b.value, LIFT),
    high: mode === "facade" && b.value > HIGH_FROM,
  };
}

type Ok = Extract<Result, { status: "ok" }>;

export const sizeText = (r: Ok): string => `${formatNumber(r.a, 2)}\u00a0×\u00a0${formatNumber(r.b, 2)}\u00a0м`;
export const kindText = (mode: Mode): string => (mode === "facade" ? "фасад" : "перекриття");

export function metaText(r: Ok): string {
  if (r.mode === "slab") return "Площа перекриття без прорізів.";
  return `${r.bays}\u00a0${plural(r.bays, "секція", "секції", "секцій")} уздовж стіни, ${r.lifts}\u00a0${plural(r.lifts, "ярус", "яруси", "ярусів")} заввишки.`;
}

export type Extra = { city?: string; term?: string };

export function letter(r: Ok, extra: Extra = {}): { subject: string; body: string } {
  const facade = r.mode === "facade";
  const lines = [
    `Добрий день! ${facade ? "Потрібне риштування на фасад." : "Потрібна опалубка на перекриття."}`,
    `Довжина: ${formatNumber(r.a, 2)} м.`,
    `${facade ? "Висота" : "Ширина"}: ${formatNumber(r.b, 2)} м.`,
    `Площа: ${formatNumber(r.area)} м².`,
  ];
  if (extra.city?.trim()) lines.push(`Місто: ${extra.city.trim()}`);
  if (extra.term?.trim()) lines.push(`Термін оренди: ${extra.term.trim()}`);
  lines.push("Підкажіть, будь ласка, комплект і вартість.");
  return { subject: `Розрахунок оренди: ${kindText(r.mode)} ${sizeText(r)}`.replace(/\u00a0/g, " "), body: lines.join("\r\n").replace(/\u00a0/g, " ") };
}

export function mailto(r: Ok, extra?: Extra): string {
  const { subject, body } = letter(r, extra);
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** The example on the page is never sent as the visitor's own sizes. */
export const canSend = (r: Result, touched: boolean): r is Ok => touched && r.status === "ok";
