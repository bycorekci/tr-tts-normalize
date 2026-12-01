const ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const SCALES = ["", "bin", "milyon", "milyar", "trilyon", "katrilyon", "kentilyon"];

const VOWELS = "aeıioöuü";

function belowThousand(n: number): string[] {
  const words: string[] = [];
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;
  if (h > 0) {
    if (h > 1) words.push(ONES[h]);
    words.push("yüz");
  }
  if (t > 0) words.push(TENS[t]);
  if (o > 0) words.push(ONES[o]);
  return words;
}

function integerToWords(value: bigint): string {
  if (value === 0n) return "sıfır";
  if (value < 0n) return `eksi ${integerToWords(-value)}`;

  const groups: number[] = [];
  let rest = value;
  while (rest > 0n) {
    groups.push(Number(rest % 1000n));
    rest /= 1000n;
  }
  if (groups.length > SCALES.length) {
    throw new RangeError("Number is too large to spell out");
  }

  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    // Turkish says "bin", never "bir bin".
    if (!(i === 1 && g === 1)) words.push(...belowThousand(g));
    if (SCALES[i]) words.push(SCALES[i]);
  }
  return words.join(" ");
}

function digitsToWords(digits: string): string {
  return [...digits].map((d) => (d === "0" ? "sıfır" : ONES[Number(d)])).join(" ");
}

/**
 * Spells out an integer or decimal number in Turkish.
 *
 * Accepts numbers, bigints, or strings in Turkish notation
 * ("1.250.000", "3,75", "-12").
 *
 * @example toWords(1923) // "bin dokuz yüz yirmi üç"
 * @example toWords("3,05") // "üç virgül sıfır beş"
 */
export function toWords(input: number | bigint | string): string {
  if (typeof input === "bigint") return integerToWords(input);

  let text: string;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) throw new RangeError("Number must be finite");
    text = String(input).replace(".", ",");
    if (/e/i.test(text)) throw new RangeError("Exponent notation is not supported");
  } else {
    text = input.trim();
  }

  const match = /^(-)?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/.exec(text);
  if (!match) throw new TypeError(`Not a number: ${JSON.stringify(input)}`);
  const [, minus, intPart, fracPart] = match;

  const digits = intPart.replaceAll(".", "");
  let words =
    digits.length > 1 && digits.startsWith("0")
      ? digitsToWords(digits)
      : integerToWords(BigInt(digits));

  if (fracPart !== undefined) {
    const leadingZeros = /^0*/.exec(fracPart)![0];
    const restDigits = fracPart.slice(leadingZeros.length);
    const fracWords = [
      ...[...leadingZeros].map(() => "sıfır"),
      ...(restDigits ? [integerToWords(BigInt(restDigits))] : []),
    ];
    words = `${words} virgül ${fracWords.join(" ")}`;
  }
  return minus ? `eksi ${words}` : words;
}

function lastVowel(word: string): string | undefined {
  for (let i = word.length - 1; i >= 0; i--) {
    if (VOWELS.includes(word[i])) return word[i];
  }
  return undefined;
}

/**
 * Attaches a suffix to spelled-out words, applying the consonant softening
 * Turkish needs for numbers ("dört" + "ü" → "dördü").
 *
 * The suffix itself is kept as written: authors already pick the form that
 * matches the spoken number ("5'e", "6'ya", "1990'lı").
 */
export function attachSuffix(words: string, suffix: string | undefined): string {
  if (!suffix) return words;
  if (words.endsWith("dört") && VOWELS.includes(suffix[0]?.toLocaleLowerCase("tr") ?? "")) {
    return `${words.slice(0, -1)}d${suffix}`;
  }
  return words + suffix;
}

/**
 * Turns spelled-out cardinal words into their ordinal form.
 *
 * @example ordinalize("yirmi üç") // "yirmi üçüncü"
 */
export function ordinalize(words: string): string {
  const v = lastVowel(words);
  const harmony = v === "a" || v === "ı" ? "ı" : v === "e" || v === "i" ? "i" : v === "o" || v === "u" ? "u" : "ü";
  const endsWithVowel = VOWELS.includes(words[words.length - 1]);
  const suffix = endsWithVowel ? `nc${harmony}` : `${harmony}nc${harmony}`;
  return attachSuffix(words, suffix);
}

/**
 * Spells out an ordinal number in Turkish.
 *
 * @example toOrdinal(4) // "dördüncü"
 */
export function toOrdinal(input: number | bigint | string): string {
  return ordinalize(toWords(input));
}

const ROMAN = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

/**
 * Parses a Roman numeral (I–MMMCMXCIX). Returns `undefined` if it is not valid.
 */
export function romanToNumber(roman: string): number | undefined {
  if (!roman || !ROMAN.test(roman)) return undefined;
  let total = 0;
  for (let i = 0; i < roman.length; i++) {
    const value = ROMAN_VALUES[roman[i]];
    const next = ROMAN_VALUES[roman[i + 1]] ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}
