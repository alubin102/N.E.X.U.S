import { isMotionFull } from '../services/prefs.js';

// Effets d'affichage réutilisables. Tous s'arrêtent net (valeur finale affichée)
// quand l'animation n'est pas en niveau « complet ».

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$/<>';

// Texte « déchiffré » caractère par caractère. Le texte final est posé en
// aria-label le temps de l'effet pour que les lecteurs d'écran le lisent entier.
export function scrambleText(el, { duration = 700 } = {}) {
    if (!el) return;
    const finalText = el.textContent;
    if (!isMotionFull() || !finalText.trim()) return;
    el.setAttribute('aria-label', finalText);
    const start = performance.now();
    const step = (now) => {
        if (!el.isConnected) return;
        const progress = Math.min(1, (now - start) / duration);
        const revealed = Math.floor(finalText.length * progress);
        let out = finalText.slice(0, revealed);
        for (let i = revealed; i < finalText.length; i++) {
            const ch = finalText[i];
            out += ch === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        el.textContent = out;
        if (progress < 1) {
            requestAnimationFrame(step);
        } else {
            el.textContent = finalText;
            el.removeAttribute('aria-label');
        }
    };
    requestAnimationFrame(step);
}

// Compteur qui défile jusqu'à sa valeur. Seul le premier nœud texte change :
// les éléments enfants (« /100 ») restent en place.
export function countUp(el, { duration = 600, delay = 0 } = {}) {
    const target = Number(el?.dataset.count);
    if (!el || !Number.isFinite(target) || !isMotionFull()) return;
    const node = [...el.childNodes].find(n => n.nodeType === Node.TEXT_NODE);
    if (!node) return;
    node.textContent = '0';
    const start = performance.now() + delay;
    const step = (now) => {
        if (!el.isConnected) return;
        const progress = Math.max(0, Math.min(1, (now - start) / duration));
        const eased = 1 - (1 - progress) ** 3;
        node.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}
