import { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";

const CURRENCIES = ["USD", "EUR", "CNY", "JPY", "BTC"];

export default function ExchangeRate({ xmrAmount = 0 }) {
  const [rates, setRates] = useState(null);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(false);
  const [fiatInput, setFiatInput] = useState("");
  const [xmrInput, setXmrInput] = useState(xmrAmount.toString());

  const fetchRates = async () => {
    setLoading(true);
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=monero&vs_currencies=usd,eur,gbp,jpy,btc"
    );
    const data = await res.json();
    setRates(data.monero);
    setLoading(false);
  };

  useEffect(() => { fetchRates(); }, []);
  useEffect(() => { setXmrInput(xmrAmount > 0 ? xmrAmount.toString() : ""); }, [xmrAmount]);

  const rate = rates?.[currency.toLowerCase()] ?? null;

  const handleXmrChange = (val) => {
    setXmrInput(val);
    if (rate && val) setFiatInput((parseFloat(val) * rate).toFixed(2));
    else setFiatInput("");
  };

  const handleFiatChange = (val) => {
    setFiatInput(val);
    if (rate && val) setXmrInput((parseFloat(val) / rate).toFixed(6));
    else setXmrInput("");
  };

  return (
    <div className="bg-gray-800/60 border border-gray-700 rounded-2xl p-4 mb-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white">Exchange Rate</h2>
        <button onClick={fetchRates} disabled={loading} className="text-gray-500 hover:text-orange-400 transition-colors">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Currency selector */}
      <div className="flex gap-1.5 mb-3 flex-wrap">
        {CURRENCIES.map((c) => (
          <button
            key={c}
            onClick={() => setCurrency(c)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
              currency === c
                ? "bg-orange-500 text-white"
                : "bg-gray-700 text-gray-400 hover:bg-gray-600"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {rate ? (
        <>
          <p className="text-xs text-gray-500 mb-3">
            1 XMR = <span className="text-orange-400 font-semibold">{rate.toLocaleString()} {currency}</span>
          </p>
          <div className="flex items-center gap-2">
            <div className="flex-1 relative">
              <input
                type="number"
                value={xmrInput}
                onChange={(e) => handleXmrChange(e.target.value)}
                placeholder="0.00"
                className="w-full bg-gray-900 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm pr-12 outline-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-orange-400 text-xs font-bold">XMR</span>
            </div>
            <span className="text-gray-500 text-sm">↔</span>
            <div className="flex-1 relative">
              <input
                type="number"
                value={fiatInput}
                onChange={(e) => handleFiatChange(e.target.value)}
                placeholder="0.00"
                className="w-full bg-gray-900 border border-gray-700 text-white rounded-xl px-3 py-2 text-sm pr-12 outline-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs font-bold">{currency}</span>
            </div>
          </div>
        </>
      ) : (
        <p className="text-xs text-gray-500 text-center py-2">
          {loading ? "Fetching rates..." : "Could not load rates"}
        </p>
      )}
    </div>
  );
}