import CONFIG from './config.js';

// Écran de boot. Les textes sont liés aux vraies données (nombre de dossiers,
// niveau d'accréditation). Il est passable (Échap, Entrée, clic) et ne s'affiche
// qu'une fois par session.
const SEQUENCES = [
    { label: 'INIT SYSTÈME', msg: () => 'Initialisation des protocoles de sécurité...', duration: 180 },
    { label: `AUTH NIVEAU ${CONFIG.app.clearance}`, msg: () => 'Vérification des accréditations opérateur...', duration: 160 },
    { label: 'ACCÈS BASE DE DONNÉES', msg: () => 'Connexion aux serveurs NEXUS, canal chiffré...', duration: 200 },
    { label: 'CHARGEMENT AGENTS', msg: ({ count }) => `Récupération des dossiers classifiés (${count.toLocaleString('fr-FR')} entrées)...`, duration: 240, waitData: true },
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
}

.nb-title {
    font-family: 'Bebas Neue', Impact, sans-serif;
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
        #4a9632 0, #4a9632 9px,
        #3a7828 9px, #3a7828 18px
    );
    transition: width 0.08s linear;
    position: relative;
}

.nb-bar-fill::after {
    content: '';
    position: absolute;
    top: 0; right: 0;
    width: 6px; height: 100%;
    background: #9de87a;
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
        if (e.key === 'Escape' || e.key === 'Enter') {
            e.preventDefault();
            skip();
        }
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
        await Promise.race([playSequences(el, ctx, () => skipped), skipPromise]);
        if (!skipped) await Promise.race([wait(400), skipPromise]);
    }

    document.removeEventListener('keydown', onKey);
    if (skipped || reduced) el.style.animationDuration = '0.2s';
    el.classList.add('nb-done');
    await wait(skipped || reduced ? 220 : 650);
    el.remove();
}
