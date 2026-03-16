import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Shield, Wifi, Key, ChevronRight, Loader2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Setup() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    label: "My XMR Vault",
    signing_mode: "local_network",
    vault_ip: "",
    vault_port: "18082",
    primary_address: "",
    view_key_public: "",
    spend_key_public: "",
    network: "mainnet",
    use_tor: false,
    tor_proxy_url: "",
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleFinish = async () => {
    setSaving(true);
    await base44.entities.Wallet.create({ ...form, sync_status: "disconnected" });
    navigate("/Dashboard");
  };

  const steps = [
    { num: 1, label: "Pi Vault" },
    { num: 2, label: "Wallet Keys" },
    { num: 3, label: "Confirm" },
  ];

  return (
    <div className="min-h-screen bg-gray-950 text-white px-4 pt-12">
      {/* Header */}
      <div className="flex items-center gap-2 mb-8">
        <Shield className="w-6 h-6 text-orange-400" />
        <span className="text-xl font-bold text-orange-400">XMR Vault Setup</span>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s.num} className="flex items-center gap-2 flex-1">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
              step >= s.num ? "bg-orange-500 text-white" : "bg-gray-800 text-gray-500"
            }`}>
              {s.num}
            </div>
            <span className={`text-xs ${step >= s.num ? "text-orange-300" : "text-gray-600"}`}>{s.label}</span>
            {i < steps.length - 1 && <div className="flex-1 h-px bg-gray-700 mx-1" />}
          </div>
        ))}
      </div>

      {/* Step 1: Pi connection */}
      {step === 1 && (
        <div className="space-y-5">
          <div className="bg-gray-800/60 border border-orange-500/20 rounded-2xl p-4 text-sm text-gray-300 mb-4">
            <Wifi className="w-4 h-4 text-orange-400 inline mr-2" />
            {form.signing_mode === "air_gapped"
              ? "Air-gapped mode: your Pi never connects to this device. Transactions are signed offline and transferred manually."
              : form.signing_mode === "bluetooth"
              ? "Bluetooth P2P mode: send XMR directly to a nearby device like handing over cash — no internet or vault IP required."
              : "Your Raspberry Pi runs a local signing server. Enter its local IP address to connect over your private WiFi network. Keys never leave the Pi."
            }
          </div>

          <div>
            <Label className="text-gray-300 mb-1 block">Wallet Name</Label>
            <Input value={form.label} onChange={(e) => set("label", e.target.value)}
              className="bg-gray-800 border-gray-700 text-white rounded-xl" />
          </div>
          {/* Signing Mode */}
          <div>
            <Label className="text-gray-300 mb-2 block">Cold Storage Signing Mode</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => set("signing_mode", "local_network")}
                className={`rounded-xl p-3 text-left border transition-all ${
                  form.signing_mode === "local_network"
                    ? "border-orange-500 bg-orange-500/10 text-orange-400"
                    : "border-gray-700 bg-gray-800 text-gray-500"
                }`}
              >
                <div className="font-semibold text-sm">📡 Local Network</div>
                <div className="text-xs opacity-60 mt-0.5">Pi signs over WiFi automatically</div>
              </button>
              <button
                type="button"
                onClick={() => set("signing_mode", "air_gapped")}
                className={`rounded-xl p-3 text-left border transition-all ${
                  form.signing_mode === "air_gapped"
                    ? "border-orange-500 bg-orange-500/10 text-orange-400"
                    : "border-gray-700 bg-gray-800 text-gray-500"
                }`}
              >
                <div className="font-semibold text-sm">🔒 Air-Gapped</div>
                <div className="text-xs opacity-60 mt-0.5">Manually transfer signed TX via USB/QR</div>
              </button>
            </div>
            {/* Bluetooth — full width below */}
            <button
              type="button"
              onClick={() => set("signing_mode", "bluetooth")}
              className={`w-full rounded-xl p-3 text-left border transition-all ${
                form.signing_mode === "bluetooth"
                  ? "border-blue-500 bg-blue-500/10 text-blue-400"
                  : "border-gray-700 bg-gray-800 text-gray-500"
              }`}
            >
              <div className="font-semibold text-sm">🔵 Bluetooth P2P</div>
              <div className="text-xs opacity-60 mt-0.5">Send XMR directly to a nearby device — cash-like, no internet needed</div>
            </button>
          </div>
        </div>

          {form.signing_mode === "local_network" && (
            <>
              <div>
                <Label className="text-gray-300 mb-1 block">Pi Vault IP (local network)</Label>
                <Input value={form.vault_ip} onChange={(e) => set("vault_ip", e.target.value)}
                  placeholder="e.g. 192.168.1.50"
                  className="bg-gray-800 border-gray-700 text-white rounded-xl font-mono" />
              </div>
              <div>
                <Label className="text-gray-300 mb-1 block">Port</Label>
                <Input value={form.vault_port} onChange={(e) => set("vault_port", e.target.value)}
                  placeholder="18082"
                  className="bg-gray-800 border-gray-700 text-white rounded-xl font-mono" />
              </div>
            </>
          )}

          {form.signing_mode === "bluetooth" && (
            <div className="bg-blue-900/30 border border-blue-500/20 rounded-2xl p-4 text-sm text-gray-300 space-y-2">
              <p className="font-semibold text-blue-300">🔵 Bluetooth P2P Mode</p>
              <p className="text-xs text-gray-400">When sending, this app will broadcast your transaction details over Bluetooth to a nearby recipient's device. The recipient confirms and the signed TX is returned for broadcast — just like exchanging cash in person. Both devices must have Bluetooth enabled.</p>
            </div>
          )}

          {form.signing_mode === "air_gapped" && (
            <div className="bg-gray-800/60 border border-orange-500/20 rounded-2xl p-4 text-sm text-gray-300">
              <p className="font-semibold text-orange-300 mb-1">🔒 Air-Gapped Mode</p>
              <p className="text-xs text-gray-400">Your Pi never connects to this device. When sending, the app will generate an unsigned transaction for you to transfer to the Pi (via USB drive or QR code), sign offline, then paste the signed TX back here to broadcast.</p>
            </div>
          )}
          <div>
            <Label className="text-gray-300 mb-1 block">Pi Vault Network</Label>
            <p className="text-xs text-gray-500 mb-2">Tells your Pi which Monero daemon to connect to. Has no effect on this app.</p>
            <div className="flex gap-2">
              {[
                { value: "mainnet", desc: "Real XMR" },
                { value: "stagenet", desc: "Test funds" },
                { value: "testnet", desc: "Dev only" },
              ].map((n) => (
                <button type="button" key={n.value} onClick={() => set("network", n.value)}
                  className={`flex-1 py-2 px-1 rounded-xl text-sm font-semibold border transition-all flex flex-col items-center gap-0.5 ${
                    form.network === n.value ? "border-orange-500 bg-orange-500/10 text-orange-400" : "border-gray-700 bg-gray-800 text-gray-500"
                  }`}>
                  <span>{n.value}</span>
                  <span className="text-xs font-normal opacity-60">{n.desc}</span>
                </button>
              ))}
            </div>
          </div>
          {/* Tor toggle */}
          <div className="bg-gray-800/60 border border-gray-700 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-white">Route via Tor</p>
                <p className="text-xs text-gray-500 mt-0.5">Broadcast transactions through a Tor node for extra anonymity</p>
              </div>
              <Switch checked={form.use_tor} onCheckedChange={(v) => set("use_tor", v)} />
            </div>
            {form.use_tor && (
              <div>
                <Label className="text-gray-300 mb-1 block text-xs">Tor Node / .onion Endpoint</Label>
                <Input value={form.tor_proxy_url} onChange={(e) => set("tor_proxy_url", e.target.value)}
                  placeholder="http://xmrnode.onion:18081"
                  className="bg-gray-900 border-gray-600 text-white rounded-xl font-mono text-xs" />
              </div>
            )}
          </div>

          <Button onClick={() => setStep(2)} disabled={form.signing_mode === "local_network" && !form.vault_ip}
            className="w-full bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold gap-2">
            Next <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Step 2: Wallet keys */}
      {step === 2 && (
        <div className="space-y-5">
          <div className="bg-gray-800/60 border border-orange-500/20 rounded-2xl p-4 text-sm text-gray-300 mb-4">
            <Key className="w-4 h-4 text-orange-400 inline mr-2" />
            Enter your <strong className="text-orange-300">public</strong> keys only. Your spend key (private) stays on the Pi and is never entered here.
          </div>
          <div>
            <Label className="text-gray-300 mb-1 block">Primary Address</Label>
            <Input value={form.primary_address} onChange={(e) => set("primary_address", e.target.value)}
              placeholder="4... (95 characters)"
              className="bg-gray-800 border-gray-700 text-white rounded-xl font-mono text-xs" />
          </div>
          <div>
            <Label className="text-gray-300 mb-1 block">Public View Key</Label>
            <Input value={form.view_key_public} onChange={(e) => set("view_key_public", e.target.value)}
              placeholder="64-character hex"
              className="bg-gray-800 border-gray-700 text-white rounded-xl font-mono text-xs" />
          </div>
          <div>
            <Label className="text-gray-300 mb-1 block">Public Spend Key</Label>
            <Input value={form.spend_key_public} onChange={(e) => set("spend_key_public", e.target.value)}
              placeholder="64-character hex"
              className="bg-gray-800 border-gray-700 text-white rounded-xl font-mono text-xs" />
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setStep(1)} variant="outline"
              className="flex-1 h-12 rounded-xl border-gray-700 text-gray-300 bg-transparent">Back</Button>
            <Button onClick={() => setStep(3)} disabled={!form.primary_address}
              className="flex-1 bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold gap-2">
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Confirm */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5 space-y-3 text-sm">
            {[
              ["Wallet", form.label],
              ["Pi Vault IP", `${form.vault_ip}:${form.vault_port}`],
              ["Network", form.network],
              ["Address", form.primary_address?.slice(0, 16) + "..." + form.primary_address?.slice(-8)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <span className="text-gray-500">{k}</span>
                <span className="text-orange-300 font-mono text-xs">{v}</span>
              </div>
            ))}
          </div>
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-xs text-green-400">
            ✓ Private spend key stays on the Pi vault — this device handles only viewing and broadcasting.
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={() => setStep(2)} variant="outline"
              className="flex-1 h-12 rounded-xl border-gray-700 text-gray-300 bg-transparent">Back</Button>
            <Button onClick={handleFinish} disabled={saving}
              className="flex-1 bg-orange-500 hover:bg-orange-600 h-12 rounded-xl font-semibold">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Launch Wallet"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}