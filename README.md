# Fractal Charts

Nine fractals drawn like sea charts, with an explorer that zooms up to a trillion times.
Built with Next.js as a static export for GitHub Pages.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server at http://localhost:3000 |
| `pnpm test` | Unit tests for the formulas, links and axes |
| `pnpm typecheck`, `pnpm lint` | Static checks |
| `pnpm images` | Redraws the still pictures. Add names to redraw only some. |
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

## Screen sizes

Below 64rem (phones, and tablets held upright) the site works like an app: tabs along the bottom, a sheet with the nine fractals, and an explorer that fills the screen. On a phone held sideways the tabs move to the left edge. From 64rem up there is a normal header, and the explorer's controls sit beside the chart. From 112rem the content is centred and everything is slightly larger.

It can be installed from the browser menu. `src/app/manifest.ts` describes the app, and `public/sw.js` keeps visited pages for reading offline.

## Adding a fractal

1. Add its formula to `src/lib/formulas.ts`, with tests.
2. Describe it in `src/config/fractals.ts`.
3. Add questions and answers for it in `src/config/questions.ts`.
4. Run `pnpm images`.
