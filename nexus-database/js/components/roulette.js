import Utils from '../services/Utils.js';
import { heroImageSrc } from './heroCard.js';
import { announce } from './toast.js';
import { isFull, animate } from '../services/motion.js';
import { themeKey } from '../data/publishers.mjs';

// Roulette « Héros aléatoire » : le héros est tiré avant l'animation (crypto), puis une
// colonne de portraits défile et s'arrête dessus. En niveau réduit ou nul : ouverture directe.

const ITEM = 180;      // hauteur d'un portrait dans la colonne
const WINDOW = 360;    // hauteur visible
const COUNT = 24;
const SPIN_MS = 2400;
const esc = Utils.escapeHtml;

function randomIndex(max) {
    const buffer = new Uint32Array(1);
    // rejet des valeurs qui biaiseraient le modulo
    const limit = Math.floor(0x100000000 / max) * max;
    do { crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
    return buffer[0] % max;
}

export function pickRandom(list) {
    return list[randomIndex(list.length)];
}

export function spinRoulette(heroes, opener) {
    const winner = pickRandom(heroes);
    announce(`Héros tiré : ${winner.name}`);
    const open = () => { window.location.hash = `#/hero/${winner.id}`; };
    if (!isFull()) { open(); return; }

    const strip = Array.from({ length: COUNT - 1 }, () => pickRandom(heroes));
    strip.push(winner);
    const theme = themeKey(winner.publisher) || 'core';

    const overlay = document.createElement('div');
    overlay.className = `roulette roulette-${theme}`;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Tirage au sort du héros');
    overlay.tabIndex = -1;
    overlay.innerHTML = `
        <div class="roulette-window" style="--roulette-h:${WINDOW}px; --roulette-item:${ITEM}px">
            <ol class="roulette-strip">${strip.map(h => `
                <li><img src="${esc(heroImageSrc(h))}" alt="" width="135" height="180" decoding="async"></li>`).join('')}
            </ol>
            <span class="roulette-mark" aria-hidden="true"></span>
        </div>
        <p class="roulette-name" aria-hidden="true"></p>
        <p class="roulette-hint">Échap ou clic pour passer</p>`;
    document.body.appendChild(overlay);
    overlay.focus();

    let finished = false;
    const done = (go) => {
        if (finished) return;
        finished = true;
        document.removeEventListener('keydown', onKey, true);
        overlay.remove();
        if (go) open(); else opener?.focus();
    };
    const onKey = (e) => {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); done(true); }
        else if (e.key === 'Tab') e.preventDefault();
    };
    document.addEventListener('keydown', onKey, true);
    overlay.addEventListener('click', () => done(true));

    const strip$ = overlay.querySelector('.roulette-strip');
    const final = (COUNT - 1) * ITEM - (WINDOW - ITEM) / 2;
    const spin = animate(strip$, [{ transform: 'translateY(0)' }, { transform: `translateY(${-final}px)` }], {
        duration: SPIN_MS, easing: 'cubic-bezier(0.1, 0.8, 0.2, 1)', fill: 'forwards'
    });
    spin.finished.then(() => {
        if (finished) return;
        overlay.querySelector('.roulette-name').textContent = winner.name;
        overlay.classList.add('is-landed');
        setTimeout(() => done(true), 750);
    }).catch(() => done(true));
}
