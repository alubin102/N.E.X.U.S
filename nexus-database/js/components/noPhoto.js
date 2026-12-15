// Image de secours locale, un avatar par thème : silhouette + « DOSSIER SANS PHOTO ».
//  core   : motif de HUD (coins et grille phosphore)
//  marvel : trame de points, contour d'encre noir
//  dc     : grille tactique cyan
const frame = (bg, accent, label, extra) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
<rect width="300" height="400" fill="${bg}"/>${extra}
<path d="M150 92c-30 0-50 24-50 56 0 22 9 40 23 50-40 10-68 40-73 86l-2 26h204l-2-26c-5-46-33-76-73-86 14-10 23-28 23-50 0-32-20-56-50-56z" fill="${bg}" stroke="${accent}" stroke-opacity=".7" stroke-width="3"/>
<rect x="36" y="318" width="228" height="44" fill="#04090e" stroke="${accent}" stroke-width="2"/>
<text x="150" y="346" fill="${accent}" font-family="monospace" font-size="15" font-weight="700" letter-spacing="2" text-anchor="middle">${label}</text>
</svg>`;

const CORNERS = (c) => `<path d="M20 20h30M20 20v30M280 20h-30M280 20v30M20 380h30M20 380v-30M280 380h-30M280 380v-30" stroke="${c}" stroke-width="3" fill="none"/>`;

const SVGS = {
    core: frame('#06110b', '#7ccc5a', 'DOSSIER SANS PHOTO',
        `<g stroke="#7ccc5a" stroke-opacity=".14"><path d="M0 100H300M0 200H300M0 300H300M75 0V400M150 0V400M225 0V400"/></g>${CORNERS('#7ccc5a')}`),
    marvel: frame('#1a0a0d', '#ff4b52', 'DOSSIER SANS PHOTO',
        `<defs><pattern id="d" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.6" fill="#ff4b52" fill-opacity=".35"/></pattern></defs><rect width="300" height="400" fill="url(#d)"/><rect x="3" y="3" width="294" height="394" fill="none" stroke="#000" stroke-width="6"/>`),
    dc: frame('#050d1a', '#4aa3ff', 'DOSSIER SANS PHOTO',
        `<g stroke="#4aa3ff" stroke-opacity=".2"><path d="M0 50H300M0 100H300M0 150H300M0 200H300M0 250H300M0 300H300M0 350H300M50 0V400M100 0V400M150 0V400M200 0V400M250 0V400"/></g><path d="M0 250H300" stroke="#9fe8ff" stroke-opacity=".6"/>${CORNERS('#9fe8ff')}`)
};

const toUri = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
export const NO_PHOTOS = Object.fromEntries(Object.entries(SVGS).map(([key, svg]) => [key, toUri(svg)]));
export const NO_PHOTO = NO_PHOTOS.core;

// Avatar de secours selon l'habillage de l'élément (carte ou fiche Marvel / DC)
export function noPhotoFor(el) {
    if (el?.closest?.('.theme-marvel, .tile-marvel')) return NO_PHOTOS.marvel;
    if (el?.closest?.('.theme-dc, .tile-dc')) return NO_PHOTOS.dc;
    const universe = document.documentElement.dataset.universe;
    return NO_PHOTOS[universe] || NO_PHOTO;
}
