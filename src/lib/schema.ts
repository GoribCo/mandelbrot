/** schema.org descriptions of the site and its pages. */
import type { Question } from "@/config/questions";
import { MAKER, SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/config/site";

const MAKER_ID = `${MAKER.url}#org`;
const SITE_ID = absoluteUrl("/#site");

export function siteSchema() {
  return {
    "@graph": [
      { "@type": "Organization", "@id": MAKER_ID, name: MAKER.name, url: MAKER.url, sameAs: [MAKER.github] },
      {
        "@type": "WebSite", "@id": SITE_ID, name: SITE_NAME, url: absoluteUrl("/"),
        description: SITE_DESCRIPTION, inLanguage: "en", publisher: { "@id": MAKER_ID },
      },
    ],
  };
}

export function articleSchema(article: {
  title: string;
  description: string;
  path: string;
  /** File name in public/og, without the extension. */
  image: string;
  about: readonly { name: string; description?: string }[];
}) {
  const url = absoluteUrl(article.path);
  return {
    "@type": "TechArticle",
    "@id": `${url}#article`,
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(`/og/${article.image}.png`),
    about: article.about.map((subject) => ({ "@type": "DefinedTerm", ...subject })),
    author: { "@id": MAKER_ID },
    publisher: { "@id": MAKER_ID },
    isPartOf: { "@id": SITE_ID },
    inLanguage: "en",
    isAccessibleForFree: true,
  };
}

export function explorerSchema(description: string) {
  return {
    "@type": "WebApplication",
    "@id": absoluteUrl("/explorer/#app"),
    name: "Fractal Charts explorer",
    url: absoluteUrl("/explorer/"),
    description,
    image: absoluteUrl("/og/explorer.png"),
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    author: { "@id": MAKER_ID },
    publisher: { "@id": MAKER_ID },
    isPartOf: { "@id": SITE_ID },
  };
}

/** The path from the home page, given as [name, path] pairs below it. */
export function breadcrumbSchema(trail: readonly (readonly [string, string])[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"] as const, ...trail].map(([name, path], i) => ({
      "@type": "ListItem", position: i + 1, name, item: absoluteUrl(path),
    })),
  };
}

/** Use only for questions that the page also shows. */
export function questionsSchema(questions: readonly Question[]) {
  return {
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
