import { isFull, raf } from '../services/motion.js';

// Boutons magnétiques : à moins de 80 px, un bouton principal se décale vers le pointeur
// (8 px au plus). Souris uniquement, niveau « complet » uniquement.
const SELECTOR = '.home-simple .btn-primary, .hero-detail-container .btn-primary, .archive-band';
const RADIUS = 80;
const MAX = 8;
const LERP = 0.15;

export function setupMagnetic() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    let pointer = null;
    let stopLoop = null;
    const active = new Map(); // bouton → { x, y }

    const frame = () => {
        let moving = false;
        for (const [el, pos] of active) {
            if (!el.isConnected) { active.delete(el); continue; }
            const rect = el.getBoundingClientRect();
            const cx = rect.left - pos.x + rect.width / 2;
            const cy = rect.top - pos.y + rect.height / 2;
            let tx = 0;
            let ty = 0;
            if (pointer && isFull()) {
                const dx = pointer.x - cx;
                const dy = pointer.y - cy;
                const edge = Math.max(0, Math.abs(dx) - rect.width / 2, 0) ** 2 + Math.max(0, Math.abs(dy) - rect.height / 2) ** 2;
                if (Math.sqrt(edge) < RADIUS) {
                    tx = Math.max(-MAX, Math.min(MAX, dx * 0.2));
                    ty = Math.max(-MAX, Math.min(MAX, dy * 0.2));
                }
            }
            pos.x += (tx - pos.x) * LERP;
            pos.y += (ty - pos.y) * LERP;
            if (Math.abs(pos.x) < 0.05 && Math.abs(pos.y) < 0.05 && tx === 0 && ty === 0) {
                el.style.translate = '';
                active.delete(el);
            } else {
                el.style.translate = `${pos.x.toFixed(2)}px ${pos.y.toFixed(2)}px`;
                if (Math.abs(tx - pos.x) > 0.05 || Math.abs(ty - pos.y) > 0.05) moving = true;
            }
        }
        if (!moving) { stopLoop = null; return false; }
        return undefined;
    };

    document.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || !isFull()) return;
        pointer = { x: e.clientX, y: e.clientY };
        for (const el of document.querySelectorAll(SELECTOR)) {
            if (!active.has(el)) active.set(el, { x: 0, y: 0 });
        }
        if (!stopLoop) stopLoop = raf(frame);
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointer = null; });
}
