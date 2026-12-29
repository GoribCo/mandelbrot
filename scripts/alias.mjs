/**
 * Lets the scripts import "@/lib/view" as well as "../src/lib/view.ts". Next.js knows the short form, but
 * Node.js does not, and editors that tidy up imports like to switch to it.
 */
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url);

registerHooks({
  resolve(name, context, next) {
    if (!name.startsWith("@/")) return next(name, context);
    const file = ["", ".ts", "/index.ts"].map((end) => new URL(name.slice(2) + end, SRC)).find((url) => /\.\w+$/.test(url.pathname) && existsSync(url));
    return next(file?.href ?? name, context);
  },
});
