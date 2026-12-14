// Normalisation du champ « publisher » de SuperHero API.
// L'API y place parfois un alias du personnage (Batgirl → « Oracle »). Ce module est
// partagé entre le script de génération de data/heroes.json et l'application.

export const OTHER_PUBLISHER = 'Autre';

// Vrais éditeurs ou ayants droit présents dans la base
export const KNOWN_PUBLISHERS = [
    'Marvel Comics',
    'DC Comics',
    'Dark Horse Comics',
    'Image Comics',
    'Wildstorm',
    'Icon Comics',
    'IDW Publishing',
    'NBC - Heroes',
    'George Lucas',
    'Star Trek',
    'SyFy',
    'HarperCollins',
    'Shueisha',
    'ABC Studios',
    'Team Epic TV',
    'Sony Pictures',
    'Universal Studios',
    'Hanna-Barbera',
    'South Park',
    'J. K. Rowling',
    'J. R. R. Tolkien',
    'Titan Books',
    'Rebellion',
    'Microsoft'
];

const KNOWN = new Set(KNOWN_PUBLISHERS);

// Alias rencontrés dans le champ publisher → éditeur réel du personnage
const ALIAS_PUBLISHERS = {
    'Marvel Comics': [
        'Sharon Carter', 'Archangel', 'Tempest', 'Giant-Man', 'Toxin', 'Angel', 'Goliath',
        'Captain Marvel', 'Binary', 'Vertigo II', 'Meltdown', 'Boom-Boom', 'Gemini V',
        'Evil Deadpool', 'Deadpool', 'Ant-Man', 'Atlas', 'Hawkeye', 'Phoenix', 'Jean Grey',
        'Power Woman', 'Iron Lad', 'Power Man', 'Luke Cage', 'She-Thing', 'Ms Marvel II',
        'Speedball', 'Penance II', 'Spider-Carnage', 'Scarlet Spider', 'Venom III',
        'Scorpion', 'Angel Salvadore', 'Rune King Thor', 'Warpath', 'Thunderbird II',
        'Anti-Venom', 'Blaquesmith', 'Vindicator II', 'Anti-Vision'
    ],
    'DC Comics': [
        'Oracle', 'Hawkfire', 'Huntress', 'Misfit', 'Spoiler', 'Nightwing', 'Batgirl',
        'Batgirl III', 'Batgirl V', 'Batman II', 'Robin II', 'Robin III', 'Red Hood',
        'Red Robin', 'Speedy', 'Arsenal', 'Spectre', 'Aztar', 'Black Racer', 'Speed Demon',
        'Impulse', 'Flash IV', 'Liberty Belle II', 'Superman Prime One-Million'
    ]
};

const ALIAS_INDEX = new Map(
    Object.entries(ALIAS_PUBLISHERS).flatMap(([publisher, aliases]) =>
        aliases.map(alias => [alias.toLowerCase(), publisher])
    )
);

// Indices d'univers quand ni l'éditeur ni l'alias ne suffisent
const UNIVERSE_HINTS = [
    { publisher: 'Marvel Comics', pattern: /\b(x-men|avengers|s\.?h\.?i\.?e\.?l\.?d|fantastic four|thunderbolts|alpha flight|new warriors|x-force|asgard|wakanda|hydra)\b/i },
    { publisher: 'DC Comics', pattern: /\b(justice league|batman family|teen titans|birds of prey|green lantern|gotham|metropolis|krypton|flash family|apokolips|legion of super-heroes)\b/i }
];

export function normalizePublisher(raw, context = {}) {
    const value = typeof raw === 'string' ? raw.trim() : '';

    if (KNOWN.has(value)) return value;

    const fromAlias = ALIAS_INDEX.get(value.toLowerCase());
    if (fromAlias) return fromAlias;

    const haystack = [context.groupAffiliation, context.base, context.placeOfBirth]
        .filter(Boolean)
        .join(' ');
    const hint = UNIVERSE_HINTS.find(({ pattern }) => pattern.test(haystack));
    if (hint) return hint.publisher;

    return OTHER_PUBLISHER;
}

// Version pour une réponse brute de l'API (utilisée par les scripts)
export function normalizeApiHeroPublisher(apiHero) {
    return normalizePublisher(apiHero?.biography?.publisher, {
        groupAffiliation: apiHero?.connections?.['group-affiliation'],
        base: apiHero?.work?.base,
        placeOfBirth: apiHero?.biography?.['place-of-birth']
    });
}

// Habillage propre à un éditeur (fiche, cartes, Versus) ; les autres gardent le style N.E.X.U.S.
export function themeKey(publisher) {
    if (publisher === 'Marvel Comics') return 'marvel';
    if (publisher === 'DC Comics') return 'dc';
    return '';
}

export function themeClass(publisher) {
    const key = themeKey(publisher);
    return key ? `theme-${key}` : '';
}
