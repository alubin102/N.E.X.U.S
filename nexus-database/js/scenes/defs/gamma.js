import { createScene } from '../engine.js';
import { radial } from '../svgkit.js';
import { motes } from '../particles.js';

// Laboratoire gamma : halo de radiations vertes, éclats de verre, néons qui grésillent.
function shards(rand, count) {
    let out = '';
    for (let i = 0; i < count; i += 1) {
        const x = rand() * 1200;
        const y = 480 + rand() * 300;
        const s = 10 + rand() * 40;
        out += `<polygon points="${x},${y} ${x + s},${y - s * 0.4} ${x + s * 0.6},${y + s * 0.5}" fill="rgba(190,255,200,0.16)" stroke="rgba(210,255,220,0.5)" stroke-width="1"/>`;
    }
    return out;
}

const scene = createScene({
    key: 'gamma',
    label: 'Laboratoire gamma',
    background: 'linear-gradient(180deg, #030a05 0%, #082012 50%, #04100a 100%)',
    veil: 'rgba(2, 8, 4, 0.55)',
    layers: [
        {
            depth: 0.06,
            svg: () => `
                <defs>${radial('gm-core', [[0, '#b6ff6a', 0.55], [0.35, '#3cff4a', 0.18], [1, '#0a3010', 0]])}</defs>
                <circle class="sun-pulse" cx="600" cy="430" r="420" fill="url(#gm-core)" style="transform-origin:600px 430px"/>
                ${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${120 + i * 190}" y1="0" x2="${120 + i * 190}" y2="800" stroke="#1d4a26" stroke-width="2"/>`).join('')}
                <rect x="0" y="0" width="1200" height="60" fill="#0b1e10"/>`
        },
        {
            depth: 0.18,
            svg: () => [180, 460, 760, 1030].map((x, i) => `
                <g class="neon neon-fast" style="--d:${i * 0.7}s">
                    <rect x="${x}" y="70" width="140" height="8" rx="4" fill="#c8ffb0"/>
                    <rect x="${x - 10}" y="66" width="160" height="16" rx="8" fill="#7dff6a" opacity="0.25"/>
                </g>`).join('')
        },
        {
            depth: 0.4,
            svg: (rand) => `
                <g fill="#06140a" stroke="#1f5a2a" stroke-width="2">
                    <rect x="80" y="520" width="160" height="280"/><rect x="960" y="480" width="200" height="320"/>
                    <circle cx="160" cy="600" r="30" fill="none"/><path d="M990 540 H1130 M990 580 H1100"/>
                </g>
                ${shards(rand, 26)}`
        }
    ],
    particles: motes({ count: 80, colors: ['#9dff5a', '#4aff6a', '#e0ffb0'], speed: [15, 45], size: [1.5, 4], drift: 30, flicker: 6 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
