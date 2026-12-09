import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import CONFIG from '../../config.js';
import imageLoader from '../../services/ImageLoader.js';
import Router from '../../router.js';
import { renderFavoriteButton, heroImageSrc } from '../../components/heroCard.js';
import { renderStars } from '../../components/stars.js';
import { toast, announce } from '../../components/toast.js';
import {
    translateAlignment, translateGender, translateRace, translateColor,
    formatHeight, formatWeight, imperialTitle, displayValue
} from '../../services/i18n.js';

const esc = Utils.escapeHtml;

const STAT_LABELS = {
    intelligence: 'Intelligence',
    strength: 'Force',
    speed: 'Vitesse',
    durability: 'Durabilité',
    power: 'Pouvoir',
    combat: 'Combat'
};

class HeroDetail {
    constructor({ id }) {
        this.rawId = id;
        this.heroId = parseInt(id, 10);
        this.hero = null;
        this.title = 'Dossier';
    }

    async loadHeroData() {
        if (!Number.isInteger(this.heroId) || this.heroId < 1) return null;

        this.hero = HeroProvider.getHeroById(this.heroId);
        // L'API n'est interrogée que si la base locale est incomplète
        const baseComplete = HeroProvider.getAllHeroes().length >= CONFIG.api.maxHeroId;
        if (!this.hero && !baseComplete) {
            this.hero = await HeroProvider.fetchHeroById(this.heroId);
            if (this.hero) HeroProvider.heroes.push(this.hero);
        }
        if (this.hero) HeroProvider.updateAverageRating(this.hero.id);
        return this.hero;
    }

    renderNotFound() {
        const label = String(this.rawId || '').replace(/[^\w-]/g, '').slice(0, 12) || '?';
        this.title = `Dossier #${label} introuvable`;
        return `
            <section class="error-404 dossier-missing">
                <div class="error-container">
                    <p class="error-code" aria-hidden="true">#${esc(label)}</p>
                    <h1 data-view-title>DOSSIER #${esc(label)} INEXISTANT OU EFFACÉ</h1>
                    <p>Aucune entrée de la base ne porte ce matricule. Le dossier a pu être détruit, ou n'a jamais existé.</p>
                    <div class="error-actions">
                        <a href="${esc(Router.lastListHash())}" class="btn btn-primary" data-back-to-list>Retour aux super-héros</a>
                        <a href="#/" class="btn btn-secondary">Retour à l'accueil</a>
                    </div>
                </div>
            </section>`;
    }

    async render() {
        await this.loadHeroData();
        if (!this.hero) return this.renderNotFound();

        const hero = this.hero;
        this.title = hero.name;

        return `
            <section class="hero-detail">
                <div class="hero-detail-header">
                    <a href="${esc(Router.lastListHash())}" class="back-link" data-back-to-list>← Retour aux super-héros</a>
                </div>

                <div class="hero-detail-container">
                    <div class="hero-detail-image">
                        <img src="${esc(heroImageSrc(hero))}"
                             alt="Portrait de ${esc(hero.name)}"
                             class="hero-main-image lazy-load"
                             data-src="${esc(heroImageSrc(hero))}"
                             width="400" height="533"
                             decoding="async">
                        ${renderFavoriteButton(hero, { large: true })}
                    </div>

                    <div class="hero-detail-content">
                        <h1 data-view-title>${esc(hero.name)}</h1>
                        <p class="hero-alias">Alias : ${esc(hero.alias)}</p>
                        <p class="hero-publisher">Éditeur : ${esc(hero.publisher)}</p>

                        <div class="hero-stats">
                            <h2>Statistiques de puissance</h2>
                            ${this.renderStats(hero.stats || {})}
                        </div>

                        <div class="hero-info-sections">
                            ${this.renderBiographySection(hero.biography || {})}
                            ${this.renderAppearanceSection(hero.appearance || {})}
                            ${this.renderWorkSection(hero.work || {})}
                            ${this.renderConnectionsSection(hero.connections || {})}
                        </div>

                        ${this.renderRatingSection()}
                    </div>
                </div>
            </section>`;
    }

    renderStats(stats) {
        return `<ul class="stat-list">${Object.entries(STAT_LABELS).map(([key, label]) => {
            const value = Math.max(0, Math.min(100, stats[key] || 0));
            return `
                <li class="stat">
                    <div class="stat-head">
                        <span class="stat-label">${label}</span>
                        <span class="stat-value">${value}<span class="stat-max">/100</span></span>
                    </div>
                    <div class="stat-bar" aria-hidden="true"><div class="stat-fill" style="width:${value}%"></div></div>
                </li>`;
        }).join('')}</ul>`;
    }

    renderRatingSummary() {
        const ratings = HeroProvider.getRatings(this.hero.id);
        const avg = this.hero.averageRating || 0;
        if (ratings.length === 0) {
            return '<p class="rating-empty">Aucun avis pour ce dossier. Soyez le premier à le noter.</p>';
        }
        return `
            <div class="average-rating">
                ${renderStars(avg, { size: 'big' })}
                <span class="rating-number">${avg.toFixed(1)}/5</span>
                <span class="rating-count">${Utils.plural(ratings.length, 'avis', 'avis')}</span>
            </div>`;
    }

    static renderRatingItem(rating) {
        return `
            <li class="rating-item">
                <div class="rating-item-header">
                    ${renderStars(rating.score)}
                    <span class="rating-score">${rating.score}/5</span>
                </div>
                ${rating.comment ? `<p class="rating-comment">${esc(rating.comment)}</p>` : ''}
                <time class="rating-date" datetime="${esc(rating.date)}">${new Date(rating.date).toLocaleDateString('fr-FR')}</time>
            </li>`;
    }

    renderRatingSection() {
        const ratings = HeroProvider.getRatings(this.hero.id);
        // Plus récents en premier
        const ordered = [...ratings].reverse();

        return `
            <div class="rating-section">
                <h2>Notation</h2>
                <div class="rating-summary" id="rating-summary">${this.renderRatingSummary()}</div>

                <form class="rating-form" id="rating-form" novalidate>
                    <fieldset class="star-fieldset">
                        <legend>Votre note</legend>
                        <div class="star-input">
                            ${[1, 2, 3, 4, 5].map(n => `
                                <input type="radio" class="visually-hidden" name="rating-score" id="rating-${n}" value="${n}">
                                <label for="rating-${n}" class="star-label" title="${n} sur 5">
                                    <span aria-hidden="true">★</span><span class="visually-hidden">${n} étoile${n > 1 ? 's' : ''} sur 5</span>
                                </label>`).join('')}
                        </div>
                    </fieldset>
                    <p class="form-error" id="rating-error" role="alert"></p>
                    <div class="form-group">
                        <label for="rating-comment">Commentaire (facultatif)</label>
                        <textarea id="rating-comment"
                                  name="comment"
                                  placeholder="Votre rapport sur cet agent..."
                                  maxlength="${CONFIG.ui.ratingMaxLength}"
                                  rows="3"></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary">Soumettre l'avis</button>
                </form>

                <div class="ratings-list" ${ordered.length ? '' : 'hidden'}>
                    <h3>Avis récents</h3>
                    <ul id="ratings-items">${ordered.map(r => HeroDetail.renderRatingItem(r)).join('')}</ul>
                </div>
            </div>`;
    }

    afterRender() {
        const appElement = document.getElementById('app');
        if (!appElement || !this.hero) return;

        imageLoader.observeAll(appElement);
        this.attachRatingForm(appElement);
    }

    attachRatingForm(root) {
        const form = root.querySelector('#rating-form');
        if (!form) return;
        const error = form.querySelector('#rating-error');

        form.addEventListener('change', (e) => {
            if (e.target.name === 'rating-score') {
                error.textContent = '';
                form.querySelector('.star-input').dataset.value = e.target.value;
            }
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const checked = form.querySelector('input[name="rating-score"]:checked');
            if (!checked) {
                error.textContent = 'Sélectionnez une note de 1 à 5 étoiles.';
                form.querySelector('input[name="rating-score"]').focus();
                return;
            }

            const comment = form.querySelector('#rating-comment').value.trim();
            const rating = HeroProvider.addRating(this.hero.id, parseInt(checked.value, 10), comment);
            if (!rating) return;

            // Mise à jour immédiate : liste, moyenne, formulaire
            const list = root.querySelector('.ratings-list');
            list.hidden = false;
            list.querySelector('#ratings-items').insertAdjacentHTML('afterbegin', HeroDetail.renderRatingItem(rating));
            root.querySelector('#rating-summary').innerHTML = this.renderRatingSummary();

            form.reset();
            delete form.querySelector('.star-input').dataset.value;
            toast('AVIS ENREGISTRÉ. Rapport versé au dossier.');
            announce(`Avis enregistré. Moyenne : ${this.hero.averageRating.toFixed(1)} sur 5.`);
        });
    }

    infoItem(label, value, { full = false, title = '' } = {}) {
        return `
            <div class="info-item ${full ? 'full-width' : ''}">
                <span class="info-label">${esc(label)}</span>
                <span class="info-value" ${title ? `title="${esc(title)}"` : ''}>${esc(displayValue(value))}${title ? '<span class="visually-hidden"> (' + esc(title) + ')</span>' : ''}</span>
            </div>`;
    }

    renderBiographySection(b) {
        return `
            <div class="info-section biography-section">
                <h2>Biographie</h2>
                <div class="info-grid">
                    ${this.infoItem('Nom complet', b.fullName)}
                    ${this.infoItem('Alter ego', /^no alter egos/i.test(b.alterEgos || '') ? 'Aucun' : b.alterEgos)}
                    ${this.infoItem('Première apparition', b.firstAppearance)}
                    ${this.infoItem('Lieu de naissance', b.placeOfBirth)}
                    ${this.infoItem('Éditeur', b.publisher)}
                    ${this.infoItem('Alignement', translateAlignment(b.alignment))}
                </div>
            </div>`;
    }

    renderAppearanceSection(a) {
        return `
            <div class="info-section appearance-section">
                <h2>Apparence</h2>
                <div class="info-grid">
                    ${this.infoItem('Genre', translateGender(a.gender))}
                    ${this.infoItem('Espèce', translateRace(a.race))}
                    ${this.infoItem('Couleur des yeux', translateColor(a.eyeColor))}
                    ${this.infoItem('Couleur des cheveux', translateColor(a.hairColor))}
                    ${this.infoItem('Taille', formatHeight(a.heightMetric), { title: imperialTitle(a.height) })}
                    ${this.infoItem('Poids', formatWeight(a.weightMetric), { title: imperialTitle(a.weight) })}
                </div>
            </div>`;
    }

    renderWorkSection(w) {
        return `
            <div class="info-section work-section">
                <h2>Occupation</h2>
                <div class="info-grid">
                    ${this.infoItem('Occupation', w.occupation, { full: true })}
                    ${this.infoItem('Base', w.base, { full: true })}
                </div>
            </div>`;
    }

    renderConnectionsSection(c) {
        return `
            <div class="info-section connections-section">
                <h2>Connexions</h2>
                <div class="info-grid">
                    ${this.infoItem("Groupe d'affiliation", c.groupAffiliation, { full: true })}
                    ${this.infoItem('Proches', c.relatives, { full: true })}
                </div>
            </div>`;
    }
}

export default HeroDetail;
