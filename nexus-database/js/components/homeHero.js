import { isFull, raf, animate } from '../services/motion.js';

// Hero de l'accueil : titre cinétique, profondeur au pointeur, particules.
// Tout est lisible sans ce module : il n'ajoute que du mouvement, en niveau « complet ».

const LERP = 0.08;
const PARTICLES = 40;

// Lettres qui montent dans leur masque, décalage de 55 ms, léger rebond
function playTitle(hero) {
    const letters = hero.querySelectorAll('.title-letter > span');
    letters.forEach((letter, i) => {
        animate(letter, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
            duration: 700,
            delay: i * 55,
            easing: 'cubic-bezier(0.2, 1.4, 0.4, 1)',
            fill: 'backwards'
        });
    });
}

// Pointeur : les couches suivent --px / --py (-1 à 1), interpolés dans la boucle partagée
function mountParallax(hero) {
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const onMove = (e) => {
        if (e.pointerType !== 'mouse') return;
        const rect = hero.getBoundingClientRect();
        tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    hero.addEventListener('pointermove', onMove);
    const reset = () => { tx = 0; ty = 0; };
    hero.addEventListener('pointerleave', reset);
    const stop = raf(() => {
        if (!hero.isConnected) return false;
        x += (tx - x) * LERP;
        y += (ty - y) * LERP;
        if (Math.abs(tx - x) < 0.001 && Math.abs(ty - y) < 0.001 && x === tx && y === ty) return;
        hero.style.setProperty('--px', x.toFixed(4));
        hero.style.setProperty('--py', y.toFixed(4));
    });
    return () => {
        stop();
        hero.removeEventListener('pointermove', onMove);
        hero.removeEventListener('pointerleave', reset);
    };
}

// 40 particules lentes sur un canvas 2D, arrêtées hors écran
function mountParticles(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    let width = 0;
    let height = 0;
    let stopLoop = null;
    let visible = true;
    const dots = Array.from({ length: PARTICLES }, () => ({
        x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8,
        v: 0.012 + Math.random() * 0.03, a: 0.15 + Math.random() * 0.4
    }));

    const resize = () => {
        const dpr = Math.min(2, devicePixelRatio || 1);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now, dt) => {
        ctx.clearRect(0, 0, width, height);
        const rgb = getComputedStyle(canvas).getPropertyValue('--accent-rgb').trim() || '124, 204, 90';
        for (const d of dots) {
            d.y -= d.v * dt;
            d.x += Math.sin(now / 2400 + d.r * 9) * 0.00012;
            if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
            ctx.fillStyle = `rgba(${rgb}, ${d.a})`;
            ctx.beginPath();
            ctx.arc(d.x * width, d.y * height, d.r, 0, Math.PI * 2);
            ctx.fill();
        }
    };

    const sync = () => {
        const run = visible && isFull() && !document.hidden && canvas.isConnected;
        if (run && !stopLoop) { resize(); stopLoop = raf(draw); }
        else if (!run && stopLoop) { stopLoop(); stopLoop = null; ctx.clearRect(0, 0, width, height); }
    };

    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    seen.observe(canvas);
    const motion = new MutationObserver(sync);
    motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
        visible = false;
        sync();
        seen.disconnect();
        motion.disconnect();
        document.removeEventListener('visibilitychange', sync);
    };
}

export function mountHomeHero(hero) {
    if (!hero || !isFull()) return () => {};
    playTitle(hero);
    const stops = [mountParallax(hero)];
    const canvas = hero.querySelector('.hero-particles');
    if (canvas) stops.push(mountParticles(canvas));
    return () => stops.forEach(stop => stop());
}
