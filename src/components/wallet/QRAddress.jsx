// Renders a visual QR-like grid for the address (placeholder art until a QR lib is added)
// For production, install `qrcode.react` and swap this out.

export default function QRAddress({ address }) {
  // Generate a deterministic pixel pattern from the address string
  const size = 21;
  const grid = Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => {
      const idx = (row * size + col) % address.length;
      return address.charCodeAt(idx) % 2 === 0;
    })
  );

  // Force finder patterns (corners)
  const finderSize = 7;
  [[0, 0], [0, size - finderSize], [size - finderSize, 0]].forEach(([r, c]) => {
    for (let dr = 0; dr < finderSize; dr++) {
      for (let dc = 0; dc < finderSize; dc++) {
        const outer = dr === 0 || dr === finderSize - 1 || dc === 0 || dc === finderSize - 1;
        const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        grid[r + dr][c + dc] = outer || inner;
      }
    }
  });

  return (
    <div className="bg-white p-4 rounded-2xl shadow-lg">
      <div
        style={{ display: "grid", gridTemplateColumns: `repeat(${size}, 1fr)`, gap: "1px", width: 200, height: 200 }}
      >
        {grid.flat().map((on, i) => (
          <div key={i} style={{ backgroundColor: on ? "#000" : "#fff" }} />
        ))}
      </div>
      <p className="text-center text-gray-400 text-xs mt-2">Scan to receive XMR</p>
    </div>
  );
}