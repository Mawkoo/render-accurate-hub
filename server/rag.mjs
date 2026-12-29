import { readFileSync } from "node:fs";

const CATATAN = JSON.parse(
  readFileSync(new URL("./data/pengetahuan-lokal.json", import.meta.url), "utf8")
);

const KATA_UMUM = new Set([
  "yang", "dan", "dari", "ini", "itu", "apa", "apakah", "gimana", "bagaimana",
  "dengan", "untuk", "atau", "nggak", "tidak", "kalau", "ada", "adalah",
  "saya", "aku", "kamu", "bisa", "paspor", "garansi", "masih", "saya", "aku", "kamu", "bisa", "paspor", "garansi", "masih",
  "siapa", "pertama", "kenapa", "mengapa", "indonesia", "presiden",
]);

function pecahKata(teks) {
  return teks
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((k) => k.length >= 3 && !KATA_UMUM.has(k));
}

function cocok(a, b) {
  if (a === b) return true;
  if (a.length >= 4 && b.startsWith(a)) return true;
  if (b.length >= 4 && a.startsWith(b)) return true;
  return false;
}

export function cariCatatan(pertanyaan, maks = 3) {
  const kataTanya = pecahKata(String(pertanyaan ?? ""));
  if (kataTanya.length === 0) return [];

  const berskor = CATATAN.map((c) => {
    const kataCatatan = pecahKata(`${c.judul} ${c.kata_kunci.join(" ")} ${c.isi}`);
    const skor = kataTanya.filter((k) => kataCatatan.some((w) => cocok(k, w))).length;
    return { catatan: c, skor };
  });

  return berskor
    .filter((x) => x.skor > 0)
    .sort((a, b) => b.skor - a.skor)
    .slice(0, maks)
    .map((x) => x.catatan);
}

export function susunKonteks(daftar) {
  return daftar
    .map((c) => `[${c.id}] ${c.judul} (${c.jenis}; sumber: ${c.sumber})\n${c.isi}`)
    .join("\n\n");
}