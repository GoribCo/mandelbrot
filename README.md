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

## Adding a fractal

1. Add its formula to `src/lib/formulas.ts`, with tests.
2. Describe it in `src/config/fractals.ts`.
3. Run `pnpm images`.
