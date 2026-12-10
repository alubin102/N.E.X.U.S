import { createScene } from '../engine.js';
import { radial, linear } from '../svgkit.js';
import { motes } from '../particles.js';

// Krypton : plaine de cristaux blancs sous un soleil rouge géant.
function crystals(rand, { baseY, count, minH, maxH, fill, stroke }) {
    let out = '';
    for (let i = 0; i < count; i += 1) {
        const x = (i / count) * 1300 - 50 + rand() * 40;
        const h = minH + rand() * (maxH - minH);
        const w = 18 + rand() * 40;
        const lean = (rand() - 0.5) * 50;
        out += `<polygon points="${x - w / 2},${baseY} ${x + lean},${baseY - h} ${x + w / 2},${baseY} ${x + lean * 0.3},${baseY - h * 0.35}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`;
        out += `<line x1="${x + lean}" y1="${baseY - h}" x2="${x}" y2="${baseY}" stroke="#ffffff" stroke-opacity="0.35"/>`;
    }
    return out;
}

const scene = createScene({
    key: 'krypton',
    label: 'Krypton',
    background: 'linear-gradient(180deg, #1a0306 0%, #4a0a0e 40%, #a3261a 75%, #2a0507 100%)',
    veil: 'rgba(16, 4, 6, 0.55)',
    layers: [
        {
            depth: 0.05,
            svg: () => `
                <defs>${radial('kr-sun', [[0, '#ffcf9a'], [0.35, '#ff5a2a'], [0.7, '#c21b10', 0.9], [1, '#c21b10', 0]])}</defs>
                <circle class="sun-pulse" cx="600" cy="470" r="380" fill="url(#kr-sun)" style="transform-origin:600px 470px"/>`
        },
        {
            depth: 0.2,
            svg: (rand) => crystals(rand, { baseY: 760, count: 26, minH: 160, maxH: 380, fill: 'rgba(225,235,255,0.35)', stroke: 'rgba(255,255,255,0.5)' })
        },
        {
            depth: 0.45,
            svg: (rand) => `
                <defs>${linear('kr-ground', [[0, '#2a0507'], [1, '#0a0102']])}</defs>
                ${crystals(rand, { baseY: 820, count: 14, minH: 120, maxH: 300, fill: 'rgba(240,245,255,0.75)', stroke: '#ffffff' })}
                <rect x="0" y="740" width="1200" height="80" fill="url(#kr-ground)"/>`
        }
    ],
    particles: motes({ count: 45, colors: ['#ffffff', '#ffd7c2'], speed: [10, 30], size: [1, 3], drift: 10, flicker: 1.5 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
