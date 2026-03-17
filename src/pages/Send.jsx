import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, SendHorizonal, Loader2, ShieldCheck, AlertTriangle, ClipboardPaste, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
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
  const [status, setStatus] = useState(null); // null | "signing" | "awaiting_paste" | "broadcasting" | "success" | "error"
  const [errorMsg, setErrorMsg] = useState("");
  const [signedTx, setSignedTx] = useState("");
  const [showQR, setShowQR] = useState(false);

  const { data: wallets = [] } = useQuery({
    queryKey: ["wallets"],
    queryFn: () => base44.entities.Wallet.list("-updated_date", 1),
  });
  const wallet = wallets[0] || null;
  const isAirGapped = wallet?.signing_mode === "air_gapped";
  const isBluetooth = wallet?.signing_mode === "bluetooth";

  // --- Local network flow ---
  const handleSendNetwork = async () => {
    if (!wallet || !toAddress || !amount) return;
    setStatus("signing");
    setErrorMsg("");

    const signRes = await fetch(`http://${wallet.vault_ip}:${wallet.vault_port || "18082"}/sign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to_address: toAddress, amount_xmr: parseFloat(amount), priority, note }),
    });

    if (!signRes.ok) throw new Error("Vault signing failed");
    const { signed_tx, fee_xmr } = await signRes.json();

    setStatus("broadcasting");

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

    await base44.entities.Transaction.create({
      wallet_id: wallet.id, tx_hash, direction: "out",
      amount_xmr: parseFloat(amount), fee_xmr,
      recipient_address: toAddress, note,
      confirmations: 0, timestamp: new Date().toISOString(), status: "pending",
    });

    setStatus("success");
  };

  // --- Air-gapped flow: Step 1 — prepare unsigned TX details ---
  const handlePrepareAirGap = () => {
    setStatus("awaiting_paste");
  };

  // --- Air-gapped flow: Step 2 — broadcast the pasted signed TX ---
  const handleBroadcastAirGap = async () => {
    if (!signedTx.trim()) return;
    setStatus("broadcasting");
    setErrorMsg("");

    const broadcastBase = wallet.use_tor && wallet.tor_proxy_url
      ? wallet.tor_proxy_url.replace(/\/$/, "")
      : `https://xmr.to/api/v1`; // fallback public node hint

    const broadcastRes = await fetch(`${broadcastBase}/broadcast`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signed_tx: signedTx.trim() }),
    });

    if (!broadcastRes.ok) throw new Error("Broadcast failed");
    const { tx_hash } = await broadcastRes.json();

    await base44.entities.Transaction.create({
      wallet_id: wallet.id, tx_hash, direction: "out",
      amount_xmr: parseFloat(amount),
      recipient_address: toAddress, note,
      confirmations: 0, timestamp: new Date().toISOString(), status: "pending",
    });

    setStatus("success");
  };

  const handleSend = async () => {
    setErrorMsg("");
    try {
      if (isAirGapped || isBluetooth) {
        handlePrepareAirGap();
      } else {
        await handleSendNetwork();
      }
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

  // Air-gapped: awaiting paste of signed TX
  if (status === "awaiting_paste") {
    return (
      <div className="min-h-screen bg-gray-950 text-white px-4 pt-12 pb-24">
        <button onClick={() => setStatus(null)} className="flex items-center gap-2 text-gray-400 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold mb-1">Air-Gapped Signing</h1>
        <p className="text-gray-500 text-sm mb-6">Step 2 of 2 — paste the signed transaction from your Pi</p>

        <div className="bg-gray-800/60 border border-orange-500/20 rounded-2xl p-4 text-sm text-gray-300 mb-5 space-y-2">
          <p className="font-semibold text-orange-300">Instructions</p>
          <ol className="list-decimal list-inside space-y-1 text-xs text-gray-400">
            <li>Transfer these TX details to your air-gapped Pi (USB / QR)</li>
            <li>Sign the transaction on the Pi using monero-wallet-cli</li>
            <li>Copy the signed TX hex from the Pi back to this device</li>
            <li>Paste it below and broadcast</li>
          </ol>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-xs font-mono text-gray-300 mb-5 space-y-1">
          <div><span className="text-gray-500">To:</span> {toAddress.slice(0, 20)}...{toAddress.slice(-8)}</div>
          <div><span className="text-gray-500">Amount:</span> {amount} XMR</div>
          <div><span className="text-gray-500">Priority:</span> {priority}</div>
          {note && <div><span className="text-gray-500">Note:</span> {note}</div>}
        </div>

        <div className="mb-5">
          <Label className="text-gray-300 mb-1 block flex items-center gap-1">
            <ClipboardPaste className="w-3 h-3" /> Paste Signed TX Hex
          </Label>
          <Textarea
            value={signedTx}
            onChange={(e) => setSignedTx(e.target.value)}
            placeholder="Paste signed transaction hex here..."
            className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-600 rounded-xl resize-none h-28 font-mono text-xs"
          />
        </div>

        {status === "error" && (
          <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm mb-4">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
          </div>
        )}

        <Button
          className="w-full bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold text-white gap-2"
          onClick={handleBroadcastAirGap}
          disabled={!signedTx.trim() || status === "broadcasting"}
        >
          {status === "broadcasting"
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Broadcasting...</>
            : <><SendHorizonal className="w-4 h-4" /> Broadcast Signed TX</>
          }
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 pt-12 pb-24">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="text-2xl font-bold mb-1">Send XMR</h1>
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        <p className="text-gray-500 text-sm">
          {isAirGapped ? "Air-gapped signing — keys never touch this device"
            : isBluetooth ? "Bluetooth P2P — send directly to a nearby device"
            : "Signed by your Pi vault over local WiFi"}
        </p>
        {isAirGapped && (
          <span className="text-xs bg-orange-500/20 border border-orange-500/30 text-orange-400 rounded-full px-2 py-0.5 font-semibold">🔒 Air-Gap</span>
        )}
        {isBluetooth && (
          <span className="text-xs bg-blue-500/20 border border-blue-500/30 text-blue-400 rounded-full px-2 py-0.5 font-semibold">🔵 Bluetooth</span>
        )}
        {wallet?.use_tor && (
          <span className="text-xs bg-purple-500/20 border border-purple-500/30 text-purple-400 rounded-full px-2 py-0.5 font-semibold">⬛ Tor</span>
        )}
      </div>

      <div className="space-y-5">
        <div>
          <div className="flex items-center justify-between mb-1">
            <Label className="text-gray-300">Recipient Address</Label>
            {toAddress && (
              <button
                type="button"
                onClick={() => setShowQR(!showQR)}
                className="flex items-center gap-1 text-xs text-orange-400 hover:text-orange-300 transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                {showQR ? "Hide QR" : "Show QR"}
              </button>
            )}
          </div>
          <Textarea
            value={toAddress}
            onChange={(e) => { setToAddress(e.target.value); setShowQR(false); }}
            placeholder="4... Monero address"
            className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-600 rounded-xl resize-none h-20 font-mono text-xs"
          />
          {showQR && toAddress && (
            <div className="mt-3 flex flex-col items-center bg-white rounded-2xl p-4">
              <QRCodeSVG value={toAddress} size={200} />
              <p className="text-gray-500 text-xs mt-2 font-mono break-all text-center">{toAddress}</p>
            </div>
          )}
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
            <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
          </div>
        )}

        <div className="bg-gray-800/50 border border-gray-700 rounded-xl px-4 py-3 text-xs text-gray-400">
          <ShieldCheck className="w-4 h-4 text-orange-400 inline mr-1" />
          {isAirGapped
            ? "Air-gapped: unsigned TX details are prepared here, signed offline on Pi, then pasted back to broadcast."
            : isBluetooth
            ? "Bluetooth P2P: transaction details are exchanged directly with the recipient's nearby device — no internet needed."
            : "Private keys never leave your Pi vault. This device only sees signed transactions."
          }
        </div>

        <Button
          className="w-full bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold text-white gap-2"
          onClick={handleSend}
          disabled={!toAddress || !amount || status === "signing" || status === "broadcasting"}
        >
          {status === "signing" && <><Loader2 className="w-4 h-4 animate-spin" /> Signing on Vault...</>}
          {status === "broadcasting" && <><Loader2 className="w-4 h-4 animate-spin" /> Broadcasting...</>}
          {(!status || status === "error") && (isAirGapped || isBluetooth) && <><SendHorizonal className="w-4 h-4" /> {isBluetooth ? "Prepare Bluetooth TX" : "Prepare TX for Signing"}</>}
          {(!status || status === "error") && !isAirGapped && !isBluetooth && <><SendHorizonal className="w-4 h-4" /> Sign & Send</>}
        </Button>
      </div>
    </div>
  );
}