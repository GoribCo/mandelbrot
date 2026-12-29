/** schema.org descriptions of the site and its pages. */
import { MAKER, SITE_NAME, absoluteUrl } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import { LANGUAGES, localPath, type Lang } from "@/lib/i18n/languages";
import type { Question } from "@/lib/i18n/types";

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
  /** File name in public/og. */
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
    image: absoluteUrl(`/og/${article.image}`),
    about: article.about.map((subject) => ({ "@type": "DefinedTerm", ...subject })),
    author: { "@id": MAKER_ID },
    publisher: { "@id": MAKER_ID },
    isPartOf: { "@id": SITE_ID },
    inLanguage: article.lang,
    isAccessibleForFree: true,
  };
}

/** A picture with a page of its own. */
export function pictureSchema(page: { lang: Lang; title: string; description: string; path: string; image: string }) {
  const url = absoluteUrl(localPath(page.lang, page.path));
  return {
    "@type": "ImageObject",
    "@id": `${url}#picture`,
    name: page.title,
    description: page.description,
    contentUrl: absoluteUrl(`/og/${page.image}`),
    mainEntityOfPage: url,
    creator: { "@id": MAKER_ID },
    isPartOf: { "@id": SITE_ID },
    inLanguage: page.lang,
    isAccessibleForFree: true,
  };
}

/** A sheet to print for school. */
export function worksheetSchema(sheet: {
  lang: Lang; title: string; description: string; path: string; image: string;
  ages: readonly [from: number, to: number]; minutes: number;
}) {
  const url = absoluteUrl(localPath(sheet.lang, sheet.path));
  return {
    "@type": "LearningResource",
    "@id": `${url}#sheet`,
    name: sheet.title,
    description: sheet.description,
    url,
    image: absoluteUrl(`/og/${sheet.image}`),
    learningResourceType: "Worksheet",
    typicalAgeRange: sheet.ages.join("-"),
    timeRequired: `PT${sheet.minutes}M`,
    author: { "@id": MAKER_ID },
    publisher: { "@id": MAKER_ID },
    isPartOf: { "@id": SITE_ID },
    inLanguage: sheet.lang,
    isAccessibleForFree: true,
  };
}

/** A page that does something, such as the explorer. */
export function appSchema({ lang, name, description, path, image }: { lang: Lang; name: string; description: string; path: string; image: string }) {
  const url = absoluteUrl(localPath(lang, path));
  return {
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name,
    url,
    description,
    image: absoluteUrl(`/og/${image}`),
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
