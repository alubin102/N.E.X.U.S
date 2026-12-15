import { STAT_KEYS, STAT_SHORT, STAT_LABELS } from '../services/heroStats.js';

// Radar hexagonal en SVG, fait main. Une ou plusieurs séries superposées (Versus).
// Purement décoratif pour les lecteurs d'écran (aria-hidden) : les valeurs sont
// toujours fournies à côté sous forme de liste ou de tableau.

const SIZE = 320;
const CENTER = SIZE / 2;
const RADIUS = 110;

function point(index, value) {
    const angle = (-90 + index * 60) * (Math.PI / 180);
    const r = (RADIUS * Math.max(0, Math.min(100, value))) / 100;
    return [CENTER + r * Math.cos(angle), CENTER + r * Math.sin(angle)];
}

const fmt = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;

function ring(value) {
    return STAT_KEYS.map((_, i) => fmt(point(i, value))).join(' ');
}

// series : [{ stats, color, label }]
// Marqueurs distincts par série : l'information ne repose pas sur la couleur seule
function marker(kind, x, y) {
    const cx = x.toFixed(1);
    const cy = y.toFixed(1);
    if (kind === 'square') return `<rect class="radar-dot" x="${(x - 3.5).toFixed(1)}" y="${(y - 3.5).toFixed(1)}" width="7" height="7"/>`;
    if (kind === 'triangle') return `<polygon class="radar-dot" points="${cx},${(y - 4.5).toFixed(1)} ${(x + 4.2).toFixed(1)},${(y + 3.4).toFixed(1)} ${(x - 4.2).toFixed(1)},${(y + 3.4).toFixed(1)}"/>`;
    if (kind === 'diamond') return `<polygon class="radar-dot" points="${cx},${(y - 5).toFixed(1)} ${(x + 5).toFixed(1)},${cy} ${cx},${(y + 5).toFixed(1)} ${(x - 5).toFixed(1)},${cy}"/>`;
    return `<circle class="radar-dot" cx="${cx}" cy="${cy}" r="3.5"/>`;
}

// interactive : axes focalisables (valeur et rang dans le nom accessible), infobulle décrite par #radar-tip.
// ranks : { clé: { value, rank, total } } ; average : statistiques moyennes tracées en pointillé.
export function renderRadar(series, { showValues = series.length === 1, className = '', interactive = false, ranks = null, average = null } = {}) {
    const grid = [25, 50, 75, 100].map(v => `<polygon class="radar-ring" points="${ring(v)}"/>`).join('');
    const axes = STAT_KEYS.map((_, i) => {
        const [x, y] = point(i, 100);
        return `<line class="radar-axis" x1="${CENTER}" y1="${CENTER}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
    }).join('');

    const labels = STAT_KEYS.map((key, i) => {
        const [x, y] = point(i, 126);
        const anchor = Math.abs(x - CENTER) < 4 ? 'middle' : (x > CENTER ? 'start' : 'end');
        const value = showValues ? (series[0]?.stats?.[key] ?? 0) : null;
        return `
            <text class="radar-label" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle">
                <tspan>${STAT_SHORT[key]}</tspan>${value !== null ? `<tspan class="radar-label-value" dx="5">${value}</tspan>` : ''}
            </text>`;
    }).join('');

    const shapes = series.map((s, index) => {
        const pts = STAT_KEYS.map((key, i) => point(i, s.stats?.[key] || 0));
        return `
            <g class="radar-series" style="--series-color:${s.color}; --series-index:${index}${s.dash ? `; --series-dash:${s.dash}` : ''}">
                <polygon class="radar-shape" points="${pts.map(fmt).join(' ')}"/>
                ${pts.map(([x, y]) => marker(s.marker || 'circle', x, y)).join('')}
            </g>`;
    }).join('');

    const avg = average ? `
            <g class="radar-series radar-average" style="--series-color:var(--text-muted)" hidden>
                <polygon class="radar-shape" points="${STAT_KEYS.map((key, i) => fmt(point(i, average[key] || 0))).join(' ')}"/>
            </g>` : '';

    const hits = interactive ? STAT_KEYS.map((key, i) => {
        const [x, y] = point(i, 100);
        const [vx, vy] = point(i, series[0]?.stats?.[key] || 0);
        const info = ranks?.[key];
        const label = `${STAT_LABELS[key]} ${info?.value ?? 0} sur 100${info ? `, rang ${info.rank} sur ${info.total}` : ''}`;
        return `
            <g class="radar-hit" role="img" tabindex="${i === 0 ? 0 : -1}" data-axis="${key}" data-x="${vx.toFixed(1)}" data-y="${vy.toFixed(1)}"
               aria-label="${label}" aria-describedby="radar-tip">
                <line class="radar-hit-line" x1="${CENTER}" y1="${CENTER}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>
                <circle class="radar-hit-dot" cx="${vx.toFixed(1)}" cy="${vy.toFixed(1)}" r="9"/>
            </g>`;
    }).join('') : '';

    const attrs = interactive
        ? 'role="group" aria-label="Radar des statistiques : flèches gauche et droite pour passer d\'un axe à l\'autre"'
        : 'aria-hidden="true"';
    return `
        <svg class="radar ${className}${interactive ? ' radar-interactive' : ''}" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" ${attrs} focusable="false">
            <g class="radar-grid">${grid}${axes}</g>
            ${avg}
            ${shapes}
            ${labels}
            ${hits}
        </svg>`;
}

export { STAT_LABELS };
