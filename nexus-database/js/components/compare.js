import SearchBox from './searchBox.js';
import Utils from '../services/Utils.js';

// « Comparer » : le héros courant est le camp A (ou B selon side), l'adversaire
// est choisi dans la barre de recherche passée en mode sélection.
export function startCompare(hero, { side = 'b', returnFocus = document.activeElement } = {}) {
    const box = SearchBox.instance;
    if (!box) return;
    const label = hero ? `Choisissez l'adversaire de ${hero.name}` : 'Choisissez un héros';
    box.pick({
        label,
        excludeId: hero?.id ?? null,
        onPick: (picked) => {
            if (!hero) {
                window.location.hash = `#/versus/${picked.id}`;
            } else if (side === 'a') {
                window.location.hash = `#/versus/${picked.id}/${hero.id}`;
            } else {
                window.location.hash = `#/versus/${hero.id}/${picked.id}`;
            }
        },
        onCancel: () => {
            if (returnFocus && returnFocus.isConnected) returnFocus.focus();
        }
    });
}

export function renderCompareButton(hero, { small = false } = {}) {
    return `<button type="button" class="btn btn-secondary ${small ? 'btn-small compare-btn-card' : ''} compare-btn" data-compare="${hero.id}">
        <span aria-hidden="true">⚔</span> <span class="compare-text">Comparer</span><span class="visually-hidden"> ${Utils.escapeHtml(hero.name)} avec un autre héros</span>
    </button>`;
}

// Lien de partage : /dossier/:id porte l'aperçu (Open Graph) du héros
export function renderShareButton(hero) {
    return `<button type="button" class="btn btn-secondary share-btn" data-share="${hero.id}">
        <span aria-hidden="true">⇪</span> Partager<span class="visually-hidden"> le dossier ${Utils.escapeHtml(hero.name)}</span>
    </button>`;
}
