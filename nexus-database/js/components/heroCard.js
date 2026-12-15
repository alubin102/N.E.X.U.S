import HeroProvider from '../services/HeroProvider.js';
import Utils from '../services/Utils.js';
import { getImageUrl } from '../services/ImageLoader.js';
import { renderStars } from './stars.js';
import { NO_PHOTO } from './noPhoto.js';
import { alignmentKey, translateAlignment } from '../services/i18n.js';
import { totalPower, hasStats, STAT_KEYS, STAT_SHORT, STAT_LABELS } from '../services/heroStats.js';
import { renderCompareButton } from './compare.js';
import { renderTeamButton } from './teamButton.js';
import { themeClass } from '../data/publishers.mjs';
import { playFavoriteAdded } from './favoriteFx.js';

const esc = Utils.escapeHtml;

// Libellés du bouton ♥ : toujours régénérés ensemble pour rester cohérents
export function favoriteLabels(hero, isFavorite) {
    const name = hero?.name || 'ce héros';
    return {
        // Le nom accessible commence par le texte visible du bouton (WCAG 2.5.3)
        label: `${isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${name}`,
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
        // Battement du cœur à l'ajout (relancé à chaque fois)
        btn.classList.remove('pulse');
        if (isFavorite) {
            void btn.offsetWidth;
            btn.classList.add('pulse');
            playFavoriteAdded(btn);
        }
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

export function renderPowerGauge(hero) {
    const total = totalPower(hero);
    if (!total) {
        return `<div class="power-gauge is-unknown"><span class="power-label">Puissance</span><span class="power-value">N/D</span></div>`;
    }
    const percent = Math.round((total / 600) * 100);
    return `
        <div class="power-gauge">
            <span class="power-label">Puissance</span>
            <span class="power-track" aria-hidden="true"><span class="power-fill" style="width:${percent}%"></span></span>
            <span class="power-value">${total}<span class="visually-hidden"> sur 600</span></span>
        </div>`;
}

// Six mini-barres révélées au survol ou au focus ; les valeurs restent lisibles pour les lecteurs d'écran
function renderCardStats(hero) {
    if (!hasStats(hero)) return '';
    return `
                <ul class="card-stats" aria-label="Statistiques de ${esc(hero.name)}">
                    ${STAT_KEYS.map((key, i) => `<li style="--i:${i}"><span class="stat-tag" aria-hidden="true">${STAT_SHORT[key]}</span><span class="stat-track" aria-hidden="true"><span class="stat-bar" style="--v:${Number(hero.stats[key]) || 0}"></span></span><span class="visually-hidden">${STAT_LABELS[key]} ${Number(hero.stats[key]) || 0}</span></li>`).join('')}
                </ul>`;
}

export function renderHeroCard(hero, { showAlias = false } = {}) {
    const avgRating = hero.averageRating || 0;
    const src = heroImageSrc(hero);
    const align = alignmentKey(hero.biography?.alignment);

    return `
        <article class="hero-card align-${align} ${themeClass(hero.publisher)}" data-hero-id="${hero.id}">
            <div class="hero-card-image">
                <img src="${esc(src)}"
                     alt="${esc(hero.name)}"
                     class="lazy-load"
                     data-src="${esc(src)}"
                     width="300" height="400"
                     loading="lazy"
                     decoding="async">
                <span class="card-foil" aria-hidden="true"></span>
                ${renderCardStats(hero)}
                <span class="card-open" aria-hidden="true"><span>OUVRIR LE DOSSIER</span></span>
                <span class="align-tag" aria-hidden="true">${esc(translateAlignment(hero.biography?.alignment))}</span>
                ${renderFavoriteButton(hero)}
            </div>
            <div class="hero-card-body">
                <h3>${esc(hero.name)}</h3>
                ${showAlias ? `<p class="hero-alias">${esc(hero.alias)}</p>` : ''}
                <p class="hero-publisher">${esc(hero.publisher)}<span class="visually-hidden">, ${esc(translateAlignment(hero.biography?.alignment))}</span></p>
                ${renderPowerGauge(hero)}
                ${avgRating > 0 ? `<div class="hero-rating">${renderStars(avgRating, { withValue: true })}</div>` : ''}
                <div class="card-actions">
                    <a href="#/hero/${hero.id}" class="btn btn-small card-link">
                        Détails<span class="visually-hidden"> : ${esc(hero.name)}</span>
                    </a>
                    ${renderCompareButton(hero, { small: true })}
                    ${renderTeamButton(hero, { small: true })}
                </div>
            </div>
        </article>`;
}

// Carte vide aux dimensions finales, pendant le chargement des données
export function renderSkeletonCard() {
    return `
        <div class="hero-card skeleton-card" aria-hidden="true">
            <div class="hero-card-image skeleton-block"></div>
            <div class="hero-card-body">
                <span class="skeleton-line" style="width:70%"></span>
                <span class="skeleton-line" style="width:45%"></span>
                <span class="skeleton-line" style="width:90%"></span>
                <span class="skeleton-line skeleton-btn"></span>
            </div>
        </div>`;
}
