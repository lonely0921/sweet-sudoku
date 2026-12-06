export const ALL_CANDIDATES = 0x1ff;

export const DIGIT_BIT: readonly number[] = [
  0,
  1 << 0,
  1 << 1,
  1 << 2,
  1 << 3,
  1 << 4,
  1 << 5,
  1 << 6,
  1 << 7,
  1 << 8,
];

export function digitBit(digit: number): number {
  return DIGIT_BIT[digit] ?? 0;
}

export const POPCOUNT_512 = new Uint8Array(512);
export const LOWEST_DIGIT_512 = new Uint8Array(512);

for (let mask = 0; mask < 512; mask++) {
  let count = 0;
  let lowest = 0;
  for (let d = 1; d <= 9; d++) {
    if ((mask & (1 << (d - 1))) !== 0) {
      count++;
      if (lowest === 0) {
        lowest = d;
      }
    }
  }
  POPCOUNT_512[mask] = count;
  LOWEST_DIGIT_512[mask] = lowest;
}

export const CELL_ROW: readonly number[] = Array.from({ length: 81 }, (_, i) =>
  Math.floor(i / 9),
);

export const CELL_COL: readonly number[] = Array.from({ length: 81 }, (_, i) => i % 9);

export const CELL_BOX: readonly number[] = Array.from({ length: 81 }, (_, i) => {
  const r = Math.floor(i / 9);
  const c = i % 9;
  return Math.floor(r / 3) * 3 + Math.floor(c / 3);
});

export const ROWS: readonly (readonly number[])[] = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => r * 9 + c),
);

export const COLS: readonly (readonly number[])[] = Array.from({ length: 9 }, (_, c) =>
  Array.from({ length: 9 }, (_, r) => r * 9 + c),
);

export const BOXES: readonly (readonly number[])[] = Array.from({ length: 9 }, (_, b) => {
  const br = Math.floor(b / 3) * 3;
  const bc = (b % 3) * 3;
  const cells: number[] = [];
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      cells.push((br + dr) * 9 + (bc + dc));
    }
  }
  return cells;
});

export interface UnitInfo {
  kind: 'row' | 'col' | 'box';
  index: number;
  cells: readonly number[];
}

export const ALL_UNITS: readonly UnitInfo[] = [
  ...ROWS.map((cells, index): UnitInfo => ({ kind: 'row', index, cells })),
  ...COLS.map((cells, index): UnitInfo => ({ kind: 'col', index, cells })),
  ...BOXES.map((cells, index): UnitInfo => ({ kind: 'box', index, cells })),
];

const PEER_MATRIX = new Uint8Array(81 * 81);

export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, idx) => {
  const set = new Set<number>();
  const r = CELL_ROW[idx] ?? 0;
  const c = CELL_COL[idx] ?? 0;
  const b = CELL_BOX[idx] ?? 0;
  for (const peer of ROWS[r] ?? []) set.add(peer);
  for (const peer of COLS[c] ?? []) set.add(peer);
  for (const peer of BOXES[b] ?? []) set.add(peer);
  set.delete(idx);
  const list = Array.from(set).sort((a, bIdx) => a - bIdx);
  for (const peer of list) {
    PEER_MATRIX[idx * 81 + peer] = 1;
  }
  return list;
});

export function arePeers(a: number, b: number): boolean {
  if (a < 0 || a >= 81 || b < 0 || b >= 81) return false;
  return (PEER_MATRIX[a * 81 + b] ?? 0) === 1;
}

export function maskToDigits(mask: number): number[] {
  const digits: number[] = [];
  for (let d = 1; d <= 9; d++) {
    if ((mask & (1 << (d - 1))) !== 0) {
      digits.push(d);
    }
  }
  return digits;
}

export function digitsToMask(digits: readonly number[]): number {
  let mask = 0;
  for (const d of digits) {
    if (d >= 1 && d <= 9) {
      mask |= 1 << (d - 1);
    }
  }
  return mask;
}
