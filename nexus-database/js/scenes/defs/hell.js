import { createScene } from '../engine.js';
import { linear } from '../svgkit.js';
import { motes, combine } from '../particles.js';

// Enfer : flammes et braises qui montent, chaînes suspendues.
function chain(x, length) {
    let out = '';
    for (let i = 0; i < length; i += 1) {
        out += i % 2
            ? `<rect x="${x - 3}" y="${i * 22}" width="6" height="26" rx="3" fill="none" stroke="#3a1a12" stroke-width="4"/>`
            : `<ellipse cx="${x}" cy="${i * 22 + 13}" rx="9" ry="14" fill="none" stroke="#2a120c" stroke-width="4"/>`;
    }
    return `<g class="chain" style="transform-origin:${x}px 0px">${out}</g>`;
}

const flames = {
    count: 70,
    spawn(p, { w, h }, initial) {
        p.x = Math.random() * w;
        p.y = initial ? h - Math.random() * h * 0.35 : h + 20;
        p.r = 16 + Math.random() * 30;
        p.v = 60 + Math.random() * 80;
        p.life = 1;
    },
    update(p, dt, ctx) {
        p.y -= p.v * dt;
        p.life -= dt * 0.7;
        p.r *= 1 - dt * 0.5;
        if (p.life <= 0) this.spawn(p, ctx, false);
    },
    draw(g, p) {
        const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(255, 210, 90, ${0.5 * p.life})`);
        grad.addColorStop(0.5, `rgba(255, 90, 20, ${0.3 * p.life})`);
        grad.addColorStop(1, 'rgba(120, 10, 0, 0)');
        g.fillStyle = grad;
        g.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
};

const scene = createScene({
    key: 'hell',
    label: 'Enfer',
    background: 'linear-gradient(180deg, #0a0202 0%, #2a0604 45%, #7a1a06 80%, #c2400a 100%)',
    veil: 'rgba(12, 2, 2, 0.6)',
    layers: [
        {
            depth: 0.12,
            svg: () => `${chain(140, 14)}${chain(330, 9)}${chain(880, 12)}${chain(1060, 16)}`
        },
        {
            depth: 0.4,
            svg: () => `
                <defs>${linear('hl-rock', [[0, '#1a0502'], [1, '#050101']])}</defs>
                <path d="M-20 800 L-20 660 L80 620 L160 680 L260 600 L340 690 L460 640 L560 700 L700 620 L820 690 L940 610 L1060 680 L1220 630 L1220 800 Z" fill="url(#hl-rock)"/>`
        }
    ],
    particles: combine(flames, motes({ count: 50, colors: ['#ffb040', '#ff6a1a', '#ffe08a'], speed: [40, 110], size: [1, 2.5], drift: 40, flicker: 8 }))
});

export const { key, label, mount, unmount } = scene;
export default scene;
