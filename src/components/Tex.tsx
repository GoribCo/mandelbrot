import "katex/dist/katex.min.css";
import katex from "katex";

/** Typesets TeX while the site is built. Use only in server components. */
export function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, throwOnError: true });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
