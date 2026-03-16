import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Wifi, WifiOff, RefreshCw, SendHorizonal, Download, Plus, Shield, Github } from "lucide-react";
import { Button } from "@/components/ui/button";
import BalanceCard from "@/components/wallet/BalanceCard";
import TxList from "@/components/wallet/TxList";
import VaultStatus from "@/components/wallet/VaultStatus";
import NoWallet from "@/components/wallet/NoWallet";

export default function Dashboard() {
  const [syncing, setSyncing] = useState(false);
  const [githubSyncing, setGithubSyncing] = useState(false);
  const [githubMsg, setGithubMsg] = useState(null);

  const { data: wallets = [], refetch: refetchWallets } = useQuery({
    queryKey: ["wallets"],
    queryFn: () => base44.entities.Wallet.list("-updated_date", 1),
  });

  const wallet = wallets[0] || null;

  const { data: transactions = [], refetch: refetchTx } = useQuery({
    queryKey: ["transactions", wallet?.id],
    queryFn: () =>
      wallet
        ? base44.entities.Transaction.filter({ wallet_id: wallet.id }, "-timestamp", 20)
        : [],
    enabled: !!wallet,
  });

  const handleSync = async () => {
    if (!wallet) return;
    setSyncing(true);
    try {
      const res = await fetch(`http://${wallet.vault_ip}:${wallet.vault_port || "18082"}/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet_id: wallet.id }),
      });
      if (res.ok) {
        const data = await res.json();
        await base44.entities.Wallet.update(wallet.id, {
          balance_xmr: data.balance,
          unlocked_balance_xmr: data.unlocked_balance,
          last_synced: new Date().toISOString(),
          sync_status: "synced",
        });
        refetchWallets();
        refetchTx();
      }
    } catch {
      if (wallet) {
        await base44.entities.Wallet.update(wallet.id, { sync_status: "error" });
        refetchWallets();
      }
    }
    setSyncing(false);
  };

  const handleGitHubSync = async () => {
    setGithubSyncing(true);
    setGithubMsg(null);
    try {
      const res = await base44.functions.invoke('syncToGitHub', {});
      setGithubMsg({ ok: true, text: `Synced → ${res.data.file}` });
    } catch (e) {
      setGithubMsg({ ok: false, text: e.message || 'Sync failed' });
    }
    setGithubSyncing(false);
  };

  if (!wallet) return <NoWallet />;

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-24">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-12 pb-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-orange-400" />
          <span className="font-bold text-lg text-orange-400">XMR Vault</span>
        </div>
        <div className="flex items-center gap-2">
          <VaultStatus status={wallet.sync_status} />
          <Button
            variant="ghost"
            size="icon"
            className="text-gray-400 hover:text-white"
            title="Sync to GitHub"
            onClick={handleGitHubSync}
            disabled={githubSyncing}
          >
            <Github className={`w-4 h-4 ${githubSyncing ? "animate-pulse" : ""}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-gray-400 hover:text-white"
            onClick={handleSync}
            disabled={syncing}
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {githubMsg && (
        <div className={`mx-4 mb-2 px-3 py-2 rounded-xl text-xs font-mono ${githubMsg.ok ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
          {githubMsg.ok ? '✓' : '✗'} {githubMsg.text}
        </div>
      )}

      {/* Balance */}
      <div className="px-4 pb-6">
        <BalanceCard wallet={wallet} onSync={handleSync} syncing={syncing} />
      </div>

      {/* Actions */}
      <div className="flex gap-3 px-4 pb-6">
        <Link to="/Send" className="flex-1">
          <Button className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold h-12 rounded-xl gap-2">
            <SendHorizonal className="w-4 h-4" /> Send
          </Button>
        </Link>
        <Link to="/Receive" className="flex-1">
          <Button className="w-full bg-gray-800 hover:bg-gray-700 text-white font-semibold h-12 rounded-xl gap-2 border border-gray-700">
            <Download className="w-4 h-4" /> Receive
          </Button>
        </Link>
      </div>

      {/* Transactions */}
      <div className="px-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Recent Transactions</h2>
          <Link to="/History" className="text-xs text-orange-400 hover:text-orange-300">View all →</Link>
        </div>
        <TxList transactions={transactions} />
      </div>
    </div>
  );
}