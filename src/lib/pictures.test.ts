import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { PLACES } from "./config/places";
import { PAGE_PICTURES, picturePixelSize } from "./pictures";

test("whole fractals are files and places are not", () => {
  const files = readdirSync("src/lib/images/generated").map((file) => file.replace(/\.webp$/, ""));
  expect(PAGE_PICTURES.filter(({ file }) => file).map(({ name }) => name).sort()).toEqual(files.sort());
  expect(PAGE_PICTURES.filter(({ file }) => !file)).toHaveLength(PLACES.length);
});

test("a picture shows the same area at every size", () => {
  for (const picture of PAGE_PICTURES) {
    const { width, height } = picture;
    expect(picturePixelSize(picture, width / 2, height / 2)).toBeCloseTo(2 * picturePixelSize(picture, width, height), 12);
  }
});
