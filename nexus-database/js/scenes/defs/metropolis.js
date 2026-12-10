import { createScene } from '../engine.js';
import { skyline, linear, radial } from '../svgkit.js';
import { motes } from '../particles.js';

// Metropolis : ville art déco lumineuse au crépuscule bleu, reflets qui glissent sur
// les façades. Ciel volontairement profond pour garder la lisibilité du texte.
const scene = createScene({
    key: 'metropolis',
    label: 'Metropolis',
    background: 'linear-gradient(180deg, #0c2a5c 0%, #1d4f93 40%, #4b86c4 70%, #a9c9e8 100%)',
    veil: 'rgba(6, 14, 30, 0.62)',
    layers: [
        {
            depth: 0.06,
            svg: () => `
                <defs>${radial('mt-sun', [[0, '#fff7d6', 0.9], [0.3, '#ffe9a8', 0.35], [1, '#ffe9a8', 0]])}</defs>
                <circle cx="930" cy="250" r="220" fill="url(#mt-sun)"/>`
        },
        {
            depth: 0.18,
            svg: (rand) => skyline(rand, { minH: 300, maxH: 560, minW: 60, maxW: 120, color: '#2b5a95', style: 'deco', windows: { color: '#cfe6ff', density: 0.07 } })
        },
        {
            depth: 0.35,
            svg: (rand) => `
                <defs>
                    ${linear('mt-glass', [[0, '#16365f'], [1, '#0b1f3a']])}
                    ${linear('mt-shine', [[0, '#ffffff', 0], [0.5, '#e8f4ff', 0.55], [1, '#ffffff', 0]], { x2: 1, y2: 0 })}
                </defs>
                ${skyline(rand, { minH: 180, maxH: 420, minW: 70, maxW: 150, color: 'url(#mt-glass)', style: 'deco', windows: { color: '#ffe8a3', density: 0.1 } })}
                <rect class="shimmer" x="-300" y="200" width="160" height="600" fill="url(#mt-shine)" opacity="0.35" transform="skewX(-18)"/>`
        },
        {
            depth: 0.55,
            svg: (rand) => skyline(rand, { minH: 60, maxH: 160, minW: 120, maxW: 260, color: '#081527', style: 'deco' })
        }
    ],
    particles: motes({ count: 30, colors: ['#ffffff', '#ffe9a8'], speed: [8, 20], size: [1, 2.5], drift: 6, flicker: 2 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
