import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import CONFIG from '../../config.js';
import imageLoader from '../../services/ImageLoader.js';
import Router from '../../router.js';
import { renderFavoriteButton, heroImageSrc } from '../../components/heroCard.js';
import { renderRadar } from '../../components/radar.js';
import { STAT_KEYS, STAT_LABELS, totalPower, threatLevel } from '../../services/heroStats.js';
import { statRank, averageStats } from '../../services/statRank.js';
import { parseAppearance, TIMELINE_DECADES } from '../../services/appearance.js';
import { mountRadarInteractions } from '../../components/radarInteractive.js';
import { onceInView } from '../../services/motion.js';
import { extractAccent } from '../../services/accentColor.js';
import { recordVisit } from '../../services/history.js';
import { linkifyHeroes, relatedHeroes, teamSize } from '../../services/linker.js';
import { mountHeroScene, unmountScene, renderDebugPicker, sceneFor, SCENE_LABELS } from '../../scenes/index.js';
import { renderStars } from '../../components/stars.js';
import { toast, announce } from '../../components/toast.js';
import { countUp } from '../../components/effects.js';
import { isMotionFull } from '../../services/prefs.js';
import { renderCompareButton, renderShareButton } from '../../components/compare.js';
import { renderTeamButton } from '../../components/teamButton.js';
import { renderShareImageButton } from '../../components/shareImage.js';
import {
    translateAlignment, translateGender, translateRace, translateColor,
    formatHeight, formatWeight, imperialTitle, alignmentKey, UNKNOWN
} from '../../services/i18n.js';
import { themeClass, themeKey } from '../../data/publishers.mjs';
import { mountStorm } from '../../components/storm.js';
import { revealOnScroll } from '../../components/reveal.js';

const esc = Utils.escapeHtml;

// Valeur absente de la base : la ligne n'est pas affichée du tout
function hasValue(value) {
    if (value === null || value === undefined) return false;
    const text = String(value).trim();
    return text !== '' && text !== '-' && text !== UNKNOWN && !/^(unknown|none|null|n\/a)$/i.test(text);
}

// « A, B (frère); C » → ['A', 'B (frère)', 'C'] : virgules entre parenthèses ignorées
function splitList(text, separator = /[;,](?![^()]*\))/) {
    if (!hasValue(text)) return [];
    return String(text)
        .split(separator)
        .map(part => part.trim())
        .filter((part, i, all) => hasValue(part) && all.indexOf(part) === i);
}

const ALIGN_COLORS = { good: '#7ccc5a', bad: '#ff5c5c', neutral: '#e6b43c' };

export const matricule = (id) => `#${String(id).padStart(4, '0')}`;

class HeroDetail {
    // Fourni par le module de scènes (phase 5) pour rapprocher les héros d'un même univers
    static sceneOf = sceneFor;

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
        this.universe = themeKey(hero.publisher);
        const align = alignmentKey(hero.biography?.alignment);
        const threat = threatLevel(hero);
        const id = matricule(hero.id);

        // Marvel et DC : couleurs d'éditeur fixes (CSS) ; sinon couleur d'alignement puis du portrait
        const theme = themeClass(hero.publisher);
        const accent = theme ? '' : ` style="--hero-accent:${ALIGN_COLORS[align]}"`;

        return `
            <section class="hero-detail dossier align-${align} ${theme}"${accent} data-hero-id="${hero.id}">
                <div class="scene-host" aria-hidden="true"></div>
                <div class="storm-host" aria-hidden="true"></div>
                <div class="dossier-inner">
                    <div class="dossier-topbar">
                        <a href="${esc(Router.lastListHash())}" class="back-link" data-back-to-list>← Retour aux super-héros</a>
                        <span class="dossier-id">${id} <span class="dossier-sector">· ${esc(SCENE_LABELS[sceneFor(hero)])}</span></span>
                    </div>

                    <div class="dossier-vista" aria-hidden="true"></div>

                    <div class="dossier-sheet">

                        <div class="hero-detail-container">
                            <aside class="dossier-photo">
                                <figure class="photo-frame"${isMotionFull() ? ' style="view-transition-name:hero-photo"' : ''}>
                                    <img src="${esc(heroImageSrc(hero))}"
                                         alt="Portrait de ${esc(hero.name)}"
                                         class="hero-main-image lazy-load"
                                         data-src="${esc(heroImageSrc(hero))}"
                                         width="400" height="533"
                                         decoding="async">
                                    <span class="decrypt-overlay" aria-hidden="true"></span>
                                </figure>
                                <div class="dossier-bar">
                                    ${renderFavoriteButton(hero, { large: true })}
                                    <div class="dossier-actions" data-slot="actions">${renderCompareButton(hero)}${renderTeamButton(hero)}${renderShareButton(hero)}${renderShareImageButton(hero)}</div>
                                </div>
                            </aside>

                            <div class="hero-detail-content">
                                <header class="dossier-identity">
                                    <h1 data-view-title>${esc(hero.name)}</h1>
                                    ${hero.biography?.fullName && hero.biography.fullName !== '-' && hero.biography.fullName !== hero.name
                                        ? `<p class="hero-alias">${esc(hero.biography.fullName)}</p>` : ''}
                                    <ul class="dossier-badges">
                                        <li class="badge badge-publisher">${esc(hero.publisher)}</li>
                                        <li class="badge badge-align">${esc(translateAlignment(hero.biography?.alignment))}</li>
                                        <li class="badge badge-threat threat-${threat.key}">Menace ${threat.label}</li>
                                    </ul>
                                    <p class="dossier-total"><span class="dossier-total-value" data-count="${totalPower(hero)}">${totalPower(hero)}</span><span class="dossier-total-max">/600</span> <span class="dossier-total-label">puissance totale</span></p>
                                    ${this.renderKeyFacts(hero)}
                                </header>

                                ${this.renderStatsSection(hero, threat)}

                                ${this.renderInfoTabs(hero)}
                            </div>
                        </div>

                        ${this.renderRelated(hero)}
                        ${this.renderRatingSection()}
                    </div>
                </div>
            </section>`;
    }

    // Identité / Activité / Entourage : un onglet par section non vide
    renderInfoTabs(hero) {
        const panels = [
            ['biography', 'Identité', this.renderBiographySection(hero)],
            ['work', 'Activité', this.renderWorkSection(hero.work || {})],
            ['connections', 'Entourage', this.renderConnectionsSection(hero.connections || {})]
        ].filter(([, , html]) => html);
        if (!panels.length) return '';
        const tabs = panels.length > 1 ? `
            <div class="info-tabs" role="tablist" aria-label="Sections du dossier">
                ${panels.map(([key, label], i) => `
                    <button type="button" role="tab" class="info-tab" id="tab-${key}" aria-controls="panel-${key}"
                            aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${label}</button>`).join('')}
            </div>` : '';
        return `<div class="hero-info-sections">${tabs}${panels.map(([, , html]) => html).join('')}</div>`;
    }

    bindInfoTabs(root) {
        const tabs = [...root.querySelectorAll('.info-tab')];
        if (!tabs.length) {
            // Une seule section : plus d'onglet, donc plus de rôle de panneau
            root.querySelectorAll('.info-section[role="tabpanel"]').forEach(p => {
                p.removeAttribute('role');
                p.removeAttribute('aria-labelledby');
            });
            return;
        }
        const panelOf = (tab) => root.querySelector(`#${tab.getAttribute('aria-controls')}`);
        const select = (tab, { focus = false } = {}) => {
            tabs.forEach(t => {
                const on = t === tab;
                t.setAttribute('aria-selected', String(on));
                t.tabIndex = on ? 0 : -1;
                const panel = panelOf(t);
                if (!panel) return;
                panel.hidden = !on;
                if (on) {
                    panel.classList.remove('tab-in');
                    void panel.offsetWidth;
                    panel.classList.add('tab-in');
                }
            });
            if (focus) tab.focus();
        };
        tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => select(tab));
            tab.addEventListener('keydown', (e) => {
                const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
                if (move) {
                    e.preventDefault();
                    select(tabs[(i + move + tabs.length) % tabs.length], { focus: true });
                } else if (e.key === 'Home' || e.key === 'End') {
                    e.preventDefault();
                    select(tabs[e.key === 'Home' ? 0 : tabs.length - 1], { focus: true });
                }
            });
        });
        // Sans JavaScript tout reste visible ; avec, seul le premier onglet l'est
        select(tabs[0]);
    }

    renderStatsSection(hero, threat) {
        const stats = hero.stats || {};
        const total = totalPower(hero);
        const threatText = threat.key === 'unknown'
            ? 'Niveau de menace : données insuffisantes pour l\'évaluer.'
            : `Niveau de menace : <strong>${threat.label}</strong> · ${threat.description} (indice ${Math.round(threat.score * 100)}/100)`;

        const all = HeroProvider.getAllHeroes();
        const ranks = Object.fromEntries(STAT_KEYS.map(key => [key, { value: Number(stats[key]) || 0, ...statRank(all, hero, key) }]));
        const group = themeKey(hero.publisher) ? all.filter(h => h.publisher === hero.publisher) : all;
        const groupLabel = themeKey(hero.publisher) ? hero.publisher : 'toute la base';
        const average = averageStats(group);
        return `
            <section class="hero-stats" aria-labelledby="stats-title">
                <h2 id="stats-title">Profil de puissance</h2>
                <div class="stats-layout">
                    <div class="radar-wrap">
                        ${renderRadar([{ stats, color: 'var(--hero-accent)', label: hero.name }], { interactive: true, ranks, average })}
                        <div id="radar-tip" class="radar-tip" role="tooltip" hidden></div>
                        <button type="button" class="btn btn-small radar-average-toggle" data-radar-average aria-pressed="false">Moyenne : ${esc(groupLabel)}</button>
                    </div>
                    <div>
                        <ul class="stat-list">${STAT_KEYS.map((key, i) => {
                            const value = Math.max(0, Math.min(100, stats[key] || 0));
                            return `
                                <li class="stat${value === 100 ? ' is-max' : ''}" style="--i:${i}">
                                    <div class="stat-head">
                                        <span class="stat-label">${STAT_LABELS[key]}${value === 100 ? '<span class="max-star" aria-hidden="true"> ★</span><span class="visually-hidden"> (maximum)</span>' : ''}</span>
                                        <span class="stat-value" data-count="${value}">${value}<span class="stat-max">/100</span></span>
                                    </div>
                                    <div class="stat-bar" aria-hidden="true"><div class="stat-fill" style="--v:${value}%"></div></div>
                                </li>`;
                        }).join('')}</ul>
                        <p class="stat-total">Puissance totale <strong data-count="${total}">${total}</strong><span class="stat-max">/600</span></p>
                    </div>
                </div>
                <p class="threat-line threat-${threat.key}">${threatText}</p>
                <details class="stats-table">
                    <summary>Tableau des valeurs exactes</summary>
                    <table>
                        <caption class="visually-hidden">Statistiques de ${esc(hero.name)}, rang parmi ${all.length} dossiers et moyenne de ${esc(groupLabel)}</caption>
                        <thead><tr><th scope="col">Statistique</th><th scope="col">Valeur</th><th scope="col">Rang</th><th scope="col">Moyenne</th></tr></thead>
                        <tbody>${STAT_KEYS.map(key => `<tr><th scope="row">${STAT_LABELS[key]}</th><td>${ranks[key].value}</td><td>${ranks[key].rank} sur ${ranks[key].total}</td><td>${average[key]}</td></tr>`).join('')}</tbody>
                    </table>
                </details>
            </section>`;
    }

    renderRelated(hero) {
        const related = relatedHeroes(hero, { sceneOf: HeroDetail.sceneOf });
        if (related.length === 0) return '';
        return `
            <section class="related" aria-labelledby="related-title">
                <h2 id="related-title">Dossiers liés</h2>
                <ul class="related-list">
                    ${related.map(other => `
                        <li>
                            <a class="related-card align-${alignmentKey(other.biography?.alignment)}" href="#/hero/${other.id}">
                                <img src="${esc(heroImageSrc(other))}" alt="" width="120" height="160" loading="lazy" decoding="async">
                                <span class="related-id">${matricule(other.id)}</span>
                                <span class="related-name">${esc(other.name)}</span>
                                <span class="related-meta">${esc(other.publisher)}</span>
                            </a>
                        </li>`).join('')}
                </ul>
            </section>`;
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
        return `<section class="rating-section" aria-labelledby="rating-title">${this.renderRatingInner()}</section>`;
    }

    renderRatingInner() {
        const ratings = HeroProvider.getRatings(this.hero.id);
        // Plus récents en premier
        const ordered = [...ratings].reverse();

        return `
                <h2 id="rating-title">Notation</h2>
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
                </div>`;
    }

    afterRender() {
        const appElement = document.getElementById('app');
        if (!appElement || !this.hero) return;

        imageLoader.observeAll(appElement);
        this.attachRatingForm(appElement);
        recordVisit(this.hero.id);
        if (!themeKey(this.hero.publisher)) this.applyAccent(appElement);

        this.bindInfoTabs(appElement);
        this.playIntro(appElement);
        mountRadarInteractions(appElement.querySelector('.radar-wrap'));
        // Radar et barres s'animent une fois, à l'entrée dans le viewport (état final direct hors mode complet)
        const stats = appElement.querySelector('.hero-stats');
        if (stats && isMotionFull()) {
            stats.classList.add('anim-wait');
            this.stopView = onceInView(stats, () => stats.classList.remove('anim-wait'), { threshold: 0.15 });
        }

        const host = appElement.querySelector('.scene-host');
        mountHeroScene(this.hero, host);
        this.removeDebug = renderDebugPicker(this.hero, host);
        if (themeKey(this.hero.publisher) === 'dc') {
            this.stopStorm = mountStorm(appElement.querySelector('.storm-host'));
        }
    }

    destroy() {
        this.stopView?.();
        unmountScene();
        this.stopStorm?.();
        this.stopReveal?.();
        if (this.removeDebug) this.removeDebug();
    }

    // Ouverture du dossier : portrait déchiffré, nom frappé, sections dévoilées au défilement
    playIntro(root) {
        const sections = root.querySelectorAll('.hero-stats, .related, .rating-section');
        this.stopReveal = revealOnScroll(sections, {
            onReveal: section => {
                if (!section.classList.contains('hero-stats')) return;
                section.querySelectorAll('.stat-list [data-count]').forEach((el, i) => countUp(el, { delay: i * 80 }));
                const total = section.querySelector('.stat-total [data-count]');
                if (total) countUp(total, { delay: 480, duration: 700 });
            }
        });
        if (!isMotionFull()) return;
        // Marvel : nom posé en tampon ; DC : nom frappé par la foudre, portrait sorti de l'ombre
        const theme = themeKey(this.hero.publisher);
        const name = root.querySelector('.dossier-identity h1');
        if (theme === 'marvel') name?.classList.add('is-stamped');
        if (theme === 'dc') name?.classList.add('is-struck');
        const reveal = theme === 'dc' ? 'is-emerging' : 'is-decrypting';
        const frame = root.querySelector('.photo-frame');
        const img = frame?.querySelector('img');
        if (!img) return;
        const decrypt = () => frame.classList.add(reveal);
        if (img.complete && img.naturalWidth) {
            decrypt();
        } else {
            frame.classList.add('is-encrypted');
            img.addEventListener('load', decrypt, { once: true });
            img.addEventListener('error', decrypt, { once: true });
        }
    }

    // Couleur d'accent tirée du portrait, appliquée une fois l'image chargée
    async applyAccent(root) {
        const section = root.querySelector('.dossier');
        const img = root.querySelector('.hero-main-image');
        if (!section || !img) return;
        const color = await extractAccent(img, this.hero.id);
        if (color && section.isConnected) {
            section.style.setProperty('--hero-accent', color);
            section.classList.add('has-accent');
        }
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

    // Fiche express sous le nom : espèce, taille, poids, genre, yeux, cheveux
    renderKeyFacts(hero) {
        const a = hero.appearance || {};
        const facts = [
            ['Espèce', translateRace(a.race)],
            ['Taille', formatHeight(a.heightMetric), imperialTitle(a.height)],
            ['Poids', formatWeight(a.weightMetric), imperialTitle(a.weight)],
            ['Genre', translateGender(a.gender)],
            ['Yeux', translateColor(a.eyeColor)],
            ['Cheveux', translateColor(a.hairColor)]
        ].filter(([, value]) => hasValue(value));
        if (!facts.length) return '';
        return `
            <dl class="key-facts">
                ${facts.map(([label, value, title]) => `
                    <div class="key-fact">
                        <dt>${esc(label)}</dt>
                        <dd${title ? ` title="${esc(title)}"` : ''}>${esc(value)}</dd>
                    </div>`).join('')}
            </dl>`;
    }

    infoRows(rows) {
        return rows
            .filter(([, value]) => hasValue(value))
            .map(([label, value, { linked = false } = {}]) => `
                <div class="info-row">
                    <dt>${esc(label)}</dt>
                    <dd>${linked ? linkifyHeroes(String(value), { excludeId: this.hero.id }) : esc(value)}</dd>
                </div>`)
            .join('');
    }

    infoSection(className, title, body) {
        if (!body.trim()) return '';
        return `
            <section class="info-section ${className}" id="panel-${className.replace('-section', '')}" role="tabpanel" aria-labelledby="tab-${className.replace('-section', '')}">
                <h2>${esc(title)}</h2>
                ${body}
            </section>`;
    }

    // Liste en étiquettes ; les noms connus de la base deviennent des liens
    // Équipe partagée par au moins deux dossiers : le chip mène à la liste de ses membres
    teamBlock(items) {
        if (!items.length) return '';
        return `
            <h3 class="info-subtitle">Équipes et groupes</h3>
            <ul class="chip-list">${items.map(item => {
                const size = teamSize(item);
                return size >= 2
                    ? `<li class="chip"><a class="dossier-link" href="#/heroes?universe=all&team=${encodeURIComponent(item)}" title="${size} dossiers">${esc(item)}</a></li>`
                    : `<li class="chip">${linkifyHeroes(item, { excludeId: this.hero.id })}</li>`;
            }).join('')}</ul>`;
    }

    chipBlock(title, items) {
        if (!items.length) return '';
        return `
            <h3 class="info-subtitle">${esc(title)}</h3>
            <ul class="chip-list">${items.map(item =>
                `<li class="chip">${linkifyHeroes(item, { excludeId: this.hero.id })}</li>`).join('')}</ul>`;
    }

    renderBiographySection(hero) {
        const b = hero.biography || {};
        const alterEgos = /^no alter egos/i.test(b.alterEgos || '') ? '' : b.alterEgos;
        const rows = this.infoRows([
            ['Nom civil', b.fullName],
            ['Lieu de naissance', b.placeOfBirth],
            ['Première apparition', b.firstAppearance],
            ['Autre identité', alterEgos, { linked: true }]
        ]);
        return this.infoSection('biography-section', 'Identité', `
            ${rows ? `<dl class="info-rows">${rows}</dl>` : ''}
            ${this.renderAppearanceTrace(b.firstAppearance)}
            ${this.chipBlock('Surnoms', (hero.aliases || []).filter(hasValue))}`);
    }

    // Ligne de temps réduite : seule la décennie de la première apparition, quand le champ donne une année
    renderAppearanceTrace(text) {
        const a = parseAppearance(text);
        if (!a.raw) return '';
        const summary = a.year
            ? `Première apparition en ${a.year}${a.issue ? `, parution n° ${a.issue}` : ''}.`
            : 'Date inconnue : le champ ne mentionne pas d\'année.';
        return `
            <div class="appearance-trace">
                <h3 class="info-subtitle">Trace d'apparition</h3>
                <p class="trace-summary">${esc(summary)}</p>
                <ol class="trace-timeline" aria-hidden="true">
                    ${TIMELINE_DECADES.map(d => `<li${a.decade === d ? ' class="is-here"' : ''}><span>${d}</span></li>`).join('')}
                </ol>
            </div>`;
    }

    renderWorkSection(w) {
        return this.infoSection('work-section', 'Activité', `
            ${this.chipBlock('Occupation', splitList(w.occupation))}
            ${this.chipBlock("Base d'opérations", splitList(w.base, /;/))}`);
    }

    renderConnectionsSection(c) {
        return this.infoSection('connections-section', 'Entourage', `
            ${this.teamBlock(splitList(c.groupAffiliation))}
            ${this.chipBlock('Famille et proches', splitList(c.relatives))}`);
    }
}

export default HeroDetail;
