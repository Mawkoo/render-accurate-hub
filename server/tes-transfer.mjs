import { cekTransferOnchain } from "./chain.mjs";

const TX = process.argv[2];
const ID = "p1795565919729";
const AWAL = "GAFHZkvkseevcA1QKhrnxgi9mr6LtizjK8wYA2KLmEvf";
const OWNER = "5FRgsVonKt8rgaFyCi8RcwVP2cEcWyR265HrfdkHDz2Y";

const kasus = [
  ["1. semua cocok", { id: ID, txTransfer: TX, pemilikAwal: AWAL, ownerWallet: OWNER }],
  ["2. id beda", { id: "p999", txTransfer: TX, pemilikAwal: AWAL, ownerWallet: OWNER }],
  ["3. pemilik awal beda", { id: ID, txTransfer: TX, pemilikAwal: OWNER, ownerWallet: OWNER }],
  ["4. owner sekarang beda", { id: ID, txTransfer: TX, pemilikAwal: AWAL, ownerWallet: AWAL }],
  ["5. txTransfer ngawur", { id: ID, txTransfer: "abc", pemilikAwal: AWAL, ownerWallet: OWNER }],
];

for (const [nama, input] of kasus) {
  console.log("\n==", nama);
  console.log(await cekTransferOnchain(input));
}