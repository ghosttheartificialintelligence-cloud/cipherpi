import { ArrowDownLeft, ArrowUpRight, Clock } from "lucide-react";

export default function TxList({ transactions }) {
  if (!transactions.length) {
    return (
      <div className="text-center text-gray-600 py-10 text-sm">
        No transactions yet. Send or receive XMR to get started.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((tx) => (
        <div key={tx.id} className="flex items-center gap-3 bg-gray-800/60 border border-gray-700/50 rounded-xl px-4 py-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
            tx.direction === "in" ? "bg-green-500/15" : "bg-orange-500/15"
          }`}>
            {tx.direction === "in"
              ? <ArrowDownLeft className="w-4 h-4 text-green-400" />
              : <ArrowUpRight className="w-4 h-4 text-orange-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-sm font-medium text-white">
                {tx.direction === "in" ? "Received" : "Sent"}
              </span>
              {tx.status === "pending" && (
                <Clock className="w-3 h-3 text-yellow-400" />
              )}
            </div>
            {tx.note && <p className="text-xs text-gray-500 truncate">{tx.note}</p>}
            {tx.tx_hash && (
              <p className="text-xs text-gray-600 font-mono truncate">{tx.tx_hash.slice(0, 12)}...</p>
            )}
          </div>
          <div className="text-right shrink-0">
            <div className={`font-semibold text-sm ${tx.direction === "in" ? "text-green-400" : "text-orange-400"}`}>
              {tx.direction === "in" ? "+" : "-"}{tx.amount_xmr?.toFixed(6)}
            </div>
            <div className="text-xs text-gray-600">XMR</div>
          </div>
        </div>
      ))}
    </div>
  );
}