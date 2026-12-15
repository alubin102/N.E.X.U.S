import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { renderRadar } from '../../components/radar.js';
import { heroImageSrc } from '../../components/heroCard.js';
import { threatLevel } from '../../services/heroStats.js';
import { translateAlignment } from '../../services/i18n.js';
import { multiResult, multiSummary, MAX_CAMPS } from '../../services/versusMulti.js';
import { announce } from '../../components/toast.js';
import SearchBox from '../../components/searchBox.js';
import { themeClass } from '../../data/publishers.mjs';
import { onceInView, animate } from '../../services/motion.js';
import { countUp } from '../../components/effects.js';

const esc = Utils.escapeHtml;

// Chaque camp : couleur ET motif de trait ET forme de marqueur ET lettre
const CAMPS = [
    { letter: 'A', color: '#4fd6e6', dash: 'none', marker: 'circle', symbol: '●' },
    { letter: 'B', color: '#ff9a3c', dash: '8 4', marker: 'square', symbol: '■' },
    { letter: 'C', color: '#b58cff', dash: '2 4', marker: 'triangle', symbol: '▲' },
    { letter: 'D', color: '#7ccc5a', dash: '10 3 2 3', marker: 'diamond', symbol: '◆' }
];

const hashFor = (heroes) => `#/versus/${heroes.map(h => h.id).join('/')}`;

class VersusMulti {
    constructor({ ids }) {
        this.ids = [...new Set(ids.map(n => parseInt(n, 10)).filter(Number.isInteger))].slice(0, MAX_CAMPS);
        this.title = 'Versus à plusieurs camps';
    }

    render() {
        this.heroes = this.ids.map(id => HeroProvider.getHeroById(id)).filter(Boolean);
        if (this.heroes.length < 3) {
            // Lien incomplet : retour au Versus classique quand il reste deux camps
            return `
                <section class="versus"><header class="versus-header"><h1 data-view-title>Confrontation introuvable</h1>
                <p class="versus-intro">Au moins trois dossiers valides sont nécessaires pour un duel à plusieurs camps.</p></header>
                <div class="versus-controls"><a class="btn btn-primary" href="#/versus">Choisir des adversaires</a></div></section>`;
        }
        const heroes = this.heroes;
        const r = this.result = multiResult(heroes);
        const names = heroes.map(h => h.name);
        this.title = `${names.join(', ')} : confrontation`;
        const summary = multiSummary(heroes, r);
        this.summary = summary;

        return `
            <section class="versus versus-multi" aria-labelledby="versus-title">
                <header class="versus-header">
                    <h1 id="versus-title" data-view-title>Confrontation à ${heroes.length} camps : ${esc(names.join(', '))}</h1>
                </header>

                <ul class="multi-camps" style="--camps:${heroes.length}">
                    ${heroes.map((h, i) => {
                        const c = CAMPS[i];
                        const threat = threatLevel(h);
                        return `
                        <li class="multi-camp ${themeClass(h.publisher)}" style="--side-color:${c.color}">
                            <p class="versus-tag"><span aria-hidden="true">${c.symbol}</span> Camp ${c.letter}</p>
                            <img src="${esc(heroImageSrc(h))}" alt="Portrait de ${esc(h.name)}" width="300" height="400" decoding="async">
                            <h2 class="versus-name"><a href="#/hero/${h.id}">${esc(h.name)}</a></h2>
                            <p class="versus-meta">${esc(h.publisher)} · ${esc(translateAlignment(h.biography?.alignment))} · menace ${esc(threat.label)}</p>
                            <p class="multi-prob"><strong data-count="${r.probs[i]}">${r.probs[i]}</strong> %<span class="visually-hidden"> de chances de victoire</span></p>
                            <div class="multi-bar" aria-hidden="true"><span style="--p:${r.probs[i]}%"></span></div>
                            <a class="btn btn-small" href="${hashFor(heroes.filter((_, j) => j !== i))}">Retirer ce camp<span class="visually-hidden"> : ${esc(h.name)}</span></a>
                        </li>`;
                    }).join('')}
                </ul>

                <div class="versus-verdict" role="status">
                    <p class="verdict-title">Pronostic</p>
                    <p class="verdict-text">${esc(summary)}</p>
                </div>

                <div class="versus-controls">
                    ${heroes.length < MAX_CAMPS ? '<button type="button" class="btn btn-secondary" data-add-camp>Ajouter un camp</button>' : ''}
                    <a class="btn btn-secondary" href="#/versus">Nouvelle confrontation</a>
                </div>

                <div class="versus-analysis">
                    <figure class="versus-radar">
                        ${renderRadar(heroes.map((h, i) => ({ stats: h.stats, color: CAMPS[i].color, dash: CAMPS[i].dash, marker: CAMPS[i].marker, label: h.name })),
                            { showValues: false, className: 'radar-versus' })}
                        <figcaption class="radar-legend">
                            ${heroes.map((h, i) => `<span class="legend-item" style="--side-color:${CAMPS[i].color}"><svg width="34" height="10" aria-hidden="true"><line x1="0" y1="5" x2="34" y2="5" stroke="${CAMPS[i].color}" stroke-width="2" stroke-dasharray="${CAMPS[i].dash}"/></svg> ${CAMPS[i].symbol} ${CAMPS[i].letter} · ${esc(h.name)}</span>`).join('')}
                        </figcaption>
                    </figure>
                    <div class="table-scroll" tabindex="0" role="region" aria-label="Tableau comparatif des statistiques">
                    <table class="versus-table versus-multi-table">
                        <caption>Comparaison des statistiques : le meilleur de chaque ligne est marqué ★</caption>
                        <thead><tr><th scope="col">Statistique</th>${heroes.map((h, i) => `<th scope="col">${CAMPS[i].symbol} ${esc(h.name)}</th>`).join('')}</tr></thead>
                        <tbody>${r.rows.map(row => `
                            <tr><th scope="row">${esc(row.label)}</th>${row.values.map((v, i) =>
                                `<td class="${row.best[i] ? 'is-winner' : ''}">${v}${row.best[i] ? '<span aria-hidden="true"> ★</span><span class="visually-hidden"> (meilleur)</span>' : ''}</td>`).join('')}</tr>`).join('')}
                        </tbody>
                        <tfoot><tr><th scope="row">Puissance totale</th>${r.totals.map((t, i) =>
                            `<td class="${r.bestTotals[i] ? 'is-winner' : ''}">${t}${r.bestTotals[i] ? '<span aria-hidden="true"> ★</span><span class="visually-hidden"> (meilleur)</span>' : ''}</td>`).join('')}</tr></tfoot>
                    </table>
                    </div>
                </div>
            </section>`;
    }

    afterRender() {
        const root = document.getElementById('app');
        if (!root || !this.heroes || this.heroes.length < 3) return;
        announce(this.summary);
        this.cancels = [...root.querySelectorAll('.multi-prob [data-count]')].map((el, i) =>
            onceInView(el, () => countUp(el, { duration: 900, delay: i * 120 })));
        root.querySelectorAll('.multi-bar span').forEach((bar, i) => {
            this.cancels.push(onceInView(bar, () => animate(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 900, delay: i * 120, easing: 'cubic-bezier(0.1, 0.8, 0.2, 1)' })));
        });
        root.querySelector('[data-add-camp]')?.addEventListener('click', (e) => {
            const box = SearchBox.instance;
            if (!box) return;
            const opener = e.currentTarget;
            box.pick({
                label: 'Choisissez un camp supplémentaire',
                excludeId: null,
                onPick: (picked) => {
                    if (this.ids.includes(picked.id)) { announce(`${picked.name} participe déjà à la confrontation.`); return; }
                    location.hash = hashFor([...this.heroes, picked]);
                },
                onCancel: () => opener.isConnected && opener.focus()
            });
        });
    }

    destroy() {
        this.cancels?.forEach(c => c());
    }

    static skeleton() {
        return '<section class="versus"><header class="versus-header"><h1 data-view-title>Mode Versus</h1></header></section>';
    }
}

export default VersusMulti;
