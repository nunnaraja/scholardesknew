import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(width, height, drawFn) {
  // RGBA buffer: 4 bytes per pixel + 1 filter byte per scanline
  const scanlineLength = 1 + width * 4;
  const rawData = Buffer.alloc(scanlineLength * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * scanlineLength;
    rawData[rowOffset] = 0; // Filter type: None
    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawFn(x, y, width, height);
      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(rawData);

  // PNG header
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth: 8
  ihdrData[9] = 6; // Color type: RGBA (6)
  ihdrData[10] = 0; // Compression method: 0
  ihdrData[11] = 0; // Filter method: 0
  ihdrData[12] = 0; // Interlace: 0
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // IDAT chunk
  const idatChunk = makeChunk('IDAT', deflated);

  // IEND chunk
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const length = data.length;
  const chunk = Buffer.alloc(4 + 4 + length + 4);
  chunk.writeUInt32BE(length, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);

  const crcTarget = chunk.subarray(4, 8 + length);
  const crc = crc32(crcTarget);
  chunk.writeUInt32BE(crc, 8 + length);
  return chunk;
}

// Standard CRC32 table
let crcTable = null;
function makeCRCTable() {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c;
  }
  return table;
}

function crc32(buf) {
  if (!crcTable) crcTable = makeCRCTable();
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ (-1)) >>> 0;
}

// Drawer function for school graduation cap & book theme
function schoolIconDrawer(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const r = w / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Rounded squircle / rounded rect background
  const cornerR = w * 0.22;
  const inBox = Math.abs(dx) <= (w * 0.5 - cornerR) || Math.abs(dy) <= (h * 0.5 - cornerR) ||
    (Math.pow(Math.abs(dx) - (w * 0.5 - cornerR), 2) + Math.pow(Math.abs(dy) - (h * 0.5 - cornerR), 2) <= cornerR * cornerR);

  if (!inBox) {
    return [0, 0, 0, 0]; // Transparent outside squircle
  }

  // Deep Navy background (#0f172a to #1e3a8a gradient)
  const normY = y / h;
  const bgR = Math.round(15 + normY * 15);
  const bgG = Math.round(23 + normY * 35);
  const bgB = Math.round(42 + normY * 96);

  // Inside symbol: Graduation Cap & Book
  // Mortarboard diamond: top at (cx, cy - 0.25*h), right at (cx + 0.3*w, cy - 0.12*h), bottom at (cx, cy), left at (cx - 0.3*w, cy - 0.12*h)
  const topY = cy - 0.22 * h;
  const midY = cy - 0.10 * h;
  const botY = cy + 0.02 * h;
  const halfW = 0.32 * w;

  // Check diamond
  const relX = Math.abs(x - cx) / halfW;
  const capTop = topY + relX * (midY - topY);
  const capBot = midY + relX * (botY - midY);

  if (relX <= 1.0 && y >= capTop && y <= capBot) {
    // Gold/Amber accent
    return [245, 158, 11, 255];
  }

  // Mortarboard base skullcap
  if (x >= cx - 0.18 * w && x <= cx + 0.18 * w && y >= midY && y <= cy + 0.12 * h) {
    const rx = (x - cx) / (0.18 * w);
    const ry = (y - midY) / (0.22 * h);
    if (rx * rx + ry * ry <= 1.0) {
      return [217, 119, 6, 255];
    }
  }

  // Open book below cap: (cy + 0.12*h to cy + 0.32*h)
  if (y >= cy + 0.14 * h && y <= cy + 0.32 * h && Math.abs(dx) <= 0.28 * w) {
    // Book spine divider
    if (Math.abs(dx) <= 0.02 * w) {
      return [100, 116, 139, 255];
    }
    return [255, 255, 255, 255]; // Crisp white pages
  }

  return [bgR, bgG, bgB, 255];
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createPNG(192, 192, schoolIconDrawer));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createPNG(512, 512, schoolIconDrawer));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), createPNG(512, 512, (x, y, w, h) => {
  // Maskable version with full bleed background
  const normY = y / h;
  const bgR = Math.round(15 + normY * 15);
  const bgG = Math.round(23 + normY * 35);
  const bgB = Math.round(42 + normY * 96);
  const cx = w / 2;
  const cy = h / 2;
  const topY = cy - 0.20 * h;
  const midY = cy - 0.09 * h;
  const botY = cy + 0.02 * h;
  const halfW = 0.28 * w;

  const relX = Math.abs(x - cx) / halfW;
  const capTop = topY + relX * (midY - topY);
  const capBot = midY + relX * (botY - midY);

  if (relX <= 1.0 && y >= capTop && y <= capBot) {
    return [245, 158, 11, 255];
  }
  if (x >= cx - 0.16 * w && x <= cx + 0.16 * w && y >= midY && y <= cy + 0.10 * h) {
    const rx = (x - cx) / (0.16 * w);
    const ry = (y - midY) / (0.19 * h);
    if (rx * rx + ry * ry <= 1.0) {
      return [217, 119, 6, 255];
    }
  }
  if (y >= cy + 0.12 * h && y <= cy + 0.28 * h && Math.abs(x - cx) <= 0.25 * w) {
    if (Math.abs(x - cx) <= 0.02 * w) {
      return [100, 116, 139, 255];
    }
    return [255, 255, 255, 255];
  }
  return [bgR, bgG, bgB, 255];
}));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createPNG(180, 180, schoolIconDrawer));

console.log('Icons generated successfully!');
