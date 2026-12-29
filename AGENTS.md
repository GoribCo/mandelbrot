## Contents

Everything an editor may change is in `contents/` (see README, "Contents"): no page texts, names or language codes in the code. Each part is a folder with `data.yaml` and one file per language. `scripts/contents.mjs` writes `src/generated/`; never edit that. Every text exists in all languages of `contents/site/data.yaml`. Raise `version:` in `en.yaml` when a meaning changes, and set it in the translations once they follow. `/privacy/` must stay true: change it when the site stores, sends or loads something new. Add a rule to `scripts/contents.mjs` when a new mistake becomes possible.

<!-- BEGIN:nextjs-agent-rules -->

## Code

`README.md` ("Where things are", "Add a fractal") has the layout. Everything about one fractal's maths is in its file in `src/fractals/rules/`: never test for a fractal by name elsewhere if a line in its `data.yaml` or a part of its rule can say it. `src/fractals/` and what the scripts use of `src/lib/` are also run by plain Node: no React, no enums, imports with `.ts`. Names in addresses (`src/lib/settings.ts`, `src/lib/viewLink.ts`) must keep working, as people have shared them.

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
