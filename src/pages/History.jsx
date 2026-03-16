import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, Clock, CheckCircle2, XCircle, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";

const STATUS_CONFIG = {
  pending:   { icon: Clock,         color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20", label: "Pending" },
  confirmed: { icon: CheckCircle2,  color: "text-green-400",  bg: "bg-green-400/10 border-green-400/20",   label: "Confirmed" },
  failed:    { icon: XCircle,       color: "text-red-400",    bg: "bg-red-400/10 border-red-400/20",        label: "Failed" },
};

function TxRow({ tx }) {
  const isIn = tx.direction === "in";
  const cfg = STATUS_CONFIG[tx.status] || STATUS_CONFIG.pending;
  const StatusIcon = cfg.icon;
  const date = tx.timestamp ? new Date(tx.timestamp) : null;

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-800 last:border-0">
      {/* Direction icon */}
      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isIn ? "bg-green-500/15" : "bg-orange-500/15"}`}>
        {isIn
          ? <ArrowDownLeft className="w-4 h-4 text-green-400" />
          : <ArrowUpRight className="w-4 h-4 text-orange-400" />
        }
      </div>

      {/* Middle info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">{isIn ? "Received" : "Sent"}</span>
          <span className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.color}`}>
            <StatusIcon className="w-3 h-3" />
            {cfg.label}
          </span>
        </div>
        <div className="text-xs text-gray-500 mt-0.5 truncate">
          {date
            ? date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })
            : "Unknown date"
          }
        </div>
        {tx.tx_hash && (
          <div className="text-xs text-gray-600 font-mono mt-0.5 truncate">
            {tx.tx_hash.slice(0, 12)}…{tx.tx_hash.slice(-6)}
          </div>
        )}
        {tx.note && <div className="text-xs text-gray-500 italic mt-0.5 truncate">{tx.note}</div>}
      </div>

      {/* Amount */}
      <div className="text-right shrink-0">
        <div className={`font-bold text-sm ${isIn ? "text-green-400" : "text-orange-300"}`}>
          {isIn ? "+" : "−"}{tx.amount_xmr?.toFixed(6)} XMR
        </div>
        {tx.fee_xmr != null && !isIn && (
          <div className="text-xs text-gray-600 mt-0.5">fee {tx.fee_xmr.toFixed(6)}</div>
        )}
        {tx.confirmations != null && (
          <div className="text-xs text-gray-600 mt-0.5">{tx.confirmations} conf</div>
        )}
      </div>
    </div>
  );
}

export default function History() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("all"); // all | in | out

  const { data: wallets = [] } = useQuery({
    queryKey: ["wallets"],
    queryFn: () => base44.entities.Wallet.list("-updated_date", 1),
  });
  const wallet = wallets[0] || null;

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["all-transactions", wallet?.id],
    queryFn: () => base44.entities.Transaction.filter({ wallet_id: wallet.id }, "-timestamp", 500),
    enabled: !!wallet,
  });

  const filtered = filter === "all" ? transactions : transactions.filter(t => t.direction === filter);

  const totalIn  = transactions.filter(t => t.direction === "in").reduce((s, t) => s + (t.amount_xmr || 0), 0);
  const totalOut = transactions.filter(t => t.direction === "out").reduce((s, t) => s + (t.amount_xmr || 0), 0);
  const confirmed = transactions.filter(t => t.status === "confirmed").length;
  const pending   = transactions.filter(t => t.status === "pending").length;

  return (
    <div className="min-h-screen bg-gray-950 text-white pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-12 pb-4">
        <button onClick={() => navigate(-1)} className="text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold">Transaction History</h1>
      </div>

      {/* Summary card */}
      <div className="mx-4 mb-5 bg-gray-800/60 border border-gray-700 rounded-2xl p-4 space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Current Balance</p>
            <p className="text-2xl font-bold text-orange-400">
              {wallet?.balance_xmr != null ? wallet.balance_xmr.toFixed(6) : "—"} <span className="text-base font-normal text-gray-400">XMR</span>
            </p>
            {wallet?.unlocked_balance_xmr != null && (
              <p className="text-xs text-gray-500 mt-0.5">{wallet.unlocked_balance_xmr.toFixed(6)} XMR unlocked</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 mb-1">{transactions.length} total txs</p>
            <p className="text-xs text-green-400">{confirmed} confirmed</p>
            {pending > 0 && <p className="text-xs text-yellow-400">{pending} pending</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-700">
          <div className="bg-green-500/10 rounded-xl px-3 py-2">
            <p className="text-xs text-gray-500">Total Received</p>
            <p className="text-sm font-semibold text-green-400">+{totalIn.toFixed(6)} XMR</p>
          </div>
          <div className="bg-orange-500/10 rounded-xl px-3 py-2">
            <p className="text-xs text-gray-500">Total Sent</p>
            <p className="text-sm font-semibold text-orange-400">−{totalOut.toFixed(6)} XMR</p>
          </div>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 px-4 mb-4">
        {[["all","All"],["in","Received"],["out","Sent"]].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              filter === val
                ? "bg-orange-500/20 border-orange-500/40 text-orange-400"
                : "bg-gray-800 border-gray-700 text-gray-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Transaction list */}
      <div className="mx-4 bg-gray-800/40 border border-gray-700 rounded-2xl px-4">
        {isLoading ? (
          <div className="py-10 flex justify-center">
            <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-gray-500 text-sm">No transactions found.</div>
        ) : (
          filtered.map(tx => <TxRow key={tx.id} tx={tx} />)
        )}
      </div>
    </div>
  );
}