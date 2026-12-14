// Entrée dans un univers (clic sur une tuile ou un choix d'univers) : un calque décoratif
// joué par-dessus la page, qui ne bloque aucun clic et se retire tout seul.
import { isMotionFull } from '../services/prefs.js';

const DURATION = 900;
const LAYERS = {
    marvel: '<span></span>'.repeat(6), // cases qui claquent
    dc: '<i></i><b></b>'               // iris et projecteur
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
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), DURATION);
}
