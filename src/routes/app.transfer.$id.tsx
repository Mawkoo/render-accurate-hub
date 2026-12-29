import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState, Notice, PageHeader, StatusBadge } from "@/components/nc/ui";
import { passportStore, usePassport } from "@/lib/store";
import { effectiveStatus, fmtDate, isValidDummyWallet, randomHex, shortHash } from "@/lib/warranty";
import { ConnectPhantomButton, usePhantomAddress } from "@/components/nc/wallet";
import { PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { Buffer } from "buffer";

function isSolanaAddress(s: string) {
  try {
    return s.length >= 32 && PublicKey.isOnCurve(new PublicKey(s).toBytes());
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/app/transfer/$id")({
  head: () => ({
    meta: [
      { title: "Transfer Kepemilikan — NotaChain" },
      { name: "description", content: "Pindahkan paspor garansi ke pemilik baru." },
      { property: "og:title", content: "Transfer Kepemilikan — NotaChain" },
      { property: "og:description", content: "Pindahkan paspor garansi ke pemilik baru." },
    ],
  }),
  component: Transfer,
});

function Transfer() {
  const { id } = Route.useParams();
  const p = usePassport(id);
  const phantom = usePhantomAddress();
  const [wallet, setWallet] = useState("");
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  if (!p) return <EmptyState title="Paspor tidak ditemukan" />;
  const status = effectiveStatus(p);
  const valid = isValidDummyWallet(wallet) || isSolanaAddress(wallet);
  const canTransfer = status === "Active" && !!phantom;

  const doTransfer = async () => {
    if (!phantom || !publicKey) return;
    setBusy(true);
    try {
      const memo = `NotaChain|TRANSFER|${p.id}|${phantom}|${wallet}`;
      const tx = new Transaction().add(
        new TransactionInstruction({
          keys: [{ pubkey: publicKey, isSigner: true, isWritable: false }],
          programId: new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"),
          data: Buffer.from(memo, "utf-8"),
        })
      );
      const signature = await sendTransaction(tx, connection);
      await connection.confirmTransaction(signature, "confirmed");

      const prior = p.history.map((h, i) => (i === p.history.length - 1 ? { ...h, wallet: phantom } : h));
      passportStore.update(p.id, {
        status: "Transferred",
        ownerWallet: wallet,
        history: [...prior, { wallet, ownerName: name || "Pemilik baru (fiktif)", date: new Date().toISOString().slice(0, 10), txHash: signature }],
      });
      setConfirm(false);
      toast.success("Kepemilikan ditransfer, tercatat di Solana Devnet");
    } catch (e) {
      console.error(e);
      toast.error("Transaksi dibatalkan atau gagal.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Link to="/app/warranties/$id" params={{ id }} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Kembali ke paspor</Link>
      <PageHeader title="Transfer Kepemilikan" desc={`${p.receipt.itemName} · ${p.code}`} action={<StatusBadge status={status} />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <Notice>NotaChain tidak pernah meminta private key, seed phrase, atau nomor kartu. Gunakan Phantom di jaringan Devnet.</Notice>
          <div className="space-y-1.5">
            <Label>Wallet pemilik (pengirim)</Label>
            {phantom ? (
              <div className="break-all rounded-lg bg-muted p-3 font-mono text-xs">{phantom}</div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Hubungkan Phantom Wallet untuk mentransfer paspor ini.</p>
                <ConnectPhantomButton />
              </div>
            )}
          </div>
          {status !== "Active" && <Notice tone="info">Paspor berstatus {status} sehingga tidak dapat ditransfer.</Notice>}
          <div className="space-y-1.5">
            <Label>Alamat wallet penerima</Label>
            <Input className="font-mono" placeholder="Alamat Solana atau 0x… (dummy)" value={wallet} onChange={(e) => setWallet(e.target.value.trim())} disabled={!canTransfer} />
            {wallet && !valid && <p className="text-xs text-destructive">Format tidak valid. Gunakan alamat Solana atau 0x diikuti 40 karakter.</p>}
            {wallet && phantom && wallet === phantom && <p className="text-xs text-destructive">Penerima tidak boleh sama dengan wallet-mu.</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Nama penerima (opsional)</Label>
            <Input placeholder="Nama fiktif" value={name} onChange={(e) => setName(e.target.value)} disabled={!canTransfer} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={!canTransfer || !valid || wallet === phantom} onClick={() => setConfirm(true)}>Lanjutkan transfer</Button>
            <Button variant="ghost" disabled={!canTransfer} onClick={() => setWallet(randomHex(40))}>Isi wallet dummy</Button>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="mb-4 font-semibold">Riwayat pemilik</div>
          <ol className="space-y-3">
            {p.history.map((h, i) => (
              <li key={i} className="flex items-start justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">{h.ownerName}</div>
                  <div className="truncate font-mono text-xs text-muted-foreground">{h.wallet}</div>
                  {h.txHash && <div className="font-mono text-xs text-muted-foreground">tx {shortHash(h.txHash)}</div>}
                </div>
                <div className="shrink-0 text-right text-xs text-muted-foreground">
                  {fmtDate(h.date)}
                  {i === p.history.length - 1 && <div className="mt-1 font-semibold text-primary">Saat ini</div>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi transfer</DialogTitle>
            <DialogDescription>Paspor akan dipindahkan dan status berubah menjadi "Transferred". Tindakan ini tidak dapat dibatalkan.</DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-muted p-3 text-sm">
            <div className="text-muted-foreground">Penerima</div>
            <div className="break-all font-mono text-xs">{wallet}</div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Batal</Button>
            <Button onClick={doTransfer} disabled={busy}>{busy && <Loader2 className="animate-spin" />} Konfirmasi</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
