// Dévoilement au défilement. Sans animation complète (ou sans IntersectionObserver),
// rien n'est masqué. Un élément qui reçoit le focus clavier est montré aussitôt.
import { isMotionFull } from '../services/prefs.js';

export function revealOnScroll(elements, { skipVisible = false, onReveal } = {}) {
    const list = [...elements];
    if (!isMotionFull() || typeof IntersectionObserver !== 'function') {
        list.forEach(el => onReveal?.(el));
        return () => {};
    }

    const show = (el, order) => {
        if (!el.classList.contains('will-reveal') || el.classList.contains('is-revealed')) return;
        el.style.setProperty('--reveal-i', order);
        el.classList.add('is-revealed');
        el.addEventListener('animationend', function done(e) {
            if (e.target !== el) return;
            el.removeEventListener('animationend', done);
            el.classList.remove('will-reveal', 'is-revealed');
        });
        observer.unobserve(el);
        onReveal?.(el);
    };

    const observer = new IntersectionObserver(entries => {
        entries.filter(e => e.isIntersecting).forEach((e, i) => show(e.target, Math.min(i, 8)));
    }, { threshold: 0.05 });

    list.forEach(el => {
        if (skipVisible && el.getBoundingClientRect().top < innerHeight) return;
        el.classList.add('will-reveal');
        el.addEventListener('focusin', () => show(el, 0), { once: true });
        observer.observe(el);
    });

    return () => observer.disconnect();
}
