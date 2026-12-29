import { Connection } from "@solana/web3.js";

const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
const txHash = process.argv[2];

if (!txHash) {
  console.error("Pakai: node server/tes-memo.mjs <txHash>");
  process.exit(1);
}

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const tx = await connection.getParsedTransaction(txHash, {
  commitment: "confirmed",
  maxSupportedTransactionVersion: 0,
});

if (!tx) {
  console.log("Transaksi tidak ditemukan");
  process.exit(0);
}

const memoIx = tx.transaction.message.instructions.find(
  (ix) => ix.programId.toBase58() === MEMO_PROGRAM
);
const penandaTangan = tx.transaction.message.accountKeys.find((k) => k.signer);

console.log("sukses       :", tx.meta?.err === null);
console.log("memo         :", memoIx?.parsed);
console.log("penanda tangan:", penandaTangan?.pubkey.toBase58());
console.log("waktu (UTC)  :", tx.blockTime ? new Date(tx.blockTime * 1000).toISOString() : null);