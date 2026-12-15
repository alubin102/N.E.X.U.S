// Interactions du radar de la fiche : infobulle au survol et au focus d'un axe,
// flèches du clavier pour passer d'un axe à l'autre, moyenne de l'univers en pointillé.
export function mountRadarInteractions(wrap) {
    const svg = wrap?.querySelector('.radar-interactive');
    const tip = wrap?.querySelector('#radar-tip');
    if (!svg || !tip) return () => {};
    const hits = [...svg.querySelectorAll('.radar-hit')];

    const show = (hit) => {
        tip.textContent = hit.getAttribute('aria-label');
        tip.hidden = false;
        const box = svg.getBoundingClientRect();
        const scale = box.width / 320;
        const wrapBox = wrap.getBoundingClientRect();
        tip.style.left = `${box.left - wrapBox.left + Number(hit.dataset.x) * scale}px`;
        tip.style.top = `${box.top - wrapBox.top + Number(hit.dataset.y) * scale - 14}px`;
        hits.forEach(h => h.classList.toggle('is-active', h === hit));
    };
    const hide = () => { tip.hidden = true; hits.forEach(h => h.classList.remove('is-active')); };
    const focusAxis = (index) => {
        const next = hits[(index + hits.length) % hits.length];
        hits.forEach(h => { h.tabIndex = h === next ? 0 : -1; });
        next.focus();
    };

    hits.forEach((hit, i) => {
        hit.addEventListener('pointerenter', () => show(hit));
        hit.addEventListener('pointerleave', () => { if (document.activeElement !== hit) hide(); });
        hit.addEventListener('focus', () => show(hit));
        hit.addEventListener('blur', hide);
        hit.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); focusAxis(i + 1); }
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); focusAxis(i - 1); }
            else if (e.key === 'Escape') hide();
        });
    });

    const toggle = wrap.querySelector('[data-radar-average]');
    const average = svg.querySelector('.radar-average');
    toggle?.addEventListener('click', () => {
        const on = toggle.getAttribute('aria-pressed') !== 'true';
        toggle.setAttribute('aria-pressed', String(on));
        if (average) average.hidden = !on;
    });
    return () => {};
}
