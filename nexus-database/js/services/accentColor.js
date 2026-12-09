// Couleur d'accent propre à un héros, extraite de son portrait (canvas).
// L'image passe par /api/image (même origine) : le canvas n'est pas « contaminé ».
// La couleur est ajustée pour garder un contraste AA (4,5:1) sur le fond #04090e.

const BG = [4, 9, 14];
const cache = new Map();

function luminance([r, g, b]) {
    const f = (c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a, b = BG) {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
}

function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [h * 60, s, l];
}

function hslToRgb([h, s, l]) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0];
    else if (h < 120) rgb = [x, c, 0];
    else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c];
    else if (h < 300) rgb = [x, 0, c];
    else rgb = [c, 0, x];
    return rgb.map(v => Math.round((v + m) * 255));
}

const toHex = (rgb) => `#${rgb.map(v => v.toString(16).padStart(2, '0')).join('')}`;

// Saturation minimale et luminosité relevée jusqu'à atteindre le contraste voulu
export function ensureContrast(rgb, min = 4.5) {
    let [h, s, l] = rgbToHsl(rgb);
    s = Math.max(s, 0.55);
    l = Math.max(Math.min(l, 0.72), 0.5);
    let out = hslToRgb([h, s, l]);
    while (contrastRatio(out) < min && l < 0.92) {
        l += 0.03;
        out = hslToRgb([h, s, l]);
    }
    return toHex(out);
}

// Teinte dominante parmi les pixels assez saturés (histogramme de 24 teintes)
function dominantColor(data) {
    const buckets = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
    for (let i = 0; i < data.length; i += 4) {
        const rgb = [data[i], data[i + 1], data[i + 2]];
        if (data[i + 3] < 200) continue;
        const [h, s, l] = rgbToHsl(rgb);
        if (s < 0.3 || l < 0.12 || l > 0.88) continue;
        const w = s * (1 - Math.abs(l - 0.5));
        const bucket = buckets[Math.floor(h / 15) % 24];
        bucket.weight += w;
        bucket.r += rgb[0] * w;
        bucket.g += rgb[1] * w;
        bucket.b += rgb[2] * w;
    }
    const best = buckets.reduce((a, b) => (b.weight > a.weight ? b : a));
    if (best.weight < 2) return null;
    return [best.r, best.g, best.b].map(v => Math.round(v / best.weight));
}

export async function extractAccent(img, key) {
    if (key !== undefined && cache.has(key)) return cache.get(key);
    try {
        if (!img.complete || !img.naturalWidth) {
            await new Promise((resolve, reject) => {
                img.addEventListener('load', resolve, { once: true });
                img.addEventListener('error', reject, { once: true });
            });
        }
        if (img.src.startsWith('data:')) return null;
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 64;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const rgb = dominantColor(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
        const color = rgb ? ensureContrast(rgb) : null;
        if (key !== undefined) cache.set(key, color);
        return color;
    } catch {
        // Image indisponible ou canvas protégé : on garde la couleur d'alignement
        return null;
    }
}
