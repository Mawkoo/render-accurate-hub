import { Connection } from "@solana/web3.js";

const MEMO_PROGRAM = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";
const RPC_URL = process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com";
const connection = new Connection(RPC_URL, "confirmed");

const RE_TX = /^[1-9A-HJ-NP-Za-km-z]{80,90}$/;
const RE_HASH = /^0x[0-9a-f]{64}$/;

export async function cekBuktiOnchain(input) {
  let { id, txHash, receiptHash, ownerWallet } = input ?? {};
  // 1. validasi input
    if (typeof id !== "string" || id.length === 0 || id.length > 64 || id.includes("|")) {
    return { error: "id paspor tidak valid." };
    }
    if (typeof txHash !== "string" || !RE_TX.test(txHash)) {
        return { error: "txHash tidak valid." };
    }
    if (typeof receiptHash !== "string" || !RE_HASH.test(receiptHash.toLowerCase())) {
        return { error: "receiptHash harus 0x diikuti 64 karakter heksadesimal." };
    }
    if (typeof ownerWallet !== "string" || ownerWallet.length === 0) {
        return { error: "ownerWallet wajib diisi." };
    }
    receiptHash = receiptHash.toLowerCase();
  // 2. ambil transaksi dengan getParsedTransaction
    let tx;
    try {
        tx = await connection.getParsedTransaction(txHash, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
        });
    } catch (err) {
        console.error("RPC Devnet gagal:", err);
        return { error: "Gagal menghubungi RPC Solana Devnet. Coba lagi sebentar." };
    }

    if (!tx) {
        return { ditemukan: false };
    }
  // 3. cari instruksi memo, baca penanda tangan dan blockTime
    const sukses = tx.meta?.err === null;

    const memoIx = tx.transaction.message.instructions.find(
        (ix) => ix.programId.toBase58() === MEMO_PROGRAM
    );
    const memo = typeof memoIx?.parsed === "string" ? memoIx.parsed : null;

    const penandaTangan = tx.transaction.message.accountKeys.find((k) => k.signer);
    const walletPencatat = penandaTangan ? penandaTangan.pubkey.toBase58() : null;

    const waktuIso = tx.blockTime ? new Date(tx.blockTime * 1000).toISOString() : null;
    const waktuWib = tx.blockTime
        ? new Date(tx.blockTime * 1000).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB"
        : null;
  // 4. bandingkan, lalu kembalikan objek hasil
    const memoDiharapkan = `NotaChain|${id}|${receiptHash}`;

    return {
        ditemukan: true,
        transaksi_sukses: sukses,
        memo_cocok: sukses && memo === memoDiharapkan,
        wallet_pencatat: walletPencatat,
        wallet_sama_dengan_owner: walletPencatat !== null && walletPencatat === ownerWallet,
        waktu_pencatatan_iso: waktuIso,
        waktu_pencatatan_wib: waktuWib,
        explorer: `https://explorer.solana.com/tx/${txHash}?cluster=devnet`,
    };
}

export async function cekTransferOnchain(input) {
  const { id, txTransfer, pemilikAwal, ownerWallet } = input ?? {};

  if (typeof id !== "string" || id.length === 0 || id.length > 64 || id.includes("|")) {
    return { error: "id paspor tidak valid." };
  }
  if (typeof txTransfer !== "string" || !RE_TX.test(txTransfer)) {
    return { error: "txTransfer tidak valid." };
  }
  if (typeof pemilikAwal !== "string" || pemilikAwal.length === 0) {
    return { error: "pemilikAwal wajib diisi." };
  }
  if (typeof ownerWallet !== "string" || ownerWallet.length === 0) {
    return { error: "ownerWallet wajib diisi." };
  }

  let tx;
  try {
    tx = await connection.getParsedTransaction(txTransfer, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
  } catch (err) {
    console.error("RPC Devnet gagal:", err);
    return { error: "Gagal menghubungi RPC Solana Devnet. Coba lagi sebentar." };
  }
  if (!tx) return { ditemukan: false };

    const sukses = tx.meta?.err === null;

  const memoIx = tx.transaction.message.instructions.find(
    (ix) => ix.programId.toBase58() === MEMO_PROGRAM
  );
  const memo = typeof memoIx?.parsed === "string" ? memoIx.parsed : null;
  const bagian = memo ? memo.split("|") : [];
  const formatBenar = bagian.length === 5 && bagian[0] === "NotaChain" && bagian[1] === "TRANSFER";
  const [, , idMemo, pengirimMemo, penerimaMemo] = formatBenar ? bagian : [];

  const penandaTangan = tx.transaction.message.accountKeys.find((k) => k.signer);
  const walletPenanda = penandaTangan ? penandaTangan.pubkey.toBase58() : null;

  const waktuWib = tx.blockTime
    ? new Date(tx.blockTime * 1000).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB"
    : null;

  return {
    ditemukan: true,
    transaksi_sukses: sukses,
    memo_transfer_valid: sukses && formatBenar,
    id_memo_cocok: formatBenar && idMemo === id,
    penandatangan_sama_dengan_pengirim_memo: formatBenar && walletPenanda === pengirimMemo,
    pengirim_sama_dengan_pemilik_awal: formatBenar && pengirimMemo === pemilikAwal,
    penerima_sama_dengan_owner_sekarang: formatBenar && penerimaMemo === ownerWallet,
    waktu_transfer_wib: waktuWib,
    explorer: `https://explorer.solana.com/tx/${txTransfer}?cluster=devnet`,
  };
}
