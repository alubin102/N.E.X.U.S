import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import imageLoader from '../../services/ImageLoader.js';
import { renderHeroCard } from '../../components/heroCard.js';
import { announce } from '../../components/toast.js';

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
            <div class="message info empty-state">
                <p class="empty-title">AUCUN DOSSIER SOUS SURVEILLANCE.</p>
                <p>Lancez une recherche et marquez des agents avec ♥ pour les suivre ici.</p>
                <p><a href="#/heroes" class="link">Parcourir les super-héros</a></p>
            </div>`;
    }

    async render() {
        const favorites = HeroProvider.getFavoriteHeroes();

        return `
            <section class="favorites-section">
                <h1 data-view-title>Favoris</h1>
                ${favorites.length === 0 ? Favorites.emptyState() : `
                    <p class="favorites-count">${Favorites.countText(favorites.length)}</p>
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
                counter?.remove();
                section.querySelector('.heroes-grid')?.remove();
                section.insertAdjacentHTML('beforeend', Favorites.emptyState());
                if (hadFocus) section.querySelector('.empty-state a')?.focus();
            } else {
                if (counter) counter.textContent = Favorites.countText(count);
                if (hadFocus) neighbour?.querySelector('.favorite-btn')?.focus();
            }
            announce(count === 0 ? 'Plus aucun favori.' : Favorites.countText(count));
        };

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
