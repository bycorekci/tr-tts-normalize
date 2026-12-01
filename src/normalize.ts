import { attachSuffix, ordinalize, romanToNumber, toWords } from "./numbers.ts";

export interface NormalizeOptions {
  /** Extra abbreviations, merged over the defaults. `{ "Yzb.": "yüzbaşı" }` */
  abbreviations?: Record<string, string>;
  /** Extra titles: like abbreviations, but never end a sentence (so their period is always dropped). */
  titles?: Record<string, string>;
  /** Expand units after numbers ("5 km" → "beş kilometre"). Default: true. */
  units?: boolean;
  /** Expand currency amounts ("₺150" → "yüz elli lira"). Default: true. */
  currency?: boolean;
}

export const DEFAULT_TITLES: Readonly<Record<string, string>> = {
  "Prof.": "profesör",
  "Doç.": "doçent",
  "Dr.": "doktor",
  "Av.": "avukat",
  "Op.": "operatör",
  "Uzm.": "uzman",
  "Yrd.": "yardımcı",
  "Öğr.": "öğretim",
  "Arş.": "araştırma",
  "Gör.": "görevlisi",
  "Sn.": "sayın",
  "No.": "numara",
  "Tel.": "telefon",
};

export const DEFAULT_ABBREVIATIONS: Readonly<Record<string, string>> = {
  "vb.": "ve benzeri",
  "vs.": "vesaire",
  "vd.": "ve diğerleri",
  "örn.": "örneğin",
  "bkz.": "bakınız",
  "yy.": "yüzyıl",
  "M.Ö.": "milattan önce",
  "M.S.": "milattan sonra",
  "MÖ": "milattan önce",
  "Mah.": "mahallesi",
  "Cad.": "caddesi",
  "Sok.": "sokak",
};

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

const CURRENCIES: Record<string, { main: string; sub: string }> = {
  "₺": { main: "lira", sub: "kuruş" },
  TL: { main: "lira", sub: "kuruş" },
  $: { main: "dolar", sub: "sent" },
  USD: { main: "dolar", sub: "sent" },
  "€": { main: "avro", sub: "sent" },
  EUR: { main: "avro", sub: "sent" },
  "£": { main: "sterlin", sub: "peni" },
  GBP: { main: "sterlin", sub: "peni" },
};

const UNITS: Record<string, string> = {
  km: "kilometre",
  cm: "santimetre",
  mm: "milimetre",
  m: "metre",
  kg: "kilogram",
  mg: "miligram",
  g: "gram",
  ml: "mililitre",
  lt: "litre",
  sn: "saniye",
  dk: "dakika",
  "°C": "derece",
  "°": "derece",
};

// Building blocks. Everything runs with the `u` flag so \p{L} covers ç, ğ, ı, ö, ş, ü.
const NUM = String.raw`\d{1,3}(?:\.\d{3})+|\d+`;
const BEFORE = String.raw`(?<![\p{L}\p{N}.,])`;
const SUFFIX = String.raw`(?:['’](\p{L}+))?`;
const AFTER = String.raw`(?![\p{L}\p{N}]|[.,]\d)`;

const re = (source: string) => new RegExp(source, "gu");

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const numberString = (minus: string | undefined, int: string, frac: string | undefined) =>
  `${minus ?? ""}${int}${frac !== undefined ? `,${frac}` : ""}`;

// "TL" is read "te-le", so authors write front-vowel suffixes ("TL'ye").
// "lira" needs the back-vowel form ("liraya").
const toBackVowels = (suffix: string) =>
  suffix.replace(/[eiöü]/g, (c) => ({ e: "a", i: "ı", ö: "o", ü: "u" })[c as "e" | "i" | "ö" | "ü"]);

function capitalizeIfSentenceStart(word: string, offset: number, input: string, known: Record<string, string>): string {
  const before = input.slice(0, offset);
  const previous = /(\S+)\s+$/u.exec(before)?.[1];
  if (previous && previous in known) return word; // "Prof. Dr." is one sentence
  if (/(^|[.!?…]\s+|\n\s*)$/u.test(before)) {
    return word.charAt(0).toLocaleUpperCase("tr") + word.slice(1);
  }
  return word;
}

function expandAbbreviations(text: string, abbreviations: Record<string, string>, titles: Record<string, string>): string {
  const all = { ...abbreviations, ...titles };
  const keys = Object.keys(all).sort((a, b) => b.length - a.length);
  if (keys.length === 0) return text;
  const alternatives = keys.map((k) => escape(k) + (/\p{L}$/u.test(k) ? String.raw`(?![\p{L}\p{N}])` : ""));
  const pattern = re(String.raw`(?<![\p{L}\p{N}])(?:${alternatives.join("|")})`);

  return text.replace(pattern, (match: string, offset: number, input: string) => {
    let expansion = capitalizeIfSentenceStart(all[match], offset, input, all);
    if (match.endsWith(".") && !(match in titles)) {
      // Keep the period when the abbreviation also ends the sentence.
      const rest = input.slice(offset + match.length);
      if (/^\s*$/u.test(rest) || /^[ \t]*\n/u.test(rest) || /^[ \t]+\p{Lu}/u.test(rest)) expansion += ".";
    }
    return expansion;
  });
}

/**
 * Rewrites Turkish text so a text-to-speech engine reads it naturally:
 * numbers, dates, times, ordinals, Roman numerals, percentages, currency,
 * units and common abbreviations become words.
 *
 * @example normalize("II. Abdülhamid 1876'da tahta çıktı.")
 * // "ikinci Abdülhamid bin sekiz yüz yetmiş altıda tahta çıktı."
 */
export function normalize(text: string, options: NormalizeOptions = {}): string {
  const { units = true, currency = true } = options;
  const titles = { ...DEFAULT_TITLES, ...options.titles };
  const abbreviations = { ...DEFAULT_ABBREVIATIONS, ...options.abbreviations };

  let out = text.replace(/\r\n?/g, "\n");

  out = expandAbbreviations(out, abbreviations, titles);

  // Dates: 15.03.2024, 15/03/2024
  out = out.replace(
    re(String.raw`${BEFORE}(\d{1,2})[./](\d{1,2})[./](\d{4})${SUFFIX}(?![\p{N}])`),
    (match, d: string, m: string, y: string, suffix?: string) => {
      const day = Number(d);
      const month = Number(m);
      if (day < 1 || day > 31 || month < 1 || month > 12) return match;
      return `${toWords(day)} ${MONTHS[month - 1]} ${attachSuffix(toWords(y), suffix)}`;
    },
  );

  // Times: 14:30, "saat 14.30"
  const timeToWords = (h: string, m: string, suffix?: string) => {
    const minutes = Number(m);
    const minuteWords = minutes === 0 ? "" : minutes < 10 ? ` sıfır ${toWords(minutes)}` : ` ${toWords(minutes)}`;
    return attachSuffix(toWords(Number(h)) + minuteWords, suffix);
  };
  out = out.replace(
    re(String.raw`(?<![\p{L}\p{N}.,:])([01]?\d|2[0-3]):([0-5]\d)${SUFFIX}(?![\p{N}:])`),
    (_m, h: string, m: string, suffix?: string) => timeToWords(h, m, suffix),
  );
  out = out.replace(
    re(String.raw`(?<=(?<![\p{L}])[Ss]aat[ ]+)([01]?\d|2[0-3])\.([0-5]\d)${SUFFIX}${AFTER}`),
    (_m, h: string, m: string, suffix?: string) => timeToWords(h, m, suffix),
  );

  // Roman ordinals: "II. Abdülhamid", "XIX. yüzyıl", "XIX yüzyıl".
  // Single L, C, D, M are skipped because they are usually initials ("M. Kemal").
  const romanOrdinal = (match: string, roman: string) => {
    if (/^[LCDM]$/.test(roman)) return match;
    const value = romanToNumber(roman);
    return value === undefined ? match : ordinalize(toWords(value));
  };
  out = out.replace(re(String.raw`(?<![\p{L}\p{N}])([IVXLCDM]+)\.(?=[ \t]+\p{L})`), romanOrdinal);
  out = out.replace(re(String.raw`(?<![\p{L}\p{N}])([IVXLCDM]+)(?=[ \t]+(?:yüzyıl|asır))`), romanOrdinal);

  // Arabic ordinals: "3. sınıf", "1. Dünya Savaşı". A long number before a
  // capital letter is more likely a sentence end ("... 1923. Cumhuriyet").
  out = out.replace(
    re(String.raw`${BEFORE}(\d+)\.(?=[ \t]+(\p{L}))`),
    (match, n: string, next: string) =>
      next === next.toLocaleLowerCase("tr") || n.length <= 2 ? ordinalize(toWords(n)) : match,
  );

  // Percentages: %25, %3,5'i, 25%
  out = out.replace(
    re(String.raw`%[ ]?(-)?(${NUM})(?:,(\d+))?${SUFFIX}${AFTER}`),
    (_m, minus, int: string, frac, suffix?: string) =>
      `yüzde ${attachSuffix(toWords(numberString(minus, int, frac)), suffix)}`,
  );
  out = out.replace(
    re(String.raw`${BEFORE}(-)?(${NUM})(?:,(\d+))?[ ]?%`),
    (_m, minus, int: string, frac) => `yüzde ${toWords(numberString(minus, int, frac))}`,
  );

  if (currency) {
    const money = (int: string, cents: string | undefined, code: string, suffix?: string) => {
      const { main, sub } = CURRENCIES[code];
      const centValue = cents === undefined ? 0 : Number(cents.padEnd(2, "0"));
      if (suffix && centValue > 0) return undefined;
      let words = `${toWords(int)} ${main}`;
      if (centValue > 0) words += ` ${toWords(centValue)} ${sub}`;
      if (suffix && code === "TL") suffix = toBackVowels(suffix);
      return attachSuffix(words, suffix);
    };
    out = out.replace(
      re(String.raw`(?<![\p{L}\p{N}])([₺$€£])[ ]?(${NUM})(?:,(\d{1,2}))?${SUFFIX}${AFTER}`),
      (match, code: string, int: string, cents?: string, suffix?: string) => money(int, cents, code, suffix) ?? match,
    );
    out = out.replace(
      re(String.raw`${BEFORE}(${NUM})(?:,(\d{1,2}))?[ ]?(TL|USD|EUR|GBP|[₺$€£])${SUFFIX}(?![\p{L}\p{N}])`),
      (match, int: string, cents: string | undefined, code: string, suffix?: string) => {
        if (suffix && /^(USD|EUR|GBP)$/.test(code)) return match;
        return money(int, cents, code, suffix) ?? match;
      },
    );
  }

  if (units) {
    const unitKeys = Object.keys(UNITS).sort((a, b) => b.length - a.length).map(escape).join("|");
    out = out.replace(
      re(String.raw`${BEFORE}(-)?(${NUM})(?:,(\d+))?[ ]?(${unitKeys})(?![\p{L}\p{N}'’/])`),
      (_m, minus, int: string, frac, unit: string) => `${toWords(numberString(minus, int, frac))} ${UNITS[unit]}`,
    );
  }

  // Ranges: 1914-1918 → "1914 – 1918" so the engine pauses instead of reading a minus.
  out = out.replace(/(?<=\d)[ ]?[-–][ ]?(?=\d)/gu, " – ");

  // Everything else that looks like a number: 1923, 1.250.000, 3,75, -5, 1990'lı, 4'üncü
  out = out.replace(
    re(String.raw`${BEFORE}(-(?=\d))?(${NUM})(?:,(\d+))?${SUFFIX}${AFTER}`),
    (_m, minus, int: string, frac, suffix?: string) => attachSuffix(toWords(numberString(minus, int, frac)), suffix),
  );

  out = out.replace(/[ \t]&[ \t]/g, " ve ");
  return out.replace(/[ \t]{2,}/g, " ");
}
