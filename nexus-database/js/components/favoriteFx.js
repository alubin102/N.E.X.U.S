// Ajout aux favoris : le cœur éclate en étincelles et le portrait file vers
// l'entrée « Favoris » du menu, qui réagit à l'arrivée. Rien hors animation complète.
import { isMotionFull } from '../services/prefs.js';

const SPARKS = 8;

function makeFloating(className, rect) {
    const el = document.createElement('span');
    el.className = className;
    el.setAttribute('aria-hidden', 'true');
    Object.assign(el.style, {
        position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`,
        width: `${rect.width}px`, height: `${rect.height}px`, pointerEvents: 'none', zIndex: 200
    });
    document.body.appendChild(el);
    return el;
}

export function playFavoriteAdded(button) {
    if (!isMotionFull() || !button?.isConnected || !button.animate) return;
    const origin = button.getBoundingClientRect();
    if (!origin.width) return;
    const cx = origin.left + origin.width / 2;
    const cy = origin.top + origin.height / 2;

    // Étincelles autour du cœur
    for (let i = 0; i < SPARKS; i++) {
        const angle = (i / SPARKS) * Math.PI * 2;
        const spark = makeFloating('fav-spark', { left: cx - 3, top: cy - 3, width: 6, height: 6 });
        const dist = 26 + (i % 2) * 12;
        spark.animate([
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0)`, opacity: 0 }
        ], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => spark.remove();
    }

    // Vol du portrait vers le menu
    const nav = document.querySelector('a[data-section="favorites"]');
    const dest = nav?.getBoundingClientRect();
    if (!dest || !dest.width) return;
    const card = button.closest('.hero-card, .dossier-photo');
    const img = card?.querySelector('img');
    const flyer = makeFloating('fav-flyer', { left: cx - 18, top: cy - 24, width: 36, height: 48 });
    if (img?.currentSrc) flyer.style.backgroundImage = `url("${img.currentSrc.replace(/"/g, '%22')}")`;
    else flyer.textContent = '♥';
    const dx = dest.left + dest.width / 2 - cx;
    const dy = dest.top + dest.height / 2 - cy;
    const flight = flyer.animate([
        { transform: 'translate(0,0) scale(1.6) rotate(-6deg)', opacity: 0 },
        { transform: 'translate(0,-18px) scale(1.8) rotate(-6deg)', opacity: 1, offset: 0.2 },
        { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 30}px) scale(1) rotate(8deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(0deg)`, opacity: 0.6 }
    ], { duration: 780, easing: 'cubic-bezier(.5,0,.3,1)', delay: 120, fill: 'backwards' });
    flight.onfinish = () => {
        flyer.remove();
        nav.classList.remove('fav-bump');
        void nav.offsetWidth;
        nav.classList.add('fav-bump');
        nav.addEventListener('animationend', () => nav.classList.remove('fav-bump'), { once: true });
    };
}
