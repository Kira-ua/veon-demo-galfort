// Wires the drawing: reads the two sizes, redraws, fills the letter. The maths lives in src/lib.
import { calculate, canSend, EMAIL, EXAMPLE, formatNumber, LIMITS, kindText, letter, mailto, metaText, sizeText, TEXT, type Mode, type Result } from "../lib/calc.ts";
import { planFor, viewBox } from "../lib/drawing.ts";

const $ = <T extends Element>(s: string, root: ParentNode = document) => root.querySelector(s) as T;
const root = $<HTMLElement>("[data-calculator]");
const plan = $<HTMLElement>("[data-plan]", root);
const canvas = $<HTMLElement>("[data-canvas]", root);
const inputA = $<HTMLInputElement>("#size-a"), inputB = $<HTMLInputElement>("#size-b");
const tabs = [...root.querySelectorAll<HTMLButtonElement>("[role=tab]")];
const el = (name: string) => $<HTMLElement>(`[data-${name}]`, root);
const number = el("number"), area = el("area"), meta = el("meta"), warn = el("warn"), hint = el("hint");
const noteMain = el("note-main"), noteRest = el("note-rest"), status = el("status"), send = $<HTMLAnchorElement>("[data-send]", root);
const copy = $<HTMLButtonElement>("[data-copy]", root), labelB = el("label-b");
const city = $<HTMLInputElement>("#extra-city"), term = $<HTMLInputElement>("#extra-term");
const contactMail = document.querySelector<HTMLAnchorElement>("[data-contact-mail]");

const noteFacade = [noteMain.textContent ?? "", noteRest.textContent ?? ""];
const state: Record<Mode, { a: string; b: string; touched: boolean }> = {
  facade: { ...EXAMPLE.facade, touched: false },
  slab: { ...EXAMPLE.slab, touched: false },
};
let mode: Mode = "facade";
let grid = { bays: 8, lifts: 5 };
let drawn = "facade:24:10";
let result: Result = calculate("facade", state.facade.a, state.facade.b);
let lastSent: string | null = null;
let timer = 0;

const extra = () => ({ city: city.value, term: term.value });

function draw(r: Result, switched: boolean) {
  if (r.status !== "ok") return;
  const key = `${r.mode}:${r.a}:${r.b}`;
  if (key === drawn) return;
  drawn = key;
  const old = $<SVGSVGElement>("[data-svg]", canvas);
  const next = planFor(r.mode, r.a, r.b, switched ? undefined : grid);
  const shrinks = !switched && r.mode === "facade" && (next.bays < grid.bays || next.lifts < grid.lifts);
  canvas.querySelector(".is-leaving")?.remove();
  if (shrinks) {
    const ghost = old.cloneNode(true) as SVGSVGElement;
    const box = old.getBoundingClientRect();
    ghost.removeAttribute("data-svg");
    ghost.setAttribute("aria-hidden", "true");
    ghost.setAttribute("class", "is-leaving");
    ghost.style.width = `${box.width}px`;
    ghost.style.height = `${box.height}px`;
    ghost.addEventListener("animationend", (e) => { if (e.target === ghost) ghost.remove(); });
    window.setTimeout(() => ghost.remove(), 400);
    canvas.append(ghost);
  }
  old.setAttribute("viewBox", viewBox(next));
  old.setAttribute("class", "");
  old.innerHTML = next.inner;
  void old.getBoundingClientRect();
  old.setAttribute("class", switched ? "is-mode" : "is-update");
  old.style.setProperty("--groups", String(Math.max(1, old.querySelectorAll(".s-new").length)));
  old.setAttribute("aria-label", r.mode === "facade" ? `Схема: стіна ${sizeText(r)}. ${metaText(r)}` : `Схема: перекриття ${sizeText(r)}, вигляд у плані`);
  const vars = { "--vw": next.width, "--vh": next.height, "--wall-w": r.a, "--wall-h": r.b, "--bays": next.bays || 1 };
  for (const [k, v] of Object.entries(vars)) plan.style.setProperty(k, String(v));
  plan.classList.toggle("is-narrow", $<HTMLElement>(".dim--h", plan).offsetWidth < 200);
  if (r.mode === "facade") grid = { bays: next.bays, lifts: next.lifts };
}

function setError(input: HTMLInputElement, on: boolean) {
  if (on) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
  $<HTMLElement>(`#error-${input.id.slice(-1)}`).hidden = !on;
}

function update(switched = false) {
  const s = state[mode];
  result = calculate(mode, s.a, s.b);
  const r = result;
  setError(inputA, r.status !== "ok" && r.a.kind === "invalid");
  setError(inputB, r.status !== "ok" && r.b.kind === "invalid");
  canvas.classList.toggle("is-stale", r.status !== "ok");
  const text = r.status === "ok" ? formatNumber(r.area) : "—";
  if (area.textContent !== text) area.textContent = text;
  number.classList.toggle("is-void", r.status !== "ok");
  number.style.setProperty("--n", String(Math.max(3, text.length)));
  meta.textContent = r.status === "ok" ? metaText(r) : r.status === "empty" ? TEXT.empty[mode] : r.status === "limit" ? TEXT.limit : `${TEXT.invalid}.`;
  warn.hidden = !(r.status === "ok" && r.high);
  warn.textContent = warn.hidden ? "" : TEXT.high;
  noteMain.textContent = mode === "facade" ? noteFacade[0]! : "Вид і комплект опалубки визначає менеджер.";
  noteRest.textContent = mode === "facade" ? noteFacade[1]! : "";
  hint.textContent = !s.touched
    ? `Приклад: ${kindText(mode)} ${EXAMPLE[mode].a} × ${EXAMPLE[mode].b} м. Впишіть свої розміри на кресленні.`
    : r.status === "ok" ? `Ваш ${mode === "facade" ? "фасад" : "розмір перекриття"}: ${sizeText(r)}, ${formatNumber(r.area)} м².` : "Впишіть свої розміри на кресленні.";
  hint.textContent = hint.textContent!.replace(/ × /g, "\u00a0×\u00a0").replace(/(\d) м/g, "$1\u00a0м");
  draw(r, switched);
  link();
  // Beyond the limits the manager draws the plan: the main button calls instead of leading back to the fields.
  const call = r.status === "limit";
  if (call) { hint.textContent = TEXT.limit; send.href = send.dataset.tel!; }
  send.textContent = call ? "Подзвонити" : "Надіслати розрахунок";
}

/** The letter opens only with the visitor's own valid sizes; before that the button leads back to the fields. */
function link() {
  if (canSend(result, state[mode].touched)) {
    lastSent = mailto(result, extra());
    send.href = lastSent;
    if (contactMail) contactMail.href = lastSent;
  } else {
    // Sizes were changed but are not valid now: an older calculation must not be sent.
    if (state[mode].touched) lastSent = null;
    send.href = "#size-a";
    if (contactMail) contactMail.href = lastSent ?? `mailto:${EMAIL}`;
  }
}

function guard(): boolean {
  flush();
  const r = result as Result, { touched } = state[mode];
  if (canSend(r, touched)) return true;
  let target = inputA;
  if (!touched) status.textContent = TEXT.own;
  else {
    status.textContent = r.status === "limit" ? TEXT.limit : r.status === "empty" ? `${TEXT.empty[mode]}.` : `${TEXT.invalid}.`;
    const [min, max] = LIMITS[mode].a;
    const okA = r.a.kind === "ok" && (r.status !== "limit" || (r.a.value >= min && r.a.value <= max));
    if (okA) target = inputB;
  }
  focusField(target);
  return false;
}

function flush() {
  if (!timer) return;
  window.clearTimeout(timer);
  timer = 0;
  update();
}

function focusField(input: HTMLInputElement) {
  input.focus({ preventScroll: true });
  input.select();
  const box = plan.getBoundingClientRect();
  if (box.top < 72 || box.bottom > window.innerHeight) plan.scrollIntoView({ block: window.innerWidth < 768 ? "start" : "center" });
}

function setMode(next: Mode) {
  if (next === mode) return;
  flush();
  mode = next;
  for (const t of tabs) {
    const on = t.dataset.mode === next;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    if (on) $("#calc-panel").setAttribute("aria-labelledby", t.id);
  }
  labelB.textContent = next === "facade" ? "Висота, м" : "Ширина, м";
  inputA.value = state[next].a;
  inputB.value = state[next].b;
  status.textContent = "";
  update(true);
}

for (const [input, key] of [[inputA, "a"], [inputB, "b"]] as const) {
  input.readOnly = false;
  input.addEventListener("input", () => {
    state[mode][key] = input.value;
    state[mode].touched = true;
    status.textContent = "";
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { timer = 0; update(); }, 150);
  });
  input.addEventListener("focus", () => input.select());
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    flush();
    if (input === inputA) inputB.focus(); else input.blur();
  });
}
for (const e of [city, term]) e.addEventListener("input", () => update());

tabs.forEach((t, i) => {
  t.addEventListener("click", () => setMode(t.dataset.mode as Mode));
  t.addEventListener("keydown", (e) => {
    const to = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length]!;
    next.focus();
    setMode(next.dataset.mode as Mode);
  });
});

send.addEventListener("click", (e) => { flush(); if (result.status !== "limit" && !guard()) e.preventDefault(); });

async function toClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.append(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}
copy.addEventListener("click", async () => {
  if (!guard() || !canSend(result, true)) return;
  const done = await toClipboard(letter(result, extra()).body.replace(/\r\n/g, "\n"));
  copy.focus({ preventScroll: true });
  if (!done) { status.textContent = "Не вдалося скопіювати. Зателефонуйте або надішліть лист."; return; }
  copy.textContent = "Скопійовано";
  status.textContent = "";
  window.setTimeout(() => { copy.textContent = "Скопіювати"; }, 2500);
});

document.querySelectorAll<HTMLAnchorElement>("[data-calc]").forEach((a) => a.addEventListener("click", (e) => {
  e.preventDefault();
  const to = a.dataset.calc;
  if (to === "facade" || to === "slab") setMode(to);
  focusField(inputA);
}));

// Some browsers restore typed values on reload: treat them as the visitor's own.
if (inputA.value !== state.facade.a || inputB.value !== state.facade.b) {
  state.facade = { a: inputA.value, b: inputB.value, touched: true };
  update();
}
