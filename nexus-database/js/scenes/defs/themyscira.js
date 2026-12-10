import { createScene } from '../engine.js';
import { radial, linear, column } from '../svgkit.js';
import { motes } from '../particles.js';

// Themyscira : île au coucher de soleil, colonnes grecques, mer dorée scintillante.
const scene = createScene({
    key: 'themyscira',
    label: 'Themyscira',
    background: 'linear-gradient(180deg, #1c0f2e 0%, #6b2a3c 35%, #d0703a 58%, #f2b25a 66%, #6b3a20 100%)',
    veil: 'rgba(20, 8, 10, 0.6)',
    layers: [
        {
            depth: 0.05,
            svg: () => `
                <defs>${radial('th-sun', [[0, '#fff1c4'], [0.3, '#ffc35a', 0.9], [1, '#ff8a3a', 0]])}</defs>
                <circle cx="420" cy="520" r="200" fill="url(#th-sun)"/>`
        },
        {
            depth: 0.15,
            svg: () => `
                <path d="M640 540 Q760 380 900 430 Q1000 360 1120 450 Q1180 470 1260 540 Z" fill="#3a1a2a"/>
                <path d="M700 540 Q800 470 900 490 Q1000 450 1150 540 Z" fill="#2a1220"/>`
        },
        {
            depth: 0.3,
            svg: () => `
                <defs>
                    ${linear('th-sea', [[0, '#e0a040'], [0.4, '#8a4a28'], [1, '#2a120c']])}
                    ${linear('th-glint', [[0, '#fff3c0', 0], [0.5, '#fff3c0', 0.8], [1, '#fff3c0', 0]], { x2: 1, y2: 0 })}
                </defs>
                <rect x="0" y="540" width="1200" height="260" fill="url(#th-sea)"/>
                ${Array.from({ length: 12 }, (_, i) => `<rect class="glint" x="${300 + (i % 4) * 40}" y="${560 + i * 18}" width="${180 - i * 8}" height="2" fill="url(#th-glint)" style="--d:${(i * 0.29) % 3}s"/>`).join('')}`
        },
        {
            depth: 0.55,
            svg: () => `
                <path d="M-20 800 L-20 640 Q120 610 260 650 L380 700 L380 800 Z" fill="#170a10"/>
                <rect x="40" y="602" width="300" height="16" fill="#e8dccb" opacity="0.9"/>
                ${column(60, 640, 230, 28, '#e8dccb')}
                ${column(140, 650, 240, 28, '#e8dccb')}
                ${column(220, 660, 250, 28, '#e8dccb', { broken: 60 })}
                ${column(1080, 800, 260, 34, '#d9ccb8', { broken: 40 })}`
        }
    ],
    particles: motes({ count: 40, colors: ['#ffe4a0', '#fff6d8'], speed: [6, 18], size: [1, 2.5], drift: 8, flicker: 2 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
