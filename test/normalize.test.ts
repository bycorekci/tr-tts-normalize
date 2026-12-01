import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize } from "../src/index.ts";

const check = (input: string, expected: string) => assert.equal(normalize(input), expected);

test("plain numbers with suffixes", () => {
  check("Cumhuriyet 1923'te ilan edildi.", "Cumhuriyet bin dokuz yüz yirmi üçte ilan edildi.");
  check("1990'lı yıllar", "bin dokuz yüz doksanlı yıllar");
  check("4'ü de geldi", "dördü de geldi");
  check("4'üncü kat", "dördüncü kat");
  check("Nüfus 1.250.000 kişi.", "Nüfus bir milyon iki yüz elli bin kişi.");
  check("Sıcaklık -5 derece.", "Sıcaklık eksi beş derece.");
  check("Oran 3,75 oldu.", "Oran üç virgül yetmiş beş oldu.");
});

test("leaves things that are not numbers alone", () => {
  check("3D yazıcı ve mp3 dosyası", "3D yazıcı ve mp3 dosyası");
  check("Sürüm 1.5 çıktı", "Sürüm 1.5 çıktı");
});

test("dates", () => {
  check("15.03.2024 tarihinde", "on beş Mart iki bin yirmi dört tarihinde");
  check("29/10/1923'te", "yirmi dokuz Ekim bin dokuz yüz yirmi üçte");
  check("32.13.2024", "32.13.2024");
});

test("times", () => {
  check("Toplantı 14:30'da.", "Toplantı on dört otuzda.");
  check("saat 09:05", "saat dokuz sıfır beş");
  check("Saat 20.00'de başlar.", "Saat yirmide başlar.");
});

test("ordinals", () => {
  check("3. sınıf", "üçüncü sınıf");
  check("1. Dünya Savaşı", "birinci Dünya Savaşı");
  check("Yıl 1923. Cumhuriyet kuruldu.", "Yıl bin dokuz yüz yirmi üç. Cumhuriyet kuruldu.");
});

test("roman numerals", () => {
  check("II. Abdülhamid 1876'da tahta çıktı.", "ikinci Abdülhamid bin sekiz yüz yetmiş altıda tahta çıktı.");
  check("XIX. yüzyıl", "on dokuzuncu yüzyıl");
  check("XVI yüzyılda", "on altıncı yüzyılda");
  check("M. Kemal ve C. Bayar", "M. Kemal ve C. Bayar");
});

test("percentages", () => {
  check("%25 indirim", "yüzde yirmi beş indirim");
  check("%50'si", "yüzde ellisi");
  check("Oy oranı 42,5% oldu", "Oy oranı yüzde kırk iki virgül beş oldu");
});

test("currency", () => {
  check("Fiyatı ₺150.", "Fiyatı yüz elli lira.");
  check("12,50 TL ödedi", "on iki lira elli kuruş ödedi");
  check("100 TL'ye aldı", "yüz liraya aldı");
  check("5 TL'lik", "beş liralık");
  check("$20 verdi", "yirmi dolar verdi");
  check("3,5 € tuttu", "üç avro elli sent tuttu");
  check("100 USD'ye", "yüz USD'ye");
});

test("units", () => {
  check("Mesafe 42 km.", "Mesafe kırk iki kilometre.");
  check("2,5 kg un", "iki virgül beş kilogram un");
  check("Hava 30°C", "Hava otuz derece");
  check("5 milyon", "beş milyon");
});

test("ranges", () => {
  check("1914-1918 yılları", "bin dokuz yüz on dört – bin dokuz yüz on sekiz yılları");
});

test("abbreviations and titles", () => {
  check("Prof. Dr. Ayşe Yılmaz konuştu.", "Profesör doktor Ayşe Yılmaz konuştu.");
  check("Elma, armut vb. meyveler", "Elma, armut ve benzeri meyveler");
  check("Elma, armut vs.", "Elma, armut vesaire.");
  check("Kitaplar vs. Sonra gittik.", "Kitaplar vesaire. Sonra gittik.");
  check("M.Ö. 500 yılında", "Milattan önce beş yüz yılında");
  check("Öğr. Gör. Ali", "Öğretim görevlisi Ali");
});

test("custom abbreviations", () => {
  assert.equal(normalize("Yzb. Cemal", { titles: { "Yzb.": "yüzbaşı" } }), "Yüzbaşı Cemal");
  assert.equal(normalize("5 km", { units: false }), "beş km");
});

test("ampersand", () => {
  check("Ar & Ge", "Ar ve Ge");
});
