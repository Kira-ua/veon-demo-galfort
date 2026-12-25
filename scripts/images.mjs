// One-off crop of the client photos listed in design/concept.md: node scripts/images.mjs
// Source files stay in ../design/client-images; the crops in src/assets are committed, so the build does not need this script.
import sharp from "sharp";
const IN = "../design/client-images/", OUT = "src/assets/photos/";
const jobs = [
  ["2020_05_zobrazhennya-29.10.26-o-10.42.png", "ryshtuvannya", [100, 8, 1600, 1120]],
  ["2020_06_zobrazhennya-29.10.26-o-09.40.png", "vyshka", [250, 0, 1086, 1520]],
  ["2020_08_zobrazhennya-29.10.26-o-09.27.png", "lyulka", [100, 330, 1400, 980]],
  ["2026_11_photo_2026-10-30_17-43-58.jpg", "opalubka", [2, 250, 1250, 875]],
  ["2020_05_c27d9af0-9f46-4b27-be47-10d715944296.png", "plyushch", [20, 2, 1000, 1400]],
  ["2020_06_tild3933-3639-4438-b137-356137613533__11.jpg", "stiyka", [0, 330, 960, 672]],
  ["2024_05_1774857202_armatura-4mm.webp", "armatura", [0, 40, 1020, 714]],
  ["2024_05_4394196216_kompozitna-sitka-2mm.webp", "sitka", [0, 30, 1200, 840]],
];
for (const [file, name, [left, top, width, height]] of jobs) {
  await sharp(IN + file).extract({ left, top, width, height }).resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 92 }).toFile(`${OUT}${name}.webp`);
}
const logo = IN + "2024_04_logo-galfort-main-1024x474.png";
await sharp(logo).extract({ left: 96, top: 43, width: 890, height: 336 }).resize({ width: 480 }).png().toFile("src/assets/brand/logo.png");
await sharp(logo).extract({ left: 96, top: 43, width: 168, height: 194 }).resize({ width: 64, height: 64, fit: "contain", background: "#ffffff00" }).png().toFile("public/favicon.png");
