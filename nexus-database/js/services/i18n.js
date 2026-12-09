// Traductions des valeurs brutes de SuperHero API et conversion des unités.
// Les valeurs inconnues restent en anglais plutôt que d'être mal traduites.

const UNKNOWN = 'Non renseigné';

const ALIGNMENTS = {
    good: 'Héros',
    bad: 'Vilain',
    neutral: 'Neutre'
};

const GENDERS = {
    male: 'Homme',
    female: 'Femme'
};

const COLORS = {
    blue: 'Bleu',
    brown: 'Brun',
    bown: 'Brun',
    brownn: 'Brun',
    green: 'Vert',
    red: 'Rouge',
    black: 'Noir',
    yellow: 'Jaune',
    white: 'Blanc',
    grey: 'Gris',
    gray: 'Gris',
    hazel: 'Noisette',
    purple: 'Violet',
    violet: 'Violet',
    gold: 'Doré',
    amber: 'Ambre',
    silver: 'Argenté',
    indigo: 'Indigo',
    blond: 'Blond',
    'strawberry blond': 'Blond vénitien',
    auburn: 'Auburn',
    orange: 'Orange',
    pink: 'Rose',
    magenta: 'Magenta',
    'no hair': 'Chauve',
    'yellow (without irises)': 'Jaune (sans iris)'
};

const RACES = {
    human: 'Humain',
    mutant: 'Mutant',
    'god / eternal': 'Dieu / Éternel',
    'human / radiation': 'Humain / Irradié',
    cyborg: 'Cyborg',
    android: 'Androïde',
    symbiote: 'Symbiote',
    alien: 'Extraterrestre',
    kryptonian: 'Kryptonien',
    demon: 'Démon',
    atlantean: 'Atlante',
    asgardian: 'Asgardien',
    'cosmic entity': 'Entité cosmique',
    inhuman: 'Inhumain',
    animal: 'Animal',
    'new god': 'Nouveau Dieu',
    'human / altered': 'Humain / Modifié',
    vampire: 'Vampire',
    metahuman: 'Métahumain',
    amazon: 'Amazone',
    'human / cosmic': 'Humain / Cosmique',
    'demi-god': 'Demi-dieu',
    eternal: 'Éternel',
    'frost giant': 'Géant des glaces',
    'human / clone': 'Humain / Clone',
    clone: 'Clone',
    zombie: 'Zombie',
    gorilla: 'Gorille',
    planet: 'Planète'
};

const isEmpty = (value) => value === null || value === undefined || value === '' || value === '-' || value === 'null';

function translateWith(table, value) {
    if (isEmpty(value)) return UNKNOWN;
    const key = String(value).trim().toLowerCase();
    return table[key] || String(value);
}

export function translateAlignment(value) {
    return translateWith(ALIGNMENTS, value);
}

export function translateGender(value) {
    return translateWith(GENDERS, value);
}

export function translateRace(value) {
    return translateWith(RACES, value);
}

// Gère les couleurs composées (« Yellow / Red »)
export function translateColor(value) {
    if (isEmpty(value)) return UNKNOWN;
    const whole = COLORS[String(value).trim().toLowerCase()];
    if (whole) return whole;
    return String(value)
        .split('/')
        .map(part => translateWith(COLORS, part.trim()))
        .join(' / ');
}

// Classe CSS d'alignement (liseré des cartes, badge)
export function alignmentKey(value) {
    const key = String(value || '').toLowerCase();
    return ALIGNMENTS[key] ? key : 'neutral';
}

// « 203 cm » → « 2,03 m » ; « 0 cm » ou absent → inconnu
export function formatHeight(metric) {
    const match = String(metric || '').match(/([\d.,]+)\s*(cm|meters?|m)\b/i);
    if (!match) return UNKNOWN;
    let cm = parseFloat(match[1].replace(',', '.'));
    if (/^m/i.test(match[2])) cm *= 100;
    if (!cm) return UNKNOWN;
    return cm >= 100
        ? `${(cm / 100).toFixed(2).replace('.', ',')} m`
        : `${Math.round(cm)} cm`;
}

// « 441 kg » → « 441 kg » ; « 9,000 tons » → « 9 000 t » (l'API donne déjà des tonnes métriques)
export function formatWeight(metric) {
    const match = String(metric || '').match(/([\d.,]+)\s*(kg|tons?)\b/i);
    if (!match) return UNKNOWN;
    const raw = parseFloat(match[1].replace(/,/g, ''));
    if (!raw) return UNKNOWN;
    if (/^ton/i.test(match[2])) {
        return `${Math.round(raw).toLocaleString('fr-FR')} t`;
    }
    return `${Math.round(raw).toLocaleString('fr-FR')} kg`;
}

export function imperialTitle(imperial) {
    return isEmpty(imperial) || /^-/.test(String(imperial)) ? '' : `Valeur d'origine : ${imperial}`;
}

export function displayValue(value) {
    return isEmpty(value) ? UNKNOWN : String(value);
}

export { UNKNOWN };
