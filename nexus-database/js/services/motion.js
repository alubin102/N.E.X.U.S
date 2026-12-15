import { motionLevel } from './prefs.js';

// Moteur de mouvement : seule source de vérité pour l'état d'animation.
// Le niveau (full | reduced | none) vient de prefs.js (console opérateur ou
// prefers-reduced-motion, suivi en direct). Toute animation passe par ici :
// boucle partagée (raf), déclenchement à l'entrée dans le viewport (onceInView)
// et enveloppe de Web Animations (animate).

export const getMode = () => motionLevel();
export const isFull = () => getMode() === 'full';

// ── Boucle partagée : un seul requestAnimationFrame pour tout le code ──
const tasks = new Set();
let frame = 0;

function loop(now) {
    frame = 0;
    let previous = loop.last ?? now;
    loop.last = now;
    const dt = Math.min(0.05, (now - previous) / 1000);
    for (const task of [...tasks]) {
        if (task(now, dt) === false) tasks.delete(task);
    }
    if (tasks.size) frame = requestAnimationFrame(loop);
    else loop.last = undefined;
}

// fn(now, dt) est appelée à chaque image ; renvoyer false l'arrête.
// Renvoie la fonction d'annulation.
export function raf(fn) {
    tasks.add(fn);
    if (!frame) frame = requestAnimationFrame(loop);
    return () => { tasks.delete(fn); };
}

// Appelle fn une seule fois, quand el entre dans le viewport. Hors mode
// « full » (ou sans IntersectionObserver) : appel immédiat, état final.
export function onceInView(el, fn, { threshold = 0.2, rootMargin = '0px' } = {}) {
    if (!el) return () => {};
    if (!isFull() || typeof IntersectionObserver !== 'function') {
        fn(el);
        return () => {};
    }
    const observer = new IntersectionObserver((entries) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        fn(el);
    }, { threshold, rootMargin });
    observer.observe(el);
    return () => observer.disconnect();
}

// Enveloppe de element.animate.
//  full    : animation normale.
//  reduced : fondu d'opacité de 150 ms si les images clés touchent l'opacité, sinon état final.
//  none    : état final immédiat.
// Renvoie toujours un objet avec finished, cancel() et finish().
export function animate(el, keyframes, options = {}) {
    const frames = Array.isArray(keyframes) ? keyframes : toFrames(keyframes);
    const final = frames.at(-1) || {};
    const mode = getMode();
    if (mode === 'full' && typeof el.animate === 'function') {
        return el.animate(frames, options);
    }
    const fades = mode === 'reduced' && 'opacity' in (frames[0] || {}) && typeof el.animate === 'function';
    const settle = () => {
        for (const [key, value] of Object.entries(final)) {
            if (key === 'offset' || key === 'easing' || key === 'composite') continue;
            el.style[key] = value;
        }
    };
    if (fades) {
        const fade = el.animate([{ opacity: frames[0].opacity }, { opacity: final.opacity ?? 1 }], { duration: 150, fill: 'both' });
        settle();
        return fade;
    }
    settle();
    return { finished: Promise.resolve(), cancel() {}, finish() {} };
}

// { opacity: [0, 1] } → [{opacity: 0}, {opacity: 1}]
function toFrames(object) {
    const keys = Object.keys(object);
    const length = Math.max(...keys.map(k => [].concat(object[k]).length));
    return Array.from({ length }, (_, i) => Object.fromEntries(
        keys.map(k => { const v = [].concat(object[k]); return [k, v[Math.min(i, v.length - 1)]]; })
    ));
}
