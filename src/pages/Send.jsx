import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, SendHorizonal, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function Send() {
  const navigate = useNavigate();
  const [toAddress, setToAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [priority, setPriority] = useState("normal");
  const [status, setStatus] = useState(null); // null | "signing" | "broadcasting" | "success" | "error"
  const [errorMsg, setErrorMsg] = useState("");

  const { data: wallets = [] } = useQuery({
    queryKey: ["wallets"],
    queryFn: () => base44.entities.Wallet.list("-updated_date", 1),
  });
  const wallet = wallets[0] || null;

  const handleSend = async () => {
    if (!wallet || !toAddress || !amount) return;
    setStatus("signing");
    setErrorMsg("");

    try {
      // Step 1: Request signed TX from Pi vault
      const signRes = await fetch(`http://${wallet.vault_ip}:${wallet.vault_port || "18082"}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to_address: toAddress,
          amount_xmr: parseFloat(amount),
          priority,
          note,
        }),
      });

      if (!signRes.ok) throw new Error("Vault signing failed");
      const { signed_tx, fee_xmr } = await signRes.json();

      setStatus("broadcasting");

      // Step 2: Broadcast signed TX (via Tor node if configured)
      const broadcastBase = wallet.use_tor && wallet.tor_proxy_url
        ? wallet.tor_proxy_url.replace(/\/$/, "")
        : `http://${wallet.vault_ip}:${wallet.vault_port || "18082"}`;
      const broadcastRes = await fetch(`${broadcastBase}/broadcast`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signed_tx }),
      });

      if (!broadcastRes.ok) throw new Error("Broadcast failed");
      const { tx_hash } = await broadcastRes.json();

      // Step 3: Save to local DB
      await base44.entities.Transaction.create({
        wallet_id: wallet.id,
        tx_hash,
        direction: "out",
        amount_xmr: parseFloat(amount),
        fee_xmr,
        recipient_address: toAddress,
        note,
        confirmations: 0,
        timestamp: new Date().toISOString(),
        status: "pending",
      });

      setStatus("success");
    } catch (e) {
      setErrorMsg(e.message || "Transaction failed");
      setStatus("error");
    }
  };

  const priorities = [
    { value: "unimportant", label: "Slow", fee: "~0.0001 XMR" },
    { value: "normal", label: "Normal", fee: "~0.0002 XMR" },
    { value: "elevated", label: "Fast", fee: "~0.0004 XMR" },
  ];

  if (status === "success") {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center px-4">
        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mb-4">
          <ShieldCheck className="w-8 h-8 text-green-400" />
        </div>
        <h2 className="text-xl font-bold mb-2">Transaction Sent</h2>
        <p className="text-gray-400 text-sm text-center mb-6">Your transaction was signed by the vault and broadcast to the Monero network.</p>
        <Button onClick={() => navigate("/Dashboard")} className="bg-orange-500 hover:bg-orange-600 w-full max-w-xs">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 pt-12">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="text-2xl font-bold mb-1">Send XMR</h1>
      <div className="flex items-center gap-2 mb-6">
        <p className="text-gray-500 text-sm">Signed by your Pi vault over local WiFi</p>
        {wallet?.use_tor && (
          <span className="text-xs bg-purple-500/20 border border-purple-500/30 text-purple-400 rounded-full px-2 py-0.5 font-semibold">⬛ Tor</span>
        )}
      </div>

      <div className="space-y-5">
        <div>
          <Label className="text-gray-300 mb-1 block">Recipient Address</Label>
          <Textarea
            value={toAddress}
            onChange={(e) => setToAddress(e.target.value)}
            placeholder="4... Monero address"
            className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-600 rounded-xl resize-none h-20 font-mono text-xs"
          />
        </div>

        <div>
          <Label className="text-gray-300 mb-1 block">Amount (XMR)</Label>
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-600 rounded-xl text-lg"
          />
          {wallet?.unlocked_balance_xmr != null && (
            <p className="text-xs text-gray-500 mt-1">
              Available: {wallet.unlocked_balance_xmr.toFixed(6)} XMR
            </p>
          )}
        </div>

        {/* Priority */}
        <div>
          <Label className="text-gray-300 mb-2 block">Transaction Priority</Label>
          <div className="grid grid-cols-3 gap-2">
            {priorities.map((p) => (
              <button
                key={p.value}
                onClick={() => setPriority(p.value)}
                className={`rounded-xl p-3 text-center border transition-all ${
                  priority === p.value
                    ? "border-orange-500 bg-orange-500/10 text-orange-400"
                    : "border-gray-700 bg-gray-800 text-gray-400"
                }`}
              >
                <div className="font-semibold text-sm">{p.label}</div>
                <div className="text-xs opacity-70">{p.fee}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label className="text-gray-300 mb-1 block">Note (private, not on-chain)</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional memo"
            className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-600 rounded-xl"
          />
        </div>

        {status === "error" && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        <div className="bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-xs text-gray-400">
          <ShieldCheck className="w-4 h-4 text-orange-400 inline mr-1" />
          Private keys never leave your Pi vault. This device only sees signed transactions.
        </div>

        <Button
          className="w-full bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold text-white gap-2"
          onClick={handleSend}
          disabled={!toAddress || !amount || status === "signing" || status === "broadcasting"}
        >
          {status === "signing" && <><Loader2 className="w-4 h-4 animate-spin" /> Signing on Vault...</>}
          {status === "broadcasting" && <><Loader2 className="w-4 h-4 animate-spin" /> Broadcasting...</>}
          {!status && <><SendHorizonal className="w-4 h-4" /> Sign & Send</>}
          {status === "error" && <><SendHorizonal className="w-4 h-4" /> Retry</>}
        </Button>
      </div>
    </div>
  );
}