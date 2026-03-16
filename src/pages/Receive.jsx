import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import QRAddress from "@/components/wallet/QRAddress";

export default function Receive() {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const { data: wallets = [] } = useQuery({
    queryKey: ["wallets"],
    queryFn: () => base44.entities.Wallet.list("-updated_date", 1),
  });
  const wallet = wallets[0] || null;

  const handleCopy = () => {
    if (!wallet?.primary_address) return;
    navigator.clipboard.writeText(wallet.primary_address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 pt-12">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-400 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h1 className="text-2xl font-bold mb-1">Receive XMR</h1>
      <p className="text-gray-500 text-sm mb-8">Share your address to receive Monero privately</p>

      {wallet ? (
        <div className="flex flex-col items-center gap-6">
          <QRAddress address={wallet.primary_address} />

          <div className="w-full bg-gray-800 border border-gray-700 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Your Monero Address</p>
            <p className="font-mono text-xs text-orange-300 break-all leading-relaxed">
              {wallet.primary_address}
            </p>
          </div>

          <Button
            className={`w-full h-12 rounded-xl font-semibold gap-2 transition-all ${
              copied
                ? "bg-green-600 hover:bg-green-600 text-white"
                : "bg-gray-800 hover:bg-gray-700 text-white border border-gray-700"
            }`}
            onClick={handleCopy}
          >
            {copied ? <><Check className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy Address</>}
          </Button>

          <div className="text-xs text-gray-500 text-center max-w-xs">
            Monero stealth addresses ensure the sender cannot link this address to any other transaction you receive.
          </div>
        </div>
      ) : (
        <p className="text-gray-500">No wallet configured.</p>
      )}
    </div>
  );
}