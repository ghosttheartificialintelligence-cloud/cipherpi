import AddressBook from "./AddressBook";
import ExchangeRate from "./ExchangeRate";

export default function SettingsTab() {
  return (
    <div className="px-4 pt-10 pb-10">
      <h1 className="text-2xl font-bold text-white mb-6">Settings</h1>
      <ExchangeRate />
      <AddressBook />
    </div>
  );
}