# Fractal Charts

Fifty fractals drawn like sea charts, with an explorer that zooms up to a trillion times, and up to 10^100 in the Mandelbrot set and Julia sets.
In English, Bangla, German and Hindi.
Built with Next.js as a static export for GitHub Pages.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server at http://localhost:3000 |
| `pnpm contents` | Looks for mistakes in `contents/`. `dev`, `test` and `build` do this first by themselves. |
| `pnpm test` | Unit tests for the formulas, links and axes |
| `pnpm typecheck`, `pnpm lint` | Static checks |
| `pnpm images` | Redraws the picture files. Add names to redraw only some. |
| `pnpm build` | Writes the site to `out/` |
| `pnpm check:out` | Checks links, metadata and scripts in `out/`. Set the same base path as the build. |
| `pnpm preview` | Serves `out/` as GitHub Pages would |

## Contents

Every text and fact is in `contents/`, in YAML files that need no knowledge of the code. Each part is a folder with one file per language, so a new language only adds files:

```
contents/fractals/julia/
  data.yaml   the same in every language: formula, first view, position of each place
  en.yaml     name, summary, text, places, questions in English
  bn.yaml     the same texts in Bangla
  de.yaml     … in German
  hi.yaml     … in Hindi
```

| Folder or file | What it is |
| --- | --- |
| `site/` | Name, address, maker, **languages** and the description for search engines |
| `ui/` | Menu, footer, settings and the buttons of the explorer |
| `pages/<page>/` | The texts of one page |
| `fractals/<name>/` | One fractal. The folder name is its address. |
| `tours/<name>/` | A guided tour of the explorer |
| `worksheets/<name>/` | A worksheet for school |
| `history/` | The moments of the history page and their sources |
| `questions/` | The common questions, at `/faq/` |
| `families/` | The families that fractals belong to. `family:` in the `data.yaml` of a fractal names one |
| `order.yaml` | In which order fractals, tours and worksheets are shown |

- `{fractals}` is the number of fractals, and `{fractals-2}` two fewer. `[words](/path/)` or `[words](https://…)` is a link, `$…$` is TeX. Other `{gaps}` are filled in by the page. Translations need the same links, formulas and other gaps.
- `formula:` is a line of TeX, or a list with one line for each line on the page. `\Re` and `\Im` are the real and imaginary part. A line that starts with `|` needs single quotes around it.
- A text with a colon and a space, or one that starts with `{`, `[` or a quotation mark, needs quotes around it.
- `en.yaml` starts with `version: 1`. Raise it when the meaning of a text changes. Translations that still have the old number are then named as out of date. Update them and give them the new number. A corrected typo needs no new version.
- A text or file that is missing in a translation shows in English, with a warning. A mistake, such as a line that `en.yaml` does not have, stops the build and is named with its file.
- While `pnpm dev` runs, a saved file shows on the site at once.

`scripts/contents.mjs` checks the folder and writes `src/lib/generated/`, which is not in git. The code reads that, because the explorer needs the numbers in the browser.

### Add a language

1. Add a line to `languages:` in `contents/site/data.yaml`. The site then has all its pages in that language, with English texts.
2. Copy each `en.yaml` to, for example, `fr.yaml` and translate it, a few at a time. Start with `ui/` and `pages/`. Better publish it once those are done, as search engines dislike the same page twice.
3. A new alphabet also needs a font in `src/lib/fonts.ts` and one of its letters in `scripts/write-offline-list.mjs`; both say so if you forget. Languages in Latin, Bengali or Devanagari letters need nothing.

Languages written from right to left, such as Arabic, would need changes to the layout first.

### Add a fractal

**With a formula alone.** Most fractals repeat one formula, and need nothing outside `contents/`:

1. Copy `contents/fractals/cell-colony/` under a new name, and change the files. Its name goes in the address.
2. Add a line `rule:` with the formula to its `data.yaml`, and change `formula:`, which is the same in TeX for the page:

   ```yaml
   rule: z^2 + c/z
   formula:
     - z_{n+1} = z_n^2 + \frac{c}{z_n}
     - z_0 = \text{pixel}
   constant: c
   params: { juliaRe: 0.17, juliaIm: 0.1 }
   ```

3. Give it a place in `contents/order.yaml`, or it comes last.
4. Run `pnpm images <name>`, which draws its pictures, and `pnpm test`.

A rule is written as in the explorer's own formula: `z`, `c`, `i`, `e`, `pi`, numbers, `+ - * / ^`, brackets, `|z|`, and `sin cos tan sinh cosh tanh exp log ln sqrt abs conj re im`. One that starts with `|` needs single quotes around it.

- With `constant:`, c is the same for the whole picture, as in a Julia set. `params:` has its value, places can have their own, and the explorer has sliders for it. The rule says `c`, whatever letter `constant:` shows.
- Without `constant:`, c is the point, as in the Mandelbrot set.
- Every orbit starts from the point itself, never from 0. In a formula such as z² + c that only skips the first step.
- The colour is how soon a point escapes. Where the formula does not make large numbers larger, as in Newton's method, it is also how soon the point settles.
- `power:`, `sliders:`, `sequences:`, `levels:` and `realAxes:` do not work with it.

`pnpm contents` says what is wrong with a rule.

**With code.** Anything else, such as colours by root, orbit traps, two formulas in turn, or shapes built in levels:

1. Copy a file in `src/lib/fractals/rules/` that is like it, and change the formula. One file has everything about a rule:
   - `value`: the colour of a point, for the workers. This is the one that counts. Its last argument is the zoom, for rules without an escape, whose detail would fade with depth, as in `kali`.
   - `gpu`: the same for the graphics chip, in GLSL. Without it, the workers do the drawing.
   - `path`: one step of the formula, for following a point. Without it, the explorer does not offer that.
   - `valueAndRoot`: only for rules that colour each point by the root it ends on.
2. Add two lines for it to `src/lib/fractals/index.ts`.
3. Copy a folder in `contents/fractals/` that is like it, and change the files. Folder and rule need the same name; the type check says so if one is missing.
4. Run `pnpm test`, which compares the path with the drawing, and `pnpm images <name>`.

`src/lib/fractals/tools/` has what rules share: smooth colours, sums with points, shapes built from copies, and the frame of a program for the chip.

These lines of `data.yaml` decide what can be changed in the explorer:

| Line | What it does |
| --- | --- |
| `power: { min: 2, max: 8 }` | A slider for whole numbers. Its name is `power:` in the texts. |
| `constant: c` | Two sliders for a complex constant with that letter, up to `constantReach:` |
| `rule: z^2 + c/z` | What is drawn, for a fractal without code (see above) |
| `sliders:` | Sliders for other numbers of the formula, as in `phoenix` |
| `sequences:` | A list of orders to choose from, as in `lyapunov` |
| `steps: { start: 250, perDoubling: 90 }` | The step limit at zoom 1, and how many more for each doubling. These are the usual numbers. |
| `levels: { start: 9, perDoubling: 1, max: 50 }` | The same for shapes built in levels |

A formula with a new kind of number needs it in `FractalParams` (`src/lib/fractals/types.ts`), with its usual value in `src/lib/config/fractals.ts`, its name in addresses in `src/lib/settings.ts`, and in `SLIDERS` in `scripts/contents.mjs`. The slider, links, saved places and embedded charts follow by themselves.

Menus, gallery, search engines' files and counts follow by themselves. A tour, a worksheet or a place is only a new folder or a new line in `contents/`.

## Where things are

| Folder | What it has |
| --- | --- |
| `src/app/` | Addresses. Each `page.tsx` only chooses a language and a view |
| `src/components/views/` | The pages |
| `src/components/` | Parts of pages |
| `src/components/chart/` | A live chart that can be moved: shared hooks, and the charts of the home page and of other websites |
| `src/components/explorer/` | The explorer. `Explorer.tsx` puts it together from `hooks/`, `panels/` and `dialogs/` |
| `src/components/makers/` | Snowflakes and plants |
| `src/lib/` | Plain modules: views and their links, colours, deep zoom, sizes, sound |
| `src/lib/fractals/` | The rules of all fractals, without React or the browser |
| `src/lib/drawing/` | Turns a view into a picture or a video: the workers, the graphics chip, painting |
| `src/lib/config/` | Lists for the pages, read from `src/lib/generated/` |
| `src/lib/i18n/` | Texts in the language of the page |
| `src/lib/images/`, `src/lib/generated/` | Written by scripts. Do not edit. |

`src/` has only these three folders: `app`, `components` for React, and `lib` for everything else.

To add a panel to the explorer, give it a name in `PANELS` (`src/components/explorer/panels/types.ts`), its text under `tabs` in `contents/ui/`, and a line in `Controls.tsx`.

## Base path

`NEXT_PUBLIC_BASE_PATH` is empty for local development. To test the deployed form, set it for both commands:

```bash
NEXT_PUBLIC_BASE_PATH=/mandelbrot pnpm build && NEXT_PUBLIC_BASE_PATH=/mandelbrot pnpm preview
```

The workflow sets it from the repository's Pages settings. If the site moves to another account or domain, change `origin:` in `contents/site/data.yaml` too.

## Deploying

In the repository's Settings, under Pages, set the source to GitHub Actions. Every push to `main` then deploys.

## Search and AI tools

The build writes `sitemap.xml`, `robots.txt` and `llms.txt`, plus the titles, descriptions and structured data of every page. The questions and answers are in the `questions:` of `contents/fractals/` and in `contents/questions/`.

The menu has four parts, Fractals, Explore, Make and Learn, and `src/lib/config/pages.ts` says which pages belong to each. `src/lib/config/info.ts` lists the pages about the site itself: help, common questions, contact, privacy and terms. Their texts are in `contents/pages/`. The privacy page says what the site stores and who hosts it, so change it together with the code, and change the date on it and on the terms.

The search reads `search.json`, one per language, which the build makes from the names in `contents/`.

Crawlers read `robots.txt` only at the root of a domain, so the one under `/mandelbrot/` has no effect. Submit `https://goribco.github.io/mandelbrot/sitemap.xml` in Google Search Console and Bing Webmaster Tools instead.

## Gallery and places

`/gallery/` shows every place, and `/fractals/<fractal>/<place>/` is a page for each one. Both come from `contents/fractals/`. Links that people have shared depend on the id of a place, such as `seahorse-valley`, so do not change one after it is published.

After each build, `scripts/make-share-pictures.mts` draws the 1200 × 630 pictures that chats and social sites show beside a link to a place. The first build takes a minute or more for this; later ones reuse what has not changed (`node_modules/.cache/share-pictures`, which the workflow keeps too). They exist only in `out/og/places/`, not in the repository, so the development server does not have them.

## Classroom sheets

`/classroom/` lists worksheets to print. They come from `contents/worksheets/`: `data.yaml` has the tables with their answers. Each sheet must fit on one page for pupils and one for the answers, on both A4 and US Letter, so print it after a change. The code on a sheet leads to the live site.

## Making a snowflake or a plant

`/draw-a-snowflake/` and `/grow-a-plant/` draw on a canvas in the browser (`src/components/makers`). The shapes come from plain modules, `src/lib/snowflake.ts` and `src/lib/plant.ts`, which the build also uses for the pictures on the home page and at `/make/` and for shared links. The address holds every setting, so keep old addresses working.

## Moving colours and sound

In the explorer, "Moving colours" shifts the colour cycle of a finished chart without working it out again (`prepareFlow` and `paintFlow` in `src/lib/palettes.ts`). Held colours get an id such as `ember.250`, a quarter of a cycle on, so links and saved pictures keep them. "Hear it" plays the path of a point: `src/lib/pointSound.ts` turns the steps into notes.

## Charts on other websites

"Embed" in the explorer gives the HTML for an `<iframe>`. It shows `/embed/<language>/`, a page with only the chart, which takes the same address settings as the explorer. Websites that use it depend on that address and those settings, so keep them working.

## Screen sizes

Below 64rem (phones, and tablets held upright) the site works like an app: tabs along the bottom, a sheet with the 50 fractals, and an explorer that fills the screen. On a phone held sideways the tabs move to the left edge. From 64rem up there is a normal header, and the explorer's controls sit beside the chart. From 112rem the content is centred and everything is slightly larger.

## Drawing with the graphics chip

The explorer and the pictures on the pages ask the graphics chip first (`GpuDrawer.ts`, `gpu.worker.ts` and `gpu.ts` in `src/lib/drawing/`). `gpu` in each file of `src/lib/fractals/rules/` has the formula in GLSL. A chip has only about 7 digits, so before each picture it draws 24 × 16 test points, which are compared with `value` in the same file. If fewer than 95% of the clear ones match, or there is no chip, or it does not answer, the usual workers draw the picture. Newton, the shapes built in levels and deep zooms always go to the workers. After changing a formula, change both. Saved pictures, posters and videos do not use the chip.

## History page

`contents/history/data.yaml` lists the moments and the sources. Check a new fact against a source and add the source to the list.

## Installing and offline use

An "Install app" button appears in the header where the browser allows it, and explains the Share menu on iPhones and iPads. `src/lib/manifest.ts` describes the app.

The first visit saves the pages in that language and the explorer, so they work offline. Picture files and the pages of places are saved once seen; the pictures of places are drawn, so they need no saving. Offline, a place that has not been seen opens its fractal's page instead. `public/sw.js` does this and saves only the languages a visitor opens, and `scripts/write-offline-list.mjs` gives it the list of files after each build. A new version takes over when all of the site's tabs are closed; online, pages are always the newest.

## Languages

English pages have no prefix. The others are under their code, such as `/bn/`, each with its own titles, descriptions and manifest, and every page points search engines to its translations. The pages themselves are in `src/components/views/`; `src/app/(en)` and `src/app/[lang]` only choose the language.

## Display settings

The button at the top right sets the language, theme, text size and the colours of the pictures and the explorer. They are kept in the browser's storage under `fractal-charts-`. A theme of "Device" follows the system.

The pictures of whole fractals are files in their usual colours (`src/lib/images`). The places have no files: the browser draws each one when it comes into view, and does the same for any picture once somebody chooses other colours (`src/lib/drawing/drawPicture.ts`). Where no scripts run, or drawing fails, a place shows its picture for shared links.

People can mix colours of their own in the explorer. The id of such a set spells out its colours (`my-…`), so links carry them.

## Explorer extras

- **Tours:** they come from `contents/tours/`. `/explorer/?tour=coast` starts one.
- **Deep zoom:** past 1e10, `src/lib/deep.ts` draws the Mandelbrot set and Julia sets. It works out one orbit exactly (`src/lib/fixed.ts`) and follows each pixel's difference from it. A view's centre is therefore a `Fixed`, not a number.
- **Save picture:** `src/lib/drawing/paintPicture.ts` draws the view again at the chosen size, in workers.
- **Picture editor:** in Save picture, the view can be moved, zoomed and turned to any angle inside the frame. `src/lib/framing.ts` has the maths and `src/components/explorer/dialogs/FrameEditor.tsx` the frame. The points are turned before drawing, so the light and the label stay as they are.
- **First view:** the home page, and the explorer when its address names no spot, start from a random place (`src/lib/randomPlace.ts`). The picture in the HTML of the home page stays the Mandelbrot set, for search engines and browsers without scripts.
- **Pictures and posters:** one window saves both. `src/lib/pictureSize.ts` has the sizes, and the limits of a custom size (300 to 8000 pixels a side). `src/lib/drawing/makePicture.ts` draws up to 16 million pixels on a canvas, as a JPEG. For larger ones, such as A3 and A2 at 300 dots an inch, `src/lib/png.ts` writes a PNG strip by strip, as some phones allow no canvas that large.
- **Save video:** `src/lib/zoomPath.ts` plans the zoom from the whole fractal to the view, `src/lib/drawing/makeVideo.ts` draws a picture for each step and encodes the frames with WebCodecs, and `src/lib/mp4.ts` packs them. Browsers without WebCodecs do not show the button.
- **3D relief:** `colourise` in `src/lib/palettes.ts` lights each pixel by the direction of its slope. `r=1` in the address turns it on, and pictures and videos follow it.
- **Own formula:** `src/lib/fractals/ownFormula.ts` reads what people type into a list of steps, and refuses anything it does not know. Nothing typed is run as code. The workers run the steps, and `src/lib/fractals/rules/own.ts` writes a program for the graphics chip from them. It is the kind `own`, which is not one of the 50 fractals and has no folder in `contents/`. Its address is `?f=own&q=z^3+%2B+c/z`, with `cr` and `ci` when c is fixed.
- **Path of a point:** `path` in each file of `src/lib/fractals/rules/` has the rule once more, for one point. Its tests compare every rule with the chart's.
- **Place of the day:** the home page picks one of all the places by the visitor's date (`src/lib/dailyPlace.ts`). New places join in by themselves.
- **My places:** kept in the browser's storage under `fractal-charts-places`, with small pictures.
