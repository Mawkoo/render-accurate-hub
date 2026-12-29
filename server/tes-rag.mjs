import { cariCatatan, susunKonteks } from "./rag.mjs";

const pertanyaan = [
  "Apa isi memo di blockchain?",
  "Kalau wallet pencatatnya beda dengan pemilik, artinya apa?",
  "Garansi sudah habis, masih berlaku nggak?",
  "Layarnya retak, bisa diklaim?",
  "Siapa presiden pertama Indonesia?",
  "Paspor ini pernah ditransfer? Bagaimana transfernya dicatat?",
  "Kenapa transfer ini bisa dipercaya?",
];

for (const q of pertanyaan) {
  const hasil = cariCatatan(q);
  console.log("\n==", q);
  console.log("ketemu:", hasil.map((c) => c.id).join(", ") || "(tidak ada)");
}

console.log("\n== contoh konteks");
console.log(susunKonteks(cariCatatan("Apa isi memo di blockchain?", 1)));