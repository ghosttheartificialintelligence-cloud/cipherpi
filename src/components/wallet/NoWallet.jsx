import { Link } from "react-router-dom";
import { Shield, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NoWallet() {
  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center px-6 text-center">
      <div className="w-20 h-20 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-6">
        <Shield className="w-10 h-10 text-orange-400" />
      </div>
      <h2 className="text-2xl font-bold mb-2">No Wallet Configured</h2>
      <p className="text-gray-500 text-sm mb-8 max-w-xs">
        Connect your Raspberry Pi cold storage vault to get started with private Monero transactions.
      </p>
      <Link to="/Setup">
        <Button className="bg-orange-500 hover:bg-orange-600 h-12 px-8 rounded-xl font-semibold gap-2">
          <Plus className="w-4 h-4" /> Set Up Vault
        </Button>
      </Link>
    </div>
  );
}