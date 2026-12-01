import { test } from "node:test";
import assert from "node:assert/strict";
import { toWords, toOrdinal, romanToNumber, attachSuffix } from "../src/index.ts";

test("cardinals", () => {
  const cases: [number | string | bigint, string][] = [
    [0, "sıfır"],
    [7, "yedi"],
    [10, "on"],
    [19, "on dokuz"],
    [100, "yüz"],
    [101, "yüz bir"],
    [250, "iki yüz elli"],
    [1000, "bin"],
    [1001, "bin bir"],
    [1923, "bin dokuz yüz yirmi üç"],
    [2000, "iki bin"],
    [11000, "on bir bin"],
    [100000, "yüz bin"],
    [101000, "yüz bir bin"],
    [1000000, "bir milyon"],
    ["1.250.000", "bir milyon iki yüz elli bin"],
    [3_000_000_000n, "üç milyar"],
    [-12, "eksi on iki"],
  ];
  for (const [input, expected] of cases) assert.equal(toWords(input), expected, String(input));
});

test("decimals", () => {
  assert.equal(toWords("3,5"), "üç virgül beş");
  assert.equal(toWords("3,05"), "üç virgül sıfır beş");
  assert.equal(toWords("0,25"), "sıfır virgül yirmi beş");
  assert.equal(toWords(2.75), "iki virgül yetmiş beş");
});

test("leading zeros are read digit by digit", () => {
  assert.equal(toWords("007"), "sıfır sıfır yedi");
});

test("ordinals follow vowel harmony", () => {
  const cases: [number, string][] = [
    [1, "birinci"],
    [2, "ikinci"],
    [3, "üçüncü"],
    [4, "dördüncü"],
    [5, "beşinci"],
    [6, "altıncı"],
    [9, "dokuzuncu"],
    [10, "onuncu"],
    [30, "otuzuncu"],
    [40, "kırkıncı"],
    [60, "altmışıncı"],
    [90, "doksanıncı"],
    [100, "yüzüncü"],
    [1000, "bininci"],
    [23, "yirmi üçüncü"],
    [1_000_000, "bir milyonuncu"],
  ];
  for (const [input, expected] of cases) assert.equal(toOrdinal(input), expected, String(input));
});

test("roman numerals", () => {
  assert.equal(romanToNumber("XIX"), 19);
  assert.equal(romanToNumber("MCMXXIII"), 1923);
  assert.equal(romanToNumber("IIII"), undefined);
  assert.equal(romanToNumber("ABC"), undefined);
});

test("suffix softens dört", () => {
  assert.equal(attachSuffix("dört", "ü"), "dördü");
  assert.equal(attachSuffix("dört", "te"), "dörtte");
  assert.equal(attachSuffix("üç", "ü"), "üçü");
});
