import { createScene } from '../engine.js';
import { radial, runeRing } from '../svgkit.js';
import { motes } from '../particles.js';

// Dimension mystique : cercles de symboles originaux en rotation, kaléidoscope violet.
function kaleidoscope() {
    let out = '';
    for (let i = 0; i < 12; i += 1) {
        out += `<path d="M600 400 L${600 + Math.cos((i * Math.PI) / 6) * 520} ${400 + Math.sin((i * Math.PI) / 6) * 520} L${600 + Math.cos(((i + 0.5) * Math.PI) / 6) * 380} ${400 + Math.sin(((i + 0.5) * Math.PI) / 6) * 380} Z" fill="${i % 2 ? '#5a1d8a' : '#2a0c4a'}" opacity="0.45"/>`;
    }
    return out;
}

const scene = createScene({
    key: 'mystic',
    label: 'Dimension mystique',
    background: 'radial-gradient(ellipse at 50% 50%, #2b0d4a 0%, #12052a 55%, #05020c 100%)',
    veil: 'rgba(8, 3, 16, 0.55)',
    layers: [
        { depth: 0.04, className: 'spin-slow', align: 'xMidYMid slice', svg: () => `<g class="spin" style="transform-origin:600px 400px; --spin:120s">${kaleidoscope()}</g>` },
        {
            depth: 0.15,
            align: 'xMidYMid slice',
            svg: (rand) => `
                <defs>${radial('my-core', [[0, '#ffb86a', 0.5], [0.4, '#c25aff', 0.2], [1, '#c25aff', 0]])}</defs>
                <circle cx="600" cy="400" r="300" fill="url(#my-core)"/>
                <g class="spin" style="transform-origin:600px 400px; --spin:40s">${runeRing(600, 400, 250, 24, rand, '#ffb86a')}</g>
                <g class="spin spin-rev" style="transform-origin:600px 400px; --spin:28s">${runeRing(600, 400, 160, 16, rand, '#d68aff')}</g>
                <g class="spin" style="transform-origin:600px 400px; --spin:18s">${runeRing(600, 400, 90, 10, rand, '#ffd8a0')}</g>`
        }
    ],
    particles: motes({ count: 60, colors: ['#ffb86a', '#d68aff', '#ffe2b0'], speed: [10, 35], size: [1.5, 3.5], drift: 40, flicker: 4 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
