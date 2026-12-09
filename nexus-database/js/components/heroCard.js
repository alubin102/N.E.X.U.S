import HeroProvider from '../services/HeroProvider.js';
import Utils from '../services/Utils.js';
import { getImageUrl } from '../services/ImageLoader.js';
import { renderStars } from './stars.js';
import { NO_PHOTO } from './noPhoto.js';

const esc = Utils.escapeHtml;

// Libellés du bouton ♥ : toujours régénérés ensemble pour rester cohérents
export function favoriteLabels(hero, isFavorite) {
    const name = hero?.name || 'ce héros';
    return {
        label: isFavorite ? `Retirer ${name} des favoris` : `Ajouter ${name} aux favoris`,
        short: isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'
    };
}

export function renderFavoriteButton(hero, { large = false } = {}) {
    const isFav = HeroProvider.isFavorite(hero.id);
    const { label, short } = favoriteLabels(hero, isFav);
    return `
        <button type="button"
                class="favorite-btn ${large ? 'large' : ''} ${isFav ? 'active' : ''}"
                data-hero-id="${hero.id}"
                aria-pressed="${isFav}"
                aria-label="${esc(label)}"
                title="${esc(short)}">
            <span class="fav-icon" aria-hidden="true">♥</span>${large ? `<span class="fav-text">${esc(short)}</span>` : ''}
        </button>`;
}

// Met à jour tous les boutons ♥ d'un héros présents dans la page
export function syncFavoriteButtons(heroId, isFavorite) {
    const hero = HeroProvider.getHeroById(heroId) || { name: '' };
    const { label, short } = favoriteLabels(hero, isFavorite);
    document.querySelectorAll(`.favorite-btn[data-hero-id="${heroId}"]`).forEach(btn => {
        btn.classList.toggle('active', isFavorite);
        btn.setAttribute('aria-pressed', String(isFavorite));
        btn.setAttribute('aria-label', label);
        btn.title = short;
        const text = btn.querySelector('.fav-text');
        if (text) text.textContent = short;
    });
}

export function heroImageSrc(hero) {
    return getImageUrl(hero?.image) || NO_PHOTO;
}

export function renderHeroCard(hero, { showAlias = false } = {}) {
    const avgRating = hero.averageRating || 0;
    const src = heroImageSrc(hero);

    return `
        <article class="hero-card" data-hero-id="${hero.id}">
            <div class="hero-card-image">
                <img src="${esc(src)}"
                     alt="${esc(hero.name)}"
                     class="lazy-load"
                     data-src="${esc(src)}"
                     width="300" height="400"
                     loading="lazy"
                     decoding="async">
                ${renderFavoriteButton(hero)}
            </div>
            <div class="hero-card-body">
                <h3>${esc(hero.name)}</h3>
                ${showAlias ? `<p class="hero-alias">${esc(hero.alias)}</p>` : ''}
                <p class="hero-publisher">${esc(hero.publisher)}</p>
                ${avgRating > 0 ? `<div class="hero-rating">${renderStars(avgRating, { withValue: true })}</div>` : ''}
                <a href="#/hero/${hero.id}" class="btn btn-small card-link">
                    Détails<span class="visually-hidden"> : ${esc(hero.name)}</span>
                </a>
            </div>
        </article>`;
}
