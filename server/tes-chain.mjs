import { cekBuktiOnchain } from "./chain.mjs";

const TX = "636JGNm3fS5P8h7wPYm6FReAt4SFihq9zaufNDj1ZArHd2M9hGYJXz4hcPg2aNSJD9aH7EK157TLNQv3ZymiMxU4";
const ID = "p1794472480721";
const HASH = "0x6266c562a5160387cef293998637778094c9c4f4e531e68b47bf7e41e6453e57";
const OWNER = "GAFHZkvkseevcA1QKhrnxgi9mr6LtizjK8wYA2KLmEvf";

const kasus = [
  ["1. semua cocok", { id: ID, txHash: TX, receiptHash: HASH, ownerWallet: OWNER }],
  ["2. id diubah", { id: "p999", txHash: TX, receiptHash: HASH, ownerWallet: OWNER }],
  ["3. hash diubah satu karakter", { id: ID, txHash: TX, receiptHash: HASH.slice(0, -1) + "0", ownerWallet: OWNER }],
  ["4. wallet owner beda", { id: ID, txHash: TX, receiptHash: HASH, ownerWallet: "WalletLain111111111111111111111111111111111" }],
  ["5. tx hash ngawur (format salah)", { id: ID, txHash: "abc", receiptHash: HASH, ownerWallet: OWNER }],
  ["6. input kosong", undefined],
];

for (const [nama, input] of kasus) {
  console.log("\n==", nama);
  console.log(await cekBuktiOnchain(input));
}