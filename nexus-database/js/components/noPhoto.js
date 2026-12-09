// Image de secours locale, au thème du terminal : silhouette + « DOSSIER SANS PHOTO »
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
<rect width="300" height="400" fill="#06110b"/>
<g stroke="#7ccc5a" stroke-opacity=".14">
<path d="M0 100H300M0 200H300M0 300H300M75 0V400M150 0V400M225 0V400"/>
</g>
<path d="M150 92c-30 0-50 24-50 56 0 22 9 40 23 50-40 10-68 40-73 86l-2 26h204l-2-26c-5-46-33-76-73-86 14-10 23-28 23-50 0-32-20-56-50-56z" fill="#0f2416" stroke="#7ccc5a" stroke-opacity=".55" stroke-width="2"/>
<rect x="36" y="318" width="228" height="44" fill="#04090e" stroke="#7ccc5a" stroke-width="2"/>
<text x="150" y="346" fill="#7ccc5a" font-family="monospace" font-size="15" font-weight="700" letter-spacing="2" text-anchor="middle">DOSSIER SANS PHOTO</text>
<path d="M20 20h30M20 20v30M280 20h-30M280 20v30M20 380h30M20 380v-30M280 380h-30M280 380v-30" stroke="#7ccc5a" stroke-width="3" fill="none"/>
</svg>`;

export const NO_PHOTO = `data:image/svg+xml,${encodeURIComponent(SVG)}`;
