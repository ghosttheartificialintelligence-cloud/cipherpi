import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { X } from "lucide-react";

export default function QRScanner({ onScan, onClose }) {
  const scannerRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          // Strip "monero:" prefix if present
          const address = decodedText.replace(/^monero:/i, "").split("?")[0].trim();
          scanner.stop().catch(() => {});
          onScan(address);
        },
        () => {}
      )
      .catch((err) => setError("Camera access denied: " + err));

    return () => {
      scanner.stop().catch(() => {});
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold text-lg">Scan QR Code</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-1">
            <X className="w-6 h-6" />
          </button>
        </div>

        {error ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm text-center">
            {error}
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border-2 border-orange-500">
            <div id="qr-reader" style={{ width: "100%" }} />
          </div>
        )}

        <p className="text-gray-500 text-xs text-center mt-4">
          Point your camera at a Monero wallet QR code
        </p>
      </div>
    </div>
  );
}