import { createScene } from '../engine.js';
import { skyline } from '../svgkit.js';
import { motes, rain, combine } from '../particles.js';

// New York nocturne : toits, réservoirs d'eau, enseignes néon qui grésillent, vapeur.
const steam = {
    count: 26,
    spawn(p, { w, h }, initial) {
        p.x = [0.18, 0.46, 0.73, 0.9][Math.floor(Math.random() * 4)] * w + (Math.random() - 0.5) * 30;
        p.y = initial ? h - Math.random() * h * 0.4 : h - 40;
        p.r = 10 + Math.random() * 20;
        p.v = 20 + Math.random() * 25;
        p.a = 0.12 + Math.random() * 0.1;
    },
    update(p, dt, ctx) {
        p.y -= p.v * dt;
        p.r += 10 * dt;
        p.a -= 0.03 * dt;
        if (p.a <= 0 || p.y < ctx.h * 0.35) this.spawn(p, ctx, false);
    },
    draw(g, p) {
        g.fillStyle = `rgba(200, 210, 225, ${Math.max(0, p.a)})`;
        g.beginPath();
        g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        g.fill();
    }
};

const neon = (x, y, w, color, d) => `
    <g class="neon" style="--d:${d}s">
        <rect x="${x}" y="${y}" width="${w}" height="26" fill="none" stroke="${color}" stroke-width="3" rx="4"/>
        <rect x="${x + 8}" y="${y + 9}" width="${w - 16}" height="8" fill="${color}" opacity="0.85"/>
    </g>`;

const scene = createScene({
    key: 'newyork',
    label: 'New York nocturne',
    background: 'linear-gradient(180deg, #05070f 0%, #101532 45%, #2a1840 75%, #0a0610 100%)',
    veil: 'rgba(6, 6, 14, 0.55)',
    layers: [
        { depth: 0.12, svg: (rand) => skyline(rand, { minH: 280, maxH: 560, minW: 40, maxW: 90, color: '#141a33', windows: { color: '#f2d58a', density: 0.12 } }) },
        {
            depth: 0.28,
            svg: (rand) => `${skyline(rand, { minH: 160, maxH: 340, minW: 70, maxW: 140, color: '#0c0f1f', style: 'tanks', windows: { color: '#ffe3a1', density: 0.06 } })}
                ${neon(180, 520, 120, '#ff3fa4', 0)}${neon(760, 470, 150, '#38e8ff', 1.3)}${neon(1010, 560, 90, '#ffd23f', 2.1)}`
        },
        { depth: 0.55, svg: (rand) => skyline(rand, { baseY: 820, minH: 60, maxH: 150, minW: 160, maxW: 280, color: '#05060c', style: 'tanks' }) }
    ],
    particles: combine(steam, rain({ count: 50, color: 'rgba(170,180,220,0.18)', angle: 0.1 }), motes({ count: 10, colors: ['#ff3fa4', '#38e8ff'], speed: [4, 10], size: [1, 2] }))
});

export const { key, label, mount, unmount } = scene;
export default scene;
