import CONFIG from './config.js';
import { pickFlipPortraits, flipDelays } from './boot/flip.mjs';
import { getImageUrl } from './services/ImageLoader.js';

// Écran de boot. Les textes sont liés aux vraies données (nombre de dossiers,
// niveau d'accréditation). Il est passable (Échap, Entrée, clic) et ne s'affiche
// qu'une fois par session.
const SEQUENCES = [
    { label: 'INIT SYSTÈME', msg: () => 'Initialisation des protocoles de sécurité...', duration: 180 },
    { label: `AUTH NIVEAU ${CONFIG.app.clearance}`, msg: () => 'Vérification des accréditations opérateur...', duration: 160 },
    { label: 'ACCÈS BASE DE DONNÉES', msg: () => 'Connexion aux serveurs NEXUS, canal chiffré...', duration: 200 },
    { label: 'CHARGEMENT AGENTS', msg: ({ count }) => `Récupération des dossiers (${count.toLocaleString('fr-FR')} entrées)...`, duration: 240, waitData: true },
    { label: 'DÉCHIFFREMENT', msg: () => 'Déchiffrement des profils biométriques...', duration: 190 },
    { label: 'SYNCHRONISATION', msg: () => 'Synchronisation de l\'index opérationnel...', duration: 160 },
    { label: 'SYSTÈME EN LIGNE', msg: () => 'NEXUS opérationnel : accès autorisé.', duration: 80 }
];

const CSS = `
#nexus-boot {
    position: fixed;
    inset: 0;
    z-index: 9998;
    background: #04090e;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0;
    font-family: 'Space Grotesk', 'Trebuchet MS', monospace;
}

#nexus-boot::before {
    content: '';
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 1;
    background: repeating-linear-gradient(
        0deg,
        transparent,
        transparent 3px,
        rgba(0,0,0,0.12) 3px,
        rgba(0,0,0,0.12) 4px
    );
}

.nb-inner {
    position: relative;
    z-index: 2;
    width: min(520px, 88vw);
    display: flex;
    flex-direction: column;
    gap: 1.8rem;
}

.nb-brand {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
    text-align: center;
}

.nb-title {
    font-family: 'Big Shoulders Display', Impact, sans-serif;
    font-size: clamp(2.8rem, 7vw, 4rem);
    letter-spacing: 0.32em;
    color: var(--accent);
    line-height: 1;
    text-shadow: 0 0 28px rgba(var(--accent-rgb),0.45);
}

.nb-subtitle {
    font-size: 0.68rem;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: #7a9e78;
}

.nb-hero-image {
    width: 180px;
    height: 240px;
    margin: 0 auto;
    border: 2px solid rgba(var(--accent-rgb),0.4);
    overflow: hidden;
    background: rgba(var(--accent-rgb),0.05);
    position: relative;
    box-shadow: 0 0 16px rgba(var(--accent-rgb),0.2), inset 0 0 16px rgba(var(--accent-rgb),0.1);
}

.nb-hero-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.9;
}

.nb-bar-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.nb-bar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.nb-seq-label {
    font-size: 0.7rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--accent);
    font-weight: 700;
}

.nb-pct {
    font-size: 0.78rem;
    letter-spacing: 0.08em;
    font-weight: 700;
    color: var(--accent);
}

.nb-bar-wrap {
    width: 100%;
    height: 16px;
    background: rgba(var(--accent-rgb),0.07);
    border: 1px solid rgba(var(--accent-rgb),0.28);
    overflow: hidden;
    position: relative;
}

.nb-bar-fill {
    height: 100%;
    width: 0%;
    background: repeating-linear-gradient(
        60deg,
        var(--accent-strong) 0, var(--accent-strong) 9px,
        rgba(var(--accent-rgb),0.55) 9px, rgba(var(--accent-rgb),0.55) 18px
    );
    transition: width 0.08s linear;
    position: relative;
}

.nb-bar-fill::after {
    content: '';
    position: absolute;
    top: 0; right: 0;
    width: 6px; height: 100%;
    background: var(--accent);
    opacity: 0.8;
    box-shadow: 0 0 8px var(--accent);
}

.nb-bar-segments {
    position: absolute;
    inset: 0;
    display: flex;
    pointer-events: none;
}

.nb-seg {
    flex: 1;
    border-right: 1px solid rgba(4,9,14,0.5);
}

.nb-log-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.nb-log {
    font-size: 0.72rem;
    letter-spacing: 0.05em;
    color: #7a9e78;
    min-height: 4.5em;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 3px;
}

.nb-log-line {
    display: flex;
    gap: 6px;
    animation: nb-fadein 0.2s ease both;
}

.nb-log-prefix {
    color: rgba(var(--accent-rgb),0.4);
    flex-shrink: 0;
}

.nb-log-text {
    color: #8fb88c;
}

.nb-log-line.nb-ok .nb-log-text {
    color: #5adc9e;
}

.nb-cursor {
    display: inline-block;
    width: 7px; height: 0.85em;
    background: var(--accent);
    vertical-align: middle;
    margin-left: 2px;
    animation: nb-blink 0.7s step-end infinite;
}

.nb-status-row {
    display: flex;
    gap: 1.6rem;
    border-top: 1px solid rgba(var(--accent-rgb),0.15);
    padding-top: 0.9rem;
}

.nb-stat {
    font-size: 0.66rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #7a9e78;
}

.nb-stat strong {
    color: var(--accent);
    font-weight: 700;
    display: block;
    font-size: 0.78rem;
    margin-top: 2px;
}

#nexus-boot.nb-done {
    animation: nb-fadeout 0.6s ease forwards;
}

/* Feuilletage puis impression du titre */
.nb-flip img {
    animation: nb-page 0.12s ease-out;
    transform-origin: left center;
}

@keyframes nb-page {
    from { transform: perspective(500px) rotateY(-70deg); filter: brightness(1.6); }
}

.nb-title.nb-print {
    animation: nb-print 0.35s steps(6, end);
}

@keyframes nb-print {
    from { clip-path: inset(0 100% 0 0); text-shadow: 0 0 40px var(--accent); }
    to   { clip-path: inset(0 0 0 0); }
}

/* Sceau puis portes blindées */
.nb-seal {
    position: fixed;
    top: calc(50% - 70px);
    left: calc(50% - 70px);
    width: 140px;
    height: 140px;
    z-index: 3;
    color: var(--accent);
    fill: none;
    stroke: currentColor;
    background: #04090e;
    border-radius: 50%;
    animation: nb-seal 0.4s cubic-bezier(0.3, 0.8, 0.3, 1) both;
}

@keyframes nb-seal {
    from { transform: rotate(-200deg) scale(0.3); opacity: 0; }
}

#nexus-boot.nb-open {
    background: transparent;
    pointer-events: none;
}

#nexus-boot.nb-open::before,
#nexus-boot.nb-open .nb-inner {
    opacity: 0;
    transition: opacity 0.15s;
}

#nexus-boot.nb-open .nb-seal {
    opacity: 0;
    transition: opacity 0.3s 0.2s;
}

.nb-door {
    position: fixed;
    top: 0;
    bottom: 0;
    width: 50.5%;
    /* un clic « pour passer » ne doit pas atteindre la page cachée derrière */
    pointer-events: auto;
    background:
        repeating-linear-gradient(180deg, transparent 0 58px, rgba(var(--accent-rgb),0.12) 58px 60px),
        #04090e;
    animation: nb-door-left 0.6s cubic-bezier(0.7, 0, 0.3, 1) both;
}

.nb-door-left {
    left: 0;
    border-right: 2px solid var(--accent);
}

.nb-door-right {
    right: 0;
    border-left: 2px solid var(--accent);
    animation-name: nb-door-right;
}

@keyframes nb-door-left { to { transform: translateX(-101%); } }
@keyframes nb-door-right { to { transform: translateX(101%); } }

@media (max-height: 700px) {
    #nexus-boot .nb-flip { width: 105px; height: 140px; }
    #nexus-boot .nb-log { display: none; }
}

@keyframes nb-fadein {
    from { opacity: 0; transform: translateX(-4px); }
    to   { opacity: 1; transform: translateX(0); }
}

@keyframes nb-blink {
    50% { opacity: 0; }
}

@keyframes nb-fadeout {
    0%   { opacity: 1; }
    100% { opacity: 0; pointer-events: none; }
}

#nexus-boot .nb-skip {
    font-size: 0.66rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #7a9e78;
    text-align: right;
}

@media (prefers-reduced-motion: reduce) {
    #nexus-boot *, #nexus-boot { animation: none !important; transition: none !important; }
    #nexus-boot.nb-done { opacity: 0; transition: opacity 0.2s linear !important; }
}

@media (max-width: 480px) {
    .nb-inner { gap: 1.4rem; }
    .nb-title { font-size: 2.4rem; letter-spacing: 0.22em; }
    .nb-subtitle { letter-spacing: 0.12em; }
    .nb-status-row { gap: 1rem; }
}
`;


const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function prefersReducedMotion() {
    const level = document.documentElement.dataset.motion;
    return level ? level !== 'full' : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function alreadySeen() {
    try {
        return sessionStorage.getItem(CONFIG.storage.bootSeen) === '1';
    } catch {
        return false;
    }
}

function markSeen() {
    try {
        sessionStorage.setItem(CONFIG.storage.bootSeen, '1');
    } catch {
        // stockage indisponible : le boot sera rejoué, sans gravité
    }
}

function buildLoader() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const el = document.createElement('div');
    el.id = 'nexus-boot';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Démarrage de N.E.X.U.S.');
    el.tabIndex = -1;
    el.innerHTML = `
        <div class="nb-inner">
            <div class="nb-hero-image nb-flip" aria-hidden="true" hidden><img alt=""></div>

            <div class="nb-brand">
                <div class="nb-title">N.E.X.U.S.</div>
                <div class="nb-subtitle">Network of Enhanced eXpert Unified Systems</div>
            </div>

            <div class="nb-bar-section">
                <div class="nb-bar-header">
                    <span class="nb-seq-label" id="nb-seq-label">INIT SYSTÈME</span>
                    <span class="nb-pct" id="nb-pct">0%</span>
                </div>
                <div class="nb-bar-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Démarrage">
                    <div class="nb-bar-fill" id="nb-fill"></div>
                    <div class="nb-bar-segments" id="nb-segs"></div>
                </div>
            </div>

            <div class="nb-log-section">
                <div class="nb-log" id="nb-log" aria-hidden="true">
                    <div class="nb-log-line">
                        <span class="nb-log-prefix">&gt;</span>
                        <span class="nb-log-text">En attente de connexion...<span class="nb-cursor"></span></span>
                    </div>
                </div>
            </div>

            <div class="nb-status-row">
                <div class="nb-stat">Accréditation<strong>NIVEAU ${CONFIG.app.clearance}</strong></div>
                <div class="nb-stat">Agents indexés<strong id="nb-agents">—</strong></div>
                <div class="nb-stat">Statut<strong id="nb-status">EN ATTENTE</strong></div>
            </div>
            <p class="nb-skip">Échap, Entrée ou clic pour passer</p>
        </div>
    `;

    const segsEl = el.querySelector('#nb-segs');
    SEQUENCES.forEach(() => {
        const s = document.createElement('div');
        s.className = 'nb-seg';
        segsEl.appendChild(s);
    });

    document.body.prepend(el);
    return el;
}

function setProgress(el, pct) {
    el.querySelector('#nb-fill').style.width = `${pct}%`;
    el.querySelector('#nb-pct').textContent = `${Math.round(pct)}%`;
    el.querySelector('.nb-bar-wrap').setAttribute('aria-valuenow', String(Math.round(pct)));
}

async function playSequences(el, ctx, isSkipped) {
    for (let i = 0; i < SEQUENCES.length; i += 1) {
        if (isSkipped()) return;
        const seq = SEQUENCES[i];

        if (seq.waitData) {
            // Le compteur attend les vraies données (au plus 4 s, sinon valeur attendue)
            ctx.count = await Promise.race([ctx.dataReady, wait(4000).then(() => null)])
                .then(heroes => (Array.isArray(heroes) && heroes.length) || CONFIG.api.maxHeroId)
                .catch(() => CONFIG.api.maxHeroId);
            el.querySelector('#nb-agents').textContent = ctx.count.toLocaleString('fr-FR');
        }

        el.querySelector('#nb-seq-label').textContent = seq.label;
        el.querySelector('#nb-status').textContent = seq.label;

        const line = document.createElement('div');
        line.className = 'nb-log-line nb-ok';
        line.innerHTML = '<span class="nb-log-prefix">&gt;</span><span class="nb-log-text"></span>';
        line.querySelector('.nb-log-text').textContent = seq.msg(ctx);
        el.querySelector('#nb-log').appendChild(line);

        const start = (100 * i) / SEQUENCES.length;
        const end = (100 * (i + 1)) / SEQUENCES.length;
        const steps = 8;
        for (let step = 1; step <= steps; step += 1) {
            if (isSkipped()) return;
            await wait(seq.duration / steps);
            setProgress(el, start + ((end - start) * step) / steps);
        }
        await wait(80);
    }
}

// Portraits qui défilent comme des pages. Sauté s'ils ne sont pas prêts à temps.
async function playFlip(el, dataReady, isSkipped) {
    const heroes = await Promise.race([dataReady, wait(1500)]).catch(() => null);
    const loading = pickFlipPortraits(heroes).map(url => new Promise(resolve => {
        const probe = new Image();
        probe.onload = () => resolve(probe.src);
        probe.onerror = () => resolve(null);
        probe.src = getImageUrl(url);
        // Au plus 800 ms d'attente par portrait
        wait(800).then(() => resolve(null));
    }));
    const ready = (await Promise.all(loading)).filter(Boolean);
    if (ready.length < 4 || isSkipped()) return;

    const frame = el.querySelector('.nb-flip');
    const delays = flipDelays(ready.length);
    frame.hidden = false;
    for (let i = 0; i < ready.length; i += 1) {
        if (isSkipped()) return;
        // Une nouvelle balise relance l'animation de page (l'image est déjà en cache)
        const page = new Image();
        page.alt = '';
        page.src = ready[i];
        frame.replaceChildren(page);
        await wait(delays[i]);
    }
    el.querySelector('.nb-title').classList.add('nb-print');
}

// Fin du démarrage : le sceau se verrouille, les deux portes s'écartent sur la page
async function openDoors(el, isSkipped) {
    el.insertAdjacentHTML('beforeend', `
        <svg class="nb-seal" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" stroke-width="2"/>
            <circle cx="50" cy="50" r="36" stroke-width="6" stroke-dasharray="14 5"/>
            <path d="M35 68 V32 L65 68 V32" stroke-width="6"/>
        </svg>`);
    await wait(400);
    if (isSkipped()) return;
    el.insertAdjacentHTML('afterbegin', '<div class="nb-door nb-door-left"></div><div class="nb-door nb-door-right"></div>');
    el.classList.add('nb-open');
    await wait(600);
}

export async function runLoader({ dataReady = Promise.resolve(null) } = {}) {
    if (alreadySeen()) return;
    markSeen();

    const el = buildLoader();
    const reduced = prefersReducedMotion();
    let skipped = false;
    let resolveSkip;
    const skipPromise = new Promise(resolve => { resolveSkip = resolve; });

    const skip = () => {
        skipped = true;
        resolveSkip();
    };
    const onKey = (e) => {
        // Touche quelconque (hors modificateurs seuls) : la séquence est passée
        if (['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
        e.preventDefault();
        skip();
    };
    document.addEventListener('keydown', onKey);
    el.addEventListener('click', skip);
    el.focus();

    const ctx = { dataReady, count: CONFIG.api.maxHeroId };

    if (reduced) {
        // Mouvement réduit : pas de séquence animée, un état final puis un fondu court
        ctx.count = await Promise.race([dataReady, wait(1500)])
            .then(heroes => (Array.isArray(heroes) && heroes.length) || CONFIG.api.maxHeroId)
            .catch(() => CONFIG.api.maxHeroId);
        el.querySelector('#nb-agents').textContent = ctx.count.toLocaleString('fr-FR');
        el.querySelector('#nb-status').textContent = 'EN LIGNE';
        setProgress(el, 100);
        await Promise.race([wait(500), skipPromise]);
    } else {
        const isSkipped = () => skipped;
        // Séquence bornée : au-delà de 700 ms elle se termine d'elle-même (rideau 500 ms, total ≈ 1,2 s)
        let capped = false;
        const cut = () => skipped || capped;
        const cap = wait(700).then(() => { capped = true; });
        const intro = Promise.all([playSequences(el, ctx, cut), playFlip(el, dataReady, cut)]);
        await Promise.race([intro, skipPromise, cap]);
        if (capped && !skipped) {
            el.querySelector('#nb-agents').textContent = (ctx.count || CONFIG.api.maxHeroId).toLocaleString('fr-FR');
            el.querySelector('#nb-status').textContent = 'SYSTÈME EN LIGNE';
            setProgress(el, 100);
        }
        if (!skipped) await Promise.race([openDoors(el, isSkipped), skipPromise]);
    }

    document.removeEventListener('keydown', onKey);
    if (skipped || reduced) {
        el.style.animationDuration = '0.2s';
        el.classList.add('nb-done');
        await wait(220);
    }
    el.remove();
}
