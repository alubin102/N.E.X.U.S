// Attribution d'une scène d'univers à chaque héros.
// Chaque règle donne des points selon le champ où son motif apparaît (le nom
// compte plus que l'affiliation, qui cite souvent d'autres personnages) ;
// la scène au meilleur score l'emporte. Une table de surcharges par id règle
// les cas ambigus. Sans correspondance : scène générique selon l'alignement.
// Ce module reste léger : il est chargé avec l'application (dossiers liés, accueil).

export const SCENE_LABELS = {
    gotham: 'Gotham',
    oa: 'Oa',
    metropolis: 'Metropolis',
    krypton: 'Krypton',
    bludhaven: 'Blüdhaven',
    starcity: 'Star City',
    centralcity: 'Central City',
    gorillacity: 'Gorilla City',
    speedforce: 'Speed Force',
    themyscira: 'Themyscira',
    atlantis: 'Atlantis',
    asgard: 'Asgard',
    wakanda: 'Wakanda',
    newyork: 'New York nocturne',
    hellskitchen: "Hell's Kitchen",
    genosha: 'Genosha',
    latveria: 'Latvérie',
    savageland: 'Terre Sauvage',
    knowhere: 'Knowhere',
    gamma: 'Laboratoire gamma',
    mystic: 'Dimension mystique',
    cosmos: 'Cosmos',
    mutant: 'Institut mutant',
    hell: 'Enfer',
    apokolips: 'Apokolips',
    tactical: 'Hall de Justice',
    alert: 'Asile d’Arkham',
    haze: 'Tour de Guet'
};

const FIELD_WEIGHTS = { name: 5, race: 4, base: 3, place: 3, group: 2, publisher: 1 };

// fields : champs où chercher le motif (par défaut tous sauf race)
const RULES = [
    { scene: 'gorillacity', pattern: /\b(gorilla grodd|gorilla city)\b/ },
    { scene: 'bludhaven', pattern: /\b(bludhaven|nightwing)\b/ },
    { scene: 'starcity', pattern: /\b(star city|green arrow|black canary|speedy|arsenal|red arrow|queen industries|merlyn)\b/ },
    { scene: 'centralcity', pattern: /\b(central city|keystone city|captain cold|heat wave|trickster|mirror master|weather wizard|captain boomerang|rogues)\b/ },
    { scene: 'hellskitchen', pattern: /\b(hell's kitchen|daredevil|elektra|bullseye|kingpin|punisher)\b/ },
    { scene: 'genosha', pattern: /\b(genosha|magneto|acolytes)\b/ },
    { scene: 'latveria', pattern: /\b(latveria|doctor doom|dr\.? doom|doombot)\b/ },
    { scene: 'savageland', pattern: /\b(savage land|ka-zar|shanna|sauron)\b/ },
    { scene: 'knowhere', pattern: /\b(knowhere|guardians of the galaxy|star-lord|rocket raccoon|groot|gamora|drax)\b/ },
    { scene: 'speedforce', pattern: /\b(flash|kid flash|zoom|reverse[- ]flash|impulse|savitar|jesse quick|speed demon|black flash|godspeed|flash family|speed force)\b/ },
    { scene: 'oa', pattern: /\b(green lantern|lantern corps|sinestro|abin sur|kilowog|guy gardner|hal jordan|john stewart|kyle rayner|star sapphire|atrocitus|larfleeze|parallax|saint walker|oa|guardians of the universe|korugar)\b/ },
    { scene: 'oa', pattern: /\b(korugaran|ungaran)\b/, fields: ['race'] },
    { scene: 'apokolips', pattern: /\b(apokolips|darkseid|steppenwolf|granny goodness|parademons?|desaad|kalibak|female furies|big barda|mister miracle|new genesis)\b/ },
    { scene: 'apokolips', pattern: /\b(new god|parademon)\b/, fields: ['race'] },
    { scene: 'krypton', pattern: /\b(zod|doomsday|faora|krypton|kandor|phantom zone|eradicator|cyborg superman)\b/ },
    { scene: 'metropolis', pattern: /\b(metropolis|daily planet|superman|supergirl|superboy|lex luthor|lexcorp|lois lane|jimmy olsen|metallo|bizarro|parasite|toyman|smallville|super family)\b/ },
    { scene: 'metropolis', pattern: /\bkryptonian\b/, fields: ['race'] },
    { scene: 'gotham', pattern: /\b(gotham|batman|bat-?family|batman family|batman incorporated|arkham|birds of prey|wayne enterprises|league of assassins|court of owls|joker|harley quinn|bane|scarecrow|riddler|penguin|two-face|poison ivy|catwoman|robin|red robin|red hood|batgirl|batwoman|oracle|huntress|alfred|ra's al ghul|talia|killer croc|mr\.? freeze|hush|blackgate|zsasz)\b/ },
    { scene: 'themyscira', pattern: /\b(themyscira|paradise island|amazons?|wonder woman|wonder girl|cheetah|hippolyta|donna troy|artemis)\b/ },
    { scene: 'themyscira', pattern: /\bamazon\b/, fields: ['race'] },
    { scene: 'atlantis', pattern: /\b(atlantis|atlantean|aquaman|aqualad|aquagirl|black manta|namor|namora|namorita|mera|ocean master|sub-mariner|poseidonis)\b/ },
    { scene: 'atlantis', pattern: /\b(atlantean|icthyo sapien)\b/, fields: ['race'] },
    { scene: 'asgard', pattern: /\b(asgard|asgardians?|thor|loki|odin|hela|valkyrie|heimdall|sif|warriors three|frost giants?|enchantress|executioner|beta ray bill|surtur|ymir|thor girl|jotunheim|bifrost)\b/ },
    { scene: 'asgard', pattern: /\b(asgardian|frost giant)\b/, fields: ['race'] },
    { scene: 'wakanda', pattern: /\b(wakanda|wakandan|black panther|shuri|okoye|killmonger|dora milaje|klaw|m'baku|man-ape|white wolf|nakia)\b/ },
    { scene: 'mystic', pattern: /\b(doctor strange|sorcerer supreme|mystic|dormammu|scarlet witch|wanda maximoff|clea|wong|mordo|nightmare|ancient one|magik|zatanna|zatara|doctor fate|dr\.? fate|constantine|raven|agatha|limbo|dark dimension|spectre|etrigan|sentinels of magic|justice league dark|brother voodoo|swamp thing|shazam)\b/ },
    { scene: 'hell', pattern: /\b(ghost rider|hellboy|mephisto|blackheart|hell(?!'s)|satan|satana|lucifer|daimon|spawn|b\.?p\.?r\.?d|bureau for paranormal|abe sapien|liz sherman|hellstorm|son of satan|neron)\b/ },
    { scene: 'hell', pattern: /\b(demon|vampire)\b/, fields: ['race'] },
    { scene: 'hell', pattern: /\b(violator|cogliostro|redeemer|overtkill|billy kincaid|trigon)\b/, fields: ['name'] },
    { scene: 'gamma', pattern: /\b(hulk|she-hulk|a-bomb|abomination|gamma|red hulk|red she-hulk|skaar|hulkling|doc samson|thunderbolt ross|bruce banner|hulk family|warbound|maestro|zzzax)\b/ },
    { scene: 'gamma', pattern: /^leader\b/, fields: ['name'] },
    { scene: 'mutant', pattern: /\b(x-men|x-force|x-factor|x-corporation|x-statix|brotherhood of (evil )?mutants|xavier|new mutants|excalibur|hellfire club|morlocks|weapon x|marauders|generation x|utopia|mutant)\b/ },
    { scene: 'mutant', pattern: /\bmutant\b/, fields: ['race'] },
    { scene: 'cosmos', pattern: /\b(thanos|silver surfer|galactus|nova corps|kree|skrull|shi'ar|black order|nebula|adam warlock|ronan|annihilus|elders of the universe|collector|grandmaster|cosmic|herald|starjammers|jedi|sith|starfleet|rebel alliance|inhumans|attilan|thanagar)\b/ },
    { scene: 'cosmos', pattern: /^(george lucas|star trek)$/, fields: ['publisher'] },
    { scene: 'cosmos', pattern: /\b(alien|cosmic entity|god \/ eternal|eternal|luphomoid|flora colossus|zen-whoberian|kakarantharaian|czarnian|martian|tamaranean|saiyan|rodian|gungan|yautja|xenomorph|talokite|bolovaxian|dathomirian|human-kree|strontian|spartoi|planet)\b/, fields: ['race'] },
    { scene: 'newyork', pattern: /\b(new york|manhattan|queens|brooklyn|harlem|bronx|spider|defenders|heroes for hire|fantastic four|baxter building|daily bugle|venom|carnage|green goblin|hobgoblin|doctor octopus|vulture|electro|mysterio|kraven|luke cage|iron fist|jessica jones|sinister six|new avengers|avengers mansion|rhino|lizard|morlun|tinkerer)\b/ }
];

// Cas ambigus tranchés à la main (id → scène), vérifiés sur data/heroes.json
export const SCENE_OVERRIDES = {
    14: 'oa',          // Alan Scott (Green Lantern de l'âge d'or)
    27: 'hell',        // Angela (univers Spawn)
    43: 'themyscira',  // Arès
    57: 'mutant',      // Azazel
    95: 'mystic',      // Black Adam
    96: 'cosmos',      // Black Bolt (Inhumains)
    112: 'hell',       // Blade
    132: 'tactical',   // Booster Gold
    145: 'mutant',     // Cable
    156: 'cosmos',     // Captain Marvel
    158: 'mystic',     // Captain Marvel II
    185: 'mutant',     // Colossus
    187: 'cosmos',     // Corsair (Starjammers)
    188: 'newyork',    // Cottonmouth
    191: 'cosmos',     // Crystal (Inhumains)
    212: 'mystic',     // Deadman
    216: 'gotham',     // Deathstroke
    219: 'newyork',    // Diamondback
    228: 'newyork',    // Donatello
    240: 'speedforce', // Elongated Man
    264: 'cosmos',     // Flash Gordon
    286: 'mystic',     // Goblin Queen
    312: 'tactical',   // Hawk
    360: 'oa',         // Jessica Cruz
    379: 'cosmos',     // Kang
    390: 'atlantis',   // King Shark
    396: 'metropolis', // Krypto
    400: 'mutant',     // Lady Deathstrike
    404: 'newyork',    // Leonardo
    409: 'newyork',    // Living Brain
    441: 'cosmos',     // Medusa (Inhumains)
    450: 'newyork',    // Michelangelo
    454: 'gotham',     // Misfit
    457: 'gotham',     // Mister Freeze
    467: 'newyork',    // Molten Man
    471: 'newyork',    // Moonstone
    477: 'newyork',    // Ms Marvel II
    541: 'newyork',    // Raphael
    551: 'tactical',   // Red Tornado
    559: 'tactical',   // Rip Hunter
    583: 'newyork',    // Sentry
    590: 'newyork',    // She-Thing
    596: 'newyork',    // Silk Spectre
    597: 'newyork',    // Silk Spectre II
    600: 'oa',         // Simon Baz
    610: 'newyork',    // Songbird
    690: 'newyork',    // Venompool
    709: 'cosmos',     // Watcher
    710: 'mutant'      // Weapon XI
};

const norm = (text) => String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function fieldsOf(hero) {
    return {
        name: norm(`${hero.name} ${hero.biography?.fullName || ''}`),
        race: norm(hero.appearance?.race),
        base: norm(hero.work?.base),
        place: norm(hero.biography?.placeOfBirth),
        group: norm(hero.connections?.groupAffiliation),
        publisher: norm(hero.publisher)
    };
}

// Sans lieu identifié : New York pour Marvel, sinon selon l'alignement (décors DC)
export function fallbackScene(hero) {
    const publisher = norm(hero.publisher);
    if (publisher.includes('marvel')) return 'newyork';
    if (!publisher.includes('dc')) return 'haze';
    const alignment = String(hero.biography?.alignment || '').toLowerCase();
    if (alignment === 'good') return 'tactical';
    if (alignment === 'bad') return 'alert';
    return 'haze';
}

const cache = new WeakMap();

export function sceneFor(hero) {
    if (!hero) return 'tactical';
    if (cache.has(hero)) return cache.get(hero);

    let result = SCENE_OVERRIDES[hero.id];
    if (!result) {
        const fields = fieldsOf(hero);
        const scores = {};
        RULES.forEach((rule, order) => {
            const names = rule.fields || ['name', 'base', 'place', 'group'];
            names.forEach(field => {
                if (fields[field] && rule.pattern.test(fields[field])) {
                    // Léger avantage aux règles listées en premier, à score égal
                    scores[rule.scene] = (scores[rule.scene] || 0) + FIELD_WEIGHTS[field] - order * 0.001;
                }
            });
        });
        const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
        result = best ? best[0] : fallbackScene(hero);
    }
    cache.set(hero, result);
    return result;
}
