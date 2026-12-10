// Génère les icônes PNG de la PWA à partir du même dessin que public/favicon.svg
// (hexagone + N), sans dépendance : tracé par polygones, suréchantillonnage 4×4,
// encodeur PNG minimal (zlib de Node).
// Usage : node scripts/generate-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public/icons');

const BG = [4, 9, 14];
const ACCENT = [124, 204, 90];

// Dessin dans un repère 64×64 (celui du SVG)
const HEX = [[32, 6], [54.5, 19], [54.5, 45], [32, 58], [9.5, 45], [9.5, 19]];
const N_SHAPE = [[21, 44], [21, 20], [26.5, 20], [37.5, 34.5], [37.5, 20], [43, 20], [43, 44], [37.5, 44], [26.5, 29.5], [26.5, 44]];
const STROKE = 1.75;

function inside(poly, x, y) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
}

function distToSegment(px, py, [ax, ay], [bx, by]) {
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function onOutline(poly, x, y) {
    for (let i = 0; i < poly.length; i++) {
        if (distToSegment(x, y, poly[i], poly[(i + 1) % poly.length]) <= STROKE) return true;
    }
    return false;
}

// Couverture de l'accent pour un point du repère 64×64
function accentAt(x, y) {
    return onOutline(HEX, x, y) || inside(N_SHAPE, x, y);
}

function render(size, { scale = 1, rounded = true } = {}) {
    const SS = 4;
    const pixels = Buffer.alloc(size * size * 4);
    const radius = rounded ? size * (12 / 64) : 0;
    for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
            let cover = 0;
            let alpha = 0;
            for (let sy = 0; sy < SS; sy++) {
                for (let sx = 0; sx < SS; sx++) {
                    const fx = px + (sx + 0.5) / SS;
                    const fy = py + (sy + 0.5) / SS;
                    // Coins arrondis du fond
                    const cx = Math.min(Math.max(fx, radius), size - radius);
                    const cy = Math.min(Math.max(fy, radius), size - radius);
                    if (Math.hypot(fx - cx, fy - cy) > radius) continue;
                    alpha += 1;
                    // Repère du dessin, centré, réduit de « scale » (zone sûre maskable)
                    const x = 32 + ((fx / size) * 64 - 32) / scale;
                    const y = 32 + ((fy / size) * 64 - 32) / scale;
                    if (accentAt(x, y)) cover += 1;
                }
            }
            const n = SS * SS;
            const c = cover / Math.max(1, alpha);
            const i = (py * size + px) * 4;
            for (let k = 0; k < 3; k++) pixels[i + k] = Math.round(BG[k] + (ACCENT[k] - BG[k]) * c);
            pixels[i + 3] = Math.round((alpha / n) * 255);
        }
    }
    return pixels;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});

function crc32(buf) {
    let c = 0xffffffff;
    for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
}

function png(size, pixels) {
    const header = Buffer.alloc(13);
    header.writeUInt32BE(size, 0);
    header.writeUInt32BE(size, 4);
    header[8] = 8;  // 8 bits par canal
    header[9] = 6;  // RVBA
    const raw = Buffer.alloc((size * 4 + 1) * size);
    for (let y = 0; y < size; y++) {
        raw[y * (size * 4 + 1)] = 0;
        pixels.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
    }
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('IDAT', deflateSync(raw, { level: 9 })),
        chunk('IEND', Buffer.alloc(0))
    ]);
}

mkdirSync(outDir, { recursive: true });
const targets = [
    { file: 'icon-192.png', size: 192 },
    { file: 'icon-512.png', size: 512 },
    // Maskable : fond plein (pas d'arrondi) et dessin dans la zone sûre de 80 %
    { file: 'icon-maskable-512.png', size: 512, scale: 0.72, rounded: false },
    { file: 'apple-touch-icon.png', size: 180, rounded: false, scale: 0.85 }
];
for (const { file, size, scale, rounded } of targets) {
    writeFileSync(path.join(outDir, file), png(size, render(size, { scale, rounded })));
    console.log(`icône : public/icons/${file}`);
}
