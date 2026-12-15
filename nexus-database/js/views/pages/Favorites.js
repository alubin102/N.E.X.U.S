import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import imageLoader from '../../services/ImageLoader.js';
import { renderHeroCard } from '../../components/heroCard.js';
import { announce } from '../../components/toast.js';
import { totalPower } from '../../services/heroStats.js';

const SORTS = {
    added: { label: 'Ordre d\'ajout', compare: null },
    name: { label: 'Nom', compare: (a, b) => a.name.localeCompare(b.name, 'fr') },
    power: { label: 'Puissance', compare: (a, b) => totalPower(b) - totalPower(a) }
};
let currentSort = 'added';

class Favorites {
    constructor() {
        this.title = 'Favoris';
        this.onFavoritesChange = this.onFavoritesChange.bind(this);
    }

    static countText(count) {
        return `${Utils.plural(count, 'dossier sous surveillance', 'dossiers sous surveillance')}`;
    }

    static emptyState() {
        return `
            <div class="message info empty-state favorites-empty">
                <svg class="empty-art" viewBox="0 0 120 96" width="120" height="96" aria-hidden="true" focusable="false">
                    <path class="art-folder" d="M10 24h34l8 10h58v52H10z"/>
                    <path class="art-folder-back" d="M10 34h100v52H10z"/>
                    <path class="art-heart" d="M60 74C44 62 38 54 38 47a10 10 0 0 1 22-3 10 10 0 0 1 22 3c0 7-6 15-22 27z"/>
                    <circle class="art-ping" cx="60" cy="56" r="26"/>
                </svg>
                <p class="empty-title">AUCUN DOSSIER SOUS SURVEILLANCE.</p>
                <p>Lancez une recherche et marquez des agents avec ♥ pour les suivre ici.</p>
                <p><a href="#/heroes" class="link">Parcourir les super-héros</a></p>
            </div>`;
    }

    static sorted(favorites) {
        const { compare } = SORTS[currentSort];
        return compare ? [...favorites].sort(compare) : favorites;
    }

    static renderSortControl() {
        return `
            <div class="filter-field favorites-sort">
                <label for="favorites-sort">Trier par</label>
                <select id="favorites-sort" class="filter-select">
                    ${Object.entries(SORTS).map(([key, def]) =>
                        `<option value="${key}" ${key === currentSort ? 'selected' : ''}>${def.label}</option>`).join('')}
                </select>
            </div>`;
    }

    async render() {
        const favorites = Favorites.sorted(HeroProvider.getFavoriteHeroes());

        return `
            <section class="favorites-section">
                <h1 data-view-title>Favoris</h1>
                ${favorites.length === 0 ? Favorites.emptyState() : `
                    <div class="favorites-bar">
                        <p class="favorites-count">${Favorites.countText(favorites.length)}</p>
                        ${Favorites.renderSortControl()}
                    </div>
                    <div class="heroes-grid">
                        ${favorites.map(hero => renderHeroCard(hero, { showAlias: true })).join('')}
                    </div>`}
            </section>`;
    }

    afterRender() {
        const appElement = document.getElementById('app');
        if (!appElement) return;
        imageLoader.observeAll(appElement);
        window.addEventListener('nexus:favorites', this.onFavoritesChange);
        appElement.querySelector('#favorites-sort')?.addEventListener('change', (e) => {
            currentSort = SORTS[e.target.value] ? e.target.value : 'added';
            const grid = appElement.querySelector('.heroes-grid');
            grid.innerHTML = Favorites.sorted(HeroProvider.getFavoriteHeroes())
                .map(hero => renderHeroCard(hero, { showAlias: true })).join('');
            imageLoader.observeAll(grid);
            announce(`Tri par ${SORTS[currentSort].label.toLowerCase()}.`);
        });
    }

    destroy() {
        window.removeEventListener('nexus:favorites', this.onFavoritesChange);
    }

    // Retrait d'un favori depuis cette page : la carte sort, le compteur suit
    onFavoritesChange(e) {
        if (e.detail.isFavorite) return;
        const section = document.querySelector('.favorites-section');
        const card = section?.querySelector(`.hero-card[data-hero-id="${e.detail.id}"]`);
        if (!card) return;

        // Garder le focus clavier dans la grille : il passe à la carte voisine
        const neighbour = card.nextElementSibling || card.previousElementSibling;
        const hadFocus = card.contains(document.activeElement);

        const finish = () => {
            card.remove();
            const count = HeroProvider.getFavoriteCount();
            const counter = section.querySelector('.favorites-count');
            if (count === 0) {
                section.querySelector('.favorites-bar')?.remove();
                section.querySelector('.heroes-grid')?.remove();
                section.insertAdjacentHTML('beforeend', Favorites.emptyState());
                if (hadFocus) section.querySelector('.empty-state a')?.focus();
            } else {
                if (counter) counter.textContent = Favorites.countText(count);
                if (hadFocus) neighbour?.querySelector('.favorite-btn')?.focus();
            }
            announce(count === 0 ? 'Plus aucun favori.' : Favorites.countText(count));
        };

        const reduced = document.documentElement.dataset.motion === 'none';
        if (reduced) {
            finish();
            return;
        }
        card.classList.add('card-exit');
        let done = false;
        const once = () => {
            if (done) return;
            done = true;
            finish();
        };
        card.addEventListener('animationend', once, { once: true });
        setTimeout(once, 500);
    }
}

export default Favorites;
