import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { PAGE_PICTURES, picturePixelSize } from "./pictures";

test("every picture file can be drawn again in other colours", () => {
  const files = readdirSync("src/images/generated").map((file) => file.replace(/\.webp$/, ""));
  expect(PAGE_PICTURES.map(({ name }) => name).sort()).toEqual(files.sort());
});

test("a picture shows the same area at every size", () => {
  for (const picture of PAGE_PICTURES) {
    const { width, height } = picture;
    expect(picturePixelSize(picture, width / 2, height / 2)).toBeCloseTo(2 * picturePixelSize(picture, width, height), 12);
  }
});
