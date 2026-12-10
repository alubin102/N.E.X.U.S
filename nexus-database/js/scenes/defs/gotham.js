import { createScene } from '../engine.js';
import { skyline, linear, radial } from '../svgkit.js';
import { rain } from '../particles.js';

// Gotham : ville gothique sous la pluie, trois plans de toits, projecteur sur nuages bas,
// éclairs occasionnels. Le faisceau n'éclaire qu'un halo : aucun emblème.
let nextBolt = 4;
let bolt = null;

function makeBolt(w, h) {
    const pts = [];
    let x = w * (0.15 + Math.random() * 0.7);
    let y = 0;
    while (y < h * 0.55) {
        pts.push([x, y]);
        x += (Math.random() - 0.5) * 60;
        y += 20 + Math.random() * 40;
    }
    return { pts, life: 0.18 };
}

const scene = createScene({
    key: 'gotham',
    label: 'Gotham',
    background: 'linear-gradient(180deg, #090c15 0%, #131927 40%, #1c2130 62%, #0a0c13 100%)',
    veil: 'rgba(6, 8, 14, 0.55)',
    layers: [
        {
            depth: 0.08,
            svg: () => `
                <defs>
                    ${linear('gx-beam', [[0, '#f4f0d0', 0.0], [0.6, '#f4f0d0', 0.12], [1, '#fffbe0', 0.28]], { y2: 0 })}
                    ${radial('gx-spot', [[0, '#fff6d0', 0.45], [1, '#fff6d0', 0]])}
                    ${radial('gx-cloud', [[0, '#3a4256', 0.85], [1, '#3a4256', 0]])}
                </defs>
                <g class="sl-beam" style="transform-origin: 860px 820px">
                    <polygon points="840,820 880,820 1010,120 720,120" fill="url(#gx-beam)"/>
                    <ellipse cx="865" cy="140" rx="150" ry="46" fill="url(#gx-spot)"/>
                </g>
                <g class="sl-cloud">
                    <ellipse cx="200" cy="150" rx="320" ry="60" fill="url(#gx-cloud)"/>
                    <ellipse cx="640" cy="110" rx="360" ry="70" fill="url(#gx-cloud)"/>
                    <ellipse cx="1080" cy="160" rx="300" ry="60" fill="url(#gx-cloud)"/>
                    <ellipse cx="1500" cy="130" rx="320" ry="60" fill="url(#gx-cloud)"/>
                </g>`
        },
        {
            depth: 0.15,
            svg: (rand) => skyline(rand, { minH: 260, maxH: 470, minW: 50, maxW: 120, color: '#1a1f2d', style: 'gothic', windows: { color: '#7c7355', density: 0.05 } })
        },
        {
            depth: 0.3,
            svg: (rand) => skyline(rand, { minH: 170, maxH: 360, minW: 60, maxW: 140, color: '#10141e', style: 'gothic', windows: { color: '#d8b25a', density: 0.08 } })
        },
        {
            depth: 0.55,
            svg: (rand) => skyline(rand, { minH: 60, maxH: 200, minW: 90, maxW: 220, color: '#06080d', style: 'gothic', windows: { color: '#e9c46a', density: 0.03 } })
        }
    ],
    particles: rain({ count: 200 }),
    frame(ctx, dt) {
        nextBolt -= dt;
        if (nextBolt <= 0 && !ctx.light) {
            bolt = makeBolt(ctx.w, ctx.h);
            ctx.flash(0.22);
            nextBolt = 6 + Math.random() * 9;
        }
        if (bolt) {
            bolt.life -= dt;
            const { g } = ctx;
            g.strokeStyle = `rgba(220, 230, 255, ${Math.max(0, bolt.life * 5)})`;
            g.lineWidth = 2;
            g.beginPath();
            bolt.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
            g.stroke();
            if (bolt.life <= 0) bolt = null;
        }
    }
});

export const { key, label, mount, unmount } = scene;
export default scene;
