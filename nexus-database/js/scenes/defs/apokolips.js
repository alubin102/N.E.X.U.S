import { createScene } from '../engine.js';
import { radial } from '../svgkit.js';
import { falling, motes, combine } from '../particles.js';

// Apokolips : ciel orange, tours anguleuses, fosses de feu, cendres qui tombent.
function towers(rand) {
    let out = '';
    let x = -20;
    while (x < 1220) {
        const w = 50 + rand() * 90;
        const h = 200 + rand() * 330;
        out += `<path d="M${x} 800 L${x} ${800 - h} L${x + w * 0.3} ${780 - h - 40} L${x + w * 0.6} ${800 - h} L${x + w} ${800 - h + 30} L${x + w} 800 Z" fill="#1a0a04"/>`;
        x += w + 10;
    }
    return out;
}

const scene = createScene({
    key: 'apokolips',
    label: 'Apokolips',
    background: 'linear-gradient(180deg, #2a0a02 0%, #6a1e04 40%, #c24a0a 70%, #3a0e02 100%)',
    veil: 'rgba(14, 4, 2, 0.6)',
    layers: [
        { depth: 0.15, svg: (rand) => towers(rand) },
        {
            depth: 0.4,
            svg: () => `
                <defs>${radial('ap-pit', [[0, '#ffe07a'], [0.3, '#ff7a1a', 0.9], [1, '#ff3a0a', 0]])}</defs>
                ${[[220, 760], [620, 780], [1000, 760]].map(([x, y], i) => `<ellipse class="sun-pulse" cx="${x}" cy="${y}" rx="170" ry="40" fill="url(#ap-pit)" style="transform-origin:${x}px ${y}px; --d:${i * 0.8}s"/>`).join('')}
                <path d="M-20 800 L-20 740 L100 720 L340 760 L500 730 L760 770 L900 730 L1220 750 L1220 800 Z" fill="#0d0402"/>`
        }
    ],
    particles: combine(
        falling({ count: 90, colors: ['rgba(120,110,100,0.6)', 'rgba(60,50,45,0.7)'], speed: [20, 50], size: [1, 3], wind: 25 }),
        motes({ count: 30, colors: ['#ff8a2a', '#ffd06a'], speed: [30, 80], size: [1, 2.5], flicker: 6 })
    )
});

export const { key, label, mount, unmount } = scene;
export default scene;
