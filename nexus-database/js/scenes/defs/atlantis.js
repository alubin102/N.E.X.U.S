import { createScene } from '../engine.js';
import { linear, column } from '../svgkit.js';
import { bubbles, combine, falling } from '../particles.js';

// Atlantis : fond sous-marin, rayons de lumière ondulants, bulles, ruines englouties.
const scene = createScene({
    key: 'atlantis',
    label: 'Atlantis',
    background: 'linear-gradient(180deg, #0a5a7a 0%, #06394f 35%, #03202f 70%, #010a10 100%)',
    veil: 'rgba(2, 14, 22, 0.55)',
    layers: [
        {
            depth: 0.06,
            svg: () => `
                <defs>${linear('at-ray', [[0, '#bff6ff', 0.4], [1, '#bff6ff', 0]])}</defs>
                ${[[180, 120], [420, 90], [640, 150], [880, 110], [1080, 130]].map(([x, w], i) =>
                    `<polygon class="ray" points="${x},0 ${x + w},0 ${x + w * 2.4},800 ${x + w * 0.6},800" fill="url(#at-ray)" style="--d:${i * 0.9}s"/>`).join('')}`
        },
        {
            depth: 0.25,
            svg: () => `
                <g fill="#0b2a38" opacity="0.9">
                    <path d="M380 800 L380 520 Q600 400 820 520 L820 800 Z"/>
                    <rect x="560" y="440" width="80" height="360"/>
                    <path d="M540 440 L600 360 L660 440 Z"/>
                </g>
                ${column(300, 800, 300, 34, '#0e3442', { broken: 80 })}
                ${column(880, 800, 340, 34, '#0e3442')}`
        },
        {
            depth: 0.5,
            svg: () => `
                <path d="M-20 800 L-20 700 Q100 660 220 700 Q320 730 420 690 Q560 640 700 700 Q860 750 980 690 Q1100 650 1220 700 L1220 800 Z" fill="#021118"/>
                ${[[90, 690], [260, 705], [1000, 690], [1130, 700]].map(([x, y]) =>
                    `<path class="kelp" d="M${x} ${y} q-14 -60 6 -120 q18 -50 -4 -110" stroke="#0f4a3a" stroke-width="7" fill="none" style="transform-origin:${x}px ${y}px"/>`).join('')}`
        }
    ],
    particles: combine(
        bubbles({ count: 55 }),
        falling({ count: 25, colors: ['rgba(180,230,240,0.25)'], speed: [4, 10], size: [1, 2], wind: 6 })
    )
});

export const { key, label, mount, unmount } = scene;
export default scene;
