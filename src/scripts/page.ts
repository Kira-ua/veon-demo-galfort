// Header state, full-screen menu and the phone bar.
const header = document.querySelector<HTMLElement>("[data-header]")!;
const stick = () => header.classList.toggle("is-stuck", window.scrollY > 8);
stick();
window.addEventListener("scroll", stick, { passive: true });

const menu = document.querySelector<HTMLDialogElement>("#menu")!;
document.querySelector("[data-menu-open]")!.addEventListener("click", () => menu.showModal());
document.querySelector("[data-menu-close]")!.addEventListener("click", () => menu.close());
menu.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener("click", () => menu.close()));
window.matchMedia("(min-width: 75rem)").addEventListener("change", () => { if (menu.open) menu.close(); });

// The bar shows below the first screen and steps aside for a focused field and for the contacts.
const bar = document.querySelector<HTMLElement>("[data-bar]")!;
const seen = new Map<Element, boolean>();
let typing = false;
bar.inert = true;
const first = document.querySelector("#top")!;
const ends = [document.querySelector("#kontakty")!, document.querySelector("footer")!];
const sync = () => {
  const show = seen.get(first) === false && !typing && !ends.some((e) => seen.get(e));
  bar.classList.toggle("is-shown", show);
  bar.inert = !show;
};
const io = new IntersectionObserver((list) => { for (const e of list) seen.set(e.target, e.isIntersecting); sync(); });
[first, ...ends].forEach((e) => io.observe(e));
document.addEventListener("focusin", (e) => { typing = e.target instanceof HTMLInputElement; sync(); });
document.addEventListener("focusout", () => { typing = false; sync(); });
