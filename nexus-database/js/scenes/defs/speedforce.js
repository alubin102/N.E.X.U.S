import { createScene } from '../engine.js';
import { radial } from '../svgkit.js';
import { streaks, combine, motes } from '../particles.js';

// Speed Force : traînées d'éclairs jaunes et rouges en mouvement latéral, tunnel lumineux.
const scene = createScene({
    key: 'speedforce',
    label: 'Speed Force',
    background: 'radial-gradient(ellipse at 70% 50%, #3a1a00 0%, #1a0900 45%, #070302 100%)',
    veil: 'rgba(10, 4, 2, 0.5)',
    layers: [
        {
            depth: 0.1,
            svg: () => `
                <defs>${radial('sf-core', [[0, '#fff2b0', 0.55], [0.3, '#ffb020', 0.25], [1, '#ff4a1a', 0]])}</defs>
                <ellipse cx="900" cy="400" rx="520" ry="300" fill="url(#sf-core)"/>
                ${Array.from({ length: 14 }, (_, i) => {
                    const y = 60 + i * 52;
                    return `<path class="speed-line" d="M-50 ${y} L1250 ${400 + (y - 400) * 0.15}" stroke="${i % 2 ? '#ff7a1a' : '#ffd21f'}" stroke-opacity="0.18" stroke-width="2" style="--d:${(i * 0.37) % 2}s"/>`;
                }).join('')}`
        }
    ],
    particles: combine(
        streaks({ count: 46 }),
        motes({ count: 24, colors: ['#ffe066', '#ff8a2a'], speed: [5, 15], size: [1, 3], drift: 300 })
    )
});

export const { key, label, mount, unmount } = scene;
export default scene;
