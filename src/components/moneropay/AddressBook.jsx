import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookUser, Trash2, Plus, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import QRScanner from "./QRScanner";

export default function AddressBook({ onSelect }) {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showScanner, setShowScanner] = useState(false);

  const { data: contacts = [] } = useQuery({
    queryKey: ["addressBook"],
    queryFn: () => base44.entities.SavedWallet.list("-created_date"),
  });

  const handleSave = async () => {
    if (!label || !address) return;
    setSaving(true);
    await base44.entities.SavedWallet.create({ label, address, balance_xmr: 0 });
    queryClient.invalidateQueries({ queryKey: ["addressBook"] });
    queryClient.invalidateQueries({ queryKey: ["savedWallets"] });
    setLabel("");
    setAddress("");
    setShowAdd(false);
    setSaving(false);
  };

  const handleDelete = async (id) => {
    await base44.entities.SavedWallet.delete(id);
    queryClient.invalidateQueries({ queryKey: ["addressBook"] });
    queryClient.invalidateQueries({ queryKey: ["savedWallets"] });
  };

  return (
    <div className="bg-gray-800/60 border border-gray-700 rounded-2xl p-4 mb-5">
      {showScanner && (
        <QRScanner
          onScan={(addr) => { setAddress(addr); setShowScanner(false); }}
          onClose={() => setShowScanner(false)}
        />
      )}

      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BookUser className="w-4 h-4 text-orange-400" />
          <h2 className="text-sm font-semibold text-white">Address Book</h2>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="text-orange-400 hover:text-orange-300 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {showAdd && (
        <div className="bg-gray-900 rounded-xl p-3 mb-3 space-y-2">
          <div>
            <Label className="text-gray-400 text-xs mb-1 block">Name</Label>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Alice, Tip Jar..."
              className="bg-gray-800 border-gray-700 text-white rounded-xl placeholder:text-gray-600 h-9 text-sm"
            />
          </div>
          <div>
            <Label className="text-gray-400 text-xs mb-1 block">Address</Label>
            <div className="relative">
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="4... or 8..."
                className="bg-gray-800 border-gray-700 text-white rounded-xl placeholder:text-gray-600 font-mono text-xs h-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-orange-400 hover:text-orange-300"
              >
                <QrCode className="w-4 h-4" />
              </button>
            </div>
          </div>
          <Button
            onClick={handleSave}
            disabled={!label || !address || saving}
            className="w-full bg-orange-500 hover:bg-orange-600 h-9 rounded-xl font-semibold text-white text-sm"
          >
            Save Contact
          </Button>
        </div>
      )}

      {contacts.length === 0 ? (
        <p className="text-xs text-gray-600 text-center py-4">No contacts saved yet</p>
      ) : (
        <div className="space-y-1.5">
          {contacts.map((c) => (
            <div key={c.id} className="flex items-center justify-between bg-gray-900 rounded-xl px-3 py-2">
              <button
                className="flex-1 text-left"
                onClick={() => onSelect && onSelect(c.address)}
              >
                <p className="text-sm font-semibold text-white">{c.label}</p>
                <p className="text-xs text-gray-500 font-mono">{c.address.slice(0, 12)}...{c.address.slice(-6)}</p>
              </button>
              <button onClick={() => handleDelete(c.id)} className="text-gray-600 hover:text-red-400 transition-colors p-1 ml-2">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}