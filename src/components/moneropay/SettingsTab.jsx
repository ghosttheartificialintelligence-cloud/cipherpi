import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsTab() {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: wallets = [] } = useQuery({
    queryKey: ["savedWallets"],
    queryFn: () => base44.entities.SavedWallet.list("-created_date"),
  });

  const handleSave = async () => {
    if (!label || !address) return;
    setSaving(true);
    await base44.entities.SavedWallet.create({ label, address, balance_xmr: 0 });
    queryClient.invalidateQueries({ queryKey: ["savedWallets"] });
    setLabel("");
    setAddress("");
    setSaving(false);
  };

  const handleDelete = async (id) => {
    await base44.entities.SavedWallet.delete(id);
    queryClient.invalidateQueries({ queryKey: ["savedWallets"] });
  };

  return (
    <div className="px-4 pt-10">
      <h1 className="text-2xl font-bold text-white mb-6">Settings</h1>

      {/* Add Wallet */}
      <div className="bg-gray-800/60 border border-gray-700 rounded-2xl p-4 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-orange-400 text-lg font-bold">+</span>
          <h2 className="text-base font-semibold text-white">Add New Wallet</h2>
        </div>

        <div className="space-y-4">
          <div>
            <Label className="text-gray-400 text-sm mb-1 block">Wallet Name</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Savings, Tip Jar..."
              className="bg-gray-900 border-gray-700 text-white rounded-xl placeholder:text-gray-600"
            />
          </div>
          <div>
            <Label className="text-gray-400 text-sm mb-1 block">Monero Address</Label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="4... or 8..."
              className="bg-gray-900 border-gray-700 text-white rounded-xl placeholder:text-gray-600 font-mono text-xs"
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={!label || !address || saving}
            className="w-full bg-orange-500 hover:bg-orange-600 h-11 rounded-xl font-semibold text-white"
          >
            Save Wallet
          </Button>
        </div>
      </div>

      {/* Saved Wallets */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-white">Saved Wallets</h2>
        <span className="text-xs text-gray-500">{wallets.length} total</span>
      </div>

      {wallets.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-gray-600">
          <Wallet className="w-10 h-10 mb-2" />
          <p className="text-sm">No wallets saved yet</p>
          <p className="text-xs text-gray-700 mt-4 text-center">Keys are managed securely on your device.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {wallets.map((w) => (
            <div key={w.id} className="bg-gray-800 rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">{w.label}</p>
                <p className="text-xs text-gray-500 font-mono mt-0.5">{w.address.slice(0, 14)}...{w.address.slice(-6)}</p>
              </div>
              <button onClick={() => handleDelete(w.id)} className="text-gray-600 hover:text-red-400 transition-colors p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}