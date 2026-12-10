import { getPrefs } from './prefs.js';

// Petits sons synthétisés (WebAudio, aucun fichier audio). Désactivés par défaut :
// l'opérateur les active dans la console. Le contexte audio n'est créé qu'au
// premier son joué, donc après un geste de l'utilisateur.

let ctx = null;
let master = null;

function audio() {
    if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = 0.18;
        master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}

// Une note : oscillateur + enveloppe courte
function tone({ freq, to = freq, type = 'square', start = 0, duration = 0.06, volume = 0.6 }) {
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
}

const SOUNDS = {
    click: () => tone({ freq: 1320, duration: 0.03, volume: 0.35 }),
    nav: () => {
        tone({ freq: 660, duration: 0.04, volume: 0.3 });
        tone({ freq: 990, start: 0.045, duration: 0.05, volume: 0.3 });
    },
    open: () => {
        tone({ freq: 440, to: 880, type: 'sawtooth', duration: 0.12, volume: 0.25 });
        tone({ freq: 1760, start: 0.13, duration: 0.04, volume: 0.25 });
    },
    favOn: () => {
        tone({ freq: 784, duration: 0.06, type: 'triangle' });
        tone({ freq: 1175, start: 0.07, duration: 0.09, type: 'triangle' });
    },
    favOff: () => tone({ freq: 700, to: 350, type: 'triangle', duration: 0.14 }),
    error: () => tone({ freq: 180, to: 120, type: 'sawtooth', duration: 0.22, volume: 0.4 }),
    alert: () => {
        for (let i = 0; i < 4; i++) {
            tone({ freq: 520, to: 980, type: 'sawtooth', start: i * 0.5, duration: 0.45, volume: 0.25 });
        }
    }
};

export function play(name) {
    if (!getPrefs().sound) return;
    const sound = SOUNDS[name];
    if (!sound || !audio()) return;
    try {
        sound();
    } catch {
        // contexte audio refusé par le navigateur : silence
    }
}
