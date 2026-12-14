// Entrée dans un univers (clic sur une tuile ou un choix d'univers) : un calque décoratif
// joué par-dessus la page, qui ne bloque aucun clic et se retire tout seul.
import { isMotionFull } from '../services/prefs.js';
import { boltPath } from './storm.js';

const DURATION = { marvel: 900, dc: 1200 };
const LAYERS = {
    marvel: '<span></span>'.repeat(6), // cases qui claquent
    dc: '<i></i><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline/></svg><b></b><img src="/logos/dc.svg" alt="">' // ville, foudre, flash, logo
};

export function playUniverseIntro(key, event) {
    if (!Object.hasOwn(LAYERS, key) || !isMotionFull()) return;
    // Ouverture dans un autre onglet : rien à jouer ici
    if (event && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0)) return;

    document.querySelector('.universe-intro')?.remove();
    const layer = document.createElement('div');
    layer.className = `universe-intro theme-${key}`;
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = LAYERS[key];
    // Un tracé différent à chaque fois
    layer.querySelector('polyline')?.setAttribute('points',
        boltPath([62, -2], [46, 72]).map(p => p.map(n => n.toFixed(2)).join(',')).join(' '));
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), DURATION[key]);
}
