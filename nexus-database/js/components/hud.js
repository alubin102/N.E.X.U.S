import { isMotionFull } from '../services/prefs.js';

// Habillage tête haute : cadres d'angle, coordonnées qui défilent, « LIAISON SAT »
// et horloge. Purement décoratif (aria-hidden) ; une seule minuterie met aussi à
// jour toutes les horloges de la page ([data-clock]).

let coords = { lat: 48.8566, lon: 2.3522 };

function dms(value, pos, neg) {
    const hemi = value >= 0 ? pos : neg;
    const abs = Math.abs(value);
    const deg = Math.floor(abs);
    const minFloat = (abs - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = Math.floor((minFloat - min) * 60);
    return `${String(deg).padStart(2, '0')}°${String(min).padStart(2, '0')}'${String(sec).padStart(2, '0')}"${hemi}`;
}

function timeString(date = new Date()) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function mountHud() {
    if (document.getElementById('hud')) return;
    const hud = document.createElement('div');
    hud.id = 'hud';
    hud.className = 'hud';
    hud.setAttribute('aria-hidden', 'true');
    hud.innerHTML = `
        <span class="hud-corner hud-tl"></span>
        <span class="hud-corner hud-tr"></span>
        <span class="hud-corner hud-bl"></span>
        <span class="hud-corner hud-br"></span>
        <div class="hud-readout hud-left">
            <span class="hud-coords">${dms(coords.lat, 'N', 'S')} ${dms(coords.lon, 'E', 'O')}</span>
        </div>
        <div class="hud-readout hud-right">
            <span class="hud-link"><span class="hud-dot"></span>LIAISON SAT</span>
            <span data-clock>${timeString()}</span>
        </div>`;
    document.body.appendChild(hud);

    const coordsEl = hud.querySelector('.hud-coords');
    let drift = { lat: 0.0021, lon: -0.0034 };
    let lastClock = 0;
    let lastCoords = 0;

    const tick = (now) => {
        requestAnimationFrame(tick);
        if (document.hidden) return;
        if (now - lastClock >= 1000) {
            lastClock = now;
            const text = timeString();
            document.querySelectorAll('[data-clock]').forEach(el => {
                el.textContent = text;
                if (el.tagName === 'TIME') el.dateTime = new Date().toISOString();
            });
        }
        // Coordonnées : dérive continue en animation complète, sinon une fois par seconde
        const interval = isMotionFull() ? 120 : 1000;
        if (now - lastCoords >= interval) {
            lastCoords = now;
            if (Math.random() < 0.02) {
                drift = { lat: (Math.random() - 0.5) * 0.008, lon: (Math.random() - 0.5) * 0.012 };
            }
            coords = {
                lat: Math.max(-80, Math.min(80, coords.lat + drift.lat)),
                lon: ((coords.lon + drift.lon + 540) % 360) - 180
            };
            coordsEl.textContent = `${dms(coords.lat, 'N', 'S')} ${dms(coords.lon, 'E', 'O')}`;
        }
    };
    requestAnimationFrame(tick);
}
