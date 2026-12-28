# Fractal Charts

Six fractals drawn like sea charts, with an explorer that zooms up to a trillion times.
Built with Next.js as a static export for GitHub Pages.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server at http://localhost:3000 |
| `npm test` | Unit tests for the formulas, links and axes |
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm run images` | Redraws the still pictures. Add names to redraw only some. |
| `npm run build` | Writes the site to `out/` |
| `npm run check:out` | Checks links, metadata and scripts in `out/`. Set the same base path as the build. |
| `npm run preview` | Serves `out/` as GitHub Pages would |

## Base path

`NEXT_PUBLIC_BASE_PATH` is empty for local development. To test the deployed form, set it for both commands:

```bash
NEXT_PUBLIC_BASE_PATH=/mandelbrot npm run build && NEXT_PUBLIC_BASE_PATH=/mandelbrot npm run preview
```

The workflow sets it from the repository's Pages settings. If the site moves to another account or domain, change `SITE_ORIGIN` in `src/config/site.ts` too.

## Deploying

In the repository's Settings, under Pages, set the source to GitHub Actions. Every push to `main` then deploys.

## Adding a fractal

1. Add its formula to `src/lib/formulas.ts`, with tests.
2. Describe it in `src/config/fractals.ts`.
3. Run `npm run images`.
