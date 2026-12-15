import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { renderRadar } from '../../components/radar.js';
import { heroImageSrc } from '../../components/heroCard.js';
import { threatLevel, hasStats } from '../../services/heroStats.js';
import { alignmentKey, translateAlignment } from '../../services/i18n.js';
import { duel, analysis } from '../../services/versus.js';
import { mountVersusScenes, unmountScene, SCENE_LABELS, sceneFor } from '../../scenes/index.js';
import { announce } from '../../components/toast.js';
import { countUp } from '../../components/effects.js';
import { isMotionFull } from '../../services/prefs.js';
import { startCompare } from '../../components/compare.js';
import SearchBox from '../../components/searchBox.js';
import { matricule } from './HeroDetail.js';
import { themeClass, themeKey } from '../../data/publishers.mjs';
import { mountStorm } from '../../components/storm.js';

const esc = Utils.escapeHtml;
// Couleurs des deux camps : cyan / orange, distinguables aussi en daltonisme
const SIDE_COLORS = { a: '#4fd6e6', b: '#ff9a3c' };

export function versusHash(a, b) {
    return `#/versus/${a.id ?? a}/${b.id ?? b}`;
}

function randomOpponent(exclude) {
    const pool = HeroProvider.getAllHeroes().filter(h => hasStats(h) && !exclude.includes(h.id));
    return pool[Math.floor(Math.random() * pool.length)];
}

function fighter(hero, side) {
    const threat = threatLevel(hero);
    const align = alignmentKey(hero.biography?.alignment);
    return `
        <div class="versus-half versus-${side} align-${align} ${themeClass(hero.publisher)}" style="--side-color:${SIDE_COLORS[side]}">
            <div class="versus-scene" aria-hidden="true"></div>
            <div class="versus-fighter">
                <p class="versus-tag">${side === 'a' ? 'Camp A' : 'Camp B'} · ${matricule(hero.id)}</p>
                <img src="${esc(heroImageSrc(hero))}" alt="Portrait de ${esc(hero.name)}" width="300" height="400" decoding="async">
                <h2 class="versus-name"><a href="#/hero/${hero.id}">${esc(hero.name)}</a></h2>
                <p class="versus-meta">${esc(hero.publisher)} · ${esc(SCENE_LABELS[sceneFor(hero)])}</p>
                <ul class="dossier-badges">
                    <li class="badge badge-align">${esc(translateAlignment(hero.biography?.alignment))}</li>
                    <li class="badge badge-threat threat-${threat.key}">Menace ${esc(threat.label)}</li>
                </ul>
            </div>
        </div>`;
}

function emptySlot(side, other) {
    return `
        <div class="versus-half versus-${side} versus-empty" style="--side-color:${SIDE_COLORS[side]}">
            <div class="versus-fighter">
                <p class="versus-tag">${side === 'a' ? 'Camp A' : 'Camp B'}</p>
                <p class="versus-placeholder" aria-hidden="true">?</p>
                <h2 class="versus-name">Adversaire inconnu</h2>
                <button type="button" class="btn btn-primary btn-small" data-versus-pick="${side}" ${other ? `data-other="${other.id}"` : ''}>Choisir un héros</button>
            </div>
        </div>`;
}

function statTable(a, b, result) {
    const cell = (row, side) => {
        const value = row[side];
        const known = hasStats(side === 'a' ? a : b);
        const win = row.winner === side;
        return `<td class="${win ? 'is-winner' : ''}">${known ? value : 'N/D'}${win ? '<span class="visually-hidden"> (avantage)</span>' : ''}</td>`;
    };
    return `
        <table class="versus-table">
            <caption>Comparaison des statistiques</caption>
            <thead>
                <tr>
                    <th scope="col">Statistique</th>
                    <th scope="col" class="col-a">${esc(a.name)}</th>
                    <th scope="col" class="col-b">${esc(b.name)}</th>
                    <th scope="col">Écart</th>
                </tr>
            </thead>
            <tbody>
                ${result.rows.map(row => `
                    <tr>
                        <th scope="row">${esc(row.label)}</th>
                        ${cell(row, 'a')}
                        ${cell(row, 'b')}
                        <td class="versus-gap">
                            <span class="gap-bar gap-${row.winner || 'none'}" style="--gap:${Math.min(100, Math.abs(row.diff))}%" aria-hidden="true"></span>
                            <span class="gap-value">${row.diff === 0 ? '=' : (row.diff > 0 ? `A +${row.diff}` : `B +${-row.diff}`)}</span>
                        </td>
                    </tr>`).join('')}
            </tbody>
            <tfoot>
                <tr>
                    <th scope="row">Puissance totale</th>
                    <td class="${result.totalA > result.totalB ? 'is-winner' : ''}">${result.totalA}</td>
                    <td class="${result.totalB > result.totalA ? 'is-winner' : ''}">${result.totalB}</td>
                    <td>${result.winsA} – ${result.winsB} catégories</td>
                </tr>
            </tfoot>
        </table>`;
}

class Versus {
    constructor(params) {
        this.idA = parseInt(params.idA, 10);
        this.idB = parseInt(params.idB, 10);
        this.title = 'Versus';
    }

    async render() {
        const a = HeroProvider.getHeroById(this.idA);
        const b = HeroProvider.getHeroById(this.idB);
        this.a = a;
        this.b = b;

        if (!a || !b) {
            this.title = 'Versus : choix des adversaires';
            return `
                <section class="versus" aria-labelledby="versus-title">
                    <header class="versus-header">
                        <h1 id="versus-title" data-view-title>Mode Versus</h1>
                        <p class="versus-intro">Sélectionnez deux héros pour simuler leur confrontation. Le pronostic repose sur leurs statistiques de combat.</p>
                    </header>
                    <div class="versus-stage is-picking">
                        ${a ? fighter(a, 'a') : emptySlot('a', b)}
                        <div class="versus-divider" aria-hidden="true"><span>VS</span></div>
                        ${b ? fighter(b, 'b') : emptySlot('b', a)}
                    </div>
                    <div class="versus-controls">
                        <button type="button" class="btn btn-secondary" data-versus-random>Duel aléatoire</button>
                    </div>
                </section>`;
        }

        const result = duel(a, b);
        this.result = result;
        this.title = `${a.name} contre ${b.name}`;
        this.universe = themeKey(a.publisher) === themeKey(b.publisher) ? themeKey(a.publisher) : '';

        return `
            <section class="versus" aria-labelledby="versus-title">
                <header class="versus-header">
                    <h1 id="versus-title" data-view-title>Confrontation : ${esc(a.name)} <span class="versus-h1-vs">contre</span> ${esc(b.name)}</h1>
                </header>

                <div class="versus-stage">
                    ${fighter(a, 'a')}
                    <div class="versus-divider" aria-hidden="true"><span>VS</span></div>
                    ${fighter(b, 'b')}
                </div>

                <div class="versus-controls">
                    <a class="btn btn-secondary" href="${versusHash(b, a)}">⇄ Inverser</a>
                    <button type="button" class="btn btn-secondary" data-versus-random-b>Adversaire aléatoire</button>
                    <button type="button" class="btn btn-secondary" data-versus-pick="b" data-other="${a.id}">Changer d'adversaire</button>
                    <button type="button" class="btn btn-secondary" data-versus-add>Ajouter un camp</button>
                    <button type="button" class="btn btn-secondary" data-share-duel="${a.id},${b.id}">Image du duel</button>
                </div>

                <div class="versus-verdict" role="status">
                    <p class="verdict-title">Probabilité de victoire</p>
                    <p class="verdict-numbers">
                        <span class="verdict-a"><span class="visually-hidden">${esc(a.name)} : </span><strong data-count="${result.probA}">${result.probA}</strong> %</span>
                        <span class="verdict-sep" aria-hidden="true">/</span>
                        <span class="verdict-b"><span class="visually-hidden">${esc(b.name)} : </span><strong data-count="${result.probB}">${result.probB}</strong> %</span>
                    </p>
                    <div class="verdict-bar" aria-hidden="true">
                        <span class="verdict-fill-a" style="--p:${result.probA}%"></span>
                        <span class="verdict-fill-b" style="--p:${result.probB}%"></span>
                    </div>
                    <p class="verdict-text">${esc(analysis(a, b, result))}</p>
                </div>

                <div class="versus-analysis">
                    <figure class="versus-radar">
                        ${renderRadar([
                            { stats: a.stats, color: SIDE_COLORS.a, label: a.name },
                            { stats: b.stats, color: SIDE_COLORS.b, label: b.name }
                        ], { showValues: false, className: 'radar-versus' })}
                        <figcaption class="radar-legend">
                            <span class="legend-a">${esc(a.name)}</span>
                            <span class="legend-b">${esc(b.name)}</span>
                        </figcaption>
                    </figure>
                    ${statTable(a, b, result)}
                </div>
            </section>`;
    }

    afterRender() {
        const root = document.getElementById('app');
        if (!root) return;

        this.storms = [...root.querySelectorAll('.versus-half.theme-dc')].map(half => mountStorm(half, { density: 0.8 }));

        root.querySelectorAll('[data-versus-pick]').forEach(btn => {
            btn.addEventListener('click', () => {
                const other = HeroProvider.getHeroById(btn.dataset.other);
                const side = btn.dataset.versusPick;
                startCompare(other, { side });
            });
        });
        root.querySelector('[data-versus-random]')?.addEventListener('click', () => {
            const first = randomOpponent([]);
            const second = randomOpponent([first.id]);
            location.hash = versusHash(first, second);
        });
        root.querySelector('[data-versus-random-b]')?.addEventListener('click', () => {
            const next = randomOpponent([this.a.id, this.b.id]);
            location.hash = versusHash(this.a, next);
        });

        root.querySelector('[data-versus-add]')?.addEventListener('click', (e) => {
            const box = SearchBox.instance;
            if (!box) return;
            const opener = e.currentTarget;
            box.pick({
                label: 'Choisissez un troisième camp',
                onPick: (picked) => { location.hash = `#/versus/${this.a.id}/${this.b.id}/${picked.id}`; },
                onCancel: () => opener.isConnected && opener.focus()
            });
        });

        if (!this.a || !this.b) return;

        const fight = () => {
            if (isMotionFull()) root.querySelector('.versus-stage')?.classList.add('is-clash');
            root.querySelectorAll('.verdict-numbers [data-count]').forEach(el => countUp(el, { duration: 900, delay: 300 }));
        };
        if (isMotionFull()) this.playCountdown(root, fight);
        else fight();
        announce(`Probabilité de victoire : ${this.a.name} ${this.result.probA} %, ${this.b.name} ${this.result.probB} %.`);

        mountVersusScenes([
            { hero: this.a, container: root.querySelector('.versus-a .versus-scene') },
            { hero: this.b, container: root.querySelector('.versus-b .versus-scene') }
        ]);
    }

    // « 3, 2, 1, VS ! » avant le choc ; un clic ou une touche l'abrège
    playCountdown(root, onDone) {
        const view = root.querySelector('.versus');
        const overlay = document.createElement('div');
        overlay.className = 'versus-countdown';
        overlay.setAttribute('aria-hidden', 'true');
        view.append(overlay);
        view.classList.add('is-counting');
        const steps = ['3', '2', '1', 'VS !'];
        let index = 0;
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            clearTimeout(this.countTimer);
            document.removeEventListener('keydown', finish);
            overlay.remove();
            view.classList.remove('is-counting');
            onDone();
        };
        const tick = () => {
            if (!overlay.isConnected) return;
            overlay.innerHTML = `<span class="count-step${index === steps.length - 1 ? ' is-final' : ''}">${steps[index]}</span>`;
            index += 1;
            this.countTimer = setTimeout(index > steps.length - 1 ? finish : tick, index > steps.length - 1 ? 600 : 380);
        };
        overlay.addEventListener('click', finish);
        document.addEventListener('keydown', finish, { once: true });
        this.endCountdown = finish;
        tick();
    }

    destroy() {
        clearTimeout(this.countTimer);
        document.removeEventListener('keydown', this.endCountdown ?? (() => {}));
        this.storms?.forEach(stop => stop());
        unmountScene();
    }

    static skeleton() {
        return `<section class="versus"><header class="versus-header"><h1 data-view-title>Mode Versus</h1></header><div class="versus-stage"></div></section>`;
    }
}

export default Versus;
