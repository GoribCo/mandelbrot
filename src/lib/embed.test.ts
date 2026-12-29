import { expect, it } from "vitest";
import { embedCode } from "./embed.ts";
import { homeView } from "./view.ts";
import { parseView, serialiseView } from "./viewLink.ts";

it("writes code that opens the same view, in the same language", () => {
  const view = { ...homeView("julia", "ember"), zoom: 12.5, relief: true };
  const code = embedCode(view, { lang: "bn", name: 'A "quoted" <name>', height: 450 });
  const [frame, page] = [...code.matchAll(/(?:src|href)="([^"]+)"/g)].map(([, url]) => new URL(url.replaceAll("&amp;", "&")));
  expect(frame.pathname).toMatch(/\/embed\/bn\/$/);
  expect(page.pathname).toMatch(/\/bn\/explorer\/$/);
  for (const { searchParams } of [frame, page]) expect(serialiseView(parseView(searchParams), true)).toBe(serialiseView(view, true));
  expect(code).toContain('title="A &quot;quoted&quot; &lt;name>" width="100%" height="450"');
});
