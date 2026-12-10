import { createScene } from '../engine.js';
import { linear } from '../svgkit.js';

// Institut mutant : couloir high-tech bleu en perspective, scan biométrique qui balaie,
// hélices d'ADN qui tournent (dessinées au canvas).
function corridor() {
    let out = '';
    for (let i = 0; i < 8; i += 1) {
        const t = i / 8;
        const x1 = 600 - 620 * (1 - t);
        const x2 = 600 + 620 * (1 - t);
        const y1 = 400 - 420 * (1 - t);
        const y2 = 400 + 420 * (1 - t);
        out += `<rect x="${x1}" y="${y1}" width="${x2 - x1}" height="${y2 - y1}" fill="none" stroke="#2a7aff" stroke-opacity="${0.15 + t * 0.4}" stroke-width="${2 - t}"/>`;
    }
    [[0, 0], [1200, 0], [0, 800], [1200, 800]].forEach(([x, y]) => {
        out += `<line x1="${x}" y1="${y}" x2="600" y2="400" stroke="#2a7aff" stroke-opacity="0.25"/>`;
    });
    return out;
}

const helix = {
    count: 2,
    spawn(p, { w }, initial) {
        if (initial) p.side = p.side ?? (helix.n = (helix.n || 0) + 1) % 2;
        p.x = p.side ? w * 0.88 : w * 0.12;
        p.ph = Math.random() * 6;
    },
    update(p, dt) {
        p.ph += dt * 1.4;
    },
    draw(g, p, ctx) {
        const amp = 26 * ctx.scale;
        for (let y = 40; y < ctx.h - 40; y += 16) {
            const a = p.ph + y * 0.035;
            const x1 = p.x + Math.sin(a) * amp;
            const x2 = p.x - Math.sin(a) * amp;
            const depth = (Math.cos(a) + 1) / 2;
            g.strokeStyle = 'rgba(120, 190, 255, 0.25)';
            g.beginPath();
            g.moveTo(x1, y);
            g.lineTo(x2, y);
            g.stroke();
            g.fillStyle = `rgba(110, 200, 255, ${0.35 + depth * 0.6})`;
            g.fillRect(x1 - 2, y - 2, 4, 4);
            g.fillStyle = `rgba(255, 220, 90, ${0.95 - depth * 0.6})`;
            g.fillRect(x2 - 2, y - 2, 4, 4);
        }
    }
};

const scene = createScene({
    key: 'mutant',
    label: 'Institut mutant',
    background: 'radial-gradient(ellipse at 50% 50%, #0a2a5a 0%, #051530 50%, #02060f 100%)',
    veil: 'rgba(2, 6, 16, 0.55)',
    layers: [
        { depth: 0.08, align: 'xMidYMid slice', svg: () => corridor() },
        {
            depth: 0,
            align: 'xMidYMid slice',
            svg: () => `
                <defs>${linear('mu-scan', [[0, '#5ad8ff', 0], [0.5, '#5ad8ff', 0.5], [1, '#5ad8ff', 0]])}</defs>
                <g class="scan-sweep"><rect x="0" y="-40" width="1200" height="40" fill="url(#mu-scan)"/><line x1="0" y1="-20" x2="1200" y2="-20" stroke="#9aeaff" stroke-width="1.5"/></g>`
        }
    ],
    particles: helix
});

export const { key, label, mount, unmount } = scene;
export default scene;
