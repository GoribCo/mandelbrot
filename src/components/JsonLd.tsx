/** Structured data for search engines and AI tools. */
export function JsonLd({ data }: { data: object }) {
  // "<" is escaped so that no text can close the script tag.
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
