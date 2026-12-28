/** schema.org descriptions of the site and its pages. */
import type { Question } from "@/config/questions";
import { MAKER, SITE_NAME, absoluteUrl } from "@/config/site";
import { UI } from "@/i18n";
import { LANGUAGES, localPath, type Lang } from "@/i18n/languages";

const MAKER_ID = `${MAKER.url}#org`;
const SITE_ID = absoluteUrl("/#site");

export function siteSchema(lang: Lang) {
  return {
    "@graph": [
      { "@type": "Organization", "@id": MAKER_ID, name: MAKER.name, url: MAKER.url, sameAs: [MAKER.github] },
      {
        "@type": "WebSite", "@id": SITE_ID, name: SITE_NAME, url: absoluteUrl("/"),
        description: UI[lang].description, inLanguage: LANGUAGES.map(({ code }) => code), publisher: { "@id": MAKER_ID },
      },
    ],
  };
}

export function articleSchema(article: {
  lang: Lang;
  title: string;
  description: string;
  path: string;
  /** File name in public/og, without the extension. */
  image: string;
  about: readonly { name: string; alternateName?: string; description?: string }[];
}) {
  const url = absoluteUrl(localPath(article.lang, article.path));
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
    inLanguage: article.lang,
    isAccessibleForFree: true,
  };
}

export function explorerSchema(lang: Lang, name: string, description: string) {
  const url = absoluteUrl(localPath(lang, "/explorer/"));
  return {
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name,
    url,
    description,
    image: absoluteUrl("/og/explorer.png"),
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    inLanguage: lang,
    browserRequirements: "Requires JavaScript",
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    author: { "@id": MAKER_ID },
    publisher: { "@id": MAKER_ID },
    isPartOf: { "@id": SITE_ID },
  };
}

/** The path from the home page, given as [name, path] pairs below it. */
export function breadcrumbSchema(lang: Lang, home: string, trail: readonly (readonly [string, string])[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [[home, "/"] as const, ...trail].map(([name, path], i) => ({
      "@type": "ListItem", position: i + 1, name, item: absoluteUrl(localPath(lang, path)),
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
