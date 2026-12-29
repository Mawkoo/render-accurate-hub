import { useMemo, useState, useEffect, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider, useWallet } from "@solana/wallet-adapter-react";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { WalletAdapterNetwork, WalletReadyState } from "@solana/wallet-adapter-base";
import { clusterApiUrl } from "@solana/web3.js";
import { Loader2, Wallet, ExternalLink, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CURRENT_USER } from "@/data/dummy";
import { shortHash } from "@/lib/warranty";

export const PHANTOM_INSTALL_URL = "https://phantom.app/download";

export function SolanaProvider({ children }: { children: ReactNode }) {
  const endpoint = useMemo(() => clusterApiUrl(WalletAdapterNetwork.Devnet), []);
  const wallets = useMemo(() => [new PhantomWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}

/** Connected Phantom address, or null. */
export function usePhantomAddress() {
  const { publicKey } = useWallet();
  return publicKey ? publicKey.toBase58() : null;
}

/** Address to use as owner: Phantom if connected, otherwise the dummy wallet. */
export function useOwnerWallet() {
  return usePhantomAddress() ?? CURRENT_USER.wallet;
}

export function ConnectPhantomButton({ className, size = "default" }: { className?: string; size?: "default" | "sm" }) {
  const { wallets, wallet, select, connect, disconnect, connecting, connected, publicKey } = useWallet();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const phantom = wallets.find((w) => w.adapter.name === "Phantom");
  const installed = mounted && phantom && (phantom.readyState === WalletReadyState.Installed || phantom.readyState === WalletReadyState.Loadable);

  if (connected && publicKey) {
    return (
      <Button variant="outline" size={size} className={className} onClick={() => disconnect()} title="Putuskan Phantom">
        <Wallet /> <span className="font-mono">{shortHash(publicKey.toBase58(), 4)}</span> <LogOut className="opacity-60" />
      </Button>
    );
  }

  if (!installed) {
    return (
      <Button variant="outline" size={size} className={className} asChild>
        <a href={PHANTOM_INSTALL_URL} target="_blank" rel="noreferrer" onClick={() => toast.info("Phantom belum terpasang. Instal ekstensinya lalu muat ulang halaman.")}>
          <Wallet /> Instal Phantom <ExternalLink className="opacity-60" />
        </a>
      </Button>
    );
  }

  const onConnect = async () => {
    try {
      if (wallet?.adapter.name !== "Phantom") select(phantom!.adapter.name);
      await phantom!.adapter.connect();
      void connect;
      toast.success("Phantom terhubung (Devnet)");
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Gagal menghubungkan Phantom");
    }
  };

  return (
    <Button size={size} className={className} onClick={onConnect} disabled={connecting}>
      {connecting ? <Loader2 className="animate-spin" /> : <Wallet />} Connect Phantom Wallet
    </Button>
  );
}
