import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WarrantyPassport } from "@/data/types";

type Jejak = { tool: string; output: unknown };
type Balasan = { jawaban: string; catatan?: string; jejak: Jejak[] };

export function TanyaPaspor({ passport }: { passport: WarrantyPassport }) {
  const [pertanyaan, setPertanyaan] = useState("Apakah bukti on-chain paspor ini cocok? Siapa yang mencatat?");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [balasan, setBalasan] = useState<Balasan | null>(null);

  const kirim = async () => {
    setLoading(true);
    setError(null);
    setBalasan(null);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pertanyaan,
          id: passport.id,
          txHash: passport.txHash,
          receiptHash: passport.receiptHash,
          ownerWallet: passport.ownerWallet,
          expiryDate: passport.expiryDate,
          pemilikAwal: passport.history[0]?.wallet,
          txTransfer:
            passport.history.length > 1
              ? passport.history[passport.history.length - 1]?.txHash
              : undefined,
          
        }),
      });
      let data: any;
      try {
        data = await res.json();
      } catch {
        throw new Error("Server AI belum jalan? Cek terminal npm run server.");
      }
      if (!res.ok) throw new Error(data?.error ?? "Terjadi kesalahan di server AI.");
      setBalasan(data as Balasan);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  };

    return (
    <section className="mt-6 rounded-2xl border bg-card p-6">
      <div className="flex items-center gap-2 font-semibold">
        <Sparkles className="h-4 w-4 text-primary" /> Tanya AI tentang paspor ini
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Yang dikirim ke AI hanya id paspor, hash, tx hash, wallet pemilik, wallet pemilik awal, tx hash transfer, dan tanggal berakhir. Nomor seri dan nama toko tidak dikirim.
      </p>

      <textarea
        className="mt-4 w-full rounded-md border bg-background p-3 text-sm"
        rows={3}
        maxLength={500}
        value={pertanyaan}
        onChange={(e) => setPertanyaan(e.target.value)}
      />
      <Button className="mt-2" onClick={kirim} disabled={loading || pertanyaan.trim() === ""}>
        {loading ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {loading ? "Agent lagi ngecek..." : "Tanya"}
      </Button>

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      {balasan && (
        <div className="mt-4 space-y-3">
          {balasan.jejak.length > 0 && (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {balasan.jejak.map((j, i) => (
                <li key={i} className="break-all">
                  AI memanggil {j.tool}: {JSON.stringify(j.output).slice(0, 120)}
                </li>
              ))}
            </ul>
          )}
          <p className="whitespace-pre-wrap break-words text-sm">{balasan.jawaban}</p>
          {balasan.catatan && (
            <p className="whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs text-muted-foreground">
              {balasan.catatan}
            </p>
          )}
        </div>
      )}
    </section>
  );
}