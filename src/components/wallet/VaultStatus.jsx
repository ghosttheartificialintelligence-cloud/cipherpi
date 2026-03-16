export default function VaultStatus({ status }) {
  const config = {
    synced: { color: "bg-green-400", label: "Vault Connected" },
    syncing: { color: "bg-yellow-400 animate-pulse", label: "Syncing..." },
    error: { color: "bg-red-400", label: "Vault Error" },
    disconnected: { color: "bg-gray-500", label: "Disconnected" },
  }[status] || { color: "bg-gray-500", label: "Unknown" };

  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2 h-2 rounded-full ${config.color}`} />
      <span className="text-xs text-gray-400">{config.label}</span>
    </div>
  );
}