import { createScene } from '../engine.js';
import { radial, linear, stars } from '../svgkit.js';
import { motes } from '../particles.js';

// Oa : espace émeraude, planète à l'horizon, anneaux d'énergie concentriques qui
// pulsent (cercles simples, sans emblème), particules vertes ascendantes.
const scene = createScene({
    key: 'oa',
    label: 'Oa',
    background: 'radial-gradient(ellipse at 50% 30%, #0b3a24 0%, #04170f 45%, #020806 100%)',
    veil: 'rgba(2, 10, 6, 0.5)',
    layers: [
        {
            depth: 0.05,
            svg: (rand) => `${stars(rand, 140, { color: '#c8ffd8', maxY: 700 })}`
        },
        {
            depth: 0.12,
            svg: () => `
                <defs>${radial('oa-core', [[0, '#9dffb8', 0.55], [0.4, '#2fd06a', 0.2], [1, '#2fd06a', 0]])}</defs>
                <circle cx="600" cy="330" r="260" fill="url(#oa-core)"/>
                ${[70, 130, 190, 250, 310].map((r, i) => `<circle class="ring-pulse" cx="600" cy="330" r="${r}" fill="none" stroke="#5dff8f" stroke-width="${3 - i * 0.4}" style="--d:${i * 0.6}s; transform-origin: 600px 330px"/>`).join('')}`
        },
        {
            depth: 0.35,
            svg: () => `
                <defs>
                    ${linear('oa-planet', [[0, '#3ad07a'], [0.5, '#0f5a32'], [1, '#03140b']])}
                    ${radial('oa-glow', [[0.85, '#7dffad', 0], [0.95, '#7dffad', 0.5], [1, '#7dffad', 0]], { cy: 1, r: 1 })}
                </defs>
                <ellipse cx="600" cy="1460" rx="1300" ry="800" fill="url(#oa-glow)"/>
                <ellipse cx="600" cy="1470" rx="1250" ry="790" fill="url(#oa-planet)"/>
                <g fill="#06301a" opacity="0.8">
                    <rect x="520" y="640" width="14" height="60"/><rect x="560" y="610" width="20" height="90"/><rect x="606" y="630" width="12" height="70"/><rect x="640" y="650" width="16" height="50"/>
                </g>`
        }
    ],
    particles: motes({ count: 90, colors: ['#5dff8f', '#a8ffc4', '#2fd06a'], speed: [25, 70], size: [1.5, 4], flicker: 3 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
