# Головна «Галицька Фортеця» (Galfort)

Astro 5 + TypeScript, одна статична сторінка. Дизайн і тексти: `../design/concept.md`, факти: `../veon/client.json`.

- `src/lib/calc.ts`, `src/lib/drawing.ts`: чисті функції розрахунку, листа та SVG-схеми; тести в `src/lib/calc.test.ts`.
- `src/scripts/calculator.ts`: поля, вкладки, перемальовування. `src/scripts/page.ts`: шапка, меню, нижня панель.
- `src/styles/tokens.css`: усі кольори, шрифти й розміри (штамп Hallmark на початку).
- `src/assets/fonts`: Fira Sans Extra Condensed і Fixel, обидва OFL 1.1, ліцензії поруч.
- `scripts/images.mjs`: разове кадрування фото з `../design/client-images`; результат у `src/assets/photos`.

```bash
npm install
npm run dev
npm test && npm run check && npm run build   # Node 22.18+ для тестів
npm run preview
```

Сторінка має `noindex`: приберіть метатег у `src/layouts/Base.astro` перед запуском основного сайту. Збірка в `dist/` працює на будь-якому статичному хостингу, підкаталог задається `--base`.
