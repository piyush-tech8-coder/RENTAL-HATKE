/**
 * Zero-dependency ISO/IEC 18004 QR Code matrix generator (Versions 1–6, ECC Level M, Byte mode).
 * Supports UTF-8 payloads up to 106 bytes cleanly for student coupon codes and verification URLs.
 */

interface VersionSpec {
  version: number;
  size: number;
  maxBytes: number;
  totalCodewords: number;
  blocks: number;
  dataPerBlock: number;
  ecPerBlock: number;
  alignmentCenters: number[];
}

// ISO 18004 Error Correction Level M parameters for Versions 1 through 6
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, maxBytes: 14, totalCodewords: 26, blocks: 1, dataPerBlock: 16, ecPerBlock: 10, alignmentCenters: [] },
  { version: 2, size: 25, maxBytes: 26, totalCodewords: 44, blocks: 1, dataPerBlock: 28, ecPerBlock: 16, alignmentCenters: [6, 18] },
  { version: 3, size: 29, maxBytes: 42, totalCodewords: 70, blocks: 1, dataPerBlock: 44, ecPerBlock: 26, alignmentCenters: [6, 22] },
  { version: 4, size: 33, maxBytes: 62, totalCodewords: 100, blocks: 2, dataPerBlock: 32, ecPerBlock: 18, alignmentCenters: [6, 26] },
  { version: 5, size: 37, maxBytes: 84, totalCodewords: 134, blocks: 2, dataPerBlock: 43, ecPerBlock: 24, alignmentCenters: [6, 30] },
  { version: 6, size: 41, maxBytes: 106, totalCodewords: 172, blocks: 4, dataPerBlock: 27, ecPerBlock: 16, alignmentCenters: [6, 34] },
];

// GF(256) log/exp lookup tables using primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: number[], ecLength: number): number[] {
  const gen = rsGeneratorPoly(ecLength);
  const res = new Array<number>(ecLength).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    for (let j = 0; j < ecLength; j++) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

function encodeDataBits(bytes: Uint8Array, spec: VersionSpec): number[] {
  const totalDataCodewords = spec.blocks * spec.dataPerBlock;
  const bits: number[] = [];

  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator: Byte (0100), followed by 8-bit character count (for versions 1–9)
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const maxDataBits = totalDataCodewords * 8;
  // Terminator (up to 4 zero bits)
  const termLen = Math.min(4, maxDataBits - bits.length);
  pushBits(0, termLen);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  // Alternating pad codewords 0xEC and 0x11
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < maxDataBits) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  // Group into codewords -> RS blocks -> interleave
  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    dataCodewords.push(val);
  }

  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = dataCodewords.slice(
      b * spec.dataPerBlock,
      (b + 1) * spec.dataPerBlock
    );
    dataBlocks.push(slice);
    ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock));
  }

  const interleaved: number[] = [];
  for (let i = 0; i < spec.dataPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      interleaved.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      interleaved.push(ecBlocks[b][i]);
    }
  }

  const finalBits: number[] = [];
  for (const cw of interleaved) {
    for (let i = 7; i >= 0; i--) {
      finalBits.push((cw >>> i) & 1);
    }
  }
  // Remainder bits (Versions 2–6 require 7 remainder bits; Version 1 requires 0)
  const remainderBits = spec.version >= 2 ? 7 : 0;
  for (let i = 0; i < remainderBits; i++) finalBits.push(0);

  return finalBits;
}

function createEmptyGrid(size: number): {
  modules: boolean[][];
  isFunction: boolean[][];
} {
  const modules = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const isFunction = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  return { modules, isFunction };
}

function setFunctionModule(
  modules: boolean[][],
  isFunction: boolean[][],
  r: number,
  c: number,
  dark: boolean
) {
  modules[r][c] = dark;
  isFunction[r][c] = true;
}

function drawFinderPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  top: number,
  left: number
) {
  const size = modules.length;
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = top + dr;
      const c = left + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
      const dark = dist !== 2 && dist !== 4;
      setFunctionModule(modules, isFunction, r, c, dark);
    }
  }
}

function drawAlignmentPattern(
  modules: boolean[][],
  isFunction: boolean[][],
  centerR: number,
  centerC: number
) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      setFunctionModule(
        modules,
        isFunction,
        centerR + dr,
        centerC + dc,
        dist !== 1
      );
    }
  }
}

function drawFormatBits(
  modules: boolean[][],
  isFunction: boolean[][],
  maskId: number
) {
  // Error correction M = 00; format data = (00 << 3) | maskId
  const data = maskId & 0x7;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) {
      rem ^= poly << i;
    }
  }
  const bits = ((data << 10) | rem) ^ 0x5412;
  const size = modules.length;

  for (let i = 0; i <= 5; i++) {
    const dark = Boolean((bits >>> i) & 1);
    setFunctionModule(modules, isFunction, 8, i, dark);
    setFunctionModule(modules, isFunction, size - 1 - i, 8, dark);
  }

  setFunctionModule(modules, isFunction, 8, 7, Boolean((bits >>> 6) & 1));
  setFunctionModule(modules, isFunction, size - 7, 8, Boolean((bits >>> 6) & 1));

  setFunctionModule(modules, isFunction, 8, 8, Boolean((bits >>> 7) & 1));
  setFunctionModule(modules, isFunction, 8, size - 8, Boolean((bits >>> 7) & 1));

  setFunctionModule(modules, isFunction, 7, 8, Boolean((bits >>> 8) & 1));
  setFunctionModule(modules, isFunction, 8, size - 7, Boolean((bits >>> 8) & 1));

  for (let i = 9; i < 15; i++) {
    const dark = Boolean((bits >>> i) & 1);
    setFunctionModule(modules, isFunction, 14 - i, 8, dark);
    setFunctionModule(modules, isFunction, 8, size - 15 + i, dark);
  }

  // Dark module always at (size - 8, 8)
  setFunctionModule(modules, isFunction, size - 8, 8, true);
}

function maskCondition(maskId: number, r: number, c: number): boolean {
  switch (maskId) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function penaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let score = 0;

  // Rule 1: 5+ consecutive same-color modules in row/col
  for (let r = 0; r < size; r++) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  for (let c = 0; c < size; c++) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const color = modules[r][c];
      if (
        modules[r][c + 1] === color &&
        modules[r + 1][c] === color &&
        modules[r + 1][c + 1] === color
      ) {
        score += 3;
      }
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns (with 4 light modules either side)
  const checkLine = (get: (i: number) => boolean) => {
    for (let i = 0; i <= size - 11; i++) {
      const patA =
        get(i) &&
        !get(i + 1) &&
        get(i + 2) &&
        get(i + 3) &&
        get(i + 4) &&
        !get(i + 5) &&
        get(i + 6) &&
        !get(i + 7) &&
        !get(i + 8) &&
        !get(i + 9) &&
        !get(i + 10);
      const patB =
        !get(i) &&
        !get(i + 1) &&
        !get(i + 2) &&
        !get(i + 3) &&
        get(i + 4) &&
        !get(i + 5) &&
        get(i + 6) &&
        get(i + 7) &&
        get(i + 8) &&
        !get(i + 9) &&
        get(i + 10);
      if (patA || patB) score += 40;
    }
  };
  for (let r = 0; r < size; r++) checkLine((i) => modules[r][i]);
  for (let c = 0; c < size; c++) checkLine((i) => modules[i][c]);

  // Rule 4: dark ratio balance
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) darkCount++;
    }
  }
  const pct = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  score += k * 10;

  return score;
}

/**
 * Encodes an ASCII/UTF-8 string into a 2D boolean QR Code matrix (`true` = dark module).
 */
export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec =
    VERSION_SPECS.find((v) => bytes.length <= v.maxBytes) ??
    VERSION_SPECS[VERSION_SPECS.length - 1];
  const clampedBytes = bytes.slice(0, spec.maxBytes);
  const bitStream = encodeDataBits(clampedBytes, spec);

  const size = spec.size;
  const { modules, isFunction } = createEmptyGrid(size);

  // Finder patterns
  drawFinderPattern(modules, isFunction, 0, 0);
  drawFinderPattern(modules, isFunction, 0, size - 7);
  drawFinderPattern(modules, isFunction, size - 7, 0);

  // Alignment patterns (skipping corners occupied by finder patterns)
  for (const r of spec.alignmentCenters) {
    for (const c of spec.alignmentCenters) {
      if (
        (r === 6 && c === 6) ||
        (r === 6 && c >= size - 8) ||
        (r >= size - 8 && c === 6)
      ) {
        continue;
      }
      drawAlignmentPattern(modules, isFunction, r, c);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    setFunctionModule(modules, isFunction, 6, i, dark);
    setFunctionModule(modules, isFunction, i, 6, dark);
  }

  // Reserve format pattern areas
  drawFormatBits(modules, isFunction, 0);

  // Place data bits in standard zig-zag right-to-left columns
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // Skip timing column
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        const upward = ((right + 1) & 2) === 0;
        const r = upward ? size - 1 - vert : vert;
        if (!isFunction[r][c] && bitIdx < bitStream.length) {
          modules[r][c] = bitStream[bitIdx] === 1;
          bitIdx++;
        }
      }
    }
  }

  // Choose the mask pattern (0..7) with the lowest penalty score
  let bestMask = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestGrid = modules;

  for (let maskId = 0; maskId < 8; maskId++) {
    const candidate = modules.map((row) => [...row]);
    const funcCopy = isFunction.map((row) => [...row]);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!funcCopy[r][c] && maskCondition(maskId, r, c)) {
          candidate[r][c] = !candidate[r][c];
        }
      }
    }
    drawFormatBits(candidate, funcCopy, maskId);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = maskId;
      bestGrid = candidate;
    }
  }

  void bestMask;
  return bestGrid;
}
