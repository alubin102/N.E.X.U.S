import { play } from '../services/sound.js';
import { announce } from './toast.js';

// Code Konami (↑ ↑ ↓ ↓ ← → ← → B A) : « ALERTE ROUGE » pendant 10 secondes.

const SEQUENCE = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const DURATION = 10000;

let timer = 0;

export function triggerRedAlert() {
    const root = document.documentElement;
    clearTimeout(timer);
    let banner = document.getElementById('red-alert');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'red-alert';
        banner.className = 'red-alert';
        banner.setAttribute('aria-hidden', 'true');
        banner.innerHTML = `
            <div class="red-alert-band">
                <strong>ALERTE ROUGE</strong>
                <span>Brèche de niveau Oméga · tous les agents en position</span>
            </div>`;
        document.body.appendChild(banner);
    }
    root.dataset.alert = 'red';
    announce('Alerte rouge déclenchée pendant 10 secondes.');
    play('alert');
    timer = setTimeout(() => {
        delete root.dataset.alert;
        banner.remove();
        announce('Fin de l\'alerte rouge.');
    }, DURATION);
}

export function setupKonami() {
    let position = 0;
    document.addEventListener('keydown', (e) => {
        if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
        const key = e.key.toLowerCase();
        if (key === SEQUENCE[position]) {
            position += 1;
        } else if (key === 'arrowup') {
            // « ↑ ↑ ↑ » : on garde les deux derniers
            position = position === 2 ? 2 : 1;
        } else {
            position = 0;
        }
        if (position === SEQUENCE.length) {
            position = 0;
            triggerRedAlert();
        }
    });
}
