import { isFull, raf } from '../services/motion.js';

// Cartes ultra-interactives : inclinaison 3D (±9°), reflet holographique, jaillissement du
// portrait après 120 ms de survol, aperçu des statistiques à l'appui long (tactile).
// Un seul écouteur délégué sur le document, une seule carte active à la fois.
// Rien en dehors du niveau « complet » ; rien sur les écrans sans souris.

const TARGET = '.hero-card:not(.skeleton-card), .universe-tile';
const MAX_TILT = 9;        // degrés
const DWELL_MS = 120;      // survol avant le jaillissement
const HOLD_MS = 450;       // appui long (tactile)

export function setupCardFx() {
    let card = null;
    let point = null;
    let stopLoop = null;
    let dwell = 0;

    const clear = () => {
        clearTimeout(dwell);
        stopLoop?.();
        stopLoop = null;
        if (!card) return;
        card.classList.remove('is-tilting', 'is-popped');
        for (const name of ['--tilt-x', '--tilt-y', '--px', '--py', '--gx', '--gy']) card.style.removeProperty(name);
        card = null;
        point = null;
    };

    const update = () => {
        if (!card || !card.isConnected || !point) return false;
        const rect = card.getBoundingClientRect();
        const x = Math.max(-0.5, Math.min(0.5, (point.x - rect.left) / rect.width - 0.5));
        const y = Math.max(-0.5, Math.min(0.5, (point.y - rect.top) / rect.height - 0.5));
        card.classList.add('is-tilting');
        card.style.setProperty('--px', x.toFixed(3));
        card.style.setProperty('--py', y.toFixed(3));
        card.style.setProperty('--tilt-x', `${(x * 2 * MAX_TILT).toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${(-y * 2 * MAX_TILT).toFixed(2)}deg`);
        card.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
        return undefined;
    };

    document.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || !isFull()) { if (card) clear(); return; }
        const target = e.target.closest?.(TARGET) || null;
        if (target !== card) {
            clear();
            card = target;
            if (card?.classList.contains('hero-card')) dwell = setTimeout(() => card?.classList.add('is-popped'), DWELL_MS);
        }
        if (!card) return;
        point = { x: e.clientX, y: e.clientY };
        // La boucle ne tourne que pendant le survol : une mise à jour par image, pas par événement
        if (!stopLoop) stopLoop = raf(update);
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', clear);
    window.addEventListener('hashchange', clear);

    // Tactile : appui long sur une carte pour l'aperçu des statistiques
    let hold = 0;
    let previewed = null;
    document.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        const target = e.target.closest?.('.hero-card:not(.skeleton-card)');
        if (previewed && previewed !== target) { previewed.classList.remove('is-preview'); previewed = null; }
        if (!target) return;
        clearTimeout(hold);
        hold = setTimeout(() => { target.classList.add('is-preview'); previewed = target; }, HOLD_MS);
    }, { passive: true });
    const cancelHold = () => clearTimeout(hold);
    document.addEventListener('pointerup', cancelHold, { passive: true });
    document.addEventListener('pointercancel', cancelHold, { passive: true });
    document.addEventListener('scroll', cancelHold, { passive: true });
    // L'appui long ne doit pas ouvrir le menu contextuel sur l'image de la carte
    document.addEventListener('contextmenu', (e) => {
        if (e.target.closest?.('.hero-card') && matchMedia('(pointer: coarse)').matches) e.preventDefault();
    });
}
