// Generates the PWA icons as PNG files with no external dependencies.
// Run with: node scripts/generate-icons.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "public", "icons");
mkdirSync(outDir, { recursive: true });

const CREAM = [251, 246, 236];
const SAFFRON = [232, 135, 30];
const GOLD = [184, 146, 74];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

// Draws a saffron bead with a ring of gold beads on a cream background.
// maskable=true keeps everything inside the 80% safe zone.
function render(size, maskable) {
  const px = Buffer.alloc(size * size * 3);
  const c = size / 2;
  const scale = maskable ? 0.8 : 1;
  const bead = size * 0.2 * scale;
  const ringR = size * 0.34 * scale;
  const dotR = size * 0.035 * scale;
  const dots = Array.from({ length: 12 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 12;
    return [c + ringR * Math.cos(a), c + ringR * Math.sin(a)];
  });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let col = CREAM;
      if (Math.hypot(x - c, y - c) <= bead) col = SAFFRON;
      for (const [dx, dy] of dots) {
        if (Math.hypot(x - dx, y - dy) <= dotR) col = GOLD;
      }
      const i = (y * size + x) * 3;
      px[i] = col[0];
      px[i + 1] = col[1];
      px[i + 2] = col[2];
    }
  }
  // Prepend the filter byte (0 = none) to each scanline.
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    px.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const targets = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["icon-maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, false],
];
for (const [name, size, maskable] of targets) {
  writeFileSync(join(outDir, name), render(size, maskable));
  console.log("wrote", name);
}
