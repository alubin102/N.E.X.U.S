// Petits générateurs SVG partagés par les scènes (viewBox 1200×800).
// Toutes les formes sont originales : silhouettes génériques, aucun symbole existant.

export const W = 1200;
export const H = 800;

const r1 = (n) => Math.round(n * 10) / 10;

export function linear(id, stops, { x2 = 0, y2 = 1 } = {}) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
        .map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`)
        .join('')}</linearGradient>`;
}

export function radial(id, stops, { cx = 0.5, cy = 0.5, r = 0.5 } = {}) {
    return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
        .map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`)
        .join('')}</radialGradient>`;
}

export function stars(rand, count, { color = '#fff', maxY = H * 0.7, minR = 0.6, maxR = 1.8, className = 'star' } = {}) {
    let out = '';
    for (let i = 0; i < count; i += 1) {
        const r = minR + rand() * (maxR - minR);
        out += `<circle class="${className}" cx="${r1(rand() * W)}" cy="${r1(rand() * maxY)}" r="${r1(r)}" fill="${color}" style="--d:${r1(rand() * 4)}s"/>`;
    }
    return out;
}

// Ligne de toits : immeubles rectangulaires avec variantes (flèches gothiques,
// gradins art déco, réservoirs d'eau sur pieds)
export function skyline(rand, {
    baseY = H,
    minH = 120,
    maxH = 380,
    minW = 40,
    maxW = 110,
    color = '#000',
    gap = 0,
    style = 'plain',
    windows = null
} = {}) {
    let x = -20;
    let shapes = '';
    let lights = '';
    while (x < W + 20) {
        const w = minW + rand() * (maxW - minW);
        const h = minH + rand() * (maxH - minH);
        const top = baseY - h;
        let d = `M${r1(x)} ${baseY} V${r1(top)}`;

        if (style === 'gothic' && rand() < 0.55) {
            // Toit pointu et pinacles
            const mid = x + w / 2;
            const spire = 30 + rand() * 90;
            d += ` H${r1(x + w * 0.2)} V${r1(top - 14)} H${r1(x + w * 0.28)} V${r1(top)} L${r1(mid)} ${r1(top - spire)} L${r1(x + w * 0.72)} ${r1(top)} V${r1(top - 14)} H${r1(x + w * 0.8)} V${r1(top)} H${r1(x + w)}`;
        } else if (style === 'deco' && rand() < 0.7) {
            // Gradins successifs et antenne
            const steps = 2 + Math.floor(rand() * 3);
            let cx = x;
            let cy = top;
            const inset = w / (steps * 2 + 2);
            for (let i = 0; i < steps; i += 1) {
                d += ` H${r1(cx + inset)} V${r1(cy - 18)}`;
                cx += inset;
                cy -= 18;
            }
            const right = x + w - (cx - x);
            d += ` H${r1(x + w / 2 - 2)} V${r1(cy - 40 - rand() * 40)} H${r1(x + w / 2 + 2)} V${r1(cy)} H${r1(right)}`;
            for (let i = 0; i < steps; i += 1) {
                d += ` V${r1(cy + 18)} H${r1(right + inset * (i + 1))}`;
                cy += 18;
            }
            d += ` V${r1(top)} H${r1(x + w)}`;
        } else if (style === 'tanks' && rand() < 0.45) {
            // Réservoir d'eau cylindrique sur pieds
            const tx = x + w * (0.2 + rand() * 0.4);
            const tw = 26 + rand() * 14;
            d += ` H${r1(x + w)}`;
            shapes += `<g fill="${color}"><rect x="${r1(tx)}" y="${r1(top - 48)}" width="${r1(tw)}" height="30"/><path d="M${r1(tx - 3)} ${r1(top - 48)} L${r1(tx + tw / 2)} ${r1(top - 64)} L${r1(tx + tw + 3)} ${r1(top - 48)}Z"/><rect x="${r1(tx + 3)}" y="${r1(top - 18)}" width="3" height="18"/><rect x="${r1(tx + tw - 6)}" y="${r1(top - 18)}" width="3" height="18"/></g>`;
        } else {
            d += ` H${r1(x + w)}`;
        }
        d += ` V${baseY} Z`;
        shapes += `<path d="${d}" fill="${color}"/>`;

        if (windows) {
            const cols = Math.max(1, Math.floor(w / 14));
            const rows = Math.floor(h / 20);
            for (let c = 0; c < cols; c += 1) {
                for (let r = 1; r < rows; r += 1) {
                    if (rand() < windows.density) {
                        lights += `<rect class="${windows.className || 'win'}" x="${r1(x + 5 + c * 14)}" y="${r1(top + r * 20)}" width="5" height="8" fill="${windows.color}" style="--d:${r1(rand() * 8)}s"/>`;
                    }
                }
            }
        }
        x += w + gap;
    }
    return shapes + lights;
}

export function mountains(rand, { baseY = H, minY = 380, maxY = 600, peaks = 7, color = '#000', jag = 0.4 } = {}) {
    const step = W / peaks;
    let d = `M-20 ${baseY} L-20 ${r1(maxY)}`;
    for (let i = 0; i <= peaks; i += 1) {
        const x = i * step;
        const peakY = minY + rand() * (maxY - minY);
        const valleyY = peakY + 40 + rand() * 120;
        d += ` L${r1(x + step * 0.5)} ${r1(peakY)} L${r1(x + step * (0.5 + jag * 0.5))} ${r1(Math.min(baseY, valleyY))}`;
    }
    d += ` L${W + 20} ${baseY} Z`;
    return `<path d="${d}" fill="${color}"/>`;
}

// Colonne classique simplifiée (chapiteau, fût cannelé, base) ; broken = fût tronqué
export function column(x, baseY, height, width, color, { broken = 0 } = {}) {
    const top = baseY - height + broken;
    const shaftTop = broken ? top : top + 10;
    const shaftH = baseY - 12 - shaftTop;
    const capital = broken ? '' : `<rect x="${r1(x - width * 0.2)}" y="${r1(top)}" width="${r1(width * 1.4)}" height="10" fill="${color}"/>`;
    const flutes = [0.25, 0.5, 0.75].map(f =>
        `<rect x="${r1(x + width * f - 1)}" y="${r1(shaftTop + 4)}" width="2" height="${r1(shaftH - 8)}" fill="#000" opacity="0.25"/>`).join('');
    return `<g>${capital}<rect x="${r1(x)}" y="${r1(shaftTop)}" width="${r1(width)}" height="${r1(shaftH)}" fill="${color}"/>${flutes}<rect x="${r1(x - width * 0.25)}" y="${r1(baseY - 12)}" width="${r1(width * 1.5)}" height="12" fill="${color}"/></g>`;
}

// Anneau de symboles géométriques originaux (cercles runiques de la dimension mystique)
export function runeRing(cx, cy, r, count, rand, color) {
    let glyphs = '';
    for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        const kind = Math.floor(rand() * 4);
        const rot = (a * 180) / Math.PI + 90;
        let shape;
        if (kind === 0) shape = '<path d="M-6 6 L0 -7 L6 6 M-3 1 H3"/>';
        else if (kind === 1) shape = '<path d="M-6 -6 H6 M0 -6 V7 M-4 7 H4"/>';
        else if (kind === 2) shape = '<circle r="5"/><path d="M0 -8 V8"/>';
        else shape = '<path d="M-6 0 L0 -7 L6 0 L0 7 Z M0 -3 V3"/>';
        glyphs += `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(rot)})">${shape}</g>`;
    }
    return `<g fill="none" stroke="${color}" stroke-width="1.6">
        <circle cx="${cx}" cy="${cy}" r="${r + 16}"/>
        <circle cx="${cx}" cy="${cy}" r="${r - 16}"/>
        ${glyphs}
    </g>`;
}
