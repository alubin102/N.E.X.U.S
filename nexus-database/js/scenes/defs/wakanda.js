import { createScene } from '../engine.js';
import { mountains, linear } from '../svgkit.js';
import { motes } from '../particles.js';

// Wakanda : montagnes, cité dont les lignes technologiques violettes s'illuminent,
// motifs géométriques originaux (triangles et losanges emboîtés).
function pattern() {
    let out = '';
    for (let i = 0; i < 9; i += 1) {
        const x = 80 + i * 130;
        out += `<g class="tech-glow" style="--d:${(i * 0.45) % 3}s" fill="none" stroke="#b07cff" stroke-width="1.5">
            <path d="M${x} 120 L${x + 40} 60 L${x + 80} 120 Z"/>
            <path d="M${x + 20} 120 L${x + 40} 90 L${x + 60} 120"/>
            <path d="M${x + 40} 130 L${x + 52} 145 L${x + 40} 160 L${x + 28} 145 Z"/>
        </g>`;
    }
    return out;
}

const scene = createScene({
    key: 'wakanda',
    label: 'Wakanda',
    background: 'linear-gradient(180deg, #0c0418 0%, #1e0a38 45%, #3a1460 75%, #0a0410 100%)',
    veil: 'rgba(10, 4, 18, 0.55)',
    layers: [
        { depth: 0.05, svg: () => `<g opacity="0.55">${pattern()}</g>` },
        { depth: 0.15, svg: (rand) => mountains(rand, { minY: 330, maxY: 480, peaks: 5, color: '#1a0b2c', jag: 0.5 }) },
        {
            depth: 0.3,
            svg: (rand) => {
                let towers = '';
                for (let i = 0; i < 12; i += 1) {
                    const x = 220 + i * 66 + rand() * 20;
                    const h = 140 + rand() * 220;
                    const w = 26 + rand() * 20;
                    towers += `<path d="M${x} 720 L${x} ${720 - h} L${x + w / 2} ${700 - h} L${x + w} ${720 - h} L${x + w} 720 Z" fill="#12081f"/>`;
                    towers += `<line class="tech-glow" x1="${x + w / 2}" y1="${700 - h}" x2="${x + w / 2}" y2="720" stroke="#c38bff" stroke-width="2" style="--d:${(i * 0.3) % 2.5}s"/>`;
                }
                return `<defs>${linear('wk-river', [[0, '#7a3cff', 0.4], [1, '#2a0f50', 0]])}</defs>${towers}`;
            }
        },
        { depth: 0.5, svg: (rand) => mountains(rand, { minY: 600, maxY: 700, peaks: 4, color: '#080311', jag: 0.3 }) }
    ],
    particles: motes({ count: 60, colors: ['#c38bff', '#8a5cff', '#e6d0ff'], speed: [15, 40], size: [1.5, 3.5], flicker: 2.5 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
