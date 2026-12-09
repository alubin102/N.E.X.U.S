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
        const [, resource = null, id = null, verb = null] = path.toLowerCase().split('/');

        const queryParams = {};
        new URLSearchParams(queryString).forEach((value, key) => {
            queryParams[key] = value;
        });

        return { resource: resource || null, id: id || null, verb: verb || null, queryParams };
    },

    plural(count, singular, pluralForm = `${singular}s`) {
        return `${count.toLocaleString('fr-FR')} ${count > 1 ? pluralForm : singular}`;
    }
};

export default Utils;
