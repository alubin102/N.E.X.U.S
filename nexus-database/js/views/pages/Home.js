import CONFIG from '../../config.js';
import HeroProvider from '../../services/HeroProvider.js';
import Utils from '../../services/Utils.js';
import { getHistory } from '../../services/history.js';
import { threatLevel, threatScore, hasStats, totalPower, THREAT_LEVELS } from '../../services/heroStats.js';
import { alignmentKey, translateAlignment } from '../../services/i18n.js';
import { heroImageSrc, renderPowerGauge } from '../../components/heroCard.js';
import { sceneFor, SCENE_LABELS } from '../../scenes/assign.js';
import { isMotionFull } from '../../services/prefs.js';

const esc = Utils.escapeHtml;
const SWEEP_SECONDS = 4;
const BAR_WIDTH = 20;

function timeString(date = new Date()) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function hashId(id) {
    let h = Math.imul(id ^ 0x9e3779b9, 0x85ebca6b);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
}

function pick(list, rng) {
    return list[Math.floor(rng() * list.length)];
}

// Tirage sans remise de n éléments
function sample(list, n, rng) {
    const copy = [...list];
    const out = [];
    while (copy.length && out.length < n) {
        out.push(copy.splice(Math.floor(rng() * copy.length), 1)[0]);
    }
    return out;
}

function place(hero) {
    const raw = [hero.work?.base, hero.biography?.placeOfBirth]
        .find(v => v && v !== '-' && !/^unknown/i.test(v));
    if (raw) return raw.split(/[;,]/)[0].trim();
    return SCENE_LABELS[sceneFor(hero)] || 'secteur inconnu';
}

function agreement(hero, masculine, feminine) {
    return hero.appearance?.gender === 'Female' ? feminine : masculine;
}

// ---------- Radar ----------

function radarContacts(heroes, rng) {
    const armed = heroes.filter(hasStats);
    const dangerous = armed.filter(h => threatScore(h) >= 0.55);
    const others = armed.filter(h => threatScore(h) < 0.55);
    return [...sample(dangerous, 12, rng), ...sample(others, 16, rng)];
}

function renderRadar(contacts) {
    const cx = 150;
    const cy = 150;
    const blips = contacts.map(hero => {
        const angle = hashId(hero.id) * 360;
        // Plus la menace est forte, plus le contact est proche du centre
        const radius = 18 + (1 - Math.min(1, threatScore(hero))) * 118;
        const rad = (angle * Math.PI) / 180;
        const x = (cx + Math.cos(rad) * radius).toFixed(1);
        const y = (cy + Math.sin(rad) * radius).toFixed(1);
        const delay = ((angle / 360) * SWEEP_SECONDS - SWEEP_SECONDS).toFixed(2);
        const align = alignmentKey(hero.biography?.alignment);
        return `
            <a href="#/hero/${hero.id}" tabindex="-1" class="radar-blip blip-${align}">
                <title>${esc(hero.name)} · menace ${esc(threatLevel(hero).label)}</title>
                <circle cx="${x}" cy="${y}" r="9" class="blip-hit"/>
                <circle cx="${x}" cy="${y}" r="3.2" class="blip-dot" style="animation-delay:${delay}s"/>
            </a>`;
    }).join('');

    return `
        <svg class="radar-scope" viewBox="0 0 300 300" width="300" height="300" aria-hidden="true">
            <defs>
                <radialGradient id="scope-bg" cx="50%" cy="50%" r="50%">
                    <stop offset="0" class="stop-accent" stop-opacity=".12"/>
                    <stop offset="1" class="stop-accent" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="sweep-fade" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0" class="stop-accent" stop-opacity="0"/>
                    <stop offset="1" class="stop-accent" stop-opacity=".45"/>
                </linearGradient>
            </defs>
            <circle cx="150" cy="150" r="140" fill="url(#scope-bg)" class="radar-ring"/>
            <circle cx="150" cy="150" r="105" class="radar-ring"/>
            <circle cx="150" cy="150" r="70" class="radar-ring"/>
            <circle cx="150" cy="150" r="35" class="radar-ring"/>
            <path d="M150 10V290M10 150H290" class="radar-axis"/>
            <g class="radar-sweep">
                <path d="M150 150 L249 51 A140 140 0 0 1 290 150 Z" fill="url(#sweep-fade)"/>
                <path d="M150 150 L290 150" class="radar-beam"/>
            </g>
            ${blips}
            <circle cx="150" cy="150" r="3" class="radar-center"/>
        </svg>`;
}

// ---------- Flux d'alertes ----------

const TEMPLATES = {
    bad: [
        h => ({ level: 'CRIT', text: `Activité hostile : ${h.name} ${agreement(h, 'signalé', 'signalée')} · ${place(h)}` }),
        h => ({ level: 'CRIT', text: `${h.name} échappe à la surveillance · ${place(h)}` }),
        h => ({ level: 'ALRT', text: `Signal intercepté : ${h.name}, menace ${threatLevel(h).label}` })
    ],
    good: [
        h => ({ level: 'INFO', text: `${h.name} en patrouille · ${place(h)}` }),
        h => ({ level: 'INFO', text: `Liaison établie avec ${h.name}` }),
        h => ({ level: 'OK', text: `${h.name} confirme la neutralisation d'une menace` })
    ],
    neutral: [
        h => ({ level: 'ALRT', text: `${h.name} ${agreement(h, 'repéré', 'repérée')}, intentions inconnues · ${place(h)}` }),
        h => ({ level: 'INFO', text: `Dossier ${h.name} mis à jour par le renseignement` })
    ]
};

function buildFeed(heroes, rng) {
    const now = new Date();
    return sample(heroes, 12, rng).map((hero, i) => {
        const align = alignmentKey(hero.biography?.alignment);
        const message = pick(TEMPLATES[align] || TEMPLATES.neutral, rng)(hero);
        const at = new Date(now.getTime() - (i * 7 + Math.floor(rng() * 6)) * 60000);
        return { hero, ...message, time: at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) };
    });
}

function renderFeedItems(items, { duplicate = false } = {}) {
    return items.map(item => `
        <li class="feed-item feed-${item.level.toLowerCase()}">
            <span class="feed-time">${esc(item.time)}</span>
            <span class="feed-level">[${esc(item.level)}]</span>
            <a href="#/hero/${item.hero.id}" ${duplicate ? 'tabindex="-1"' : ''}>${esc(item.text)}</a>
        </li>`).join('');
}

// ---------- Statistiques ----------

function asciiBar(ratio) {
    const filled = Math.round(ratio * BAR_WIDTH);
    return '█'.repeat(filled) + '░'.repeat(BAR_WIDTH - filled);
}

function statGroup(title, rows, total) {
    return `
        <div class="ascii-group">
            <h3 class="panel-subtitle">${esc(title)}</h3>
            <ul class="ascii-list">
                ${rows.map(({ label, count, tone }) => {
                    const ratio = total ? count / total : 0;
                    return `
                    <li class="ascii-row${tone ? ` tone-${tone}` : ''}">
                        <span class="ascii-label">${esc(label)}</span>
                        <span class="ascii-bar" aria-hidden="true" data-bar="${ratio.toFixed(4)}">${asciiBar(ratio)}</span>
                        <span class="ascii-value">${count}<span class="ascii-pct"> (${Math.round(ratio * 100)} %)</span></span>
                    </li>`;
                }).join('')}
            </ul>
        </div>`;
}

function renderStats(heroes) {
    const total = heroes.length;
    const byPublisher = new Map();
    heroes.forEach(h => byPublisher.set(h.publisher, (byPublisher.get(h.publisher) || 0) + 1));
    const publishers = [...byPublisher.entries()].sort((a, b) => b[1] - a[1]);
    const top = publishers.slice(0, 4).map(([label, count]) => ({ label, count }));
    const rest = publishers.slice(4).reduce((sum, [, count]) => sum + count, 0);
    if (rest) top.push({ label: 'Autres éditeurs', count: rest });

    const align = { good: 0, bad: 0, neutral: 0 };
    heroes.forEach(h => { align[alignmentKey(h.biography?.alignment)] += 1; });

    const threats = Object.fromEntries([...THREAT_LEVELS.map(l => [l.key, 0]), ['unknown', 0]]);
    heroes.forEach(h => { threats[threatLevel(h).key] += 1; });

    const armed = heroes.filter(hasStats);
    const average = Math.round(armed.reduce((s, h) => s + totalPower(h), 0) / Math.max(1, armed.length));

    return `
        <p class="stats-total"><strong>${total}</strong> dossiers indexés · puissance moyenne <strong>${average}</strong>/600</p>
        ${statGroup('Éditeurs', top, total)}
        ${statGroup('Alignement', [
            { label: 'Héros', count: align.good, tone: 'good' },
            { label: 'Vilains', count: align.bad, tone: 'bad' },
            { label: 'Neutres', count: align.neutral, tone: 'neutral' }
        ], total)}
        ${statGroup('Niveau de menace', [
            ...[...THREAT_LEVELS].reverse().map(l => ({ label: l.label, count: threats[l.key], tone: l.key })),
            { label: 'Inconnu', count: threats.unknown }
        ], total)}`;
}

// ---------- Agent du jour / derniers dossiers ----------

function agentOfTheDay(heroes) {
    const candidates = heroes
        .filter(h => alignmentKey(h.biography?.alignment) === 'good' && hasStats(h) && h.image)
        .sort((a, b) => a.id - b.id);
    if (!candidates.length) return null;
    const rng = Utils.seededRandom(Utils.daySeed() * 7919);
    return candidates[Math.floor(rng() * candidates.length)];
}

function renderAgent(hero) {
    if (!hero) return '<p class="panel-empty">Aucun agent disponible aujourd\'hui.</p>';
    const threat = threatLevel(hero);
    const fullName = hero.biography?.fullName && hero.biography.fullName !== '-' ? hero.biography.fullName : '';
    return `
        <div class="agent-card">
            <img src="${esc(heroImageSrc(hero))}" alt="" width="120" height="160" loading="lazy" decoding="async">
            <div class="agent-info">
                <p class="agent-name">${esc(hero.name)}</p>
                ${fullName ? `<p class="agent-meta">${esc(fullName)}</p>` : ''}
                <p class="agent-meta">${esc(hero.publisher)} · ${esc(SCENE_LABELS[sceneFor(hero)])}</p>
                <p><span class="threat-badge threat-${threat.key}">Menace ${esc(threat.label)}</span></p>
                ${renderPowerGauge(hero)}
                <a class="btn btn-small btn-primary" href="#/hero/${hero.id}">Ouvrir le dossier<span class="visually-hidden"> de ${esc(hero.name)}</span></a>
            </div>
        </div>`;
}

function renderRecent() {
    const heroes = getHistory().map(id => HeroProvider.getHeroById(id)).filter(Boolean).slice(0, 6);
    if (!heroes.length) {
        return `<p class="panel-empty">Aucun dossier consulté pour l'instant. <a href="#/heroes">Parcourir les archives</a></p>`;
    }
    return `
        <ol class="recent-list">
            ${heroes.map(hero => `
                <li>
                    <a href="#/hero/${hero.id}" class="recent-item">
                        <img src="${esc(heroImageSrc(hero))}" alt="" width="36" height="48" loading="lazy" decoding="async">
                        <span class="recent-name">${esc(hero.name)}</span>
                        <span class="recent-meta">${esc(translateAlignment(hero.biography?.alignment))} · #${String(hero.id).padStart(4, '0')}</span>
                    </a>
                </li>`).join('')}
        </ol>`;
}

class Home {
    constructor() {
        this.title = '';
        this.timers = [];
    }

    static skeleton() {
        return `<section class="home-section"><div class="home-hero terminal-screen"><h1 data-view-title class="home-title">ACCÈS AUTORISÉ : N.E.X.U.S.</h1></div></section>`;
    }

    async render() {
        const heroes = HeroProvider.getAllHeroes();
        // Même tirage pendant une heure : la page ne change pas à chaque visite
        const hourSeed = Utils.daySeed() * 100 + new Date().getHours();
        const contacts = radarContacts(heroes, Utils.seededRandom(hourSeed));
        const priority = [...contacts].sort((a, b) => threatScore(b) - threatScore(a)).slice(0, 5);
        const feed = buildFeed(heroes, Utils.seededRandom(hourSeed + 1));

        return `
            <section class="home-section">
                <div class="home-hero terminal-screen">
                    <div class="sys-status">
                        <span>[ SYS.OP : EN LIGNE ]</span>
                        <span>ACCRÉDITATION : NIVEAU ${CONFIG.app.clearance}</span>
                        <span>RÉSEAU : SÉCURISÉ</span>
                        <span>HEURE : <time data-clock>${timeString()}</time></span>
                    </div>

                    <h1 data-view-title class="home-title">
                        <span class="typing-text">ACCÈS AUTORISÉ : N.E.X.U.S.</span><span class="cursor" aria-hidden="true"></span>
                    </h1>
                    <p class="tagline">Système global d'identification des menaces métahumaines · ${heroes.length} dossiers sous surveillance</p>

                    <div class="home-actions">
                        <a href="#/heroes" class="btn btn-primary">[ Parcourir les dossiers ]</a>
                        <a href="#/favorites" class="btn btn-secondary">[ Mes favoris ]</a>
                    </div>
                </div>

                <div class="home-grid">
                    <section class="home-panel panel-radar" aria-labelledby="radar-title">
                        <h2 id="radar-title" class="panel-title">Radar de détection</h2>
                        <div class="radar-wrap">
                            ${renderRadar(contacts)}
                            <div class="radar-side">
                                <p class="panel-note">${contacts.length} contacts dans le périmètre. Les plus dangereux apparaissent près du centre.</p>
                                <h3 class="panel-subtitle">Contacts prioritaires</h3>
                                <ol class="priority-list">
                                    ${priority.map(hero => {
                                        const threat = threatLevel(hero);
                                        return `<li><a href="#/hero/${hero.id}">${esc(hero.name)}</a> <span class="threat-badge threat-${threat.key}">${esc(threat.label)}</span></li>`;
                                    }).join('')}
                                </ol>
                            </div>
                        </div>
                    </section>

                    <section class="home-panel panel-feed" aria-labelledby="feed-title">
                        <h2 id="feed-title" class="panel-title">Flux d'alertes</h2>
                        <div class="feed-window">
                            <div class="feed-track">
                                <ul class="feed-list">${renderFeedItems(feed)}</ul>
                                <ul class="feed-list feed-clone" aria-hidden="true">${renderFeedItems(feed, { duplicate: true })}</ul>
                            </div>
                        </div>
                    </section>

                    <section class="home-panel panel-agent" aria-labelledby="agent-title">
                        <h2 id="agent-title" class="panel-title">Agent du jour</h2>
                        ${renderAgent(agentOfTheDay(heroes))}
                    </section>

                    <section class="home-panel panel-stats" aria-labelledby="stats-title">
                        <h2 id="stats-title" class="panel-title">Statistiques globales</h2>
                        ${renderStats(heroes)}
                    </section>

                    <section class="home-panel panel-recent" aria-labelledby="recent-title">
                        <h2 id="recent-title" class="panel-title">Derniers dossiers consultés</h2>
                        ${renderRecent()}
                    </section>
                </div>
            </section>
        `;
    }

    afterRender() {
        if (!isMotionFull()) return;
        // Barres ASCII remplies une à une, en séquence
        const bars = [...document.querySelectorAll('.ascii-bar[data-bar]')];
        bars.forEach((bar, index) => {
            const target = Math.round(Number(bar.dataset.bar) * BAR_WIDTH);
            let filled = 0;
            bar.textContent = '░'.repeat(BAR_WIDTH);
            const start = setTimeout(() => {
                const timer = setInterval(() => {
                    filled = Math.min(target, filled + 1);
                    bar.textContent = '█'.repeat(filled) + '░'.repeat(BAR_WIDTH - filled);
                    if (filled >= target || !bar.isConnected) clearInterval(timer);
                }, 28);
                this.timers.push(() => clearInterval(timer));
            }, 200 + index * 90);
            this.timers.push(() => clearTimeout(start));
        });
    }

    destroy() {
        this.timers.forEach(stop => stop());
        this.timers = [];
    }
}

export default Home;
