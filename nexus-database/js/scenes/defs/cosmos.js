import { createScene } from '../engine.js';
import { radial, stars } from '../svgkit.js';
import { twinkle } from '../particles.js';

// Cosmos : nébuleuses, planètes, étoiles filantes.
let shooting = null;
let nextShot = 2;

const scene = createScene({
    key: 'cosmos',
    label: 'Cosmos',
    background: 'radial-gradient(ellipse at 30% 30%, #1a0f3a 0%, #070514 55%, #020108 100%)',
    veil: 'rgba(3, 2, 10, 0.5)',
    layers: [
        {
            depth: 0.03,
            svg: (rand) => `
                <defs>
                    ${radial('cs-neb1', [[0, '#ff4fa8', 0.35], [1, '#ff4fa8', 0]])}
                    ${radial('cs-neb2', [[0, '#4fb8ff', 0.3], [1, '#4fb8ff', 0]])}
                    ${radial('cs-neb3', [[0, '#9a5cff', 0.3], [1, '#9a5cff', 0]])}
                </defs>
                <ellipse cx="300" cy="250" rx="420" ry="220" fill="url(#cs-neb1)"/>
                <ellipse cx="900" cy="420" rx="460" ry="260" fill="url(#cs-neb2)"/>
                <ellipse cx="620" cy="160" rx="300" ry="160" fill="url(#cs-neb3)"/>
                ${stars(rand, 160, { color: '#ffffff', maxY: 800, maxR: 1.4 })}`
        },
        {
            depth: 0.2,
            svg: () => `
                <defs>
                    ${radial('cs-p1', [[0, '#ffcf8a'], [0.7, '#c0602a'], [1, '#401808']], { cx: 0.35, cy: 0.35, r: 0.7 })}
                    ${radial('cs-p2', [[0, '#9ad8ff'], [0.7, '#2a5a9a'], [1, '#0a1530']], { cx: 0.35, cy: 0.35, r: 0.7 })}
                </defs>
                <circle cx="980" cy="200" r="90" fill="url(#cs-p1)"/>
                <ellipse cx="980" cy="200" rx="160" ry="26" fill="none" stroke="#ffd9a0" stroke-opacity="0.5" stroke-width="5" transform="rotate(-14 980 200)"/>
                <circle cx="160" cy="620" r="46" fill="url(#cs-p2)"/>`
        }
    ],
    particles: twinkle({ count: 80, colors: ['#ffffff', '#ffd6f0', '#d0e4ff'], maxY: 1 }),
    frame(ctx, dt) {
        nextShot -= dt;
        if (nextShot <= 0 && !shooting) {
            shooting = { x: Math.random() * ctx.w * 0.6, y: Math.random() * ctx.h * 0.4, vx: 700 + Math.random() * 400, vy: 260 + Math.random() * 200, life: 0.9 };
            nextShot = 2.5 + Math.random() * 4;
        }
        if (shooting) {
            const s = shooting;
            s.life -= dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            const grad = ctx.g.createLinearGradient(s.x, s.y, s.x - s.vx * 0.15, s.y - s.vy * 0.15);
            grad.addColorStop(0, `rgba(255,255,255,${Math.max(0, s.life)})`);
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.g.strokeStyle = grad;
            ctx.g.lineWidth = 2;
            ctx.g.beginPath();
            ctx.g.moveTo(s.x, s.y);
            ctx.g.lineTo(s.x - s.vx * 0.15, s.y - s.vy * 0.15);
            ctx.g.stroke();
            if (s.life <= 0) shooting = null;
        }
    }
});

export const { key, label, mount, unmount } = scene;
export default scene;
