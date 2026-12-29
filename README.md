# Fractal Charts

Thirty-two fractals drawn like sea charts, with an explorer that zooms up to a trillion times, and up to 10^100 in the Mandelbrot set and Julia sets.
In English, Bangla, German and Hindi.
Built with Next.js as a static export for GitHub Pages.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server at http://localhost:3000 |
| `pnpm test` | Unit tests for the formulas, links and axes |
| `pnpm typecheck`, `pnpm lint` | Static checks |
| `pnpm images` | Redraws the picture files. Add names to redraw only some. |
| `pnpm build` | Writes the site to `out/` |
| `pnpm check:out` | Checks links, metadata and scripts in `out/`. Set the same base path as the build. |
| `pnpm preview` | Serves `out/` as GitHub Pages would |

## Base path

`NEXT_PUBLIC_BASE_PATH` is empty for local development. To test the deployed form, set it for both commands:

```bash
NEXT_PUBLIC_BASE_PATH=/mandelbrot pnpm build && NEXT_PUBLIC_BASE_PATH=/mandelbrot pnpm preview
```

The workflow sets it from the repository's Pages settings. If the site moves to another account or domain, change `SITE_ORIGIN` in `src/config/site.ts` too.

## Deploying

In the repository's Settings, under Pages, set the source to GitHub Actions. Every push to `main` then deploys.

## Search and AI tools

The build writes `sitemap.xml`, `robots.txt` and `llms.txt`, plus the titles, descriptions and structured data of every page. The questions and answers are in `src/config/questions.ts`.

Crawlers read `robots.txt` only at the root of a domain, so the one under `/mandelbrot/` has no effect. Submit `https://goribco.github.io/mandelbrot/sitemap.xml` in Google Search Console and Bing Webmaster Tools instead.

## Gallery and places

`/gallery/` shows every place, and `/fractals/<fractal>/<place>/` is a page for each one. Both come from `src/config/fractals.ts`. Links that people have shared depend on the `id` of a place, so do not change one after it is published.

After each build, `scripts/make-share-pictures.mts` draws the 1200 × 630 pictures that chats and social sites show beside a link to a place. The first build takes a minute or more for this; later ones reuse what has not changed (`node_modules/.cache/share-pictures`, which the workflow keeps too). They exist only in `out/og/places/`, not in the repository, so the development server does not have them.

## Classroom sheets

`/classroom/` lists worksheets to print. `src/config/sheets.ts` holds what does not depend on the language, such as the tables with their answers, and `src/i18n/*-sheets.ts` the words. Each sheet must fit on one page for pupils and one for the answers, on both A4 and US Letter, so print it after a change. The code on a sheet leads to the live site.

## Making a snowflake or a plant

`/draw-a-snowflake/` and `/grow-a-plant/` draw on a canvas in the browser (`src/makers`). The shapes come from plain modules, `src/lib/snowflake.ts` and `src/lib/plant.ts`, which the build also uses for the pictures on the home page and for shared links. The address holds every setting, so keep old addresses working.

## Moving colours and sound

In the explorer, "Moving colours" shifts the colour cycle of a finished chart without working it out again (`prepareFlow` and `paintFlow` in `src/lib/palettes.ts`). Held colours get an id such as `ember.250`, a quarter of a cycle on, so links and saved pictures keep them. "Hear it" plays the path of a point: `src/lib/pointSound.ts` turns the steps into notes.

## Charts on other websites

"Embed" in the explorer gives the HTML for an `<iframe>`. It shows `/embed/<language>/`, a page with only the chart, which takes the same address settings as the explorer. Websites that use it depend on that address and those settings, so keep them working.

## Screen sizes

Below 64rem (phones, and tablets held upright) the site works like an app: tabs along the bottom, a sheet with the 32 fractals, and an explorer that fills the screen. On a phone held sideways the tabs move to the left edge. From 64rem up there is a normal header, and the explorer's controls sit beside the chart. From 112rem the content is centred and everything is slightly larger.

## Drawing with the graphics chip

The explorer and the pictures on the pages ask the graphics chip first (`src/explorer/GpuDrawer.ts`, `gpu.worker.ts` and `gpu.ts`). `src/lib/gpuFormulas.ts` has the formulas in GLSL. A chip has only about 7 digits, so before each picture it draws 24 × 16 test points, which are compared with `src/lib/formulas.ts`. If fewer than 95% of the clear ones match, or there is no chip, or it does not answer, the usual workers draw the picture. Newton, the shapes built in levels and deep zooms always go to the workers. After changing a formula, change both files. Saved pictures, posters and videos do not use the chip.

## History page

`src/config/history.ts` lists the moments and the sources, and `src/i18n/history.ts` has the words in every language. Check a new fact against a source and add the source to the list.

## Installing and offline use

An "Install app" button appears in the header where the browser allows it, and explains the Share menu on iPhones and iPads. `src/lib/manifest.ts` describes the app.

The first visit saves the pages in that language and the explorer, so they work offline. Picture files and the pages of places are saved once seen; the pictures of places are drawn, so they need no saving. Offline, a place that has not been seen opens its fractal's page instead. `public/sw.js` does this and saves only the languages a visitor opens, and `scripts/write-offline-list.mjs` gives it the list of files after each build. A new version takes over when all of the site's tabs are closed; online, pages are always the newest.

## Languages

English pages have no prefix. The others are under `/bn/`, `/de/` and `/hi/`, each with its own titles, descriptions and manifest, and every page points search engines to its translations. The pages themselves are in `src/views/`; `src/app/(en)` and `src/app/[lang]` only choose the language.

- `src/i18n/en.ts` holds the text of the pages and controls. `bn.ts`, `de.ts` and `hi.ts` translate it.
- The English text about each fractal is in `src/config/`. The `*-fractals.ts` files in `src/i18n/` translate it.
- `pnpm typecheck` and `pnpm test` fail if a translation is missing, or if a link, gap or formula in it differs from the English.

To add a language, add it to `src/i18n/languages.ts` and `src/i18n/index.ts`, write its two files, and add it to `LANGS` in `scripts/check-out.mjs`. If it needs another alphabet, add the font in `src/views/SiteLayout.tsx` and a letter to `SCRIPTS` in `scripts/write-offline-list.mjs`.

## Display settings

The button at the top right sets the language, theme, text size and the colours of the pictures and the explorer. They are kept in the browser's storage under `fractal-charts-`. A theme of "Device" follows the system.

The pictures of whole fractals are files in their usual colours (`src/images`). The places have no files: the browser draws each one when it comes into view, and does the same for any picture once somebody chooses other colours (`src/explorer/drawPicture.ts`). Where no scripts run, or drawing fails, a place shows its picture for shared links.

People can mix colours of their own in the explorer. The id of such a set spells out its colours (`my-…`), so links carry them.

## Explorer extras

- **Tours:** the stops are in `src/config/tours.ts` and their words in `src/i18n/`. `/explorer/?tour=coast` starts one.
- **Deep zoom:** past 1e10, `src/lib/deep.ts` draws the Mandelbrot set and Julia sets. It works out one orbit exactly (`src/lib/fixed.ts`) and follows each pixel's difference from it. A view's centre is therefore a `Fixed`, not a number.
- **Save picture:** `src/explorer/paintPicture.ts` draws the view again at the chosen size, in workers.
- **Picture editor:** in Save picture, the view can be moved, zoomed and turned to any angle inside the frame. `src/lib/framing.ts` has the maths and `src/explorer/FrameEditor.tsx` the frame. The points are turned before drawing, so the light and the label stay as they are.
- **Posters:** `src/explorer/makePoster.ts` draws A3 and A2 at 300 dots an inch, and `src/lib/png.ts` writes the file strip by strip, as some phones allow no canvas that large.
- **Save video:** `src/lib/zoomPath.ts` plans the zoom from the whole fractal to the view, `src/explorer/makeVideo.ts` draws a picture for each step and encodes the frames with WebCodecs, and `src/lib/mp4.ts` packs them. Browsers without WebCodecs do not show the button.
- **3D relief:** `colourise` in `src/lib/palettes.ts` lights each pixel by the direction of its slope. `r=1` in the address turns it on, and pictures and videos follow it.
- **Path of a point:** `src/lib/pointPath.ts` has the rule of each fractal once more, for one point. Its tests compare every rule with the chart's.
- **Place of the day:** the home page picks one of the places in `src/config/fractals.ts` by the visitor's date (`src/lib/dailyPlace.ts`). New places join in by themselves.
- **My places:** kept in the browser's storage under `fractal-charts-places`, with small pictures.

## Adding a fractal

1. Add its formula to `src/lib/formulas.ts`, with tests.
2. Describe it in `src/config/fractals.ts`.
3. Add questions and answers for it in `src/config/questions.ts`.
4. Translate both in `src/i18n/bn-fractals.ts`, `de-fractals.ts` and `hi-fractals.ts`.
5. Run `pnpm images`.
