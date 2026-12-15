const HTML_ESCAPES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
};

const Utils = {
    // Échappe tout ce qui est injecté dans du HTML, texte comme attributs
    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text).replace(/[&<>"']/g, char => HTML_ESCAPES[char]);
    },

    // Générateur pseudo-aléatoire reproductible (mulberry32)
    seededRandom(seed) {
        let a = seed >>> 0;
        return () => {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    },

    // Graine du jour (AAAAMMJJ, heure locale) : même tirage toute la journée
    daySeed(date = new Date()) {
        return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    },

    debounce(fn, delay) {
        let timeoutId;
        const debounced = (...args) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn(...args), delay);
        };
        debounced.cancel = () => clearTimeout(timeoutId);
        return debounced;
    },

    paginate(items, page = 1, pageSize = 10) {
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        return {
            items: items.slice(start, end),
            totalPages: Math.ceil(items.length / pageSize),
            currentPage: page,
            totalItems: items.length
        };
    },

    // Minuscules, sans accents ni ponctuation superflue : sert à la recherche
    normalizeText(text) {
        return String(text || '')
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .toLowerCase()
            .trim();
    },

    parseRequestURL(hash = location.hash) {
        const url = hash.slice(1) || '/';
        const [path, queryString = ''] = url.split('?');
        const [, resource = null, id = null, verb = null, ...rest] = path.toLowerCase().split('/');

        const queryParams = {};
        new URLSearchParams(queryString).forEach((value, key) => {
            queryParams[key] = value;
        });

        return { resource: resource || null, id: id || null, verb: verb || null, rest: rest.filter(Boolean), queryParams };
    },

    plural(count, singular, pluralForm = `${singular}s`) {
        return `${count.toLocaleString('fr-FR')} ${count > 1 ? pluralForm : singular}`;
    }
};

export default Utils;
