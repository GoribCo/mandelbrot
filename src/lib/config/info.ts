/** Pages about the site itself, each with a picture for shared links. */
export const INFO = {
  help: { path: "/help/", picture: "sierpinski-triangle" },
  faq: { path: "/faq/", picture: "dragon-curve" },
  contact: { path: "/contact/", picture: "barnsley-fern" },
  privacy: { path: "/privacy/", picture: "koch-snowflake" },
  terms: { path: "/terms/", picture: "sierpinski-carpet" },
} as const;
export type InfoId = keyof typeof INFO;
export const INFO_IDS = Object.keys(INFO) as InfoId[];
