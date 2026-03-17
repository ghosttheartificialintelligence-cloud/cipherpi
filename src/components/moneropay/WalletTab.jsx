import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Send, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import QRScanner from "./QRScanner";
import ExchangeRate from "./ExchangeRate";
import AddressBook from "./AddressBook";

export default function WalletTab() {
  const queryClient = useQueryClient();
  const [fromWalletId, setFromWalletId] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [sending, setSending] = useState(false);
  const [sentMsg, setSentMsg] = useState(null);
  const [showScanner, setShowScanner] = useState(false);

  const { data: wallets = [] } = useQuery({
    queryKey: ["savedWallets"],
    queryFn: () => base44.entities.SavedWallet.list("-created_date"),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ["payTransactions"],
    queryFn: () => base44.entities.PayTransaction.list("-timestamp", 20),
  });

  const selectedWallet = wallets.find((w) => w.id === fromWalletId) || wallets[0] || null;
  const balance = selectedWallet?.balance_xmr ?? 0;

  const handleSend = async () => {
    if (!recipientAddress || !amount) return;
    setSending(true);
    setSentMsg(null);
    await base44.entities.PayTransaction.create({
      from_wallet_id: selectedWallet?.id || "",
      from_wallet_label: selectedWallet?.label || "Unknown",
      recipient_address: recipientAddress,
      amount_xmr: parseFloat(amount),
      status: "pending",
      timestamp: new Date().toISOString(),
    });
    queryClient.invalidateQueries({ queryKey: ["payTransactions"] });
    setSentMsg("Transaction submitted!");
    setRecipientAddress("");
    setAmount("");
    setSending(false);
  };

  const statusColor = { pending: "text-yellow-400", sent: "text-green-400", failed: "text-red-400" };

  return (
    <div className="px-4 pt-10 pb-4">
      {/* Header */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center mb-2">
          <span className="font-bold text-xl text-white">M</span>
        </div>
        <h1 className="text-xl font-bold text-white">MoneroPay</h1>
        <p className="text-xs text-gray-500 mt-1">Available Balance</p>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-4xl font-bold text-white">{balance.toFixed(2)}</span>
          <span className="text-orange-400 font-bold text-lg">XMR</span>
        </div>
      </div>

      {/* Send From */}
      <div className="mb-4">
        <Label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">Send From</Label>
        <select
          value={fromWalletId || selectedWallet?.id || ""}
          onChange={(e) => setFromWalletId(e.target.value)}
          className="w-full bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 text-sm appearance-none"
        >
          {wallets.length === 0
            ? <option value="">No wallets found</option>
            : wallets.map((w) => (
              <option key={w.id} value={w.id}>{w.label}</option>
            ))
          }
        </select>
      </div>

      {showScanner && (
        <QRScanner
          onScan={(address) => { setRecipientAddress(address); setShowScanner(false); }}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Recipient */}
      <div className="mb-4">
        <Label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">Recipient Address</Label>
        <div className="relative">
          <Input
            value={recipientAddress}
            onChange={(e) => setRecipientAddress(e.target.value)}
            placeholder="4... or 8..."
            className="bg-gray-800 border-gray-700 text-white rounded-xl placeholder:text-gray-600 font-mono text-xs h-12 pr-12"
          />
          <button
            type="button"
            onClick={() => setShowScanner(true)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-orange-400 hover:text-orange-300 transition-colors"
          >
            <QrCode className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Amount */}
      <div className="mb-5">
        <Label className="text-xs text-gray-500 uppercase tracking-wider mb-2 block">Amount (XMR)</Label>
        <div className="relative">
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="bg-gray-800 border-gray-700 text-white rounded-xl h-12 pr-16 text-lg"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-orange-400 font-bold text-sm">XMR</span>
        </div>
      </div>

      {/* Exchange Rate */}
      <ExchangeRate xmrAmount={parseFloat(amount) || 0} />

      {/* Address Book */}
      <AddressBook onSelect={(addr) => setRecipientAddress(addr)} />

      {sentMsg && (
        <div className="mb-4 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 text-green-400 text-sm text-center">
          {sentMsg}
        </div>
      )}

      <Button
        onClick={handleSend}
        disabled={!recipientAddress || !amount || sending}
        className="w-full bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold text-white gap-2 mb-8"
      >
        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        Send Monero
      </Button>

      {/* Activity */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white">Activity</h2>
        <span className="text-xs text-gray-500">{transactions.length} recent</span>
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-gray-600">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <p className="text-sm">No transactions yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {transactions.map((tx) => (
            <div key={tx.id} className="bg-gray-800 rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-400 font-mono">{tx.recipient_address?.slice(0, 12)}...{tx.recipient_address?.slice(-6)}</p>
                <p className="text-xs text-gray-600 mt-0.5">{tx.from_wallet_label} · {new Date(tx.timestamp).toLocaleDateString()}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-white">{tx.amount_xmr} XMR</p>
                <p className={`text-xs capitalize ${statusColor[tx.status] || "text-gray-400"}`}>{tx.status}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}