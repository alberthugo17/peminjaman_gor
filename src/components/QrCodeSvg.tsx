import React, { useMemo } from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isFinderCell(r: number, c: number, n: number): boolean {
  const inCorner = (rr: number, cc: number) => rr >= 0 && rr < 7 && cc >= 0 && cc < 7;
  return inCorner(r, c) || inCorner(r, c - (n - 7)) || inCorner(r - (n - 7), c);
}

function finderValue(r: number, c: number): boolean {
  const edge = r === 0 || r === 6 || c === 0 || c === 6;
  const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
  return edge || center;
}

/** Deterministic crisp SVG QR matrix visual derived from the booking's qrToken */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 168 }) => {
  const modules = useMemo(() => {
    const n = 21;
    let seed = hashSeed(value || 'SIMGOR');
    const grid: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (r < 7 && c < 7) {
          grid[r][c] = finderValue(r, c);
        } else if (r < 7 && c >= n - 7) {
          grid[r][c] = finderValue(r, c - (n - 7));
        } else if (r >= n - 7 && c < 7) {
          grid[r][c] = finderValue(r - (n - 7), c);
        } else if ((r === 7 && c < 8) || (c === 7 && r < 8) || (r === 7 && c >= n - 8) || (c === n - 8 && r < 8) || (r === n - 8 && c < 8) || (c === 7 && r >= n - 8)) {
          grid[r][c] = false;
        } else if (!isFinderCell(r, c, n)) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          grid[r][c] = ((seed >>> 24) & 1) === 1;
        }
      }
    }
    return { n, grid };
  }, [value]);

  const cell = size / (modules.n + 2);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="rounded-md border border-slate-200 bg-white"
      role="img"
      aria-label={`QR Code ${value}`}
    >
      <rect x={0} y={0} width={size} height={size} fill="#ffffff" />
      {modules.grid.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={(c + 1) * cell}
              y={(r + 1) * cell}
              width={cell + 0.3}
              height={cell + 0.3}
              fill="#111827"
            />
          ) : null
        )
      )}
    </svg>
  );
};
