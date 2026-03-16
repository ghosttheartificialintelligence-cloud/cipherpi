import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function BalanceCard({ wallet, syncing }) {
  const [hidden, setHidden] = useState(false);

  const fmt = (n) =>
    n != null ? n.toFixed(6) : "—";

  return (
    <div className="bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-2xl p-6 shadow-xl">
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">{wallet.label}</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-bold text-white">
              {hidden ? "••••••" : fmt(wallet.balance_xmr)}
            </span>
            <span className="text-orange-400 font-semibold text-lg mb-1">XMR</span>
          </div>
        </div>
        <button onClick={() => setHidden((h) => !h)} className="text-gray-500 hover:text-gray-300 mt-1">
          {hidden ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
      <div className="text-xs text-gray-500">
        Unlocked:{" "}
        <span className="text-gray-300">{hidden ? "••••••" : fmt(wallet.unlocked_balance_xmr)} XMR</span>
      </div>
      {wallet.last_synced && (
        <div className="text-xs text-gray-600 mt-2">
          Last sync: {new Date(wallet.last_synced).toLocaleTimeString()}
        </div>
      )}
    </div>
  );
}