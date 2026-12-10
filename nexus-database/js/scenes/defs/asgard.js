import { createScene } from '../engine.js';
import { linear, stars, mountains } from '../svgkit.js';
import { twinkle } from '../particles.js';

// Asgard : aurore boréale ondulante, pont arc-en-ciel stylisé en perspective, étoiles.
const scene = createScene({
    key: 'asgard',
    label: 'Asgard',
    background: 'linear-gradient(180deg, #02030c 0%, #0a1230 45%, #142048 75%, #05060f 100%)',
    veil: 'rgba(4, 6, 16, 0.55)',
    layers: [
        {
            depth: 0.04,
            svg: (rand) => `
                <defs>
                    ${linear('as-aur1', [[0, '#3dffb0', 0], [0.4, '#3dffb0', 0.45], [1, '#7a5cff', 0]])}
                    ${linear('as-aur2', [[0, '#7a5cff', 0], [0.5, '#4ad9ff', 0.4], [1, '#3dffb0', 0]])}
                </defs>
                ${stars(rand, 90, { color: '#e8eeff', maxY: 520 })}
                <!-- Pas de filtre de flou (trop coûteux une fois animé) : bandes empilées à faible opacité -->
                <g>
                    ${[0, 18, 36].map((dy, i) => `<path class="aurora" d="M-100 ${260 + dy} C150 ${120 + dy} 350 ${300 + dy} 600 ${170 + dy} C850 ${40 + dy} 1000 ${240 + dy} 1300 ${130 + dy} L1300 ${330 - dy} C1000 ${420 - dy} 850 ${230 - dy} 600 ${360 - dy} C350 ${480 - dy} 150 ${300 - dy} -100 ${420 - dy} Z" fill="url(#as-aur1)" opacity="${0.45 - i * 0.1}"/>`).join('')}
                    ${[0, 16].map((dy, i) => `<path class="aurora aurora-2" d="M-100 ${180 + dy} C200 ${60 + dy} 380 ${200 + dy} 640 ${110 + dy} C880 ${30 + dy} 1060 ${160 + dy} 1300 ${80 + dy} L1300 ${210 - dy} C1060 ${300 - dy} 880 ${160 - dy} 640 ${250 - dy} C380 ${350 - dy} 200 ${220 - dy} -100 ${300 - dy} Z" fill="url(#as-aur2)" opacity="${0.5 - i * 0.15}"/>`).join('')}
                </g>`
        },
        {
            depth: 0.2,
            svg: (rand) => mountains(rand, { minY: 470, maxY: 600, peaks: 6, color: '#0b1128', jag: 0.6 })
        },
        {
            depth: 0.4,
            svg: () => {
                const colors = ['#ff5a5a', '#ffb84a', '#ffee5a', '#5aff8a', '#5ab8ff', '#9a6aff'];
                return `
                    <g opacity="0.85">
                        ${colors.map((c, i) => `<path d="M${560 + i * 14} 560 L${-60 + i * 70} 820 L${-20 + i * 70} 820 L${572 + i * 14} 560 Z" fill="${c}" opacity="0.55"/>`).join('')}
                    </g>
                    <g fill="#d6c27a">
                        <rect x="620" y="420" width="20" height="140"/><rect x="660" y="380" width="26" height="180"/><rect x="706" y="440" width="18" height="120"/>
                        <path d="M655 380 L673 330 L691 380 Z"/>
                    </g>`;
            }
        }
    ],
    particles: twinkle({ count: 70, colors: ['#ffffff', '#c8d6ff', '#b8ffe0'], maxY: 0.6 })
});

export const { key, label, mount, unmount } = scene;
export default scene;
