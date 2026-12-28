/**
 * Serves out/ the way GitHub Pages does: under the base path, with 404.html for
 * anything missing. Usage: NEXT_PUBLIC_BASE_PATH=/mandelbrot pnpm preview
 */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";

const root = join(import.meta.dirname, "..", "out");
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const port = Number(process.env.PORT ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
};
const stat = (path) => statSync(path, { throwIfNoEntry: false });

createServer((request, response) => {
  const send = (status, file) => {
    response.writeHead(status, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(response);
  };
  const missing = () => send(404, join(root, "404.html"));
  let path;
  try {
    path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    return missing();
  }
  if (base && path !== base && !path.startsWith(`${base}/`)) return missing();
  const file = normalize(join(root, path.slice(base.length)));
  if (file !== root && !file.startsWith(root + sep)) return missing();
  const found = stat(file);
  if (found?.isDirectory()) {
    if (!path.endsWith("/")) return response.writeHead(301, { location: `${path}/` }).end();
    return stat(join(file, "index.html")) ? send(200, join(file, "index.html")) : missing();
  }
  return found ? send(200, file) : missing();
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}${base}/`));
