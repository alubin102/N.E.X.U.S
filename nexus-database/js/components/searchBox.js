import HeroProvider from '../services/HeroProvider.js';
import Utils from '../services/Utils.js';
import CONFIG from '../config.js';
import { heroImageSrc } from './heroCard.js';
import { announce } from './toast.js';

const esc = Utils.escapeHtml;
const MAX_SUGGESTIONS = 8;

// Champ de recherche de l'en-tête, en combobox ARIA (motif « list autocomplete »).
// Les suggestions s'affichent pendant la frappe ; Entrée sur une suggestion ouvre
// le dossier, Entrée sans suggestion active ouvre la page de résultats #/search?q=.
// Un mode « sélection » (versus) remplace la navigation par un rappel.
// Met en évidence la partie saisie (le reste est échappé)
function highlight(text, query) {
    const q = (query || '').trim();
    const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
    if (i < 0) return esc(text);
    return `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
}

export default class SearchBox {
    constructor({ input, ensureData }) {
        this.input = input;
        this.form = input.closest('form');
        this.ensureData = ensureData;
        this.items = [];
        this.activeIndex = -1;
        this.picker = null;

        this.list = document.createElement('ul');
        this.list.id = 'search-suggestions';
        this.list.className = 'search-suggestions';
        this.list.setAttribute('role', 'listbox');
        this.list.setAttribute('aria-label', 'Suggestions');
        this.list.hidden = true;
        this.form.appendChild(this.list);

        this.banner = document.createElement('p');
        this.banner.className = 'search-picker-banner';
        this.banner.hidden = true;
        this.form.prepend(this.banner);

        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-expanded', 'false');
        input.setAttribute('aria-controls', this.list.id);

        input.dataset.placeholder = input.placeholder;
        this.update = Utils.debounce(() => this.refresh(), CONFIG.ui.debounceSearchDelay);
        this.bind();
        SearchBox.instance = this;
    }

    bind() {
        this.input.addEventListener('input', () => {
            if (!this.input.value.trim()) {
                this.update.cancel();
                this.close();
                return;
            }
            this.update();
        });

        this.input.addEventListener('keydown', (e) => this.onKeyDown(e));
        this.input.addEventListener('focus', () => {
            if (this.input.value.trim()) this.refresh();
        });
        this.input.addEventListener('blur', () => {
            // Laisse passer un clic sur une suggestion avant de fermer
            setTimeout(() => {
                if (document.activeElement !== this.input) this.close();
            }, 120);
        });

        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.update.cancel();
            if (this.activeIndex >= 0) {
                this.choose(this.items[this.activeIndex]);
            } else {
                this.submitQuery();
            }
        });

        // mousedown : on garde le focus dans le champ pendant le clic
        this.list.addEventListener('mousedown', (e) => e.preventDefault());
        this.list.addEventListener('click', (e) => {
            const option = e.target.closest('[role="option"]');
            if (!option) return;
            this.choose(this.items[Number(option.dataset.index)]);
        });

        // Raccourcis globaux : « / » ou Ctrl+K ouvrent la recherche
        document.addEventListener('keydown', (e) => {
            const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
            const isSlash = e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
            const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
            if (isSlash || isCtrlK) {
                e.preventDefault();
                this.focus();
            }
        });
    }

    focus() {
        this.input.focus();
        this.input.select();
    }

    async refresh() {
        const query = this.input.value.trim();
        if (!query) {
            this.close();
            return;
        }
        await this.ensureData();
        // La saisie a pu changer pendant le chargement
        if (this.input.value.trim() !== query) return;

        const all = HeroProvider.searchHeroes(query);
        const heroes = all
            .filter(hero => !this.picker || hero.id !== this.picker.excludeId)
            .slice(0, MAX_SUGGESTIONS);

        this.items = heroes.map(hero => ({ type: 'hero', hero }));
        if (!this.picker && all.length > 0) {
            this.items.push({ type: 'all', query, count: all.length });
        }
        this.render(query, all.length);
    }

    render(query, total) {
        this.activeIndex = -1;
        this.input.removeAttribute('aria-activedescendant');

        if (this.items.length === 0) {
            this.list.innerHTML = `<li class="suggestion-empty" role="presentation">AUCUN DOSSIER POUR « ${esc(query)} »</li>`;
        } else {
            this.list.innerHTML = this.items.map((item, index) => {
                if (item.type === 'all') {
                    return `
                        <li role="option" id="sugg-${index}" class="suggestion suggestion-all" data-index="${index}" aria-selected="false">
                            Voir les ${item.count.toLocaleString('fr-FR')} résultats pour « ${esc(item.query)} »
                        </li>`;
                }
                const { hero } = item;
                return `
                    <li role="option" id="sugg-${index}" class="suggestion" data-index="${index}" aria-selected="false">
                        <img src="${esc(heroImageSrc(hero))}" alt="" width="36" height="48" loading="lazy" decoding="async">
                        <span class="suggestion-text">
                            <span class="suggestion-name">${highlight(hero.name, query)}</span>
                            <span class="suggestion-meta">${esc(hero.publisher)}${hero.biography?.fullName && hero.biography.fullName !== '-' ? ` · ${esc(hero.biography.fullName)}` : ''}</span>
                        </span>
                    </li>`;
            }).join('');
        }

        this.open();
        const heroCount = this.items.filter(i => i.type === 'hero').length;
        announce(heroCount === 0
            ? 'Aucune suggestion.'
            : `${heroCount} suggestion${heroCount > 1 ? 's' : ''} sur ${total}. Flèches pour parcourir.`);
    }

    open() {
        this.list.hidden = false;
        this.input.setAttribute('aria-expanded', 'true');
    }

    close() {
        this.list.hidden = true;
        this.input.setAttribute('aria-expanded', 'false');
        this.input.removeAttribute('aria-activedescendant');
        this.activeIndex = -1;
    }

    setActive(index) {
        const options = this.list.querySelectorAll('[role="option"]');
        if (options.length === 0) return;
        this.activeIndex = (index + options.length) % options.length;
        options.forEach((opt, i) => opt.setAttribute('aria-selected', String(i === this.activeIndex)));
        const active = options[this.activeIndex];
        this.input.setAttribute('aria-activedescendant', active.id);
        active.scrollIntoView({ block: 'nearest' });
    }

    onKeyDown(e) {
        const isOpen = !this.list.hidden;
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                if (!isOpen) {
                    this.refresh();
                } else {
                    this.setActive(this.activeIndex + 1);
                }
                break;
            case 'ArrowUp':
                if (isOpen) {
                    e.preventDefault();
                    this.setActive(this.activeIndex - 1);
                }
                break;
            case 'Escape':
                if (isOpen) {
                    e.preventDefault();
                    this.close();
                } else if (this.picker) {
                    this.cancelPick();
                } else if (this.input.value) {
                    e.preventDefault();
                    this.input.value = '';
                }
                break;
            default:
                break;
        }
    }

    submitQuery() {
        const query = this.input.value.trim();
        if (this.picker) {
            this.refresh();
            return;
        }
        this.close();
        const target = query ? `#/search?q=${encodeURIComponent(query)}` : '#/heroes';
        if (window.location.hash !== target) window.location.hash = target;
    }

    choose(item) {
        if (!item) return;
        if (item.type === 'all') {
            this.close();
            window.location.hash = `#/search?q=${encodeURIComponent(item.query)}`;
            return;
        }
        if (this.picker) {
            const { onPick } = this.picker;
            this.endPick();
            onPick(item.hero);
            return;
        }
        this.close();
        this.input.value = '';
        window.location.hash = `#/hero/${item.hero.id}`;
    }

    // Mode sélection : la prochaine suggestion choisie est renvoyée à onPick
    pick({ label, excludeId = null, onPick, onCancel }) {
        this.picker = { excludeId, onPick, onCancel };
        this.banner.textContent = `${label} · Échap pour annuler`;
        this.banner.hidden = false;
        this.form.classList.add('is-picking');
        this.input.value = '';
        this.input.placeholder = 'Choisir un adversaire...';
        this.focus();
        announce(`${label}. Tapez un nom puis choisissez une suggestion.`);
    }

    endPick() {
        this.picker = null;
        this.banner.hidden = true;
        this.form.classList.remove('is-picking');
        this.input.placeholder = this.input.dataset.placeholder || '';
        this.input.value = '';
        this.close();
    }

    cancelPick() {
        const onCancel = this.picker?.onCancel;
        this.endPick();
        if (onCancel) onCancel();
        announce('Sélection annulée.');
    }

    // Valeur affichée quand on arrive sur #/search?q=
    syncValue(query) {
        if (this.picker) return;
        if (this.input.value.trim() !== query) this.input.value = query;
    }
}
