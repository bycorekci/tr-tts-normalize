# tr-tts-normalize

Rewrites Turkish text so text-to-speech engines (ElevenLabs, Azure, Google, Piper, …) read it the way a Turkish narrator would. Numbers, dates, times, ordinals, Roman numerals, percentages, currency, units and common abbreviations become words.

Zero dependencies, TypeScript types included.

```ts
import { normalize } from "tr-tts-normalize";

normalize("II. Abdülhamid 1876'da tahta çıktı; %40 zam, 12,50 TL.");
// "ikinci Abdülhamid bin sekiz yüz yetmiş altıda tahta çıktı; yüzde kırk zam, on iki lira elli kuruş."
```

TTS engines often read Turkish numbers digit by digit, in English, or with the wrong suffix ("1876'da" → "one thousand…"). Writing them out before synthesis avoids that and gives you control over how each one is read.

## Install

```bash
npm install tr-tts-normalize
```

## What it handles

| Input | Output |
|---|---|
| `1923'te` | bin dokuz yüz yirmi üçte |
| `1990'lı yıllar` | bin dokuz yüz doksanlı yıllar |
| `4'ü de` | dördü de |
| `1.250.000` | bir milyon iki yüz elli bin |
| `3,75` · `-5` | üç virgül yetmiş beş · eksi beş |
| `15.03.2024` | on beş Mart iki bin yirmi dört |
| `14:30'da` · `saat 20.00'de` | on dört otuzda · saat yirmide |
| `3. sınıf` · `1. Dünya Savaşı` | üçüncü sınıf · birinci Dünya Savaşı |
| `II. Abdülhamid` · `XIX. yüzyıl` | ikinci Abdülhamid · on dokuzuncu yüzyıl |
| `%25` · `%50'si` | yüzde yirmi beş · yüzde ellisi |
| `₺150` · `100 TL'ye` · `$20` | yüz elli lira · yüz liraya · yirmi dolar |
| `42 km` · `2,5 kg` · `30°C` | kırk iki kilometre · iki virgül beş kilogram · otuz derece |
| `1914-1918` | bin dokuz yüz on dört – bin dokuz yüz on sekiz |
| `Prof. Dr.` · `vb.` · `M.Ö.` | profesör doktor · ve benzeri · milattan önce |

Suffixes written after an apostrophe are kept as the author wrote them, since they already match the spoken number. The one change is the consonant softening numbers need (`4'ü` → *dördü*). For `TL`, the suffix is moved to back vowels so it fits *lira* (`TL'ye` → *liraya*).

## API

### `normalize(text, options?)`

| Option | Default | |
|---|---|---|
| `abbreviations` | — | Extra abbreviations, e.g. `{ "Bşk.": "başkan" }`. If one ends a sentence, its period is kept. |
| `titles` | — | Extra titles, e.g. `{ "Yzb.": "yüzbaşı" }`. Their period is always dropped. |
| `units` | `true` | Expand units after numbers. |
| `currency` | `true` | Expand currency amounts. |

### Lower-level helpers

```ts
import { toWords, toOrdinal, romanToNumber } from "tr-tts-normalize";

toWords(1923);       // "bin dokuz yüz yirmi üç"
toWords("3,05");     // "üç virgül sıfır beş"
toWords(3_000_000_000n); // "üç milyar"
toOrdinal(40);       // "kırkıncı"
romanToNumber("XIX"); // 19
```

## Heuristics and limits

- **Ordinal or sentence end?** `3. sınıf` and `1. Dünya Savaşı` become ordinals. A number of three or more digits followed by a capital letter (`… 1923. Cumhuriyet …`) is treated as the end of a sentence.
- **Initials** like `M. Kemal` or `C. Bayar` are not read as Roman numerals. A single `L`, `C`, `D` or `M` is skipped.
- **Decimals** use the Turkish comma (`3,5`). An English-style `1.5` is left untouched.
- **Ranges** (`1914-1918`) get an en dash so the engine pauses instead of reading "eksi".
- If `USD`, `EUR` or `GBP` carries a suffix, or an amount with cents carries one, the code is left as written. Only the number is spelled out.
- Acronyms (`TBMM`, `NATO`) are not touched; add them through `abbreviations` if your engine mispronounces them.

## Development

```bash
npm install
npm test        # node --test, runs the TypeScript sources directly (Node 22.18+)
npm run build   # emits dist/ with type declarations
```

Issues and pull requests are welcome, especially new abbreviations and real-world sentences the rules get wrong.

## License

[MIT](LICENSE) © 2026 Bycorekci, VEFK Media and 3ON
