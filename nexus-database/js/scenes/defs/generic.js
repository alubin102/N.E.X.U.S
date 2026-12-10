import { createScene } from '../engine.js';
import { linear } from '../svgkit.js';
import { motes, twinkle } from '../particles.js';

// Scènes génériques selon l'alignement, quand aucun univers n'est identifié.

function grid(color, opacity) {
    let out = '';
    for (let x = 0; x <= 1200; x += 60) out += `<line x1="${x}" y1="0" x2="${x}" y2="800" stroke="${color}" stroke-opacity="${opacity}"/>`;
    for (let y = 0; y <= 800; y += 60) out += `<line x1="0" y1="${y}" x2="1200" y2="${y}" stroke="${color}" stroke-opacity="${opacity}"/>`;
    return out;
}

// Héros : grille tactique verte, radar qui balaie
export const tactical = createScene({
    key: 'tactical',
    label: 'Grille tactique',
    background: 'radial-gradient(ellipse at 50% 40%, #0c2a14 0%, #04100a 60%, #020604 100%)',
    veil: 'rgba(2, 8, 4, 0.5)',
    layers: [
        {
            depth: 0.05,
            align: 'xMidYMid slice',
            svg: () => `
                ${grid('#7ccc5a', 0.12)}
                <g fill="none" stroke="#7ccc5a" stroke-opacity="0.35">
                    <circle cx="900" cy="300" r="80"/><circle cx="900" cy="300" r="160"/><circle cx="900" cy="300" r="240"/>
                    <line x1="660" y1="300" x2="1140" y2="300"/><line x1="900" y1="60" x2="900" y2="540"/>
                </g>
                <g class="spin" style="transform-origin:900px 300px; --spin:6s">
                    <defs>${linear('tc-sweep', [[0, '#7ccc5a', 0.45], [1, '#7ccc5a', 0]], { x2: 1, y2: 0 })}</defs>
                    <path d="M900 300 L1140 300 A240 240 0 0 0 1108 180 Z" fill="url(#tc-sweep)"/>
                </g>`
        }
    ],
    particles: twinkle({ count: 40, colors: ['#7ccc5a', '#b8ff9a'], maxY: 1 })
});

// Vilains : alerte rouge, bandes d'avertissement, balayage
export const alert = createScene({
    key: 'alert',
    label: 'Alerte rouge',
    background: 'radial-gradient(ellipse at 50% 40%, #3a0608 0%, #160204 60%, #080102 100%)',
    veil: 'rgba(10, 1, 2, 0.55)',
    layers: [
        {
            depth: 0.05,
            align: 'xMidYMid slice',
            svg: () => `
                ${grid('#ff5c5c', 0.08)}
                <defs><pattern id="al-stripes" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="20" height="40" fill="#ff3a3a" opacity="0.25"/></pattern></defs>
                <rect x="0" y="0" width="1200" height="34" fill="url(#al-stripes)"/>
                <rect x="0" y="766" width="1200" height="34" fill="url(#al-stripes)"/>
                <g class="scan-sweep scan-red"><rect x="0" y="-60" width="1200" height="60" fill="#ff3a3a" opacity="0.12"/><line x1="0" y1="-2" x2="1200" y2="-2" stroke="#ff6a6a" stroke-width="2"/></g>`
        }
    ],
    particles: motes({ count: 30, colors: ['#ff5c5c', '#ff9a9a'], speed: [6, 18], size: [1, 2.5], flicker: 5 })
});

// Neutres : brume ambre qui dérive
const fog = {
    count: 14,
    spawn(p, { w, h }, initial) {
        p.x = initial ? Math.random() * w : -300;
        p.y = h * (0.3 + Math.random() * 0.7);
        p.r = 160 + Math.random() * 220;
        p.v = 10 + Math.random() * 18;
        p.a = 0.06 + Math.random() * 0.08;
    },
    update(p, dt, ctx) {
        p.x += p.v * dt;
        if (p.x - p.r > ctx.w) this.spawn(p, ctx, false);
    },
    draw(g, p) {
        const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(230, 180, 60, ${p.a})`);
        grad.addColorStop(1, 'rgba(230, 180, 60, 0)');
        g.fillStyle = grad;
        g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
};

export const haze = createScene({
    key: 'haze',
    label: 'Brume ambre',
    background: 'linear-gradient(180deg, #120c02 0%, #241806 55%, #0a0702 100%)',
    veil: 'rgba(10, 7, 2, 0.5)',
    layers: [{ depth: 0.05, align: 'xMidYMid slice', svg: () => grid('#e6b43c', 0.07) }],
    particles: fog
});
