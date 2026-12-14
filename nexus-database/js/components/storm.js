// Orage DC : pluie et foudre dessinées sur un canvas posé par-dessus un décor fixe.
// La boucle ne tourne que si l'hôte est visible et l'animation en niveau « complet ».
const isMotionFull = () => document.documentElement.dataset.motion === 'full';

const WIND = 0.18;          // dérive horizontale de la pluie
const FIRST_STRIKE = 350;   // ms
const MIN_GAP = 3200;       // entre deux éclairs : bien en dessous de 3 flashs par seconde
const FLASH = 650;          // durée d'un éclair, ms

export function makeDrops(count, width, height, rng = Math.random) {
    return Array.from({ length: count }, () => ({
        x: rng() * width,
        y: rng() * height,
        len: 12 + rng() * 22,
        speed: 700 + rng() * 600,
        alpha: 0.12 + rng() * 0.3
    }));
}

export function stepDrop(drop, dt, width, height) {
    let y = drop.y + drop.speed * dt;
    let x = drop.x - drop.speed * WIND * dt;
    if (y > height) y = -drop.len;
    x = ((x % width) + width) % width;
    return { ...drop, x, y };
}

// Déplacement du point milieu : 2^depth segments entre les deux extrémités
export function boltPath(from, to, rng = Math.random, depth = 6) {
    let points = [from, to];
    let spread = Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22;
    for (let level = 0; level < depth; level++) {
        const next = [points[0]];
        for (let i = 1; i < points.length; i++) {
            const [a, b] = [points[i - 1], points[i]];
            next.push([(a[0] + b[0]) / 2 + (rng() - 0.5) * spread, (a[1] + b[1]) / 2 + (rng() - 0.5) * spread * 0.3], b);
        }
        points = next;
        spread /= 2;
    }
    return points;
}

function drawBolt(ctx, points, width, alpha) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = `rgba(214, 235, 255, ${alpha})`;
    ctx.shadowColor = '#3d9bff';
    ctx.shadowBlur = 24;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.shadowBlur = 0;
}

export function mountStorm(host, { density = 1, lightning = true } = {}) {
    if (!host || typeof IntersectionObserver !== 'function') return () => {};
    const canvas = document.createElement('canvas');
    canvas.className = 'storm-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let width = 0;
    let height = 0;
    let drops = [];
    let bolts = [];
    let strikeAt = 0;
    let nextStrike = 0;
    let last = 0;
    let frame = 0;
    let visible = false;

    const resize = () => {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width;
        canvas.height = height;
        drops = width && height ? makeDrops(Math.min(260, Math.round(width * height / 4500 * density)), width, height) : [];
        bolts = [];
    };

    const strike = (now) => {
        const x = width * (0.12 + Math.random() * 0.76);
        const main = boltPath([x, -10], [x + (Math.random() - 0.5) * width * 0.3, height * (0.55 + Math.random() * 0.35)]);
        const fork = main[Math.floor(main.length * 0.4)];
        bolts = [main, boltPath(fork, [fork[0] + (Math.random() - 0.5) * width * 0.35, fork[1] + height * 0.25], Math.random, 4)];
        strikeAt = now;
        nextStrike = now + MIN_GAP + Math.random() * 5000;
    };

    const draw = (now) => {
        frame = requestAnimationFrame(draw);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, width, height);

        if (lightning && now >= nextStrike) strike(now);
        const age = (now - strikeAt) / FLASH;
        if (age >= 0 && age < 1) {
            // Deux impulsions douces : l'éclair puis son rappel
            const power = (1 - age) * (age < 0.18 || age > 0.32 ? 1 : 0.35);
            ctx.fillStyle = `rgba(110, 175, 255, ${0.22 * power})`;
            ctx.fillRect(0, 0, width, height);
            drawBolt(ctx, bolts[0] || [], 2.4, power);
            drawBolt(ctx, bolts[1] || [], 1, power * 0.7);
        }

        ctx.lineWidth = 1;
        drops = drops.map(drop => {
            const next = stepDrop(drop, dt, width, height);
            ctx.strokeStyle = `rgba(175, 210, 255, ${next.alpha})`;
            ctx.beginPath();
            ctx.moveTo(next.x, next.y);
            ctx.lineTo(next.x - next.len * WIND, next.y + next.len);
            ctx.stroke();
            return next;
        });
    };

    const sync = () => {
        const run = visible && isMotionFull() && !document.hidden && canvas.isConnected;
        if (run && !frame) {
            resize();
            last = performance.now();
            nextStrike = last + FIRST_STRIKE;
            strikeAt = -FLASH;
            frame = requestAnimationFrame(draw);
        } else if (!run && frame) {
            cancelAnimationFrame(frame);
            frame = 0;
            ctx.clearRect(0, 0, width, height);
        }
    };

    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    seen.observe(canvas);
    const sized = new ResizeObserver(() => { if (frame) resize(); });
    sized.observe(canvas);
    const motion = new MutationObserver(sync);
    motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    document.addEventListener('visibilitychange', sync);

    return () => {
        visible = false;
        sync();
        seen.disconnect();
        sized.disconnect();
        motion.disconnect();
        document.removeEventListener('visibilitychange', sync);
        canvas.remove();
    };
}
