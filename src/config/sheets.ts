/** The classroom sheets: everything that does not depend on the language. The words are in i18n/*-sheets.ts. */

export type SheetId = "carpet" | "koch" | "map" | "rule" | "zoom" | "complex";

/** Where pupils write or draw the answer to a task. */
export type AnswerSpace =
  | { lines: number }
  | { drawing: "grid" | "plane" | "line" | "box" }
  | {
      /** "@0" stands for the first of the sheet's `table` words. */
      header: readonly string[];
      /** With the answers. Decimals have a point, which some languages turn into a comma. */
      rows: readonly (readonly string[])[];
      /** How many cells of each row are filled in for the pupils. */
      given: readonly number[];
    };

export interface Sheet {
  id: SheetId;
  ages: readonly [from: number, to: number];
  minutes: number;
  /** Name of a picture in src/images, for lists and shared links. */
  picture: string;
  /** Where the code on the sheet leads, in English. */
  live: string;
  figure?: "carpet" | "koch" | "map" | "zoom";
  tasks: readonly AnswerSpace[];
}

/** Points to find on the map. */
export const MAP_POINTS = [["A", -1, 0], ["B", 0.5, 0.5], ["C", 0, 0.5], ["D", -1.5, -0.5]] as const;

/** From easy to hard. */
export const SHEETS: readonly Sheet[] = [
  {
    id: "carpet", ages: [9, 12], minutes: 30, picture: "sierpinski-carpet", live: "/fractals/sierpinski-carpet/", figure: "carpet",
    tasks: [
      { header: ["@0", "0", "1", "2", "3"], rows: [["@1", "1", "8", "64", "512"]], given: [1] },
      { lines: 1 },
      { drawing: "grid" },
      { lines: 2 },
      { lines: 2 },
    ],
  },
  {
    id: "map", ages: [10, 13], minutes: 40, picture: "mandelbrot", live: "/explorer/?f=mandelbrot", figure: "map",
    tasks: [{ lines: 1 }, { lines: 1 }, { lines: 1 }, { lines: 1 }, { drawing: "box" }],
  },
  {
    id: "koch", ages: [11, 14], minutes: 40, picture: "koch-snowflake", live: "/fractals/koch-snowflake/", figure: "koch",
    tasks: [
      {
        header: ["@0", "@1", "@2", "@3"],
        rows: [["0", "3", "9", "27"], ["1", "12", "3", "36"], ["2", "48", "1", "48"], ["3", "192", "1/3", "64"]],
        given: [4, 1, 1, 1],
      },
      { lines: 1 }, { lines: 1 }, { lines: 2 }, { lines: 2 },
    ],
  },
  {
    id: "rule", ages: [12, 15], minutes: 45, picture: "mandelbrot-elephant-valley", live: "/how-it-works/",
    tasks: [
      {
        header: ["c", "@0", "@1 1", "@1 2", "@1 3", "@1 4", "@1 5"],
        rows: [
          ["1", "0", "1", "2", "5", "26", "677"],
          ["−1", "0", "−1", "0", "−1", "0", "−1"],
          ["−2", "0", "−2", "2", "2", "2", "2"],
          ["0.2", "0", "0.2", "0.24", "0.26", "0.27", "0.27"],
          ["−3", "0", "−3", "6", "33", "1086", "1 179 393"],
        ],
        given: [7, 2, 2, 2, 2],
      },
      { lines: 1 }, { lines: 3 }, { drawing: "line" }, { lines: 3 },
    ],
  },
  {
    id: "zoom", ages: [13, 16], minutes: 45, picture: "mandelbrot-spiral-island", live: "/explorer/?tour=dive", figure: "zoom",
    tasks: [
      {
        header: ["@0", "@1", "@2"],
        rows: [
          ["1", "0.1", "10⁻¹"], ["400", "40", "4 × 10¹"], ["40 000", "4000", "4 × 10³"],
          ["1 000 000", "100 000", "10⁵"], ["10¹²", "100 000 000 000", "10¹¹"],
        ],
        given: [3, 1, 1, 1, 1],
      },
      { lines: 2 }, { lines: 3 }, { lines: 3 },
    ],
  },
  {
    id: "complex", ages: [16, 18], minutes: 45, picture: "mandelbrot-snow-star", live: "/explorer/?f=mandelbrot",
    tasks: [
      {
        header: ["c", "@0", "@1 1", "@1 2", "@1 3", "@1 4"],
        rows: [
          ["i", "0", "i", "−1 + i", "−i", "−1 + i"],
          ["1 + i", "0", "1 + i", "1 + 3i", "−7 + 7i", "1 − 97i"],
          ["−1 + i", "0", "−1 + i", "−1 − i", "−1 + 3i", "−9 − 5i"],
        ],
        given: [4, 2, 2],
      },
      { lines: 2 }, { drawing: "plane" }, { lines: 2 }, { lines: 3 },
    ],
  },
];

export const sheetPath = (id: string) => `/classroom/${id}/`;
