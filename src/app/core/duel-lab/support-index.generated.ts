// Generated from the local HAT catalog/search-index and registered LUA callbacks.
// Do not edit by hand; run tools/adaptive-lab/build-support-index.mjs with tsx.
import type { SupportCue } from './support-model';
export const SUPPORT_INDEX: Readonly<Record<number, SupportCue>> = {
  '41777': {
    families: ['gem knight'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['gem knight'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['gem knight'], categories: ['monster'] },
    ],
  },
  '102380': { traits: 384 },
  '135598': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['beast'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '168917': { families: ['vylon'] },
  '176392': { families: ['koa ki meiru'] },
  '191749': {
    named: [74825788, 213326, 37318031, 63703130],
    families: ['elemental hero'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['elemental hero'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '213326': {
    families: ['elemental hero'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['elemental hero'], categories: ['monster'] },
    ],
  },
  '218704': { traits: 128 },
  '259314': {
    families: ['inzektor'],
    gates: [{ zone: 'field', kind: 'condition', families: ['inzektor'], categories: ['monster'] }],
  },
  '269012': {
    gates: [{ zone: 'deck', kind: 'search', attributes: ['divine'], categories: ['monster'] }],
  },
  '282886': {
    families: ['mermail'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['mermail'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] },
    ],
    traits: 4,
  },
  '293542': { families: ['t g'], traits: 1280 },
  '295517': { named: [22702055] },
  '303660': { named: [77585513] },
  '313513': { named: [31557782, 83104731] },
  '336369': {
    families: ['gusto'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['gusto'], levelMin: 5, categories: ['monster'] },
    ],
  },
  '423585': {
    gates: [{ zone: 'deck', kind: 'summon', levelMin: 4, levelMax: 4, categories: ['monster'] }],
    traits: 4,
  },
  '440556': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        attributes: ['water'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
    ],
  },
  '525110': { named: [39703254] },
  '564541': { traits: 1288 },
  '598988': { families: ['malefic'], traits: 128 },
  '612115': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '652362': {
    families: ['alien'],
    gates: [
      { zone: 'grave', kind: 'summon', families: ['alien'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '674561': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        attributes: ['dark'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '691925': {
    families: ['lightsworn'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['lightsworn'], categories: ['monster'] }],
    traits: 36,
  },
  '706925': {
    families: ['atlantean'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['atlantean'],
        races: ['sea serpent'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 1032,
  },
  '712559': {
    families: ['amazoness'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['amazoness'], categories: ['monster'] }],
  },
  '770365': { families: ['spellbook'] },
  '847915': {
    families: ['number'],
    gates: [{ zone: 'field', kind: 'condition', families: ['number'], categories: ['monster'] }],
  },
  '876330': { families: ['dragunity'], traits: 256 },
  '917796': { families: ['gagaga'] },
  '923596': {
    families: ['geargia'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['geargia'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '980973': { named: [46384672], gates: [{ zone: 'hand', kind: 'summon', named: [46384672] }] },
  '984114': {
    families: ['roid'],
    gates: [{ zone: 'grave', kind: 'revive', min: 2, families: ['roid'], categories: ['monster'] }],
  },
  '1045143': {
    families: ['geargia'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['geargia'], categories: ['monster'] }],
  },
  '1050684': {
    families: ['scrap'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['scrap'],
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '1102515': { named: [74713516] },
  '1264319': {
    families: ['gem knight'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['gem knight'], categories: ['monster'] }],
    traits: 1032,
  },
  '1315120': { families: ['t g'], traits: 1280 },
  '1347977': {
    gates: [{ zone: 'field', kind: 'condition', races: ['warrior'], categories: ['monster'] }],
  },
  '1353770': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['fairy'], categories: ['monster'] }],
  },
  '1357146': {
    named: [84451804],
    families: ['frog'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['frog'], categories: ['monster'] }],
    traits: 1288,
  },
  '1409474': {
    gates: [{ zone: 'hand', kind: 'summon', attributes: ['fire'], categories: ['monster'] }],
  },
  '1412158': { named: [38916461, 92421852, 75923050] },
  '1498130': { families: ['six samurai'] },
  '1533292': {
    families: ['r genex'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['r genex'],
        levelMin: 2,
        levelMax: 2,
        categories: ['monster'],
      },
    ],
  },
  '1539051': { families: ['neo spacian'] },
  '1546123': { named: [70095154] },
  '1586457': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['machine'], categories: ['monster'] }],
    traits: 256,
  },
  '1644289': {
    families: ['vylon'],
    gates: [{ zone: 'deck', kind: 'search', families: ['vylon'], categories: ['spell'] }],
  },
  '1662004': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        attributes: ['fire'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'grave',
        kind: 'revive',
        attributes: ['fire'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '1669772': { traits: 4 },
  '1710476': { families: ['malefic'], traits: 128 },
  '1764972': {
    named: [6021033],
    gates: [{ zone: 'grave', kind: 'summon', named: [6021033] }],
    traits: 128,
  },
  '1784686': { named: [46986414] },
  '1828513': { families: ['six samurai'] },
  '1834753': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        races: ['psychic'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '1845204': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        levelMax: 5,
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '1855932': { families: ['bujin'], traits: 32 },
  '1945387': { families: ['elemental hero'] },
  '1965724': { named: [27288416] },
  '1969506': {
    families: ['gimmick puppet'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        families: ['gimmick puppet'],
        levelMin: 8,
        levelMax: 8,
        categories: ['monster'],
      },
    ],
  },
  '1995985': { named: [74388798], gates: [{ zone: 'hand', kind: 'summon', named: [74388798] }] },
  '2009101': {
    families: ['blackwing'],
    gates: [{ zone: 'field', kind: 'condition', families: ['blackwing'], categories: ['monster'] }],
    traits: 256,
  },
  '2047519': {
    gates: [
      { zone: 'hand', kind: 'summon', attributes: ['dark'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '2067935': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '2088870': { families: ['worm'] },
  '2091298': { families: ['constellar'] },
  '2111707': { named: [62651957, 65622692], traits: 4 },
  '2122975': { traits: 4 },
  '2137678': { families: ['meklord'] },
  '2148918': {
    families: ['ninja'],
    gates: [{ zone: 'field', kind: 'condition', families: ['ninja'], categories: ['monster'] }],
  },
  '2196767': { discards: [{ zone: 'hand', kind: 'send' }], traits: 4098 },
  '2204140': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['zombie'], categories: ['monster'] }],
  },
  '2295440': {
    gates: [{ zone: 'hand', kind: 'summon', levelMin: 1, levelMax: 1, categories: ['monster'] }],
  },
  '2314238': { named: [46986414] },
  '2316186': { traits: 128 },
  '2322421': {
    named: [71971554],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['warrior', 'machine'],
        levelMax: 2,
        categories: ['monster'],
      },
    ],
  },
  '2333365': { families: ['nordic'] },
  '2407147': { families: ['laval'], traits: 1032 },
  '2420921': { families: ['lightsworn'], traits: 32 },
  '2460565': { gates: [{ zone: 'hand', kind: 'summon', levelMax: 4, categories: ['monster'] }] },
  '2461031': { families: ['inzektor'] },
  '2511717': {
    families: ['six samurai'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['six samurai'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '2521011': { families: ['fire formation'], traits: 256 },
  '2619149': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['gladiator beast'] },
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '2648201': {
    families: ['utopia'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['utopia'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] },
    ],
  },
  '2732323': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['dragon'], levelMin: 7, categories: ['monster'] },
    ],
  },
  '2830693': { traits: 1288 },
  '2843014': {
    sends: [{ zone: 'deck', kind: 'send', races: ['fish'], categories: ['monster'] }],
    traits: 16,
  },
  '2903036': {
    gates: [{ zone: 'hand', kind: 'summon', levelMin: 7, levelMax: 7, categories: ['monster'] }],
  },
  '2924048': {
    families: ['karakuri'],
    gates: [{ zone: 'field', kind: 'condition', families: ['karakuri'], categories: ['monster'] }],
  },
  '2978414': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['dragon'], categories: ['monster'] }],
  },
  '2986553': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['plant'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '3030892': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '3072077': { traits: 1096 },
  '3072808': { traits: 1032 },
  '3113836': { families: ['gem knight'] },
  '3129635': { traits: 256 },
  '3146695': {
    gates: [{ zone: 'field', kind: 'condition', races: ['psychic'], categories: ['monster'] }],
  },
  '3167573': { traits: 256 },
  '3204467': { families: ['worm'] },
  '3283679': {
    families: ['evolsaur', 'evoltile'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['evoltile'], categories: ['monster'] }],
    sends: [{ zone: 'deck', kind: 'send', families: ['evolsaur'], categories: ['monster'] }],
    traits: 16,
  },
  '3300267': {
    families: ['hieratic'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
      {
        zone: 'hand',
        kind: 'cost',
        families: ['hieratic'],
        categories: ['monster', 'spell', 'trap'],
      },
    ],
    traits: 256,
  },
  '3381441': { families: ['gravekeeper s'] },
  '3429238': { named: [56286179], discards: [{ zone: 'hand', kind: 'send' }], traits: 2306 },
  '3431737': {
    named: [80280737],
    gates: [{ zone: 'deck', kind: 'search', named: [80280737] }],
    traits: 4,
  },
  '3534077': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['beast warrior'],
        attributes: ['fire'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '3606728': { named: [26082117], families: ['gagaga'] },
  '3627449': { named: [43694075] },
  '3642509': { families: ['elemental hero'] },
  '3643300': { named: [22702055] },
  '3648368': { traits: 4 },
  '3825890': {
    families: ['gravekeeper s'],
    discards: [
      { zone: 'hand', kind: 'send', families: ['gravekeeper s'], categories: ['monster'] },
    ],
    traits: 2,
  },
  '3846170': {
    families: ['karakuri'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['karakuri'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '3868277': { families: ['t g'] },
  '3891471': { traits: 1032 },
  '4022819': {
    families: ['hieratic'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '4068622': {
    families: ['blackwing'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        families: ['blackwing'],
        categories: ['monster'],
        monsterKinds: ['synchro'],
      },
    ],
    traits: 128,
  },
  '4081094': { named: [31076103] },
  '4081825': {
    families: ['meklord'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['meklord'], categories: ['monster'] }],
  },
  '4162088': { traits: 128 },
  '4168871': {
    families: ['blackwing'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['blackwing'], categories: ['monster'] }],
    traits: 512,
  },
  '4178474': { traits: 4 },
  '4192696': { traits: 256 },
  '4215636': {
    gates: [
      { zone: 'hand', kind: 'summon', attributes: ['wind'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '4252828': {
    gates: [{ zone: 'field', kind: 'condition', levelMax: 3, categories: ['monster'] }],
  },
  '4253484': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '4290468': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '4334811': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        min: 2,
        races: ['machine'],
        attributes: ['earth'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    sends: [{ zone: 'deck', kind: 'send', races: ['machine'], categories: ['monster'] }],
    traits: 16,
  },
  '4335427': { traits: 128 },
  '4357063': {
    families: ['chronomaly'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        families: ['chronomaly'],
        categories: ['monster'],
        uncertain: true,
      },
      { zone: 'grave', kind: 'revive', families: ['chronomaly'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', families: ['chronomaly'], categories: ['monster'] },
    ],
  },
  '4376658': { named: [759393], traits: 256 },
  '4423206': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['beast warrior', 'warrior'],
        attributes: ['earth'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '4446672': { named: [31557782] },
  '4545683': { traits: 384 },
  '4549095': { families: ['battlin boxer'], traits: 1032 },
  '4722253': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['warrior'], categories: ['monster'] }],
    traits: 128,
  },
  '4756629': {
    families: ['lswarm'],
    gates: [
      { zone: 'grave', kind: 'cost', families: ['lswarm'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['lswarm'], categories: ['monster'] },
    ],
  },
  '4779091': {
    named: [31764700],
    gates: [{ zone: 'hand', kind: 'summon', named: [31764700] }],
    traits: 128,
  },
  '4779823': { families: ['lightsworn'], traits: 32 },
  '4796100': {
    named: [5818798, 77207191],
    families: ['phantom beast'],
    gates: [{ zone: 'grave', kind: 'revive', named: [77207191, 5818798] }],
  },
  '4849037': { named: [43417563] },
  '4861205': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['zombie'], categories: ['monster'] }],
  },
  '4904812': {
    named: [68505803],
    gates: [
      { zone: 'deck', kind: 'search', named: [68505803] },
      { zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] },
    ],
    sends: [{ zone: 'deck', kind: 'send', attributes: ['water'], categories: ['monster'] }],
    traits: 16,
  },
  '4906301': { traits: 1032 },
  '4941482': { traits: 8 },
  '5037726': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['light'], categories: ['monster'] }],
  },
  '5126490': { named: [89943723, 78371393], traits: 128 },
  '5128859': { named: [78734254] },
  '5183693': { traits: 1032 },
  '5220687': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['beast'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '5285665': { named: [79979666], traits: 128 },
  '5291803': { traits: 256 },
  '5309481': { named: [33420078] },
  '5338223': {
    families: ['evoltile', 'evolsaur'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['evolsaur'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', families: ['evoltile'], categories: ['monster'] },
    ],
  },
  '5361647': {
    families: ['battlin boxer'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['battlin boxer'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '5373478': { named: [70095154] },
  '5405694': { named: [55761792] },
  '5438492': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['warrior'],
        attributes: ['earth'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '5479217': {
    gates: [{ zone: 'field', kind: 'condition', races: ['dinosaur'], categories: ['monster'] }],
  },
  '5494820': { named: [10992251] },
  '5498296': {
    families: ['dark world'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['dark world'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '5519829': { traits: 1032 },
  '5556499': { traits: 1288 },
  '5577649': { families: ['scrap'] },
  '5592689': { traits: 1288 },
  '5763020': { traits: 256 },
  '5780210': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        levelMin: 8,
        categories: ['monster'],
        monsterKinds: ['synchro'],
      },
    ],
    traits: 256,
  },
  '5817857': { named: [36623431], families: ['koa ki meiru'] },
  '5818294': { families: ['bujin'], traits: 1032 },
  '5818798': { families: ['phantom beast'] },
  '5861892': { traits: 128 },
  '5973663': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['plant'], categories: ['monster'] }],
  },
  '5975022': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '5998840': {
    families: ['x saber'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['x saber'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '6007213': { traits: 128 },
  '6021033': { named: [33420078] },
  '6061630': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['spellcaster'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '6112401': { families: ['x saber'] },
  '6133894': { traits: 384 },
  '6148016': {
    named: [71786742],
    gates: [{ zone: 'deck', kind: 'summon', min: 2, named: [71786742], categories: ['monster'] }],
  },
  '6150044': { named: [25652259, 90876561, 64788463], traits: 4 },
  '6165656': { named: [48995978], families: ['rank up magic'] },
  '6214884': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '6256844': {
    families: ['genex'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['genex'],
        levelMin: 1,
        levelMax: 1,
        categories: ['monster'],
      },
    ],
  },
  '6276588': { families: ['karakuri'] },
  '6320631': {
    named: [36623431],
    families: ['koa ki meiru'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        named: [36623431],
        families: ['koa ki meiru'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '6330307': {
    families: ['number c39'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['number c39'], categories: ['monster'] },
    ],
  },
  '6351548': {
    sends: [{ zone: 'deck', kind: 'send', attributes: ['light'], categories: ['monster'] }],
    traits: 24,
  },
  '6353603': {
    families: ['fire formation'],
    gates: [
      {
        zone: 'field',
        kind: 'cost',
        families: ['fire formation'],
        categories: ['monster', 'spell', 'trap'],
      },
    ],
  },
  '6387204': { named: [9161357], families: ['number'] },
  '6390406': { named: [78193831], gates: [{ zone: 'deck', kind: 'search', named: [78193831] }] },
  '6459419': { families: ['amazoness'] },
  '6480253': {
    named: [24094653],
    families: ['elemental hero'],
    gates: [{ zone: 'grave', kind: 'revive', named: [24094653], families: ['elemental hero'] }],
  },
  '6483224': { traits: 256 },
  '6540606': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] }],
  },
  '6544078': { traits: 256 },
  '6588580': { named: [68505803] },
  '6625096': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['fish'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '6713443': {
    families: ['fire formation', 'fire fist'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        min: 7,
        families: ['fire formation'],
        categories: ['spell', 'trap'],
      },
    ],
  },
  '6795211': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['psychic'], categories: ['monster'] }],
  },
  '6836211': { families: ['penguin'] },
  '6850209': {
    named: [85605684],
    families: ['archfiend'],
    gates: [{ zone: 'hand', kind: 'summon', named: [85605684] }],
  },
  '6924874': { families: ['harpie'] },
  '6930746': { traits: 256 },
  '7025445': {
    gates: [{ zone: 'hand', kind: 'cost', levelMax: 4, categories: ['monster'] }],
    traits: 256,
  },
  '7030340': { families: ['morphtronic'] },
  '7076131': { sends: [{ zone: 'deck', kind: 'send' }], traits: 16 },
  '7093411': { families: ['crystal beast'] },
  '7152333': {
    families: ['umbral horror'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['umbral horror'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '7183277': { families: ['lightsworn'], traits: 32 },
  '7243511': { named: [87685879] },
  '7264861': { traits: 64 },
  '7304544': { traits: 1288 },
  '7369217': { traits: 256 },
  '7405310': { discards: [{ zone: 'hand', kind: 'send' }], traits: 4098 },
  '7409792': { traits: 768 },
  '7452945': {
    families: ['noble knight'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['noble knight'],
        races: ['warrior'],
        categories: ['monster'],
      },
    ],
  },
  '7500772': { named: [70101178], traits: 256 },
  '7573135': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['gladiator beast'], categories: ['monster'] },
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '7602840': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['machine'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '7617253': {
    named: [79856792, 79407975],
    families: ['crystal beast'],
    gates: [
      { zone: 'deck', kind: 'search', named: [79856792, 79407975] },
      {
        zone: 'hand',
        kind: 'cost',
        families: ['crystal beast'],
        categories: ['monster', 'spell', 'trap'],
      },
    ],
  },
  '7623640': { families: ['dark world'], traits: 257 },
  '7634581': { traits: 384 },
  '7653207': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        races: ['sea serpent', 'fish', 'aqua'],
        categories: ['monster'],
      },
    ],
  },
  '7817703': { families: ['morphtronic'] },
  '7841112': { named: [44508094], gates: [{ zone: 'grave', kind: 'revive', named: [44508094] }] },
  '7845138': { traits: 256 },
  '7953868': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['zombie'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '8041569': { families: ['laval'], traits: 1032 },
  '8057630': {
    families: ['koa ki meiru'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['koa ki meiru'], categories: ['monster'] }],
  },
  '8062132': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['reptile'], categories: ['monster'] }],
    traits: 384,
  },
  '8091563': {
    named: [71071546],
    families: ['super defense robot'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        named: [71071546],
        families: ['super defense robot'],
        categories: ['monster'],
      },
    ],
  },
  '8198712': { named: [46427957, 72426662] },
  '8226374': {
    families: ['gimmick puppet'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['gimmick puppet'], categories: ['monster'] },
    ],
  },
  '8233522': { traits: 4 },
  '8251996': { named: [12482652, 42941100, 79335209] },
  '8275702': { families: ['crystal beast'] },
  '8279188': { discards: [{ zone: 'hand', kind: 'send' }], traits: 4098 },
  '8310162': { named: [74509280, 27564031] },
  '8339504': {
    gates: [{ zone: 'hand', kind: 'cost', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '8400623': { traits: 128 },
  '8487449': { traits: 256 },
  '8522996': { traits: 772 },
  '8594079': { families: ['jurrac'] },
  '8611007': {
    families: ['laval'],
    gates: [{ zone: 'deck', kind: 'search', families: ['laval'], categories: ['monster'] }],
  },
  '8692301': { families: ['gem knight'] },
  '8696773': { families: ['hazy flame'], traits: 512 },
  '8698851': { families: ['destiny hero'] },
  '8719957': { families: ['mermail'] },
  '8730435': { families: ['gladiator beast'] },
  '8814959': { traits: 256 },
  '8822710': { traits: 256 },
  '8875971': {
    families: ['star seraph'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['star seraph'], categories: ['monster'] }],
  },
  '8903700': { traits: 512 },
  '8949584': {
    families: ['elemental hero'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['elemental hero'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '8967776': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['fairy'], levelMin: 8, categories: ['monster'] },
    ],
    traits: 128,
  },
  '9047460': { families: ['blackwing'], traits: 1288 },
  '9056100': { families: ['ice barrier'] },
  '9059700': { families: ['infernity'] },
  '9126351': { families: ['frog'], traits: 256 },
  '9156135': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['spellcaster'],
        levelMax: 2,
        categories: ['monster'],
      },
    ],
  },
  '9161357': { families: ['number'] },
  '9201964': {
    families: ['destiny hero'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['destiny hero'], categories: ['monster'] }],
  },
  '9236985': { families: ['gishki'] },
  '9327502': { families: ['elemental hero'] },
  '9354555': {
    gates: [
      { zone: 'deck', kind: 'search', attributes: ['light'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '9373534': { families: ['ninja'], traits: 8 },
  '9411399': { traits: 1032 },
  '9418365': {
    families: ['bujin'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['bujin'], categories: ['monster'] }],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 130,
  },
  '9418534': {
    named: [77585513],
    gates: [{ zone: 'grave', kind: 'summon', named: [77585513] }],
    traits: 1032,
  },
  '9433350': { families: ['malefic'], traits: 128 },
  '9560338': {
    families: ['spellbook'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['spellbook'], categories: ['spell'] },
      {
        zone: 'deck',
        kind: 'summon',
        races: ['spellcaster'],
        attributes: ['dark'],
        levelMin: 5,
        categories: ['monster'],
      },
    ],
  },
  '9583383': { families: ['gagaga'] },
  '9596126': {
    gates: [
      { zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
    ],
    traits: 128,
  },
  '9622164': { traits: 4 },
  '9718968': { traits: 256 },
  '9780364': { families: ['gladiator beast'] },
  '9786492': { named: [73398797] },
  '9791914': { traits: 1288 },
  '9837195': { families: ['gusto'] },
  '9845733': { named: [10789972] },
  '9848939': {
    gates: [{ zone: 'deck', kind: 'search', categories: ['monster'], monsterKinds: ['gemini'] }],
    traits: 128,
  },
  '9897998': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['psychic'],
        attributes: ['wind'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '9910360': { named: [84451804, 12538374] },
  '10004783': { families: ['crystal beast'], traits: 8 },
  '10026986': { families: ['worm'] },
  '10060427': { named: [36623431], families: ['koa ki meiru'] },
  '10118318': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['warrior'], levelMax: 2, categories: ['monster'] },
    ],
  },
  '10132124': { traits: 1288 },
  '10178757': { families: ['genex'], traits: 256 },
  '10209545': { named: [47693640], gates: [{ zone: 'hand', kind: 'summon', named: [47693640] }] },
  '10248389': { named: [11460577, 97023549] },
  '10275411': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '10485110': { named: [22702055], traits: 128 },
  '10530913': {
    families: ['sylvan'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['sylvan'], categories: ['spell', 'trap'] }],
    traits: 256,
  },
  '10591919': {
    families: ['morphtronic'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['morphtronic'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '10613952': {
    families: ['noble knight', 'noble arms'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['noble knight'],
        levelMin: 4,
        categories: ['monster'],
      },
    ],
    traits: 8,
  },
  '10667321': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMin: 5,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '10712320': {
    families: ['vylon'],
    gates: [{ zone: 'field', kind: 'condition', families: ['vylon'] }],
  },
  '10736540': {
    families: ['noble knight'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['noble knight'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 1288,
  },
  '10753491': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['plant'],
        levelMin: 1,
        levelMax: 1,
        categories: ['monster'],
      },
    ],
  },
  '10755984': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['wind'], categories: ['monster'] }],
  },
  '10759529': {
    named: [32679370],
    families: ['elemental hero'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['elemental hero'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', named: [32679370] },
    ],
  },
  '10802915': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['fiend'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '10860121': {
    families: ['bujin'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['bujin'], categories: ['monster'] }],
  },
  '10875327': { families: ['earthbound immortal'] },
  '10925955': {
    gates: [
      { zone: 'field', kind: 'condition', attributes: ['water'], categories: ['monster'] },
      {
        zone: 'field',
        kind: 'condition',
        attributes: ['water'],
        categories: ['monster'],
        monsterKinds: ['ritual'],
      },
    ],
  },
  '10979723': { families: ['amazoness'] },
  '11012887': {
    families: ['jurrac'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['jurrac'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '11047543': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        races: ['psychic'],
        categories: ['monster'],
        monsterKinds: ['synchro'],
        uncertain: true,
      },
    ],
  },
  '11052544': { families: ['x saber'] },
  '11102908': { families: ['six samurai'] },
  '11109820': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        categories: ['monster'],
        monsterKinds: ['xyz'],
        excludedFamilies: ['number'],
        uncertain: true,
      },
    ],
  },
  '11136371': { families: ['crystal beast'] },
  '11159464': { traits: 8 },
  '11221418': {
    families: ['bujin'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['bujin'], categories: ['monster'] }],
  },
  '11224103': { named: [48229808], gates: [{ zone: 'hand', kind: 'summon', named: [48229808] }] },
  '11260714': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['fairy'], categories: ['monster'] }],
  },
  '11264180': { families: ['t g'] },
  '11287364': { traits: 1032 },
  '11324436': { traits: 1 },
  '11366199': {
    gates: [
      { zone: 'grave', kind: 'cost', attributes: ['dark', 'wind'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['dark', 'wind'], categories: ['monster'] },
    ],
    traits: 1288,
  },
  '11398059': {
    gates: [{ zone: 'deck', kind: 'search', races: ['reptile'], categories: ['monster'] }],
  },
  '11458071': { traits: 128 },
  '11502550': { named: [89943723, 54959865] },
  '11522979': { named: [2407234] },
  '11596936': { named: [36623431] },
  '11613567': {
    families: ['blackwing'],
    gates: [{ zone: 'field', kind: 'condition', families: ['blackwing'], categories: ['monster'] }],
  },
  '11678191': { named: [84173492], traits: 256 },
  '11722335': {
    named: [47111934],
    families: ['worm'],
    sends: [
      {
        zone: 'deck',
        kind: 'send',
        families: ['worm'],
        races: ['reptile'],
        categories: ['monster'],
      },
    ],
    traits: 16,
  },
  '11747708': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['plant'], categories: ['monster'] }],
    traits: 1288,
  },
  '11761845': { families: ['archfiend'] },
  '11813722': {
    families: ['naturia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['naturia'], categories: ['monster'] }],
  },
  '11819616': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '11834972': { families: ['laval'] },
  '11868731': {
    families: ['madolche'],
    gates: [{ zone: 'deck', kind: 'search', families: ['madolche'], categories: ['monster'] }],
  },
  '11877465': { families: ['gishki'] },
  '11901678': { named: [74677422], families: ['archfiend'] },
  '11913700': { named: [89943723], gates: [{ zone: 'hand', kind: 'summon', named: [89943723] }] },
  '11925569': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['dinosaur'], categories: ['monster'] }],
  },
  '11958188': { families: ['bujin'] },
  '12071500': { named: [94820406] },
  '12171659': {
    named: [56433456],
    gates: [{ zone: 'deck', kind: 'search', named: [56433456] }],
    traits: 4,
  },
  '12206212': { traits: 128 },
  '12275533': { traits: 256 },
  '12324546': { families: ['six samurai'] },
  '12423762': { traits: 260 },
  '12435193': { named: [36623431] },
  '12444060': {
    families: ['artifact'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['artifact'], categories: ['monster'] }],
  },
  '12467005': { traits: 1032 },
  '12469386': { traits: 1288 },
  '12510878': { named: [18036057], traits: 256 },
  '12538374': { traits: 1288 },
  '12600382': { named: [33396948, 70903634, 7902349, 8124921, 44519536], traits: 128 },
  '12644061': {
    families: ['crystal beast'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['crystal beast'], categories: ['monster'] }],
    sends: [{ zone: 'deck', kind: 'send', families: ['crystal beast'], categories: ['monster'] }],
    traits: 16,
  },
  '12652643': {
    named: [83104731, 31557782],
    gates: [{ zone: 'grave', kind: 'revive', named: [83104731] }],
  },
  '12670770': { traits: 8 },
  '12744567': { named: [48739166], traits: 256 },
  '12755462': { named: [4206964] },
  '12800777': { traits: 128 },
  '12817939': { named: [58206034], gates: [{ zone: 'hand', kind: 'summon', named: [58206034] }] },
  '12836042': { traits: 512 },
  '12940613': { families: ['madolche'] },
  '12965761': { named: [46571052], traits: 256 },
  '12980373': {
    families: ['madolche'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['madolche'], categories: ['monster'] }],
  },
  '12986778': { families: ['meklord'] },
  '12986807': {
    families: ['laval'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['laval'], categories: ['monster'] }],
  },
  '13002461': {
    families: ['spellbook'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['spellbook'], categories: ['spell'] }],
  },
  '13030280': { named: [77631175] },
  '13108445': { named: [27126980], families: ['gem knight'], traits: 8 },
  '13166204': { families: ['gagaga'] },
  '13166648': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        races: ['dragon'],
        attributes: ['light'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
    ],
  },
  '13250922': { traits: 128 },
  '13313278': { traits: 256 },
  '13314457': { traits: 8 },
  '13316346': { families: ['gadget'] },
  '13361027': { families: ['dragunity'] },
  '13391185': {
    families: ['noble arms', 'noble knight'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['noble knight'], categories: ['monster'] }],
  },
  '13455953': {
    families: ['nordic', 'nordic relic'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['nordic relic'] }],
  },
  '13474291': { families: ['cloudian'], traits: 128 },
  '13504844': { families: ['x saber'] },
  '13513663': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['dragon'], categories: ['monster'] }],
  },
  '13521194': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['fiend'], categories: ['monster'], uncertain: true },
    ],
    traits: 1032,
  },
  '13522325': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
    traits: 128,
  },
  '13574687': { named: [6142213] },
  '13582837': { traits: 64 },
  '13604200': {
    named: [38033121, 46986414],
    gates: [{ zone: 'hand', kind: 'summon', named: [46986414] }],
  },
  '13626450': { traits: 4 },
  '13722870': {
    named: [46986414, 45231177, 49217579],
    gates: [{ zone: 'hand', kind: 'summon', named: [49217579] }],
  },
  '13756293': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['dragon'], categories: ['monster'] }],
  },
  '13803864': { named: [27288416] },
  '13821299': { traits: 128 },
  '13839120': { named: [41172955], gates: [{ zone: 'deck', kind: 'search', named: [41172955] }] },
  '13857930': { named: [17732278] },
  '13893596': { families: ['forbidden one'], traits: 128 },
  '13955608': { named: [41172955, 86445415, 13839120], traits: 256 },
  '13959634': { traits: 128 },
  '13997673': { named: [36623431], families: ['koa ki meiru'], traits: 4 },
  '14001430': { families: ['madolche'] },
  '14047624': {
    families: ['laval'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['laval'], categories: ['monster'] }],
  },
  '14141448': { named: [58192742, 40240595], traits: 128 },
  '14154221': { families: ['evoltile'] },
  '14212201': {
    families: ['vampire'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['vampire'],
        attributes: ['dark'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '14235211': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '14258627': { traits: 256 },
  '14289852': {
    sends: [{ zone: 'deck', kind: 'send', races: ['rock'], categories: ['monster'] }],
    traits: 16,
  },
  '14291024': { named: [10992251], traits: 128 },
  '14462257': { traits: 1032 },
  '14464864': {
    families: ['nordic'],
    gates: [{ zone: 'deck', kind: 'search', families: ['nordic'], categories: ['monster'] }],
  },
  '14466224': { traits: 128 },
  '14472500': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['insect'], categories: ['monster'], uncertain: true },
    ],
  },
  '14506878': {
    gates: [{ zone: 'grave', kind: 'revive', levelMin: 4, levelMax: 4, categories: ['monster'] }],
  },
  '14536035': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['dark'], categories: ['monster'] }],
    sends: [{ zone: 'deck', kind: 'send', attributes: ['dark'], categories: ['monster'] }],
    traits: 276,
  },
  '14550855': {
    families: ['infernity'],
    gates: [{ zone: 'deck', kind: 'cost', families: ['infernity'] }],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 2,
  },
  '14553285': {
    named: [31924889],
    gates: [{ zone: 'grave', kind: 'summon', named: [31924889] }],
    traits: 128,
  },
  '14568951': { traits: 4 },
  '14613029': { families: ['morphtronic'] },
  '14644902': {
    gates: [{ zone: 'extra', kind: 'summon', categories: ['monster'], monsterKinds: ['fusion'] }],
  },
  '14677495': { traits: 256 },
  '14745409': {
    families: ['noble knight'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['noble knight'],
        races: ['warrior'],
        categories: ['monster'],
      },
    ],
  },
  '14759024': {
    families: ['constellar'],
    gates: [{ zone: 'deck', kind: 'search', families: ['constellar'], categories: ['monster'] }],
  },
  '14771222': {
    sends: [{ zone: 'deck', kind: 'send', attributes: ['water'], categories: ['monster'] }],
    traits: 16,
  },
  '14772491': {
    families: ['neo spacian'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['neo spacian'], categories: ['monster'] }],
  },
  '14778250': { traits: 256 },
  '14785765': { traits: 1288 },
  '14824019': {
    families: ['spellbook'],
    gates: [{ zone: 'deck', kind: 'search', families: ['spellbook'], categories: ['spell'] }],
  },
  '14936691': { families: ['worm'] },
  '15013468': { named: [53569894], traits: 1288 },
  '15169262': { families: ['laval'], traits: 8 },
  '15187079': { families: ['earthbound immortal'] },
  '15270885': { named: [15259703] },
  '15286412': {
    families: ['aesir', 'nordic'],
    gates: [
      { zone: 'field', kind: 'cost', families: ['aesir', 'nordic'], categories: ['monster'] },
    ],
  },
  '15294090': { families: ['destiny hero'] },
  '15310033': { traits: 768 },
  '15313433': { families: ['infernity'], traits: 4 },
  '15341821': { traits: 1032 },
  '15381252': { traits: 4 },
  '15458892': { traits: 256 },
  '15471265': {
    named: [57116033],
    gates: [{ zone: 'grave', kind: 'cost', named: [57116033], categories: ['monster'] }],
  },
  '15475415': { families: ['alien'], traits: 256 },
  '15574615': { named: [80208158], traits: 128 },
  '15576074': {
    families: ['resonator'],
    gates: [
      { zone: 'deck', kind: 'search', levelMin: 4, levelMax: 4, categories: ['monster'] },
      { zone: 'grave', kind: 'revive', min: 2, families: ['resonator'], categories: ['monster'] },
    ],
  },
  '15605085': { families: ['genex'] },
  '15667446': { traits: 257 },
  '15717011': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        attributes: ['light'],
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '15721123': { traits: 256 },
  '15800838': { discards: [{ zone: 'hand', kind: 'send' }], traits: 4098 },
  '15839054': { named: [24094653], families: ['fusion'], traits: 1032 },
  '15854426': {
    gates: [
      { zone: 'deck', kind: 'summon', attributes: ['wind'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '15871676': {
    families: ['constellar'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['constellar'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '15941690': {
    families: ['chronomaly'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['chronomaly'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 256,
  },
  '15951532': { families: ['amazoness'] },
  '15981690': { traits: 1032 },
  '16067089': {
    named: [72677437, 8062132],
    gates: [{ zone: 'hand', kind: 'summon', named: [8062132] }],
  },
  '16111820': { families: ['jurrac'], traits: 1288 },
  '16135253': {
    gates: [
      { zone: 'grave', kind: 'summon', races: ['fairy'], categories: ['monster'], uncertain: true },
    ],
  },
  '16157341': { families: ['bujin'] },
  '16197610': {
    named: [80825553],
    families: ['cloudian'],
    gates: [{ zone: 'deck', kind: 'summon', named: [80825553] }],
  },
  '16241441': {
    named: [42015635, 89621922],
    gates: [{ zone: 'hand', kind: 'summon', named: [89621922] }],
  },
  '16255442': {
    gates: [{ zone: 'grave', kind: 'search', attributes: ['light'], categories: ['monster'] }],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 2,
  },
  '16259549': { traits: 8 },
  '16272453': { families: ['ninjitsu art'] },
  '16279989': {
    families: ['ghostrick'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['ghostrick'], categories: ['spell', 'trap'] },
    ],
    traits: 128,
  },
  '16304628': { families: ['elemental hero'] },
  '16308000': { families: ['aesir'] },
  '16366944': {
    families: ['butterspy'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['butterspy'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    traits: 8,
  },
  '16392422': { named: [15259703] },
  '16435215': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '16437822': { named: [75560629] },
  '16475472': { families: ['archfiend'] },
  '16480084': {
    families: ['evoltile'],
    gates: [{ zone: 'deck', kind: 'search', families: ['evoltile'], categories: ['monster'] }],
  },
  '16516630': { families: ['blackwing'], traits: 1032 },
  '16550875': {
    families: ['inzektor'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['inzektor'], categories: ['monster'] }],
  },
  '16556849': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        min: 2,
        attributes: ['light'],
        categories: ['monster'],
        uncertain: true,
      },
      { zone: 'grave', kind: 'cost', min: 2, attributes: ['light'], categories: ['monster'] },
    ],
  },
  '16616620': { families: ['chrysalis'] },
  '16638212': { traits: 256 },
  '16674846': {
    gates: [
      {
        zone: 'grave',
        kind: 'search',
        races: ['warrior'],
        categories: ['monster'],
        monsterKinds: ['tuner'],
        uncertain: true,
      },
    ],
  },
  '16693254': { families: ['gishki'] },
  '16708652': { families: ['karakuri'] },
  '16796157': { named: [80208158] },
  '16828633': {
    named: [68505803],
    families: ['genex'],
    gates: [{ zone: 'field', kind: 'condition', families: ['genex'], categories: ['monster'] }],
  },
  '16886617': { traits: 128 },
  '16889337': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        categories: ['monster'],
        monsterKinds: ['spirit'],
        excludeSelf: true,
      },
    ],
  },
  '16898077': { traits: 128 },
  '16906241': {
    families: ['constellar'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['constellar'], categories: ['monster'] }],
  },
  '16923472': {
    families: ['wind up'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['wind up'], categories: ['monster'] }],
  },
  '16943770': {
    families: ['mecha phantom beast'],
    gates: [
      { zone: 'grave', kind: 'cost', families: ['mecha phantom beast'], categories: ['monster'] },
      {
        zone: 'grave',
        kind: 'cost',
        families: ['mecha phantom beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '16956455': { traits: 4 },
  '16984449': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['gemini'] }],
  },
  '17021204': { traits: 256 },
  '17032740': { named: [17732278] },
  '17045014': { families: ['evoltile'] },
  '17052477': { traits: 4 },
  '17129783': { families: ['constellar'] },
  '17132130': { families: ['destiny hero'], traits: 128 },
  '17189532': {
    families: ['bounzer'],
    gates: [{ zone: 'deck', kind: 'search', min: 2, families: ['bounzer'] }],
  },
  '17189677': { traits: 4 },
  '17201174': {
    gates: [
      { zone: 'hand', kind: 'summon', attributes: ['water'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '17214465': { named: [22702055] },
  '17241370': {
    families: ['gishki'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['gishki'], categories: ['monster'] }],
  },
  '17259470': {
    gates: [
      { zone: 'hand', kind: 'cost', races: ['zombie'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '17285476': { families: ['naturia'] },
  '17286057': { named: [80887952], traits: 1288 },
  '17363041': {
    named: [42015635, 54959865],
    gates: [{ zone: 'hand', kind: 'summon', named: [54959865] }],
  },
  '17377751': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '17393207': {
    named: [47355498],
    gates: [{ zone: 'deck', kind: 'search', named: [47355498] }],
    traits: 4,
  },
  '17475251': { families: ['fire formation', 'fire fist'] },
  '17494901': {
    families: ['gagaga'],
    gates: [{ zone: 'field', kind: 'condition', families: ['gagaga'], categories: ['monster'] }],
  },
  '17502671': {
    families: ['infernity'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        families: ['infernity'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 1096,
  },
  '17536995': {
    families: ['heraldic beast'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['heraldic beast'], categories: ['monster'] },
    ],
  },
  '17548456': {
    families: ['jurrac'],
    gates: [{ zone: 'grave', kind: 'summon', categories: ['monster'], monsterKinds: ['tuner'] }],
  },
  '17573739': { traits: 256 },
  '17655904': { named: [89631139] },
  '17760003': { named: [68505803], discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '17810268': { families: ['cloudian'] },
  '17932494': { traits: 1032 },
  '17948378': { families: ['jurrac'] },
  '17955766': { traits: 4 },
  '18013090': { named: [96182448] },
  '18060565': { families: ['dragunity'] },
  '18063928': {
    gates: [{ zone: 'hand', kind: 'summon', levelMin: 4, levelMax: 4, categories: ['monster'] }],
  },
  '18175965': { named: [34022290, 81954378], traits: 392 },
  '18302224': {
    named: [89943723],
    families: ['neos'],
    gates: [{ zone: 'deck', kind: 'summon', named: [89943723] }],
  },
  '18318842': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] }],
    traits: 4,
  },
  '18322364': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 3,
        attributes: ['water'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '18378582': {
    named: [56433456],
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['light'], categories: ['monster'] }],
    traits: 132,
  },
  '18426196': {
    gates: [
      { zone: 'hand', kind: 'cost', races: ['warrior'], levelMax: 4, categories: ['monster'] },
      { zone: 'grave', kind: 'revive', races: ['warrior'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '18446701': {
    gates: [{ zone: 'field', kind: 'condition', races: ['spellcaster'], categories: ['monster'] }],
  },
  '18482591': { families: ['ice barrier'] },
  '18511384': { named: [24094653], gates: [{ zone: 'grave', kind: 'revive', named: [24094653] }] },
  '18517177': { families: ['koa ki meiru'] },
  '18591904': { traits: 4 },
  '18605135': { named: [22702055] },
  '18631392': { traits: 128 },
  '18634367': { named: [70902743] },
  '18698739': { named: [44682448], gates: [{ zone: 'deck', kind: 'search', named: [44682448] }] },
  '18712704': {
    families: ['infernity'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['infernity'], categories: ['monster'] }],
    traits: 64,
  },
  '18724123': { traits: 64 },
  '18752938': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['plant'], levelMax: 2, categories: ['monster'] },
    ],
  },
  '18828179': { named: [45045866], traits: 260 },
  '18865703': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
  },
  '18964575': { traits: 4 },
  '18988391': { traits: 1032 },
  '19019586': {
    gates: [{ zone: 'hand', kind: 'cost', categories: ['monster'], monsterKinds: ['normal'] }],
  },
  '19024706': { families: ['elemental hero'] },
  '19028307': {
    gates: [
      { zone: 'hand', kind: 'cost', races: ['beast warrior', 'machine'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '19086954': { named: [73698349], traits: 256 },
  '19113101': { traits: 1032 },
  '19139516': {
    families: ['scrap'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['scrap'], categories: ['monster'] }],
  },
  '19163116': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '19182751': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['machine'],
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '19310321': { families: ['heraldic beast'], traits: 1032 },
  '19312169': { named: [2468169] },
  '19333131': { families: ['ninja'] },
  '19337371': {
    named: [90219263],
    families: ['harpie'],
    gates: [{ zone: 'deck', kind: 'search', named: [90219263] }],
    traits: 1032,
  },
  '19353570': { traits: 256 },
  '19394153': { named: [21844576] },
  '19439119': {
    families: ['fabled'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['fabled'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '19441018': { traits: 128 },
  '19594506': {
    named: [42015635],
    gates: [{ zone: 'deck', kind: 'search', named: [42015635] }],
    traits: 4,
  },
  '19596712': { families: ['mermail'] },
  '19605133': { families: ['naturia'], traits: 1288 },
  '19642774': {
    gates: [{ zone: 'hand', kind: 'summon', levelMax: 2, categories: ['monster'] }],
    traits: 1032,
  },
  '19642889': { named: [36623431] },
  '19665973': { traits: 256 },
  '19667590': { families: ['gogogo'], traits: 1288 },
  '19680539': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        attributes: ['light'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 256,
  },
  '19700943': { traits: 128 },
  '19748583': {
    families: ['noble knight'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['noble knight'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '19827717': { traits: 4 },
  '19870120': { traits: 512 },
  '19932396': { families: ['steelswarm'] },
  '19959742': { traits: 1032 },
  '20032555': {
    families: ['gimmick puppet'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['gimmick puppet'], categories: ['monster'] }],
    traits: 4,
  },
  '20057949': { families: ['fortune lady'] },
  '20065322': { named: [40640057, 57116033] },
  '20277376': {
    gates: [
      { zone: 'hand', kind: 'cost', races: ['dragon'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', races: ['dragon'], categories: ['monster'] },
    ],
    traits: 4,
  },
  '20292186': { traits: 512 },
  '20349913': {
    families: ['galaxy'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['galaxy'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
    ],
    traits: 4,
  },
  '20368763': {
    families: ['mecha phantom beast'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['mecha phantom beast'], categories: ['monster'] },
    ],
  },
  '20374351': {
    families: ['laval'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['laval'], categories: ['monster'] }],
  },
  '20394040': { named: [40453765] },
  '20450925': { traits: 4 },
  '20457551': { families: ['koa ki meiru'] },
  '20470500': {
    gates: [{ zone: 'field', kind: 'condition', attributes: ['water'], categories: ['monster'] }],
  },
  '20474741': {
    gates: [{ zone: 'hand', kind: 'summon', levelMin: 3, levelMax: 3, categories: ['monster'] }],
  },
  '20563387': {
    named: [93568288],
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '20579538': { traits: 256 },
  '20638610': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['dragon'], categories: ['monster'] }],
  },
  '20686759': { families: ['morphtronic'] },
  '20781762': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['rock'], categories: ['monster'] }],
    sends: [{ zone: 'deck', kind: 'send', races: ['rock'], categories: ['monster'] }],
    traits: 16,
  },
  '20785975': { named: [94380860], traits: 256 },
  '20797524': { named: [83392426], gates: [{ zone: 'hand', kind: 'summon', named: [83392426] }] },
  '20802187': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        races: ['thunder'],
        attributes: ['light'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        uncertain: true,
      },
    ],
    traits: 8,
  },
  '20822520': { families: ['spellbook'] },
  '20838380': { traits: 256 },
  '20855340': {
    families: ['evolsaur'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['evolsaur'], categories: ['monster'] }],
  },
  '20858318': { named: [76922029, 61587183, 48768179, 74153887] },
  '20932152': { families: ['synchron'], traits: 256 },
  '20951752': { traits: 256 },
  '21007444': {
    families: ['six samurai'],
    gates: [
      { zone: 'grave', kind: 'revive', min: 2, families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '21051977': { named: [67445676], traits: 256 },
  '21143940': {
    families: ['hero', 'masked hero'],
    gates: [{ zone: 'extra', kind: 'summon', families: ['masked hero'], categories: ['monster'] }],
  },
  '21179143': { families: ['reptilianne'] },
  '21208154': { traits: 128 },
  '21223277': { families: ['noble knight', 'noble arms'] },
  '21237481': { traits: 4 },
  '21249921': { families: ['dragunity'] },
  '21350571': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        races: ['beast warrior', 'beast'],
        categories: ['monster'],
      },
    ],
  },
  '21362970': {
    named: [94878265],
    gates: [{ zone: 'deck', kind: 'summon', named: [94878265] }],
    traits: 4,
  },
  '21390858': {
    named: [19327348],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['spellcaster'],
        attributes: ['light'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 256,
  },
  '21414674': { named: [22530212, 68535320, 95929069], traits: 256 },
  '21420702': { named: [69537999] },
  '21496848': { families: ['gishki'] },
  '21502796': { traits: 32 },
  '21507589': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        races: ['sea serpent', 'fish', 'aqua'],
        categories: ['monster'],
      },
    ],
    traits: 4,
  },
  '21558682': { named: [31709826] },
  '21620076': { named: [33420078] },
  '21698716': { families: ['crystal beast'] },
  '21715135': {
    families: ['gagaga'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['gagaga'], categories: ['monster'] }],
    traits: 512,
  },
  '21767650': { families: ['mermail'], traits: 1032 },
  '21768554': { families: ['alien'] },
  '21785144': { families: ['lightsworn'], traits: 32 },
  '21790410': {
    families: ['inzektor'],
    gates: [{ zone: 'deck', kind: 'search', families: ['inzektor'] }],
  },
  '21831848': {
    families: ['gagaga'],
    gates: [{ zone: 'grave', kind: 'cost', min: 3, families: ['gagaga'], categories: ['monster'] }],
  },
  '21843307': { traits: 256 },
  '21924381': { families: ['heroic'] },
  '21947653': { named: [20721928] },
  '21954587': {
    families: ['abyss'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['abyss'], categories: ['spell', 'trap'] },
      { zone: 'hand', kind: 'cost', min: 2, attributes: ['water'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] },
    ],
    traits: 260,
  },
  '21977828': {
    families: ['inzektor'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['inzektor'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['inzektor'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '22009013': { families: ['steelswarm'] },
  '22020907': {
    families: ['elemental hero'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['elemental hero'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '22056710': {
    named: [53839837],
    gates: [{ zone: 'grave', kind: 'revive', races: ['zombie'], categories: ['monster'] }],
    traits: 132,
  },
  '22061412': { families: ['elemental hero'], traits: 8 },
  '22076135': {
    gates: [
      { zone: 'hand', kind: 'cost', attributes: ['water'], levelMax: 3, categories: ['monster'] },
      {
        zone: 'grave',
        kind: 'revive',
        attributes: ['water'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 4,
  },
  '22082163': { families: ['amazoness'] },
  '22110647': {
    families: ['mecha phantom beast'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['mecha phantom beast'], categories: ['monster'] },
    ],
  },
  '22134079': {
    named: [47355498],
    gates: [{ zone: 'grave', kind: 'revive', named: [47355498] }],
    traits: 8,
  },
  '22147147': { families: ['destiny hero'] },
  '22171591': {
    gates: [{ zone: 'deck', kind: 'search', races: ['psychic'], categories: ['monster'] }],
  },
  '22201234': { families: ['lightsworn'], traits: 32 },
  '22339232': { named: [32274490, 40991587, 36021814], traits: 4 },
  '22431243': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['dinosaur'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', races: ['reptile'], categories: ['monster'] },
    ],
  },
  '22446869': {
    families: ['mermail'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['mermail'], levelMax: 4, categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] },
    ],
    traits: 260,
  },
  '22512237': { traits: 64 },
  '22512406': {
    named: [10236520],
    families: ['ninja'],
    gates: [{ zone: 'field', kind: 'condition', families: ['ninja'], categories: ['monster'] }],
  },
  '22539270': { families: ['scrap'] },
  '22610082': { named: [48948935] },
  '22624373': { traits: 32 },
  '22666164': {
    named: [60999392, 23782705, 96384007, 58054262],
    gates: [
      { zone: 'hand', kind: 'summon', named: [58054262] },
      { zone: 'field', kind: 'cost', named: [60999392, 23782705, 96384007] },
    ],
  },
  '22751868': { families: ['karakuri'] },
  '22754505': {
    named: [25247218, 58843503],
    gates: [{ zone: 'deck', kind: 'summon', named: [58843503] }],
  },
  '22812068': { traits: 256 },
  '22835145': {
    families: ['blackwing'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['blackwing'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '22900598': {
    named: [62188962],
    families: ['vampire'],
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        families: ['vampire'],
        attributes: ['dark'],
        categories: ['monster'],
      },
    ],
  },
  '22991179': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['insect'], categories: ['monster'] }],
  },
  '22993208': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['beast warrior', 'winged beast', 'beast'],
        attributes: ['fire'],
        categories: ['monster'],
      },
    ],
  },
  '23008320': {
    families: ['resonator'],
    gates: [{ zone: 'deck', kind: 'search', families: ['resonator'], categories: ['monster'] }],
  },
  '23015896': {
    families: ['fire king'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['fire king'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 1288,
  },
  '23116808': {
    gates: [
      { zone: 'hand', kind: 'cost', attributes: ['fire'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', attributes: ['fire'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '23232295': { families: ['battlin boxer'] },
  '23234094': {
    families: ['evoltile'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dinosaur'],
        attributes: ['fire'],
        levelMax: 6,
        categories: ['monster'],
      },
    ],
  },
  '23265313': { traits: 4 },
  '23265594': {
    gates: [{ zone: 'field', kind: 'condition', races: ['machine'], categories: ['monster'] }],
  },
  '23297235': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['fire'],
        categories: ['monster'],
        uncertain: true,
        excludeSelf: true,
      },
    ],
  },
  '23299957': { families: ['vehicroid'] },
  '23303072': { traits: 128 },
  '23401839': {
    gates: [{ zone: 'deck', kind: 'search', categories: ['monster'], monsterKinds: ['ritual'] }],
  },
  '23408872': { families: ['frog'] },
  '23421244': { traits: 64 },
  '23440062': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['synchro'] }],
  },
  '23454876': { named: [51960178], traits: 8 },
  '23536866': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        attributes: ['water'],
        levelMin: 5,
        levelMax: 5,
        categories: ['monster'],
      },
    ],
    traits: 1032,
  },
  '23558733': { traits: 1288 },
  '23562407': {
    families: ['noble knight'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['noble knight'],
        races: ['warrior'],
        categories: ['monster'],
      },
    ],
  },
  '23571046': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['tuner'] }],
    traits: 1288,
  },
  '23639291': { families: ['cloudian'] },
  '23681456': { families: ['madolche'] },
  '23756165': {
    named: [87257460, 50140163],
    gates: [{ zone: 'hand', kind: 'summon', named: [50140163] }],
  },
  '23857661': { families: ['bujin'], traits: 1032 },
  '23869735': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['dinosaur'], categories: ['monster'] }],
    traits: 4,
  },
  '23874409': {
    families: ['karakuri'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['karakuri'], categories: ['monster'] }],
  },
  '23893227': {
    named: [70095154],
    families: ['cyber'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['cyber'], categories: ['spell', 'trap'] },
      { zone: 'deck', kind: 'summon', named: [70095154], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '23899727': {
    families: ['mermail'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['mermail'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '23915499': {
    named: [87526784, 50319138],
    gates: [{ zone: 'deck', kind: 'summon', named: [87526784] }],
  },
  '23927567': { named: [47355498] },
  '23950192': { families: ['ice barrier'] },
  '23965037': { named: [99414168] },
  '23979249': {
    families: ['bujin'],
    gates: [{ zone: 'deck', kind: 'condition', families: ['bujin'] }],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 258,
  },
  '23998625': { named: [97403510] },
  '24019261': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '24040093': {
    families: ['fabled'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['fabled'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'field', kind: 'condition', families: ['fabled'], categories: ['monster'] },
    ],
  },
  '24062258': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        attributes: ['dark'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '24082387': { families: ['alien'] },
  '24096228': { traits: 4 },
  '24101897': { families: ['ghostrick'], traits: 128 },
  '24103628': {
    families: ['hero'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['hero'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '24128274': { named: [22702055] },
  '24140059': { named: [47355498] },
  '24184846': { families: ['battlin boxer'], traits: 1032 },
  '24221808': { traits: 8 },
  '24285858': { families: ['gladiator beast'] },
  '24311372': { named: [68540059] },
  '24311595': { families: ['roid'] },
  '24317029': {
    families: ['gravekeeper s'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gravekeeper s'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '24362891': {
    families: ['evolsaur'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['evolsaur'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', races: ['reptile'], categories: ['monster'] },
    ],
  },
  '24384095': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        attributes: ['wind'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '24432029': {
    families: ['genex'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['genex'],
        attributes: ['dark'],
        categories: ['monster'],
      },
    ],
  },
  '24435369': { named: [22702055] },
  '24449083': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['fairy'], categories: ['monster'] },
      {
        zone: 'field',
        kind: 'condition',
        races: ['fairy'],
        levelMin: 1,
        levelMax: 1,
        categories: ['monster'],
      },
    ],
  },
  '24508238': { traits: 4 },
  '24566654': { named: [70902743] },
  '24621460': { families: ['karakuri'] },
  '24643836': {
    named: [12482652, 42941100, 79335209],
    gates: [{ zone: 'deck', kind: 'search', named: [12482652, 42941100, 79335209] }],
  },
  '24644634': {
    families: ['naturia'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        families: ['naturia'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '24658418': { families: ['galaxy'], traits: 256 },
  '24661486': { traits: 4 },
  '24694698': {
    families: ['naturia'],
    sends: [{ zone: 'deck', kind: 'send', families: ['naturia'], categories: ['monster'] }],
    traits: 16,
  },
  '24696097': { named: [44508094], traits: 256 },
  '24701235': {
    gates: [
      { zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['spirit'] },
    ],
    traits: 1032,
  },
  '24725825': { traits: 4 },
  '24731453': { traits: 768 },
  '24845628': {
    families: ['duston'],
    gates: [{ zone: 'deck', kind: 'search', families: ['duston'], categories: ['monster'] }],
  },
  '24857466': { traits: 256 },
  '24920410': { families: ['wind up'] },
  '24996659': { families: ['watt'] },
  '25067275': { traits: 512 },
  '25090294': {
    named: [62107981, 51085303],
    gates: [
      { zone: 'hand', kind: 'summon', named: [51085303] },
      { zone: 'hand', kind: 'cost', named: [62107981] },
    ],
  },
  '25119460': { named: [65622692, 64500000], traits: 4 },
  '25123082': {
    families: ['spellbook'],
    gates: [{ zone: 'deck', kind: 'search', families: ['spellbook'], categories: ['spell'] }],
  },
  '25165047': { named: [2403771] },
  '25171661': { traits: 64 },
  '25206027': { traits: 256 },
  '25236056': { traits: 128 },
  '25259669': { gates: [{ zone: 'hand', kind: 'summon', levelMax: 4, categories: ['monster'] }] },
  '25262697': { named: [47355498] },
  '25341652': { families: ['djinn'] },
  '25343017': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['psychic'], categories: ['monster'] }],
    traits: 8,
  },
  '25343280': { traits: 128 },
  '25366484': { families: ['elemental hero'] },
  '25373678': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['winged beast'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '25377819': {
    families: ['hieratic'],
    gates: [{ zone: 'deck', kind: 'search', families: ['hieratic'], categories: ['monster'] }],
  },
  '25407406': { families: ['gladiator beast'] },
  '25435080': { families: ['blackwing'] },
  '25460258': {
    gates: [
      { zone: 'hand', kind: 'cost', races: ['dragon'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
    ],
    sends: [{ zone: 'deck', kind: 'send', races: ['dragon'], categories: ['monster'] }],
    traits: 272,
  },
  '25484449': { families: ['wind up'], traits: 256 },
  '25524823': { families: ['gravekeeper s'] },
  '25531465': { traits: 1032 },
  '25573054': {
    named: [57116033, 98585345],
    gates: [
      { zone: 'hand', kind: 'summon', named: [98585345] },
      { zone: 'hand', kind: 'cost', named: [57116033] },
    ],
  },
  '25652655': { traits: 1032 },
  '25682811': { families: ['dragunity'] },
  '25700114': {
    families: ['duston'],
    gates: [{ zone: 'deck', kind: 'search', families: ['duston'], categories: ['monster'] }],
  },
  '25833572': { traits: 128 },
  '25847467': { traits: 1 },
  '25862681': { gates: [{ zone: 'hand', kind: 'summon', levelMax: 4, categories: ['monster'] }] },
  '25866285': { families: ['naturia'] },
  '25920413': { families: ['alien'], traits: 256 },
  '25924653': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'grave', kind: 'revive', families: ['gladiator beast'], categories: ['monster'] },
    ],
  },
  '25958491': { traits: 256 },
  '25988873': {
    families: ['dragunity'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['dragunity'],
        races: ['winged beast'],
        categories: ['monster'],
      },
    ],
  },
  '26016357': {
    families: ['madolche'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['madolche'], categories: ['spell', 'trap'] },
    ],
  },
  '26185991': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['insect'], categories: ['monster'] }],
  },
  '26293219': { named: [99899504] },
  '26329679': { families: ['constellar'] },
  '26345570': { families: ['chronomaly'] },
  '26381750': { families: ['laval'], traits: 1288 },
  '26400609': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['dragon'],
        attributes: ['water'],
        categories: ['monster'],
      },
    ],
    sends: [{ zone: 'deck', kind: 'send', categories: ['monster'] }],
    traits: 1308,
  },
  '26439287': { named: [70095154] },
  '26509612': { named: [74711057] },
  '26563200': { families: ['djinn'] },
  '26570480': { families: ['madolche'] },
  '26704411': {
    families: ['fabled'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['fabled'], categories: ['monster'] }],
    traits: 4,
  },
  '26708437': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '26722601': { families: ['steelswarm'] },
  '26732909': { families: ['spellbook'] },
  '26775203': { traits: 256 },
  '26834022': { families: ['gladiator beast'] },
  '26902560': { named: [24094653], gates: [{ zone: 'deck', kind: 'search', named: [24094653] }] },
  '26905245': { traits: 256 },
  '26932788': { named: [41182875] },
  '27004302': {
    families: ['gem knight'],
    gates: [{ zone: 'deck', kind: 'search', families: ['gem knight'], categories: ['monster'] }],
  },
  '27178262': {
    families: ['six samurai'],
    gates: [{ zone: 'field', kind: 'cost', families: ['six samurai'], categories: ['monster'] }],
  },
  '27189308': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        levelMin: 5,
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '27191436': { named: [58932615], families: ['elemental hero'] },
  '27207573': {
    families: ['steelswarm'],
    gates: [
      { zone: 'field', kind: 'cost', families: ['steelswarm'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['steelswarm'], categories: ['monster'] },
    ],
    sends: [{ zone: 'deck', kind: 'send', families: ['steelswarm'], categories: ['monster'] }],
    traits: 16,
  },
  '27337596': {
    gates: [{ zone: 'deck', kind: 'summon', races: ['dragon'], categories: ['monster'] }],
  },
  '27346636': { named: [78868776], families: ['gladiator beast'], traits: 4 },
  '27383110': { named: [44665365], traits: 1032 },
  '27407330': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['light'], categories: ['monster'] }],
    traits: 260,
  },
  '27491571': { traits: 128 },
  '27541267': { families: ['lswarm'] },
  '27632240': {
    sends: [{ zone: 'deck', kind: 'send', attributes: ['wind'], categories: ['monster'] }],
    traits: 16,
  },
  '27655513': {
    sends: [{ zone: 'deck', kind: 'send', min: 2, attributes: ['water'], categories: ['monster'] }],
    traits: 16,
  },
  '27769400': { traits: 256 },
  '27782503': {
    families: ['six samurai'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '27821104': {
    families: ['six samurai'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['six samurai'], categories: ['monster'] }],
  },
  '27927359': { named: [76812113] },
  '27944249': {
    families: ['gusto'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['gusto'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '27971137': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        levelMin: 1,
        levelMax: 1,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '28002611': { families: ['morphtronic'] },
  '28066831': {
    families: ['gusto'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['psychic'],
        attributes: ['wind'],
        categories: ['monster'],
        uncertain: true,
      },
      { zone: 'grave', kind: 'cost', families: ['gusto'], categories: ['monster'] },
    ],
  },
  '28118128': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['beast'],
        levelMin: 2,
        levelMax: 2,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '28124263': {
    families: ['morphtronic'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['morphtronic'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '28183605': { families: ['dragunity'] },
  '28190303': { families: ['blackwing'], traits: 256 },
  '28194325': {
    families: ['heroic challenger'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['heroic challenger'], categories: ['monster'] },
    ],
  },
  '28201945': {
    families: ['hole', 'traptrix'],
    gates: [{ zone: 'deck', kind: 'search', families: ['traptrix'], categories: ['monster'] }],
  },
  '28284902': { families: ['morphtronic'] },
  '28348939': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '28378427': { traits: 4 },
  '28388296': {
    families: ['scrap'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['scrap'], categories: ['monster'] }],
  },
  '28423537': {
    families: ['archfiend'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['archfiend'] }],
    traits: 512,
  },
  '28429121': { families: ['gishki'] },
  '28506708': {
    families: ['worm'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['worm'],
        races: ['reptile'],
        categories: ['monster'],
      },
    ],
  },
  '28529976': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['plant'], categories: ['monster'], uncertain: true },
    ],
  },
  '28553439': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['spellcaster'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', races: ['spellcaster'], categories: ['monster'] },
    ],
  },
  '28573958': { named: [56433456], families: ['the agent'], traits: 4 },
  '28577986': { families: ['mermail'] },
  '28637168': {
    gates: [{ zone: 'grave', kind: 'revive', levelMin: 3, levelMax: 3, categories: ['monster'] }],
  },
  '28643791': { families: ['aesir'] },
  '28649820': { traits: 256 },
  '28677304': { named: [43237273] },
  '28754338': { gates: [{ zone: 'hand', kind: 'summon', named: [47826112] }] },
  '28877100': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['gladiator beast'], categories: ['monster'] },
    ],
  },
  '28877602': {
    families: ['evolsaur'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['evolsaur'], categories: ['monster'] }],
  },
  '28890974': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['fairy'], categories: ['monster'] }],
  },
  '28912357': {
    families: ['geargia'],
    gates: [
      { zone: 'deck', kind: 'search', races: ['machine'], levelMax: 4, categories: ['monster'] },
      {
        zone: 'grave',
        kind: 'revive',
        families: ['geargia'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '28966434': { families: ['fortune lady'] },
  '28985331': {
    sends: [{ zone: 'deck', kind: 'send', attributes: ['dark'], categories: ['monster'] }],
    traits: 16,
  },
  '29013526': {
    gates: [{ zone: 'hand', kind: 'summon', attributes: ['wind'], categories: ['monster'] }],
  },
  '29088922': { families: ['fortune lady'] },
  '29139104': {
    gates: [{ zone: 'hand', kind: 'summon', attributes: ['earth'], categories: ['monster'] }],
  },
  '29146185': {
    families: ['spellbook'],
    gates: [
      { zone: 'grave', kind: 'revive', min: 2, families: ['spellbook'], categories: ['spell'] },
    ],
    traits: 512,
  },
  '29155212': { named: [62121] },
  '29216967': {
    families: ['gimmick puppet'],
    sends: [{ zone: 'deck', kind: 'send', families: ['gimmick puppet'], categories: ['monster'] }],
    traits: 16,
  },
  '29223325': { families: ['artifact'] },
  '29228350': { named: [48568432] },
  '29246354': {
    named: [42015635, 17732278],
    gates: [{ zone: 'hand', kind: 'summon', named: [17732278] }],
  },
  '29353756': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
    traits: 256,
  },
  '29357956': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        families: ['gladiator beast'],
        categories: ['monster'],
      },
    ],
  },
  '29400787': {
    families: ['ghostrick'],
    gates: [{ zone: 'deck', kind: 'search', families: ['ghostrick'] }],
  },
  '29436665': { traits: 128 },
  '29455728': { families: ['photon'] },
  '29552709': {
    families: ['gusto'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['gusto'] }],
  },
  '29587993': { families: ['mist valley'] },
  '29590752': {
    families: ['gladiator beast'],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 2,
  },
  '29612557': { named: [86188410] },
  '29618570': { traits: 4 },
  '29687169': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['spellcaster'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '29735721': { traits: 4 },
  '29795530': { traits: 1032 },
  '29826127': {
    families: ['dark world'],
    gates: [
      { zone: 'grave', kind: 'revive', min: 2, families: ['dark world'], categories: ['monster'] },
    ],
  },
  '29863101': { families: ['assault mode'] },
  '29876529': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        attributes: ['dark'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '29888389': {
    families: ['gishki'],
    gates: [{ zone: 'deck', kind: 'search', families: ['gishki'], categories: ['spell'] }],
    traits: 4,
  },
  '29905795': { families: ['fabled'], traits: 256 },
  '29934351': { families: ['earthbound immortal'] },
  '29981921': { families: ['six samurai'] },
  '29999161': { families: ['wind up'] },
  '30126992': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] }],
    traits: 128,
  },
  '30170981': { named: [94212438] },
  '30208479': { named: [76792184] },
  '30230789': {
    families: ['karakuri'],
    gates: [{ zone: 'deck', kind: 'search', families: ['karakuri'] }],
  },
  '30241314': { named: [54493213], gates: [{ zone: 'hand', kind: 'summon', named: [54493213] }] },
  '30243636': { named: [80811661] },
  '30299166': { families: ['worm'] },
  '30334522': { families: ['gishki'] },
  '30338466': {
    families: ['bujin'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['bujin'], categories: ['monster'] }],
  },
  '30341772': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
  },
  '30399511': {
    families: ['genex'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['genex'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '30435145': { named: [31557782] },
  '30450531': {
    named: [47355498],
    families: ['gravekeeper s'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['gravekeeper s'], categories: ['monster'] },
    ],
  },
  '30502181': {
    families: ['lightsworn'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['lightsworn'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '30562585': { families: ['infernity'], traits: 64 },
  '30587695': {
    gates: [
      {
        zone: 'field',
        kind: 'cost',
        races: ['insect'],
        levelMax: 4,
        categories: ['monster', 'spell', 'trap'],
      },
      { zone: 'grave', kind: 'revive', races: ['insect'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '30600344': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '30604579': { traits: 1288 },
  '30608985': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['spellcaster'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '30646525': { named: [52913738] },
  '30653113': { traits: 1 },
  '30770156': {
    named: [36623431],
    gates: [{ zone: 'deck', kind: 'search', named: [36623431] }],
    traits: 4,
  },
  '30794966': {
    families: ['hieratic'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        races: ['dragon'],
        attributes: ['light'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 256,
  },
  '30915572': { traits: 256 },
  '30929786': {
    families: ['fire fist', 'fire formation'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['fire fist'], categories: ['monster'] },
      { zone: 'field', kind: 'cost', families: ['fire formation'], categories: ['spell', 'trap'] },
    ],
  },
  '30936186': {
    named: [36623431],
    families: ['koa ki meiru'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['koa ki meiru'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '31038159': {
    gates: [
      { zone: 'grave', kind: 'search', races: ['dragon'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', races: ['dragon'], categories: ['monster'] },
    ],
    traits: 8,
  },
  '31066283': { named: [99721536] },
  '31076103': { named: [25343280], gates: [{ zone: 'hand', kind: 'summon', named: [25343280] }] },
  '31111109': {
    named: [42015635],
    families: ['neos', 'neo spacian', 'hero'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        named: [42015635],
        families: ['neos', 'neo spacian', 'hero'],
        categories: ['monster'],
      },
    ],
  },
  '31175914': { traits: 1032 },
  '31247589': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '31303283': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
  },
  '31383545': {
    families: ['x saber'],
    gates: [{ zone: 'deck', kind: 'search', families: ['x saber'], categories: ['monster'] }],
  },
  '31385077': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        attributes: ['dark', 'light'],
        levelMin: 5,
        categories: ['monster'],
      },
      { zone: 'grave', kind: 'revive', attributes: ['dark'], levelMin: 5, categories: ['monster'] },
    ],
  },
  '31423101': {
    gates: [{ zone: 'grave', kind: 'cost', min: 2, races: ['warrior'], categories: ['monster'] }],
    traits: 1032,
  },
  '31480215': {
    families: ['mecha phantom beast'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['mecha phantom beast'], categories: ['monster'] },
    ],
    traits: 1544,
  },
  '31516413': {
    families: ['hieratic'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
      { zone: 'hand', kind: 'cost', families: ['hieratic'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '31533704': {
    families: ['mecha phantom beast'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['mecha phantom beast'], categories: ['monster'] },
    ],
  },
  '31554054': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['xyz'] }],
    traits: 256,
  },
  '31557782': { traits: 256 },
  '31692182': { named: [36623431] },
  '31709826': { traits: 1032 },
  '31764353': { named: [37744402], traits: 256 },
  '31764700': { traits: 128 },
  '31768112': {
    gates: [{ zone: 'field', kind: 'condition', races: ['machine'], categories: ['monster'] }],
  },
  '31786629': { traits: 4 },
  '31801517': { named: [93717133], traits: 256 },
  '31826057': { families: ['symphonic warrior'], traits: 1032 },
  '31828916': {
    gates: [{ zone: 'deck', kind: 'summon', races: ['machine'], categories: ['monster'] }],
  },
  '31829185': {
    gates: [{ zone: 'grave', kind: 'cost', min: 3, races: ['fiend'], categories: ['monster'] }],
    traits: 1160,
  },
  '31887905': { named: [37970940], traits: 256 },
  '31890399': { named: [81933259] },
  '31893528': { named: [94212438] },
  '31904181': { families: ['six samurai'] },
  '31930787': { traits: 384 },
  '32061744': { families: ['watt'] },
  '32180819': {
    gates: [{ zone: 'field', kind: 'condition', races: ['psychic'], categories: ['monster'] }],
  },
  '32207100': { gates: [{ zone: 'field', kind: 'cost', levelMax: 2, categories: ['monster'] }] },
  '32224143': { families: ['ghostrick'] },
  '32233746': {
    families: ['lightsworn'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['lightsworn'], categories: ['monster'] }],
  },
  '32271987': {
    sends: [{ zone: 'deck', kind: 'send', categories: ['monster'], monsterKinds: ['gemini'] }],
    traits: 16,
  },
  '32314730': {
    named: [36623431],
    families: ['koa ki meiru'],
    gates: [{ zone: 'grave', kind: 'search', families: ['koa ki meiru'] }],
  },
  '32339440': {
    families: ['bujin'],
    gates: [{ zone: 'deck', kind: 'search', families: ['bujin'], categories: ['monster'] }],
  },
  '32391566': { traits: 256 },
  '32393580': {
    gates: [{ zone: 'field', kind: 'condition', attributes: ['water'], categories: ['monster'] }],
  },
  '32446630': { named: [56051086] },
  '32485518': { named: [4064256], gates: [{ zone: 'grave', kind: 'revive', named: [4064256] }] },
  '32491822': { traits: 128 },
  '32539892': { traits: 1 },
  '32542011': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        attributes: ['water', 'fire'],
        levelMin: 7,
        categories: ['monster'],
      },
    ],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 2,
  },
  '32543380': { named: [21420702], traits: 128 },
  '32559361': { named: [1992816] },
  '32603633': { families: ['six samurai'], traits: 512 },
  '32619583': { traits: 1 },
  '32623004': { families: ['penguin'], traits: 1288 },
  '32696942': { gates: [{ zone: 'hand', kind: 'summon', levelMax: 3, categories: ['monster'] }] },
  '32710364': { families: ['crystal beast'] },
  '32723153': { traits: 64 },
  '32744558': {
    families: ['genex'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['genex'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '32750341': {
    families: ['battlin boxer'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['battlin boxer'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '32750510': { traits: 256 },
  '32752319': { named: [7602840] },
  '32761286': { families: ['scrap'] },
  '32807846': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['warrior'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '32872833': {
    gates: [
      { zone: 'field', kind: 'condition', levelMin: 8, levelMax: 8, categories: ['monster'] },
    ],
  },
  '32919136': { families: ['archfiend'] },
  '33017655': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['fiend'], categories: ['monster'] }],
    discards: [{ zone: 'hand', kind: 'send', races: ['fiend'], categories: ['monster'] }],
    traits: 2,
  },
  '33031674': { named: [60258960] },
  '33034646': {
    families: ['ninja'],
    gates: [{ zone: 'field', kind: 'condition', families: ['ninja'], categories: ['monster'] }],
  },
  '33057951': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['sea serpent', 'fish', 'aqua'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '33093439': { traits: 128 },
  '33184236': { families: ['karakuri'] },
  '33198837': { traits: 32 },
  '33236860': { families: ['blackwing'] },
  '33244944': {
    named: [33396948, 70903634, 7902349, 8124921, 44519536, 12600382],
    gates: [{ zone: 'hand', kind: 'summon', named: [12600382] }],
  },
  '33252803': { families: ['number'] },
  '33302407': { families: ['iron chain'] },
  '33347467': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] }],
    traits: 128,
  },
  '33365932': { traits: 1032 },
  '33396948': { named: [8124921, 44519536, 70903634, 7902349] },
  '33413638': { traits: 1032 },
  '33420078': { traits: 1288 },
  '33537328': { families: ['earthbound immortal'] },
  '33551032': {
    families: ['umbral horror'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        families: ['umbral horror'],
        categories: ['monster'],
      },
    ],
  },
  '33574806': { families: ['elemental hero'] },
  '33611061': { families: ['bujin'] },
  '33725002': {
    named: [66970002],
    families: ['utopia'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['utopia'], categories: ['monster'] }],
  },
  '33725271': { families: ['volcanic'] },
  '33731070': { traits: 1 },
  '33776734': { traits: 256 },
  '33846209': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['gemini'],
      },
    ],
  },
  '33866130': {
    families: ['naturia'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['naturia'], levelMax: 4, categories: ['monster'] },
    ],
    traits: 8,
  },
  '33883834': { families: ['six samurai'] },
  '33911264': { traits: 256 },
  '33951077': { named: [54539105] },
  '33970665': { families: ['scrap'] },
  '33972299': {
    named: [68505803],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['genex'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '33981008': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['spellcaster'],
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'grave',
        kind: 'cost',
        families: ['spellbook'],
        categories: ['spell'],
        excludeSelf: true,
      },
    ],
  },
  '34002992': { traits: 4 },
  '34004470': { traits: 4 },
  '34022290': { traits: 256 },
  '34026662': { families: ['evoltile'] },
  '34086406': { sends: [{ zone: 'deck', kind: 'send' }], traits: 16 },
  '34088136': { named: [34830502], gates: [{ zone: 'hand', kind: 'summon', named: [34830502] }] },
  '34103656': { named: [22702055] },
  '34109611': { families: ['gusto'] },
  '34116027': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['winged beast', 'dragon'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    discards: [
      { zone: 'hand', kind: 'send', races: ['winged beast', 'dragon'], categories: ['monster'] },
    ],
    traits: 2,
  },
  '34149830': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['warrior'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '34187685': { discards: [{ zone: 'hand', kind: 'send', categories: ['monster'] }], traits: 2 },
  '34193084': { traits: 256 },
  '34230233': { families: ['dark world'], traits: 1289 },
  '34294855': { traits: 1032 },
  '34351849': { families: ['frog'] },
  '34471458': {
    families: ['fortune lady'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['fortune lady'], categories: ['monster'] }],
  },
  '34475451': { traits: 256 },
  '34487429': {
    families: ['crystal beast'],
    gates: [{ zone: 'field', kind: 'cost', families: ['crystal beast'], categories: ['monster'] }],
  },
  '34545235': { named: [36623431] },
  '34620088': { traits: 1288 },
  '34627841': { named: [89631139], gates: [{ zone: 'hand', kind: 'summon', named: [89631139] }] },
  '34680482': {
    families: ['madolche'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['madolche'], categories: ['monster'] }],
  },
  '34707034': {
    families: ['mermail'],
    gates: [
      { zone: 'grave', kind: 'revive', min: 3, families: ['mermail'], categories: ['monster'] },
    ],
  },
  '34796454': { traits: 1280 },
  '34830502': { named: [19877898], gates: [{ zone: 'hand', kind: 'summon', named: [19877898] }] },
  '34834619': {
    named: [85346853],
    gates: [{ zone: 'hand', kind: 'summon', named: [85346853] }],
    traits: 1032,
  },
  '34838437': {
    families: ['photon', 'galaxy'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['photon', 'galaxy'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '34961968': { named: [5818798], families: ['phantom beast'], traits: 1032 },
  '34968834': {
    gates: [{ zone: 'deck', kind: 'summon', races: ['fiend'], categories: ['monster'] }],
    traits: 1,
  },
  '35027493': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        attributes: ['dark'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '35073065': { traits: 256 },
  '35112613': {
    families: ['photon'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['photon'], categories: ['monster'] }],
    traits: 1032,
  },
  '35149085': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['beast'], categories: ['monster'], uncertain: true },
    ],
  },
  '35183853': { families: ['bujin'] },
  '35195612': {
    sends: [{ zone: 'deck', kind: 'send', attributes: ['earth'], categories: ['monster'] }],
    traits: 16,
  },
  '35224440': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['gladiator beast'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '35255456': { named: [89943723], families: ['elemental hero'] },
  '35307484': {
    families: ['malicevorous'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['fiend'],
        levelMin: 2,
        levelMax: 2,
        categories: ['monster'],
      },
    ],
  },
  '35419032': {
    families: ['lswarm'],
    gates: [{ zone: 'deck', kind: 'search', families: ['lswarm'], categories: ['monster'] }],
  },
  '35429292': { traits: 1032 },
  '35448319': { traits: 1288 },
  '35464895': {
    families: ['destiny hero'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['destiny hero'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '35486099': { families: ['crystal beast'] },
  '35537860': {
    gates: [
      { zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['synchro'] },
    ],
  },
  '35577420': { families: ['lightsworn'] },
  '35629124': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['dragon'], categories: ['monster'] }],
    traits: 1544,
  },
  '35631584': { families: ['constellar'] },
  '35781051': {
    gates: [{ zone: 'hand', kind: 'summon', families: ['arcana force'], categories: ['monster'] }],
  },
  '35787450': { named: [75041269] },
  '35803249': { traits: 128 },
  '35842855': { traits: 128 },
  '35848254': {
    gates: [
      { zone: 'hand', kind: 'summon', attributes: ['light'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '35866404': { traits: 256 },
  '35950025': {
    named: [93717133],
    families: ['photon', 'galaxy'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['photon', 'galaxy'], categories: ['monster'] },
    ],
  },
  '35952884': { named: [24696097], gates: [{ zone: 'extra', kind: 'summon', named: [24696097] }] },
  '35975813': { traits: 128 },
  '35984222': { traits: 1032 },
  '36021814': {
    named: [32274490],
    gates: [{ zone: 'grave', kind: 'cost', named: [32274490] }],
    traits: 256,
  },
  '36042004': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['dinosaur'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '36099620': { families: ['lightsworn'] },
  '36100154': { families: ['amazoness'] },
  '36227804': {
    families: ['gishki'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['gishki'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '36256625': { named: [44729197, 71218746, 99861526] },
  '36318200': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '36331074': { families: ['gusto'] },
  '36352429': { gates: [{ zone: 'deck', kind: 'search', levelMax: 4, categories: ['monster'] }] },
  '36378213': { families: ['roid'] },
  '36499284': {
    discards: [{ zone: 'hand', kind: 'send', races: ['beast warrior'], categories: ['monster'] }],
    traits: 2,
  },
  '36521459': { families: ['malefic'], traits: 128 },
  '36560997': { named: [36623431], families: ['koa ki meiru'], traits: 4 },
  '36569343': {
    sends: [{ zone: 'deck', kind: 'send', attributes: ['fire'], categories: ['monster'] }],
    traits: 16,
  },
  '36586443': { families: ['elemental hero'] },
  '36623431': { families: ['koa ki meiru'], traits: 1032 },
  '36625827': { named: [75041269] },
  '36643046': {
    families: ['synchron'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['synchron'], categories: ['monster'] }],
  },
  '36687247': { families: ['t g'], traits: 1024 },
  '36690018': { families: ['arcana force'] },
  '36737092': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        categories: ['monster'],
        monsterKinds: ['synchro'],
        uncertain: true,
      },
    ],
  },
  '36757171': {
    families: ['lswarm'],
    discards: [{ zone: 'hand', kind: 'send', families: ['lswarm'], categories: ['monster'] }],
    traits: 2,
  },
  '36834155': {
    families: ['photon'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['photon'], categories: ['monster'] }],
  },
  '36870345': {
    families: ['dragunity'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['dragunity'], categories: ['monster'] }],
    traits: 1032,
  },
  '36916401': {
    families: ['battlin boxer'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['battlin boxer'], categories: ['monster'] },
    ],
  },
  '36935434': { named: [64268668], gates: [{ zone: 'hand', kind: 'summon', named: [64268668] }] },
  '37038993': { traits: 8 },
  '37055344': { families: ['ghostrick'] },
  '37057012': { named: [64268668] },
  '37057743': {
    gates: [{ zone: 'grave', kind: 'revive', attributes: ['fire'], categories: ['monster'] }],
  },
  '37104630': { traits: 1032 },
  '37115575': { families: ['malefic'], traits: 1416 },
  '37132349': { families: ['ojama'] },
  '37164373': { families: ['madolche'] },
  '37169670': {
    named: [95526884],
    gates: [{ zone: 'grave', kind: 'summon', named: [95526884] }],
    traits: 128,
  },
  '37195861': {
    families: ['hero'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['hero'], categories: ['monster'] }],
  },
  '37231841': { gates: [{ zone: 'hand', kind: 'search', levelMin: 7, categories: ['monster'] }] },
  '37267041': { traits: 128 },
  '37300735': { traits: 1032 },
  '37318031': { families: ['elemental hero'] },
  '37322745': {
    gates: [
      { zone: 'deck', kind: 'search', families: ['naturia'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '37349495': { families: ['naturia'], traits: 8 },
  '37383714': {
    gates: [{ zone: 'deck', kind: 'summon', levelMin: 4, levelMax: 4, categories: ['monster'] }],
  },
  '37412656': {
    families: ['elemental hero'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['elemental hero'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '37421075': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        min: 2,
        races: ['reptile'],
        levelMax: 3,
        categories: ['monster'],
      },
      { zone: 'hand', kind: 'cost', races: ['dinosaur'], levelMin: 4, categories: ['monster'] },
    ],
  },
  '37421579': { named: [96851799] },
  '37436476': { families: ['laval'] },
  '37457534': { named: [31557782] },
  '37474917': {
    families: ['junk'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['junk'], categories: ['monster'] }],
  },
  '37507488': {
    gates: [{ zone: 'hand', kind: 'summon', levelMin: 4, levelMax: 4, categories: ['monster'] }],
  },
  '37511832': { named: [1127737], traits: 1032 },
  '37557626': {
    families: ['gishki'],
    gates: [{ zone: 'field', kind: 'condition', families: ['gishki'], categories: ['monster'] }],
  },
  '37620434': { families: ['archfiend'] },
  '37694547': {
    named: [31557782],
    gates: [{ zone: 'hand', kind: 'summon', named: [31557782], categories: ['monster'] }],
  },
  '37721209': { named: [22702055], gates: [{ zone: 'field', kind: 'cost', named: [22702055] }] },
  '37745919': {
    families: ['morphtronic'],
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        families: ['morphtronic'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '37781520': {
    families: ['abyss', 'mermail'],
    gates: [
      { zone: 'hand', kind: 'cost', min: 3, attributes: ['water'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', families: ['mermail'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['abyss'], categories: ['spell', 'trap'] },
    ],
    traits: 260,
  },
  '37803172': {
    families: ['hazy flame'],
    gates: [
      { zone: 'deck', kind: 'summon', min: 2, families: ['hazy flame'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['fire'], categories: ['monster'] },
    ],
  },
  '37806313': { families: ['ice barrier'] },
  '37984162': { traits: 1032 },
  '37993923': { traits: 8 },
  '38007744': { traits: 256 },
  '38041940': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['plant'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '38049541': { families: ['genex'], traits: 4 },
  '38049934': { families: ['laval'] },
  '38107923': { traits: 1288 },
  '38109772': { traits: 256 },
  '38120068': {
    gates: [{ zone: 'hand', kind: 'cost', levelMin: 8, levelMax: 8, categories: ['monster'] }],
    traits: 4,
  },
  '38250531': { traits: 1288 },
  '38280762': {
    families: ['six samurai'],
    gates: [
      { zone: 'grave', kind: 'cost', min: 2, families: ['six samurai'], categories: ['monster'] },
    ],
    traits: 128,
  },
  '38354937': { families: ['genex'] },
  '38369349': { named: [15259703], families: ['toon'], traits: 128 },
  '38430673': { named: [30241314] },
  '38450736': { families: ['inzektor'], traits: 1032 },
  '38492752': { families: ['laval'] },
  '38495396': { families: ['constellar'] },
  '38522377': { families: ['meklord'], traits: 128 },
  '38525760': { families: ['hazy'], gates: [{ zone: 'deck', kind: 'search', families: ['hazy'] }] },
  '38528901': {
    families: ['ice barrier'],
    gates: [{ zone: 'deck', kind: 'search', families: ['ice barrier'], categories: ['monster'] }],
  },
  '38552107': { traits: 8 },
  '38643567': {
    families: ['inzektor'],
    gates: [{ zone: 'field', kind: 'condition', families: ['inzektor'], categories: ['monster'] }],
  },
  '38680149': {
    gates: [
      {
        zone: 'grave',
        kind: 'search',
        categories: ['monster'],
        monsterKinds: ['tuner'],
        uncertain: true,
      },
    ],
  },
  '38737148': { traits: 128 },
  '38777931': {
    families: ['utopia'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['utopia'], categories: ['monster'] }],
  },
  '38815069': { families: ['lightsworn'] },
  '38837163': { traits: 132 },
  '38898779': {
    named: [23693634],
    gates: [{ zone: 'grave', kind: 'summon', named: [23693634] }],
    traits: 128,
  },
  '38973775': {
    families: ['photon'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['photon'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '39037517': { named: [36623431] },
  '39091951': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['psychic'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '39118197': { families: ['karakuri'] },
  '39163598': { families: ['alien'] },
  '39180960': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '39191307': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['dragon'], categories: ['monster'], uncertain: true },
    ],
  },
  '39229392': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] }],
    traits: 1032,
  },
  '39261576': { families: ['gem knight'], traits: 1032 },
  '39272762': { named: [93717133] },
  '39284521': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['machine'], categories: ['monster'] }],
    traits: 128,
  },
  '39399168': { named: [65393205] },
  '39439590': { traits: 256 },
  '39477584': { families: ['fabled'] },
  '39512984': {
    families: ['gem knight', 'gem'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        families: ['gem knight'],
        levelMax: 7,
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '39648965': { families: ['meklord'] },
  '39672388': { families: ['evoltile'] },
  '39695323': {
    families: ['gogogo'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['gogogo'], categories: ['monster'] }],
  },
  '39699564': {
    families: ['fire fist', 'fire formation'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['fire fist'], categories: ['monster'] }],
  },
  '39701395': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['dragon'], uncertain: true }],
    traits: 4,
  },
  '39711336': {
    named: [88989706],
    gates: [{ zone: 'grave', kind: 'summon', races: ['zombie'], categories: ['monster'] }],
    traits: 128,
  },
  '39765115': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        min: 2,
        races: ['fish'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
      { zone: 'grave', kind: 'cost', min: 2, races: ['fish'], categories: ['monster'] },
    ],
  },
  '39806198': { families: ['gimmick puppet'], traits: 256 },
  '39823987': {
    named: [78275321, 66818682],
    gates: [{ zone: 'grave', kind: 'revive', named: [66818682] }],
  },
  '39829561': { traits: 1032 },
  '39905966': {
    families: ['gishki'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['gishki'],
        categories: ['monster', 'spell'],
        monsterKinds: ['ritual'],
      },
    ],
  },
  '39967326': {
    families: ['earthbound immortal'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['earthbound immortal'], categories: ['monster'] },
    ],
  },
  '40012727': { families: ['assault mode'] },
  '40048324': {
    named: [80280737],
    gates: [{ zone: 'deck', kind: 'search', named: [80280737] }],
    traits: 1032,
  },
  '40143123': {
    families: ['constellar'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['constellar'],
        levelMin: 5,
        levelMax: 5,
        categories: ['monster'],
      },
    ],
  },
  '40160226': {
    gates: [
      { zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', races: ['sea serpent'], categories: ['monster'] },
    ],
  },
  '40164421': {
    families: ['lightsworn'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['dragon'],
        attributes: ['light'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
    traits: 32,
  },
  '40189917': { families: ['flamvell'] },
  '40213117': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['spellcaster'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '40230018': { families: ['spellbook'] },
  '40240595': {
    named: [58192742],
    gates: [{ zone: 'field', kind: 'condition', named: [58192742] }],
  },
  '40253382': { families: ['t g'] },
  '40279770': {
    families: ['blackwing'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['blackwing'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '40320754': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['plant'], categories: ['monster'] }],
  },
  '40343749': { families: ['duston'] },
  '40348946': { traits: 1032 },
  '40390147': {
    named: [93717133],
    families: ['photon'],
    gates: [
      { zone: 'hand', kind: 'summon', named: [93717133] },
      { zone: 'deck', kind: 'summon', named: [93717133] },
    ],
  },
  '40418351': { named: [41230939, 77625948, 3019642] },
  '40453765': { named: [20394040] },
  '40555959': {
    families: ['infernity'],
    gates: [{ zone: 'field', kind: 'condition', families: ['infernity'], categories: ['monster'] }],
  },
  '40591390': { named: [75041269], families: ['destiny hero'] },
  '40607210': { traits: 1288 },
  '40619825': { families: ['archfiend'], traits: 8 },
  '40640057': { traits: 4 },
  '40666140': {
    families: ['nordic'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['nordic'], categories: ['monster'] }],
  },
  '40703222': { named: [40640057], gates: [{ zone: 'hand', kind: 'cost', named: [40640057] }] },
  '40732515': { named: [39910367], traits: 1292 },
  '40830387': { named: [31557782] },
  '40844552': {
    families: ['nordic'],
    gates: [{ zone: 'hand', kind: 'cost', min: 2, families: ['nordic'], categories: ['monster'] }],
  },
  '40854197': { families: ['hero'] },
  '40908371': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['normal'] }],
  },
  '40916023': { traits: 128 },
  '40921744': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['dark'], categories: ['monster'] }],
  },
  '40941889': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
  },
  '40991587': { named: [32274490] },
  '41006930': {
    gates: [{ zone: 'grave', kind: 'cost', min: 2, attributes: ['dark'], categories: ['monster'] }],
  },
  '41077745': { traits: 4 },
  '41090784': { families: ['ice barrier'] },
  '41142615': { discards: [{ zone: 'hand', kind: 'send', categories: ['monster'] }], traits: 2 },
  '41147577': { named: [14152862] },
  '41158734': {
    named: [42280216],
    gates: [
      { zone: 'grave', kind: 'summon', named: [42280216] },
      { zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['tuner'] },
    ],
  },
  '41172955': { named: [86445415], gates: [{ zone: 'deck', kind: 'search', named: [86445415] }] },
  '41181774': { families: ['earthbound immortal'] },
  '41182875': { named: [26932788] },
  '41197012': { families: ['resonator'] },
  '41201555': { named: [36623431] },
  '41234315': { named: [89493368], gates: [{ zone: 'hand', kind: 'summon', named: [89493368] }] },
  '41269771': {
    families: ['constellar'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['constellar'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '41309158': { named: [15914410] },
  '41329458': {
    families: ['mecha phantom beast'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        min: 2,
        families: ['mecha phantom beast'],
        categories: ['monster'],
      },
      { zone: 'hand', kind: 'cost', families: ['mecha phantom beast'], categories: ['monster'] },
    ],
    traits: 260,
  },
  '41386308': {
    sends: [{ zone: 'deck', kind: 'send', levelMax: 4, categories: ['monster'] }],
    traits: 16,
  },
  '41398771': { traits: 4 },
  '41426869': { named: [64631466] },
  '41431329': { traits: 1032 },
  '41442341': {
    gates: [{ zone: 'grave', kind: 'revive', min: 2, races: ['fiend'], categories: ['monster'] }],
  },
  '41458579': { families: ['six samurai'] },
  '41470137': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '41493640': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        attributes: ['earth'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '41620959': {
    sends: [{ zone: 'deck', kind: 'send', races: ['dragon'], categories: ['monster'] }],
    traits: 16,
  },
  '41639001': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '41705642': {
    gates: [{ zone: 'hand', kind: 'summon', categories: ['monster'], monsterKinds: ['tuner'] }],
  },
  '41788781': { traits: 256 },
  '41855169': { traits: 4 },
  '41859700': { traits: 1032 },
  '41930553': {
    discards: [{ zone: 'hand', kind: 'send', races: ['fiend'], categories: ['monster'] }],
    traits: 2050,
  },
  '42015635': { named: [89943723] },
  '42024143': { families: ['x saber'], traits: 256 },
  '42079445': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['synchro'] }],
  },
  '42082363': {
    families: ['gusto'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['gusto'], categories: ['monster'] }],
  },
  '42175079': { named: [10080320] },
  '42239546': {
    named: [42015635, 80344569],
    gates: [{ zone: 'hand', kind: 'summon', named: [80344569] }],
  },
  '42280216': {
    named: [78275321, 78552773],
    gates: [{ zone: 'deck', kind: 'search', named: [78275321, 78552773] }],
    traits: 256,
  },
  '42314669': { traits: 512 },
  '42328171': { families: ['wind up'] },
  '42338879': { traits: 256 },
  '42386471': { named: [15259703] },
  '42391240': {
    families: ['constellar'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['constellar'], categories: ['monster'] }],
  },
  '42502956': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['beast'], categories: ['monster'] }],
  },
  '42534368': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['normal'] }],
  },
  '42548470': { families: ['wind up'] },
  '42551040': {
    families: ['bujin'],
    gates: [{ zone: 'field', kind: 'condition', families: ['bujin'], categories: ['monster'] }],
    traits: 1032,
  },
  '42592719': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '42598242': { traits: 4 },
  '42682609': {
    named: [42015635, 17955766],
    gates: [{ zone: 'hand', kind: 'summon', named: [17955766] }],
  },
  '42737833': {
    families: ['x saber'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['x saber'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '42810973': { named: [63977008] },
  '42874792': { families: ['wind up'] },
  '42940404': {
    families: ['machina'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['machina'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'field', kind: 'condition', races: ['machine'], categories: ['monster'] },
    ],
  },
  '42945701': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
  },
  '43002864': {
    families: ['reptilianne'],
    gates: [{ zone: 'deck', kind: 'search', families: ['reptilianne'], categories: ['monster'] }],
  },
  '43014054': { traits: 1032 },
  '43061293': { traits: 64 },
  '43114901': {
    families: ['gem knight'],
    gates: [{ zone: 'deck', kind: 'search', families: ['gem knight'] }],
  },
  '43138260': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        races: ['fish'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    traits: 256,
  },
  '43140791': {
    gates: [{ zone: 'field', kind: 'condition', races: ['insect'], categories: ['monster'] }],
  },
  '43318266': { families: ['cloudian'] },
  '43378048': { named: [69890967] },
  '43378076': { traits: 512 },
  '43405287': { families: ['destiny hero'] },
  '43417563': { named: [4849037] },
  '43452193': { families: ['elemental hero'] },
  '43513897': { families: ['constellar'] },
  '43543777': {
    gates: [{ zone: 'grave', kind: 'search', categories: ['monster'], monsterKinds: ['spirit'] }],
    traits: 4,
  },
  '43586926': { traits: 1280 },
  '43644025': { families: ['chrysalis', 'neo spacian'] },
  '43694075': { named: [3627449] },
  '43708041': {
    families: ['hazy flame', 'hazy'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['hazy'] }],
  },
  '43708640': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        races: ['beast warrior'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '43748308': {
    families: ['fire formation', 'fire fist'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['fire fist'], categories: ['monster'] }],
  },
  '43751755': {
    named: [42015635, 43237273],
    gates: [{ zone: 'hand', kind: 'summon', named: [43237273] }],
  },
  '43797906': {
    named: [295517],
    gates: [{ zone: 'deck', kind: 'search', named: [295517] }],
    traits: 4,
  },
  '43841694': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['spellcaster'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
    ],
  },
  '43889633': { named: [22702055] },
  '43892408': { named: [38033121, 1784686] },
  '43906884': { families: ['blackwing'] },
  '43925870': { named: [68505803] },
  '43973174': { named: [17985575] },
  '44028461': {
    families: ['blackwing'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['blackwing'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '44046281': { traits: 1032 },
  '44125452': { traits: 256 },
  '44178886': { traits: 32 },
  '44236692': { families: ['synchron'] },
  '44250812': {
    families: ['gagaga'],
    gates: [{ zone: 'field', kind: 'condition', families: ['gagaga'], categories: ['monster'] }],
    traits: 256,
  },
  '44273680': {
    families: ['star seraph'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['star seraph'], categories: ['monster'] }],
  },
  '44330098': { traits: 256 },
  '44341034': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '44364207': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['machine'],
        attributes: ['light'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '44424095': { families: ['morphtronic'] },
  '44508094': { traits: 1288 },
  '44509898': { gates: [{ zone: 'grave', kind: 'revive', levelMax: 4, categories: ['monster'] }] },
  '44584775': {
    gates: [{ zone: 'deck', kind: 'summon', races: ['reptile'], categories: ['monster'] }],
  },
  '44595286': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['light'], categories: ['monster'] }],
    traits: 4,
  },
  '44635489': { families: ['constellar'], traits: 256 },
  '44665365': {
    named: [27383110],
    gates: [{ zone: 'hand', kind: 'cost', races: ['fairy'], categories: ['monster'] }],
  },
  '44676200': {
    families: ['elemental hero'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['elemental hero'], categories: ['monster'] },
    ],
  },
  '44682448': { traits: 256 },
  '44860890': { families: ['fire formation'], traits: 8 },
  '44877690': { families: ['ice barrier'] },
  '44887817': {
    gates: [
      { zone: 'grave', kind: 'summon', races: ['plant'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', races: ['plant'], categories: ['monster'] },
    ],
  },
  '44901281': { families: ['x saber'] },
  '44920699': {
    gates: [
      { zone: 'field', kind: 'condition', races: ['beast warrior'], categories: ['monster'] },
    ],
  },
  '45041488': { named: [36623431] },
  '45045866': {
    named: [81434470, 18828179],
    gates: [{ zone: 'deck', kind: 'search', named: [81434470, 18828179] }],
  },
  '45082499': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
  },
  '45118716': { traits: 1032 },
  '45133463': {
    named: [78552773, 78275321],
    gates: [{ zone: 'grave', kind: 'summon', named: [78552773, 78275321] }],
  },
  '45170821': { families: ['hero'] },
  '45222299': { families: ['gishki'] },
  '45247637': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '45358284': { traits: 256 },
  '45439263': { families: ['laval'], traits: 256 },
  '45452224': {
    gates: [{ zone: 'grave', kind: 'revive', levelMin: 1, levelMax: 1, categories: ['monster'] }],
  },
  '45458027': { traits: 128 },
  '45496268': {
    named: [71071546],
    families: ['super defense robot'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        named: [71071546],
        families: ['super defense robot'],
        categories: ['monster'],
      },
    ],
  },
  '45547649': { named: [76812113], gates: [{ zone: 'deck', kind: 'search', named: [76812113] }] },
  '45586855': { traits: 4 },
  '45651298': { traits: 768 },
  '45653036': { families: ['cloudian'] },
  '45662855': {
    families: ['gem', 'gem knight'],
    gates: [
      { zone: 'grave', kind: 'cost', families: ['gem', 'gem knight'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['gem knight'] },
      { zone: 'grave', kind: 'cost', families: ['gem'], categories: ['monster'] },
    ],
  },
  '45705025': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['psychic'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
    ],
    traits: 1032,
  },
  '45725480': {
    gates: [{ zone: 'hand', kind: 'cost', levelMin: 7, levelMax: 7, categories: ['monster'] }],
  },
  '45803070': {
    families: ['hole', 'traptrix'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['traptrix'], categories: ['monster'] }],
  },
  '45809008': {
    families: ['destiny hero'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['destiny hero'] }],
    traits: 4,
  },
  '45812361': { traits: 512 },
  '45894482': { traits: 256 },
  '45898858': {
    named: [22587018, 58071123, 85066822],
    gates: [
      { zone: 'hand', kind: 'summon', named: [85066822] },
      { zone: 'hand', kind: 'cost', min: 2, named: [22587018, 58071123] },
    ],
  },
  '45906428': { families: ['elemental hero'] },
  '45950291': { traits: 1544 },
  '46008667': { families: ['noble knight'], traits: 1032 },
  '46044841': {
    families: ['gusto'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['gusto'], categories: ['monster'] }],
  },
  '46089249': { named: [36623431] },
  '46159582': {
    families: ['gishki'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['gishki'],
        categories: ['monster'],
        monsterKinds: ['ritual'],
      },
    ],
    traits: 1032,
  },
  '46181000': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['union'],
      },
    ],
  },
  '46195773': { named: [67270095] },
  '46237548': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 256,
  },
  '46239604': {
    named: [84451804],
    families: ['frog'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['frog'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 8,
  },
  '46263076': { families: ['earthbound immortal'] },
  '46337945': {
    families: ['gishki'],
    gates: [
      { zone: 'grave', kind: 'revive', min: 2, families: ['gishki'], categories: ['monster'] },
    ],
  },
  '46363422': { named: [78193831], gates: [{ zone: 'hand', kind: 'summon', named: [78193831] }] },
  '46384403': { traits: 8 },
  '46384672': { named: [73879377], gates: [{ zone: 'hand', kind: 'summon', named: [73879377] }] },
  '46404281': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
  },
  '46427957': { named: [8198712] },
  '46571052': { named: [12965761], gates: [{ zone: 'hand', kind: 'summon', named: [12965761] }] },
  '46572756': { families: ['genex'] },
  '46609443': {
    gates: [
      { zone: 'deck', kind: 'summon', levelMin: 5, categories: ['monster'], uncertain: true },
    ],
  },
  '46668237': { traits: 1288 },
  '46759931': { families: ['hero'] },
  '46848859': { traits: 4 },
  '46874015': {
    families: ['six samurai'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['six samurai'], categories: ['monster'] }],
  },
  '46895036': {
    families: ['ghostrick'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['ghostrick'] }],
    traits: 1032,
  },
  '46897277': { traits: 512 },
  '46925518': {
    families: ['ghostrick'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['ghostrick'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
    traits: 128,
  },
  '46955770': { named: [47355498] },
  '47017574': { named: [97403510] },
  '47030842': {
    families: ['geargia'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['geargia'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['geargia'], categories: ['monster'] },
    ],
    traits: 264,
  },
  '47106439': {
    families: ['gishki'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['gishki'],
        categories: ['monster'],
        monsterKinds: ['ritual'],
      },
    ],
    traits: 4,
  },
  '47111934': { named: [11722335], traits: 1288 },
  '47120245': { families: ['noble arms'] },
  '47121070': { families: ['crystal beast'] },
  '47217354': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2050 },
  '47228077': {
    families: ['vylon'],
    gates: [{ zone: 'field', kind: 'condition', families: ['vylon'], categories: ['monster'] }],
  },
  '47264717': { families: ['stardust'] },
  '47274077': { named: [89943723] },
  '47325505': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['dinosaur'], levelMax: 6, categories: ['monster'] },
    ],
  },
  '47355498': { families: ['gravekeeper s'] },
  '47360060': {
    families: ['hieratic'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['hieratic'], categories: ['monster'] }],
  },
  '47387961': { families: ['heraldic beast'] },
  '47395382': { families: ['fabled'] },
  '47408488': { families: ['crystal beast'] },
  '47415292': { named: [11321183], traits: 256 },
  '47421985': { named: [68505803] },
  '47436247': { families: ['six samurai', 'shien'] },
  '47453433': { traits: 4 },
  '47480070': { families: ['amazoness'] },
  '47507260': { named: [74591968], gates: [{ zone: 'hand', kind: 'summon', named: [74591968] }] },
  '47596607': {
    families: ['elemental hero'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['elemental hero'], categories: ['monster'] },
    ],
  },
  '47606319': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['earth'], categories: ['monster'] }],
    traits: 128,
  },
  '47658964': { families: ['laval'] },
  '47660516': { families: ['cxyz'] },
  '47693640': {
    named: [10209545],
    gates: [{ zone: 'field', kind: 'condition', named: [10209545] }],
  },
  '47754278': { traits: 256 },
  '47778083': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '47795344': { families: ['naturia'], traits: 256 },
  '47826112': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        min: 3,
        attributes: ['water'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 1288,
  },
  '47863787': { families: ['artifact'], traits: 256 },
  '47929865': { traits: 1032 },
  '47985614': { families: ['morphtronic'] },
  '48049769': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        min: 2,
        races: ['thunder'],
        attributes: ['light'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        uncertain: true,
      },
    ],
    traits: 516,
  },
  '48086335': { families: ['artifact'] },
  '48130397': { traits: 4 },
  '48156348': {
    named: [41470137],
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        families: ['gladiator beast'],
        categories: ['monster'],
        excludedNamed: [41470137],
      },
    ],
  },
  '48179391': { traits: 512 },
  '48206762': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['ritual'] }],
  },
  '48229808': { traits: 128 },
  '48252330': { families: ['madolche'] },
  '48381268': { families: ['morphtronic'] },
  '48439321': { families: ['madolche'] },
  '48445393': {
    families: ['scrap'],
    sends: [{ zone: 'deck', kind: 'send', families: ['scrap'], categories: ['monster'] }],
    traits: 16,
  },
  '48447192': { families: ['x saber'], traits: 1032 },
  '48453776': { traits: 128 },
  '48505422': {
    named: [74094021],
    families: ['six samurai'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['six samurai'], categories: ['monster'] }],
    traits: 256,
  },
  '48568432': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        races: ['machine'],
        attributes: ['light'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    traits: 256,
  },
  '48579379': { traits: 128 },
  '48582558': { families: ['bounzer'] },
  '48588176': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['insect'], categories: ['monster'], uncertain: true },
    ],
  },
  '48659020': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        levelMax: 3,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '48675364': {
    named: [94585852],
    gates: [{ zone: 'deck', kind: 'search', named: [94585852] }],
    traits: 4,
  },
  '48686504': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['plant'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', races: ['plant'], categories: ['monster'] },
    ],
  },
  '48783998': {
    named: [56433456, 18036057],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['fairy'],
        attributes: ['light'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '48948935': { named: [22610082], traits: 136 },
  '48964966': {
    gates: [
      { zone: 'field', kind: 'cost', races: ['fairy'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', races: ['fairy'], categories: ['monster'] },
    ],
  },
  '48996569': { named: [80344569] },
  '49003716': {
    families: ['blackwing'],
    gates: [{ zone: 'field', kind: 'condition', families: ['blackwing'], categories: ['monster'] }],
    traits: 256,
  },
  '49010598': { traits: 4 },
  '49064413': { named: [94377247] },
  '49080532': { traits: 64 },
  '49140998': { traits: 4 },
  '49191560': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        families: ['spellbook'],
        races: ['spellcaster'],
        categories: ['monster', 'spell'],
      },
      { zone: 'grave', kind: 'revive', races: ['spellcaster'], categories: ['monster'] },
    ],
    traits: 4,
  },
  '49195710': { named: [3790062] },
  '49202331': { named: [3814632] },
  '49204190': { traits: 4 },
  '49217579': { traits: 128 },
  '49221191': { named: [65676461] },
  '49328340': { named: [6368038, 16589042], discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '49352945': { named: [17955766] },
  '49398568': { traits: 4 },
  '49441499': { named: [34088136], gates: [{ zone: 'hand', kind: 'summon', named: [34088136] }] },
  '49456901': { named: [2061963] },
  '49460512': { families: ['blackwing'], traits: 256 },
  '49469105': { named: [24094653], traits: 4 },
  '49479374': {
    families: ['batteryman'],
    gates: [
      {
        zone: 'grave',
        kind: 'search',
        min: 2,
        families: ['batteryman'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '49514333': { traits: 256 },
  '49522489': { named: [10456559] },
  '49551909': {
    families: ['heroic'],
    gates: [{ zone: 'field', kind: 'condition', families: ['heroic'], categories: ['monster'] }],
  },
  '49597193': { named: [54620698], families: ['gem knight'] },
  '49633574': {
    families: ['fabled'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['fabled'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '49669730': {
    gates: [
      { zone: 'hand', kind: 'summon', attributes: ['water'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '49674183': { traits: 256 },
  '49680980': { named: [36623431] },
  '49681811': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['warrior'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '49721904': {
    families: ['six samurai'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '49785720': { families: ['fire formation'], traits: 256 },
  '49814180': { traits: 128 },
  '49826746': { named: [80280737] },
  '49833312': {
    families: ['morphtronic'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['morphtronic'], categories: ['monster'] }],
  },
  '49868263': { named: [75953262, 67957315] },
  '49879995': { traits: 256 },
  '50032342': { families: ['ice barrier'] },
  '50074392': { traits: 256 },
  '50088247': {
    families: ['ice barrier'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['ice barrier'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['ice barrier'], categories: ['monster'] },
    ],
    traits: 768,
  },
  '50140163': { named: [23756165] },
  '50164989': { traits: 1288 },
  '50215517': { named: [70902743] },
  '50278554': { families: ['scrap'] },
  '50287060': { traits: 1032 },
  '50292967': {
    gates: [{ zone: 'field', kind: 'condition', races: ['psychic'], categories: ['monster'] }],
  },
  '50304345': { families: ['hero'], traits: 256 },
  '50319138': {
    named: [23915499, 87526784],
    gates: [{ zone: 'deck', kind: 'summon', named: [23915499] }],
  },
  '50412166': { families: ['gravekeeper s'], traits: 4 },
  '50418970': { traits: 1032 },
  '50433147': { families: ['nordic'] },
  '50474354': {
    families: ['bujin'],
    gates: [{ zone: 'deck', kind: 'search', families: ['bujin'], categories: ['monster'] }],
  },
  '50491121': { families: ['heroic'] },
  '50527144': { families: ['ghostrick'] },
  '50604950': { families: ['saber'] },
  '50613779': { traits: 256 },
  '50615578': { families: ['karakuri'] },
  '50684552': {
    families: ['roid'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['roid'],
        races: ['machine'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '50702124': { traits: 384 },
  '50705071': { traits: 128 },
  '50725996': { traits: 128 },
  '50732780': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['fiend'],
        levelMin: 1,
        levelMax: 1,
        categories: ['monster'],
      },
    ],
  },
  '50766506': {
    families: ['ninja'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['ninja'], categories: ['monster'] }],
  },
  '50789693': { traits: 4 },
  '50893987': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['gladiator beast'], categories: ['monster'] },
    ],
    traits: 4,
  },
  '50903514': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['warrior'],
        attributes: ['fire'],
        categories: ['monster'],
      },
    ],
  },
  '50920465': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        min: 2,
        races: ['winged beast'],
        attributes: ['water'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 4,
  },
  '51043053': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        races: ['dragon'],
        levelMin: 8,
        levelMax: 8,
        categories: ['monster'],
      },
    ],
  },
  '51043243': {
    families: ['worm'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['worm'],
        races: ['reptile'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '51047350': { traits: 128 },
  '51085303': { traits: 128 },
  '51119924': { traits: 4 },
  '51192573': { families: ['alien'] },
  '51196805': { traits: 128 },
  '51232472': { traits: 1 },
  '51275027': { traits: 1032 },
  '51282878': { traits: 1288 },
  '51324455': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['sea serpent', 'fish', 'aqua'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '51365514': {
    families: ['hieratic'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['hieratic'], categories: ['monster'] }],
  },
  '51402177': { named: [53569894], traits: 1288 },
  '51402908': { traits: 1292 },
  '51405049': {
    gates: [
      { zone: 'deck', kind: 'search', levelMin: 1, levelMax: 1, categories: ['monster'] },
      { zone: 'field', kind: 'condition', levelMin: 1, levelMax: 1, categories: ['monster'] },
    ],
  },
  '51435705': {
    families: ['chronomaly'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['chronomaly'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'field', kind: 'condition', families: ['chronomaly'], categories: ['monster'] },
    ],
    traits: 4,
  },
  '51447164': { families: ['t g'], traits: 256 },
  '51549976': {
    families: ['inzektor'],
    gates: [{ zone: 'field', kind: 'cost', min: 5, families: ['inzektor'] }],
  },
  '51554871': { families: ['laval'], traits: 1032 },
  '51555725': { families: ['scrap'], traits: 256 },
  '51566770': { traits: 64 },
  '51589188': { families: ['photon'] },
  '51630558': { gates: [{ zone: 'field', kind: 'cost', levelMin: 8, categories: ['monster'] }] },
  '51670553': { families: ['bamboo sword'] },
  '51717541': { traits: 64 },
  '51808422': {
    families: ['x saber'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['x saber'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    traits: 128,
  },
  '51827737': { families: ['genex'] },
  '51838385': { traits: 64 },
  '51855378': {
    families: ['junk'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['junk'], categories: ['monster'] }],
  },
  '51858306': { traits: 1032 },
  '51865604': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
  },
  '51925772': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['dragon'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '52035300': { traits: 1288 },
  '52098461': { named: [89943723] },
  '52101615': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        attributes: ['dark'],
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '52158283': { traits: 1032 },
  '52222372': { families: ['genex'] },
  '52228131': { families: ['gladiator beast'] },
  '52248570': { named: [94585852], traits: 1032 },
  '52370835': {
    families: ['heroic'],
    gates: [{ zone: 'field', kind: 'condition', families: ['heroic'], categories: ['monster'] }],
  },
  '52404456': {
    families: ['madolche'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['madolche'], categories: ['spell', 'trap'] },
      {
        zone: 'field',
        kind: 'condition',
        families: ['madolche'],
        races: ['beast'],
        categories: ['monster'],
      },
    ],
  },
  '52496105': { families: ['gladiator beast'] },
  '52512994': { traits: 128 },
  '52518793': {
    families: ['gladiator beast'],
    discards: [{ zone: 'hand', kind: 'send' }],
    traits: 2,
  },
  '52558805': { families: ['djinn'] },
  '52575195': { traits: 256 },
  '52601736': { families: ['inzektor'] },
  '52628687': {
    families: ['spellbook'],
    gates: [
      { zone: 'grave', kind: 'revive', races: ['spellcaster'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', races: ['spellcaster'], categories: ['monster'] },
    ],
  },
  '52639377': { gates: [{ zone: 'grave', kind: 'revive', levelMax: 4, categories: ['monster'] }] },
  '52665542': {
    families: ['lightsworn'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['lightsworn'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['lightsworn'], categories: ['monster'] },
    ],
  },
  '52709508': { families: ['genex'] },
  '52786469': { families: ['laval'] },
  '52823314': { traits: 1032 },
  '52833089': { families: ['blackwing'] },
  '52840598': { traits: 1032 },
  '52869807': { traits: 256 },
  '52875873': { named: [70095154] },
  '52900379': { families: ['blackwing'], traits: 1288 },
  '52913738': { named: [30646525], traits: 1032 },
  '52971944': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
  },
  '52977572': {
    families: ['dragunity'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['dragunity'],
        races: ['winged beast'],
        categories: ['monster'],
      },
    ],
  },
  '53027855': { traits: 128 },
  '53039326': { named: [36623431], families: ['koa ki meiru'] },
  '53063039': {
    families: ['malefic'],
    gates: [{ zone: 'field', kind: 'condition', families: ['malefic'], categories: ['monster'] }],
  },
  '53090623': { traits: 256 },
  '53100061': { families: ['saber'] },
  '53116300': {
    families: ['steelswarm'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['steelswarm'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '53152590': { families: ['iron chain'] },
  '53183600': { named: [15259703], traits: 128 },
  '53199020': { families: ['fabled'] },
  '53257892': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['insect', 'plant'], categories: ['monster'] }],
  },
  '53274132': {
    families: ['iron chain'],
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        families: ['iron chain'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '53291093': {
    families: ['alien'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['alien'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '53347303': { traits: 128 },
  '53388413': { families: ['saber'] },
  '53451824': {
    families: ['mecha phantom beast'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['mecha phantom beast'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '53466826': { families: ['heroic'] },
  '53519297': {
    families: ['blackwing'],
    gates: [
      { zone: 'field', kind: 'cost', min: 2, families: ['blackwing'], categories: ['monster'] },
    ],
  },
  '53527835': { families: ['destiny hero'] },
  '53540729': {
    families: ['wind up'],
    gates: [{ zone: 'field', kind: 'condition', families: ['wind up'], categories: ['monster'] }],
  },
  '53550467': { families: ['noble knight', 'noble arms'] },
  '53567095': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['winged beast'], categories: ['monster'] }],
  },
  '53569894': { named: [15013468, 51402177] },
  '53573406': {
    gates: [{ zone: 'field', kind: 'condition', levelMin: 5, categories: ['monster'] }],
    traits: 640,
  },
  '53586134': { named: [79979666] },
  '53670497': {
    families: ['hieratic'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['hieratic'], categories: ['monster'] }],
  },
  '53678698': {
    families: ['bujin'],
    gates: [{ zone: 'deck', kind: 'search', families: ['bujin'], categories: ['spell', 'trap'] }],
    traits: 256,
  },
  '53778229': { traits: 4 },
  '53804307': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['dragon'],
        attributes: ['fire'],
        categories: ['monster'],
      },
    ],
    traits: 1292,
  },
  '53819808': { families: ['six samurai'] },
  '53839837': { traits: 1288 },
  '53855409': { traits: 1288 },
  '53921056': { families: ['ice barrier'] },
  '53944920': { named: [68505803] },
  '53982768': { traits: 1032 },
  '54031490': {
    families: ['six samurai'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['six samurai'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '54048462': {
    families: ['fabled'],
    gates: [{ zone: 'hand', kind: 'cost', races: ['fiend'], categories: ['monster'] }],
    traits: 4,
  },
  '54149433': {
    families: ['fire king', 'fire king avatar'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['fire king avatar'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '54161401': { traits: 256 },
  '54266211': {
    families: ['evoltile', 'evolsaur'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['evolsaur'], categories: ['monster'] }],
  },
  '54283059': { families: ['elemental hero'], traits: 512 },
  '54289683': { named: [93130021] },
  '54326448': { families: ['flamvell'] },
  '54338958': { traits: 256 },
  '54343893': { traits: 256 },
  '54359696': {
    families: ['prophecy'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['prophecy'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 1032,
  },
  '54415063': { named: [76812113] },
  '54451023': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['plant'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', races: ['plant'], categories: ['monster'] },
    ],
  },
  '54455435': {
    families: ['gusto'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gusto'],
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '54490275': { traits: 128 },
  '54497620': { families: ['morphtronic'] },
  '54512827': { families: ['ghostrick'], traits: 384 },
  '54520292': { named: [36623431] },
  '54539105': { named: [33951077] },
  '54578613': { families: ['dragunity'] },
  '54582424': { traits: 384 },
  '54635862': { traits: 256 },
  '54702678': { families: ['roid'] },
  '54762426': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '54813225': { traits: 1288 },
  '54860010': {
    families: ['worm'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['worm'],
        races: ['reptile'],
        categories: ['monster'],
      },
    ],
  },
  '54912977': { named: [97590747] },
  '54913680': {
    named: [63176202],
    families: ['six samurai'],
    gates: [{ zone: 'deck', kind: 'summon', named: [63176202] }],
  },
  '54974237': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        attributes: ['dark'],
        categories: ['monster', 'spell', 'trap'],
        uncertain: true,
      },
    ],
  },
  '54977057': { traits: 512 },
  '55046718': {
    families: ['vylon'],
    gates: [{ zone: 'deck', kind: 'search', families: ['vylon'], categories: ['spell'] }],
  },
  '55117418': {
    named: [36623431],
    families: ['koa ki meiru'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['koa ki meiru'], categories: ['monster'] },
    ],
  },
  '55119278': { families: ['morphtronic'] },
  '55136228': {
    families: ['gladiator beast'],
    gates: [{ zone: 'grave', kind: 'cost', min: 2, families: ['gladiator beast'] }],
    traits: 1032,
  },
  '55154048': {
    families: ['aesir', 'nordic', 'nordic relic'],
    gates: [{ zone: 'deck', kind: 'search', families: ['nordic relic'] }],
  },
  '55171412': { named: [17955766], traits: 4 },
  '55204071': { traits: 768 },
  '55256016': { traits: 4 },
  '55277252': {
    families: ['fabled'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['fabled'], levelMax: 2, categories: ['monster'] },
    ],
    discards: [{ zone: 'hand', kind: 'send', families: ['fabled'], categories: ['monster'] }],
    traits: 258,
  },
  '55343236': { families: ['malefic'], traits: 128 },
  '55375684': {
    families: ['cloudian'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['cloudian'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '55428242': { families: ['hole'] },
  '55428811': { families: ['elemental hero'] },
  '55461064': { families: ['destiny hero'], traits: 4 },
  '55488859': {
    families: ['evolsaur'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['evolsaur'], categories: ['monster'] }],
  },
  '55569674': {
    named: [34022290],
    families: ['noble arms'],
    gates: [{ zone: 'field', kind: 'condition', named: [34022290] }],
    traits: 8,
  },
  '55586621': {
    families: ['fortune lady'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['fortune lady'], categories: ['monster'] }],
  },
  '55589254': {
    gates: [
      { zone: 'grave', kind: 'cost', attributes: ['fire'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['water'], categories: ['monster'] },
    ],
    traits: 132,
  },
  '55599882': { families: ['bujin'] },
  '55615891': { traits: 4 },
  '55624610': {
    families: ['scrap'],
    sends: [{ zone: 'deck', kind: 'send', categories: ['monster'], monsterKinds: ['tuner'] }],
    traits: 16,
  },
  '55735315': { traits: 128 },
  '55737443': { traits: 128 },
  '55742055': {
    families: ['noble knight', 'noble arms'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['noble knight'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['noble knight'], categories: ['monster'] },
    ],
    sends: [{ zone: 'deck', kind: 'send', families: ['noble knight'] }],
    traits: 16,
  },
  '55761792': { named: [5405694] },
  '55763552': { named: [50045299] },
  '55794644': {
    named: [56433456],
    families: ['the agent'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        races: ['fairy'],
        attributes: ['light'],
        categories: ['monster'],
      },
      { zone: 'hand', kind: 'cost', families: ['the agent'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '55824220': { families: ['gem knight'] },
  '55888045': { families: ['number'] },
  '55948544': { named: [81332143, 14731897] },
  '55969226': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['spellcaster', 'warrior', 'dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 8,
  },
  '55985014': { named: [32679370] },
  '55991637': {
    gates: [{ zone: 'field', kind: 'condition', races: ['dragon'], categories: ['monster'] }],
  },
  '56051086': { families: ['number'] },
  '56052205': {
    families: ['frog'],
    gates: [{ zone: 'field', kind: 'condition', families: ['frog'], categories: ['monster'] }],
  },
  '56074358': {
    families: ['morphtronic'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['morphtronic'], categories: ['monster'] }],
  },
  '56105047': { named: [62476815], gates: [{ zone: 'grave', kind: 'revive', named: [62476815] }] },
  '56174248': {
    families: ['spellbook'],
    gates: [
      { zone: 'grave', kind: 'cost', min: 3, families: ['spellbook'], categories: ['spell'] },
    ],
    traits: 1288,
  },
  '56209279': { families: ['infernity'], traits: 64 },
  '56223084': { traits: 1032 },
  '56240989': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        races: ['dinosaur'],
        attributes: ['fire'],
        levelMax: 6,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '56246017': {
    families: ['archfiend'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['archfiend'], categories: ['monster'] }],
  },
  '56252810': {
    families: ['assault mode'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['assault mode'], categories: ['monster'] }],
  },
  '56321639': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['spellcaster'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '56339050': {
    families: ['earthbound immortal'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['earthbound immortal'],
        categories: ['monster'],
      },
    ],
  },
  '56410040': { traits: 256 },
  '56427559': { families: ['gimmick puppet'] },
  '56524813': {
    gates: [{ zone: 'hand', kind: 'summon', attributes: ['water'], categories: ['monster'] }],
  },
  '56574543': { families: ['bujin'], traits: 1032 },
  '56611470': { families: ['artifact'] },
  '56641453': {
    families: ['chrysalis', 'neo spacian'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['neo spacian', 'chrysalis'],
        categories: ['monster'],
      },
    ],
  },
  '56681873': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '56704140': { traits: 4 },
  '56746202': { families: ['scrap'] },
  '56768355': { families: ['vylon'] },
  '56839613': {
    families: ['batteryman'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['batteryman'],
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '56840427': { named: [84013237] },
  '56856951': { traits: 1032 },
  '56981417': {
    families: ['spellbook'],
    gates: [{ zone: 'field', kind: 'condition', races: ['spellcaster'], categories: ['monster'] }],
  },
  '56993276': {
    families: ['watt'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['watt'], categories: ['monster'] }],
    traits: 4,
  },
  '57046845': { traits: 128 },
  '57062206': { named: [60246171], traits: 256 },
  '57103969': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['beast warrior'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '57108202': {
    families: ['morphtronic'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['morphtronic'],
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'grave',
        kind: 'search',
        families: ['morphtronic'],
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'grave',
        kind: 'cost',
        families: ['morphtronic'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '57201737': { families: ['naturia'] },
  '57238939': { named: [68505803] },
  '57272170': { families: ['gishki'], traits: 4 },
  '57346400': { traits: 512 },
  '57355219': {
    gates: [{ zone: 'field', kind: 'cost', categories: ['monster'], monsterKinds: ['fusion'] }],
  },
  '57421866': { traits: 1288 },
  '57441100': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['gemini'],
      },
    ],
  },
  '57579381': { traits: 1032 },
  '57690191': { families: ['noble knight', 'noble arms'], traits: 512 },
  '57731460': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'grave', kind: 'revive', families: ['gladiator beast'] },
    ],
  },
  '57774843': { families: ['lightsworn'], traits: 160 },
  '57782164': {
    families: ['gagaga'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['gagaga'], categories: ['monster'] }],
  },
  '57784563': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        attributes: ['dark', 'light'],
        levelMax: 4,
        categories: ['monster'],
      },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
    ],
  },
  '57793869': { traits: 128 },
  '57836546': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '57839750': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['water'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '57962537': { families: ['wind up'] },
  '57996334': {
    families: ['dododo'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['dododo'], categories: ['monster'] }],
    traits: 256,
  },
  '58054262': {
    named: [60999392, 23782705, 96384007],
    gates: [{ zone: 'grave', kind: 'revive', named: [60999392, 23782705, 96384007] }],
    traits: 128,
  },
  '58069384': {
    named: [70095154],
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        races: ['machine'],
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
      { zone: 'hand', kind: 'cost', named: [70095154], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', named: [70095154] },
    ],
  },
  '58120309': { named: [44508094], gates: [{ zone: 'extra', kind: 'summon', named: [44508094] }] },
  '58131925': {
    families: ['blackwing'],
    gates: [{ zone: 'field', kind: 'condition', families: ['blackwing'], categories: ['monster'] }],
    traits: 4,
  },
  '58132856': { traits: 1288 },
  '58139128': { families: ['gravekeeper s'] },
  '58147549': { families: ['hero'] },
  '58165765': { gates: [{ zone: 'grave', kind: 'cost', families: ['ninja', 'ninjitsu art'] }] },
  '58185394': { named: [99171160] },
  '58258899': { families: ['t g'] },
  '58272005': {
    gates: [{ zone: 'field', kind: 'condition', races: ['dinosaur'], categories: ['monster'] }],
  },
  '58332301': { named: [94820406] },
  '58471134': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        attributes: ['water'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
      { zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] },
    ],
    traits: 4,
  },
  '58477767': {
    families: ['amazoness'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['amazoness'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '58494728': { families: ['steelswarm'] },
  '58504745': { families: ['fire fist'] },
  '58531587': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        attributes: ['water'],
        levelMax: 3,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '58551308': { traits: 1032 },
  '58601383': { named: [97204936] },
  '58685438': { traits: 1032 },
  '58695102': { traits: 1288 },
  '58760121': { families: ['worm'] },
  '58807980': { traits: 128 },
  '58820853': {
    families: ['blackwing'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['blackwing'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '58843503': {
    named: [25247218, 22754505],
    gates: [{ zone: 'deck', kind: 'summon', named: [22754505] }],
  },
  '58851034': { traits: 4 },
  '58859575': { named: [96300057], traits: 4 },
  '58873391': { gates: [{ zone: 'hand', kind: 'cost', races: ['fish'], categories: ['monster'] }] },
  '58911105': {
    families: ['ninja'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['ninja'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '58924378': { families: ['watt'] },
  '58947797': {
    families: ['vampire'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['vampire'],
        attributes: ['dark'],
        categories: ['monster'],
      },
    ],
  },
  '58996430': { traits: 1160 },
  '59019082': { families: ['lightsworn'], traits: 32 },
  '59023523': { traits: 4 },
  '59057152': {
    families: ['noble arms', 'noble knight'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['noble knight'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '59156966': { families: ['karakuri'] },
  '59170782': {
    families: ['mermail'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['mermail'], categories: ['monster'] }],
  },
  '59251766': { families: ['bujin'], traits: 1032 },
  '59281922': { named: [70095154], traits: 512 },
  '59297550': {
    families: ['wind up'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['wind up'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '59312550': {
    families: ['jurrac'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['jurrac'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '59364406': { named: [85359414], traits: 256 },
  '59371387': { families: ['meklord army'] },
  '59385322': { families: ['koa ki meiru'] },
  '59464593': { traits: 128 },
  '59509952': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['fairy'], categories: ['monster'] }],
    traits: 256,
  },
  '59546528': {
    families: ['ice barrier'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['ice barrier'], categories: ['monster'] },
    ],
  },
  '59593925': { families: ['resonator'] },
  '59627393': { families: ['battlin boxer'] },
  '59650656': {
    families: ['galaxy'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['galaxy'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
    ],
    traits: 1032,
  },
  '59699355': { families: ['scrap'] },
  '59708927': { traits: 256 },
  '59718521': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['psychic'], categories: ['monster'] }],
  },
  '59771339': {
    named: [63977008],
    gates: [{ zone: 'grave', kind: 'cost', families: ['junk'], categories: ['monster'] }],
  },
  '59811955': {
    named: [31557782],
    gates: [{ zone: 'grave', kind: 'revive', named: [31557782], categories: ['monster'] }],
  },
  '59834564': {
    gates: [{ zone: 'field', kind: 'condition', attributes: ['fire'], categories: ['monster'] }],
    traits: 256,
  },
  '59839761': {
    families: ['blackwing'],
    gates: [{ zone: 'field', kind: 'condition', families: ['blackwing'], categories: ['monster'] }],
  },
  '59907935': { traits: 64 },
  '59951714': { traits: 1800 },
  '59969392': { named: [33420078] },
  '60187739': { traits: 256 },
  '60202749': {
    families: ['mermail'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['mermail'], categories: ['monster'] }],
  },
  '60222582': {
    families: ['photon', 'galaxy'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['photon', 'galaxy'],
        levelMin: 5,
        categories: ['monster'],
      },
      {
        zone: 'field',
        kind: 'condition',
        families: ['photon', 'galaxy'],
        levelMin: 5,
        categories: ['monster'],
      },
    ],
  },
  '60228941': {
    families: ['dark world'],
    gates: [{ zone: 'deck', kind: 'search', families: ['dark world'] }],
    traits: 1,
  },
  '60234913': { named: [61757117], traits: 1032 },
  '60258960': { named: [33031674] },
  '60316373': {
    families: ['heraldic beast'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['heraldic beast'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '60365591': { named: [86327225] },
  '60369732': { named: [62420419] },
  '60417395': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['fiend'], categories: ['monster'] }],
    traits: 128,
  },
  '60434101': { traits: 4 },
  '60470713': {
    families: ['madolche'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['madolche'], categories: ['monster'] },
      {
        zone: 'field',
        kind: 'condition',
        families: ['madolche'],
        races: ['fairy'],
        categories: ['monster'],
      },
    ],
  },
  '60482781': { traits: 128 },
  '60493189': { traits: 4 },
  '60534585': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['beast'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '60634565': { families: ['reptilianne'] },
  '60668166': { traits: 8 },
  '60718396': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        attributes: ['fire'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '60728397': {
    named: [8062132, 72677437],
    families: ['venom'],
    sends: [{ zone: 'deck', kind: 'send', races: ['reptile'], categories: ['monster'] }],
    traits: 16,
  },
  '60741115': { traits: 1032 },
  '60800381': { named: [63977008] },
  '60806437': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['fire'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '60876124': { families: ['crystal beast'] },
  '60879050': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        min: 2,
        races: ['machine'],
        levelMin: 10,
        categories: ['monster'],
      },
    ],
  },
  '60953118': { traits: 4 },
  '60953949': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['machine'],
        attributes: ['earth'],
        categories: ['monster'],
        uncertain: true,
        excludeSelf: true,
      },
    ],
  },
  '60992364': {
    families: ['zw', 'utopia'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['zw'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] },
    ],
  },
  '60999392': {
    families: ['machina'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['machina'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '61011311': {
    families: ['wind up'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['wind up'], categories: ['monster'] }],
  },
  '61175706': { families: ['arcana force'] },
  '61181383': {
    families: ['batteryman'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['batteryman'], categories: ['monster'] }],
  },
  '61204971': { traits: 4 },
  '61257789': {
    named: [44508094],
    gates: [{ zone: 'grave', kind: 'revive', named: [44508094] }],
    traits: 1416,
  },
  '61314842': {
    families: ['heraldic beast'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        families: ['heraldic beast'],
        categories: ['monster'],
      },
    ],
  },
  '61318483': { traits: 384 },
  '61441708': { traits: 1288 },
  '61466310': { traits: 512 },
  '61468779': { traits: 128 },
  '61505339': { traits: 1032 },
  '61592395': { families: ['spellbook'] },
  '61632317': { traits: 1032 },
  '61737116': { traits: 256 },
  '61757117': { named: [60234913] },
  '61777313': {
    families: ['nordic'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['nordic'], categories: ['monster'] }],
    sends: [{ zone: 'deck', kind: 'send', families: ['nordic'], categories: ['monster'] }],
    traits: 16,
  },
  '61791132': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['fiend'], categories: ['monster'] }],
    traits: 256,
  },
  '61840587': { families: ['batteryman'] },
  '61901281': {
    named: [99234526],
    gates: [
      { zone: 'deck', kind: 'search', named: [99234526] },
      { zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] },
    ],
    traits: 648,
  },
  '61962135': { families: ['lightsworn'], traits: 32 },
  '61968753': {
    named: [79979666],
    families: ['elemental hero'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['elemental hero'], categories: ['monster'] },
    ],
  },
  '62007535': { families: ['steelswarm'] },
  '62023839': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] }],
    traits: 1292,
  },
  '62107612': { named: [93717133] },
  '62107981': { families: ['elemental hero'] },
  '62180201': { traits: 128 },
  '62188962': { families: ['vampire'] },
  '62337487': { named: [77454922] },
  '62379337': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['plant'], categories: ['monster'], uncertain: true },
    ],
  },
  '62420419': { named: [60369732], traits: 4 },
  '62434031': { families: ['sylvan'] },
  '62437709': { families: ['alien'] },
  '62473983': {
    families: ['gravekeeper s'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['gravekeeper s'], categories: ['monster'] },
    ],
  },
  '62476197': { traits: 256 },
  '62543393': {
    gates: [
      { zone: 'grave', kind: 'cost', min: 2, attributes: ['water'], categories: ['monster'] },
    ],
  },
  '62560742': { families: ['t g'] },
  '62624486': {
    families: ['hero'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['hero'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '62701967': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['dinosaur'], categories: ['monster'] }],
  },
  '62729173': { families: ['steelswarm'] },
  '62742651': {
    gates: [{ zone: 'field', kind: 'condition', races: ['psychic'], categories: ['monster'] }],
  },
  '62868900': { families: ['destiny hero'] },
  '62950604': { traits: 8 },
  '62953041': {
    gates: [{ zone: 'field', kind: 'condition', races: ['spellcaster'], categories: ['monster'] }],
    traits: 1288,
  },
  '63012333': {
    gates: [{ zone: 'field', kind: 'condition', races: ['zombie'], categories: ['monster'] }],
  },
  '63014935': { traits: 384 },
  '63018036': { named: [36623431] },
  '63035430': { families: ['elemental hero'] },
  '63049052': {
    families: ['bujin'],
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '63101919': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '63120904': { named: [90337190, 95614612] },
  '63162310': { traits: 128 },
  '63175639': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['spellcaster'],
        attributes: ['dark'],
        levelMin: 5,
        categories: ['monster'],
      },
    ],
    sends: [{ zone: 'deck', kind: 'send', families: ['spellbook'], categories: ['spell'] }],
    traits: 16,
  },
  '63176202': { families: ['six samurai'], traits: 256 },
  '63211608': { traits: 256 },
  '63223260': { families: ['photon'] },
  '63223467': {
    gates: [
      { zone: 'deck', kind: 'search', attributes: ['light'], levelMax: 2, categories: ['monster'] },
    ],
  },
  '63224564': { named: [76812113, 12206212] },
  '63227401': { traits: 1032 },
  '63253763': { families: ['alien'], traits: 256 },
  '63257623': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['plant'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '63259351': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['dinosaur'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '63356631': { traits: 4 },
  '63391643': { named: [46986414] },
  '63468625': {
    families: ['meklord'],
    gates: [{ zone: 'hand', kind: 'cost', min: 3, families: ['meklord'], categories: ['monster'] }],
    traits: 128,
  },
  '63487632': { families: ['dragunity'], traits: 1288 },
  '63545861': { families: ['constellar'] },
  '63665606': { families: ['infernity'], traits: 64 },
  '63665875': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['zombie'], categories: ['monster'], uncertain: true },
    ],
    traits: 8,
  },
  '63703130': {
    families: ['elemental hero'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['elemental hero'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '63730624': { named: [2403771], families: ['morphtronic'] },
  '63741331': { families: ['cloudian'] },
  '63804806': {
    named: [99899504],
    gates: [{ zone: 'grave', kind: 'summon', named: [99899504] }],
    traits: 136,
  },
  '63806265': { families: ['crystal beast'] },
  '63883999': { families: ['archfiend'] },
  '63942761': { families: ['gishki'] },
  '63977008': { gates: [{ zone: 'grave', kind: 'revive', levelMax: 2, categories: ['monster'] }] },
  '64034255': { traits: 256 },
  '64038662': {
    families: ['inzektor'],
    gates: [
      { zone: 'field', kind: 'condition', min: 2, families: ['inzektor'], categories: ['monster'] },
    ],
  },
  '64047146': { traits: 8 },
  '64107820': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['psychic'], categories: ['monster'] }],
  },
  '64160836': { families: ['alien'] },
  '64161630': {
    families: ['number'],
    gates: [{ zone: 'hand', kind: 'cost', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '64187086': {
    families: ['earthbound immortal'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        families: ['earthbound immortal'],
        categories: ['monster', 'spell'],
      },
      {
        zone: 'grave',
        kind: 'revive',
        families: ['earthbound immortal'],
        categories: ['monster', 'spell'],
      },
    ],
    traits: 4,
  },
  '64245689': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['plant'], categories: ['monster'] }],
    sends: [{ zone: 'deck', kind: 'send', races: ['plant'], categories: ['monster'] }],
    traits: 16,
  },
  '64262809': { traits: 1292 },
  '64268668': { traits: 4 },
  '64306248': { traits: 1032 },
  '64335805': { traits: 128 },
  '64379261': { traits: 256 },
  '64382839': { traits: 1288 },
  '64389297': { named: [67284908, 63162310] },
  '64398890': {
    families: ['six samurai'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '64437633': {
    families: ['gishki'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['gishki'],
        categories: ['monster'],
        monsterKinds: ['ritual'],
      },
    ],
  },
  '64500000': {
    named: [62651957, 65622692],
    gates: [{ zone: 'field', kind: 'condition', named: [62651957, 65622692] }],
  },
  '64514622': {
    families: ['hieratic'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['hieratic'], categories: ['monster'] }],
  },
  '64550682': {
    families: ['scrap'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['scrap'], categories: ['monster'] }],
    traits: 128,
  },
  '64599569': { named: [70095154] },
  '64627453': {
    families: ['ojama'],
    gates: [{ zone: 'deck', kind: 'search', min: 2, families: ['ojama'] }],
  },
  '64631466': { named: [41426869] },
  '64662453': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['machine'], levelMax: 4, categories: ['monster'] },
      { zone: 'field', kind: 'condition', races: ['machine'], categories: ['monster'] },
    ],
  },
  '64734090': { named: [1264319], gates: [{ zone: 'deck', kind: 'search', named: [1264319] }] },
  '64734921': { named: [39552864], gates: [{ zone: 'hand', kind: 'summon', named: [39552864] }] },
  '64788463': {
    named: [25652259, 90876561],
    gates: [{ zone: 'deck', kind: 'summon', named: [90876561] }],
  },
  '64815084': {
    families: ['evoltile'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['evoltile'], categories: ['monster'] }],
  },
  '64898834': { families: ['t g'] },
  '64910482': { families: ['t g'], traits: 1024 },
  '64952266': { families: ['blackwing'] },
  '64990807': {
    families: ['ice barrier'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['ice barrier'], categories: ['monster'] }],
  },
  '65026212': { named: [36623431], families: ['koa ki meiru'], traits: 128 },
  '65079854': { named: [73580471] },
  '65149697': {
    families: ['r genex'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['r genex'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '65150219': {
    families: ['ninja'],
    gates: [{ zone: 'field', kind: 'condition', families: ['ninja'], categories: ['monster'] }],
  },
  '65156847': {
    families: ['flamvell'],
    gates: [{ zone: 'field', kind: 'condition', families: ['flamvell'], categories: ['monster'] }],
  },
  '65169794': { traits: 8 },
  '65192027': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] }],
    traits: 128,
  },
  '65196094': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        categories: ['monster'],
        monsterKinds: ['synchro', 'tuner'],
        uncertain: true,
      },
    ],
  },
  '65277087': {
    families: ['gusto'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['gusto'], levelMax: 2, categories: ['monster'] },
    ],
    traits: 8,
  },
  '65282484': { traits: 256 },
  '65303664': { traits: 256 },
  '65367484': { traits: 128 },
  '65393205': { named: [39399168] },
  '65396880': { named: [12143771, 58538870, 85936485] },
  '65422840': {
    gates: [{ zone: 'grave', kind: 'cost', min: 2, races: ['zombie'], categories: ['monster'] }],
  },
  '65450690': {
    gates: [{ zone: 'hand', kind: 'summon', categories: ['monster'], monsterKinds: ['ritual'] }],
  },
  '65458948': { named: [15259703], traits: 128 },
  '65503206': { families: ['scrap'] },
  '65549080': { families: ['mist valley'], traits: 256 },
  '65591858': {
    families: ['chronomaly'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['chronomaly'],
        levelMin: 5,
        levelMax: 5,
        categories: ['monster'],
      },
    ],
    traits: 512,
  },
  '65622692': {
    named: [62651957],
    gates: [{ zone: 'field', kind: 'condition', named: [62651957] }],
  },
  '65659181': { families: ['vylon'] },
  '65685470': {
    families: ['six samurai'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '65737274': {
    gates: [
      { zone: 'field', kind: 'cost', races: ['dragon'], categories: ['monster'] },
      {
        zone: 'grave',
        kind: 'revive',
        categories: ['monster'],
        monsterKinds: ['normal'],
        uncertain: true,
      },
    ],
  },
  '65749035': { traits: 4 },
  '65844845': {
    families: ['inzektor'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        families: ['inzektor'],
        races: ['insect'],
        categories: ['monster'],
      },
      { zone: 'field', kind: 'condition', families: ['inzektor'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', races: ['insect'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '65961085': { families: ['spellbook'] },
  '65984457': { families: ['gladiator beast'] },
  '66066482': { families: ['inzektor'] },
  '66084673': {
    families: ['fire fist', 'fire formation'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        families: ['fire formation', 'fire fist'],
        categories: ['monster', 'spell', 'trap'],
      },
    ],
  },
  '66094973': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '66165755': { families: ['genex'], traits: 4 },
  '66200210': {
    families: ['mecha phantom beast'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['mecha phantom beast'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['mecha phantom beast'], categories: ['monster'] },
    ],
  },
  '66214679': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        attributes: ['dark'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '66235877': { named: [93220472, 16475472], families: ['archfiend'] },
  '66337215': {
    gates: [
      { zone: 'hand', kind: 'cost', levelMin: 7, categories: ['monster'] },
      { zone: 'grave', kind: 'revive', levelMin: 7, categories: ['monster'] },
    ],
    traits: 4,
  },
  '66362965': { traits: 256 },
  '66378485': {
    families: ['flamvell'],
    gates: [{ zone: 'field', kind: 'condition', families: ['flamvell'], categories: ['monster'] }],
    traits: 256,
  },
  '66413481': { families: ['fire king'], traits: 256 },
  '66436257': { traits: 1032 },
  '66499018': { traits: 1288 },
  '66540884': {
    families: ['archfiend'],
    gates: [{ zone: 'deck', kind: 'search', families: ['archfiend'], excludeSelf: true }],
    traits: 1032,
  },
  '66607691': { named: [4162088], gates: [{ zone: 'hand', kind: 'summon', named: [4162088] }] },
  '66727115': {
    families: ['bujin'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        families: ['bujin'],
        races: ['beast warrior'],
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'grave',
        kind: 'revive',
        families: ['bujin'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '66729231': { families: ['gishki'] },
  '66762372': {
    families: ['fire fist', 'fire formation'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['fire fist'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '66789970': {
    gates: [
      { zone: 'grave', kind: 'cost', races: ['dragon'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', min: 3, races: ['dragon'], categories: ['monster'] },
    ],
    traits: 128,
  },
  '66816282': { named: [36623431] },
  '66818682': {
    named: [78552773, 39823987],
    gates: [{ zone: 'grave', kind: 'revive', named: [39823987] }],
  },
  '66853752': { traits: 1288 },
  '66926224': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '66947414': { families: ['b e s', 'big core'] },
  '66957584': { families: ['infernity'], traits: 64 },
  '66970002': {
    families: ['utopia'],
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '66976526': {
    families: ['karakuri'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['karakuri'], categories: ['monster'] }],
  },
  '67030233': {
    named: [21159309, 70902743],
    gates: [{ zone: 'grave', kind: 'revive', named: [70902743] }],
  },
  '67038874': { families: ['scrap'], traits: 1288 },
  '67098114': {
    families: ['nordic alfar'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['nordic alfar'] }],
    traits: 1288,
  },
  '67111213': {
    families: ['gishki'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['gishki'],
        categories: ['monster'],
        uncertain: true,
        excludeSelf: true,
      },
    ],
  },
  '67159705': {
    named: [70095154],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        named: [70095154],
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '67173574': { named: [49678559] },
  '67223587': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['gladiator beast'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '67227834': { named: [46986414, 38033121], traits: 8 },
  '67287533': { named: [94212438] },
  '67300516': {
    families: ['red eyes'],
    gates: [{ zone: 'grave', kind: 'summon', families: ['red eyes'], categories: ['monster'] }],
    traits: 1032,
  },
  '67328336': {
    families: ['meklord emperor'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['meklord emperor'], categories: ['monster'] },
    ],
  },
  '67445676': { named: [21051977], traits: 1288 },
  '67483216': {
    families: ['genex'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['genex'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '67489919': { families: ['mecha phantom beast'], traits: 1032 },
  '67556500': { traits: 512 },
  '67559101': { families: ['chronomaly'] },
  '67675300': { traits: 256 },
  '67692580': {
    gates: [{ zone: 'field', kind: 'condition', attributes: ['dark'], categories: ['monster'] }],
    traits: 768,
  },
  '67723438': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['psychic'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '67757079': { named: [94878265], traits: 1288 },
  '67829249': {
    named: [31557782],
    gates: [{ zone: 'field', kind: 'condition', named: [31557782], categories: ['monster'] }],
    traits: 4,
  },
  '67904682': {
    named: [16898077],
    families: ['reactor'],
    gates: [
      { zone: 'hand', kind: 'summon', races: ['machine'], levelMax: 5, categories: ['monster'] },
      {
        zone: 'grave',
        kind: 'revive',
        named: [16898077],
        families: ['reactor'],
        categories: ['monster'],
      },
    ],
  },
  '67934141': {
    gates: [{ zone: 'field', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
  },
  '67951831': { families: ['elemental hero'] },
  '67957315': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['dragon'], categories: ['monster'] }],
    traits: 4,
  },
  '67968069': {
    families: ['gimmick puppet'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['gimmick puppet'], categories: ['monster'] },
    ],
  },
  '67985943': { families: ['gem knight'] },
  '67987302': { families: ['earthbound immortal'] },
  '67987611': { families: ['amazoness'] },
  '68087897': { traits: 512 },
  '68120130': { traits: 256 },
  '68140974': { traits: 384 },
  '68144350': {
    families: ['battlin boxer'],
    gates: [
      { zone: 'grave', kind: 'summon', families: ['battlin boxer'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['battlin boxer'], categories: ['monster'] },
    ],
    traits: 512,
  },
  '68184115': {
    families: ['inzektor'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['inzektor'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '68191243': { named: [76922029], families: ['dark scorpion'] },
  '68226653': { traits: 1032 },
  '68319538': { named: [652362] },
  '68334074': {
    named: [46986414, 78193831],
    gates: [{ zone: 'grave', kind: 'revive', named: [46986414, 78193831] }],
  },
  '68366996': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['gemini'],
        excludeSelf: true,
      },
    ],
  },
  '68371799': {
    families: ['archfiend'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['archfiend'],
        levelMin: 6,
        levelMax: 6,
        categories: ['monster'],
      },
    ],
    traits: 768,
  },
  '68396121': { named: [88177324] },
  '68396778': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '68456353': {
    families: ['naturia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['naturia'], categories: ['monster'] }],
  },
  '68473226': {
    gates: [{ zone: 'hand', kind: 'cost', levelMin: 8, categories: ['monster'] }],
    traits: 256,
  },
  '68535320': { named: [95929069], gates: [{ zone: 'deck', kind: 'summon', named: [95929069] }] },
  '68543408': { named: [44508094], traits: 1288 },
  '68601507': { families: ['bujin'] },
  '68663748': { families: ['fortune lady'] },
  '68774379': { traits: 128 },
  '68809475': { named: [36623431] },
  '68812773': {
    named: [71071546],
    families: ['photon', 'galaxy'],
    gates: [{ zone: 'grave', kind: 'revive', named: [71071546] }],
  },
  '68815132': { named: [76812113] },
  '68815401': { named: [69537999] },
  '68881649': { named: [74364659], traits: 256 },
  '68933343': { families: ['symphonic warrior'], traits: 1032 },
  '69000994': {
    families: ['fire king'],
    gates: [{ zone: 'deck', kind: 'search', families: ['fire king'], excludeSelf: true }],
    traits: 1288,
  },
  '69023354': { families: ['ninja'] },
  '69025477': { families: ['six samurai'] },
  '69031175': { families: ['blackwing'] },
  '69058960': { named: [95442074] },
  '69123138': { named: [81756897] },
  '69155991': {
    families: ['scrap'],
    sends: [{ zone: 'deck', kind: 'send', families: ['scrap'], categories: ['monster'] }],
    traits: 16,
  },
  '69162969': { traits: 4 },
  '69207766': { families: ['inzektor'] },
  '69243722': {
    families: ['gem knight'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['gem knight'],
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '69257165': { traits: 4 },
  '69270537': { families: ['neos'] },
  '69293721': {
    families: ['mermail'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['mermail'], categories: ['monster'] }],
  },
  '69320362': { families: ['wind up'] },
  '69402394': { discards: [{ zone: 'hand', kind: 'send', min: 2 }], traits: 2 },
  '69456283': { named: [48202661], traits: 256 },
  '69488544': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['gemini'] }],
  },
  '69529567': { traits: 1288 },
  '69542930': { named: [46986414], gates: [{ zone: 'hand', kind: 'cost', named: [46986414] }] },
  '69572169': { families: ['elemental hero'] },
  '69633792': { families: ['evoltile'] },
  '69723159': {
    families: ['bujin'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['bujin'],
        races: ['beast warrior'],
        categories: ['monster'],
      },
    ],
    traits: 1032,
  },
  '69750546': { named: [69537999], traits: 1032 },
  '69831560': { traits: 128 },
  '69846323': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        races: ['sea serpent', 'fish', 'aqua'],
        categories: ['monster'],
      },
    ],
  },
  '69884162': { named: [89943723] },
  '69890967': { traits: 128 },
  '69931927': { families: ['earthbound immortal'] },
  '69937550': { families: ['crystal beast'] },
  '70000776': { named: [47355498], families: ['gravekeeper s'] },
  '70083723': { families: ['naturia'] },
  '70089580': { traits: 256 },
  '70095154': { traits: 256 },
  '70101178': { named: [7500772], traits: 256 },
  '70156997': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        attributes: ['earth'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '70194827': { traits: 4 },
  '70222318': {
    families: ['sylvan'],
    gates: [{ zone: 'hand', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '70231910': { traits: 4 },
  '70261145': { families: ['naturia'] },
  '70271583': { families: ['karakuri'] },
  '70355994': {
    families: ['fire formation'],
    gates: [
      { zone: 'field', kind: 'cost', families: ['fire formation'], categories: ['spell', 'trap'] },
    ],
  },
  '70406920': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['machine'], categories: ['monster'] }],
    traits: 256,
  },
  '70423794': { families: ['morphtronic'] },
  '70546737': { families: ['umbral horror'] },
  '70595331': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['zombie'], categories: ['monster'] }],
  },
  '70624184': {
    families: ['constellar'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['constellar'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '70668285': {
    families: ['star seraph'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['star seraph'], categories: ['monster'] }],
  },
  '70676581': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        attributes: ['dark'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '70861343': {
    families: ['ninja'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['winged beast', 'insect', 'beast'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '70875955': { families: ['mecha phantom beast'] },
  '70908596': { families: ['constellar'] },
  '70969517': { named: [5818798], families: ['phantom beast'] },
  '71015787': { traits: 256 },
  '71060915': { named: [21844576] },
  '71071546': {
    families: ['photon', 'galaxy'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['photon', 'galaxy'], categories: ['monster'] },
    ],
  },
  '71175527': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        attributes: ['wind'],
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
    traits: 512,
  },
  '71181155': { named: [5818798], families: ['phantom beast'], traits: 1032 },
  '71200730': { traits: 256 },
  '71203602': { families: ['gishki'] },
  '71209500': { families: ['amazoness'] },
  '71341529': { traits: 260 },
  '71345905': { families: ['utopia'] },
  '71353388': { traits: 256 },
  '71411377': { families: ['allure queen'] },
  '71438011': { families: ['ally of justice'] },
  '71519605': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['reptile'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '71541986': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        attributes: ['water'],
        levelMin: 8,
        levelMax: 8,
        categories: ['monster'],
      },
    ],
  },
  '71544954': { traits: 128 },
  '71564150': { traits: 4 },
  '71587526': { traits: 4 },
  '71616908': { families: ['gem knight'], traits: 8 },
  '71628381': { named: [25247218, 58843503] },
  '71652522': {
    gates: [{ zone: 'field', kind: 'condition', races: ['psychic'], categories: ['monster'] }],
  },
  '71759912': {
    gates: [{ zone: 'field', kind: 'condition', races: ['beast'], categories: ['monster'] }],
  },
  '71786742': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['machine'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '71799173': { traits: 256 },
  '71829750': { gates: [{ zone: 'deck', kind: 'summon', levelMax: 3, categories: ['monster'] }] },
  '71870152': { families: ['fortune lady'] },
  '71880877': {
    named: [71071546],
    families: ['super defense robot'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        named: [71071546],
        families: ['super defense robot'],
        categories: ['monster'],
      },
      {
        zone: 'grave',
        kind: 'cost',
        named: [71071546],
        families: ['super defense robot'],
        races: ['machine'],
        categories: ['monster'],
      },
      {
        zone: 'grave',
        kind: 'revive',
        named: [71071546],
        families: ['super defense robot'],
        categories: ['monster'],
      },
      { zone: 'grave', kind: 'cost', races: ['machine'], categories: ['monster'] },
    ],
  },
  '71923655': { traits: 256 },
  '71934924': { families: ['six samurai'] },
  '71983925': { named: [2468169] },
  '72029628': { families: ['gem knight'] },
  '72056560': {
    families: ['gem knight'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['gem knight'], categories: ['monster'] }],
  },
  '72142276': {
    families: ['laval'],
    sends: [{ zone: 'deck', kind: 'send', min: 2, families: ['laval'], categories: ['monster'] }],
    traits: 16,
  },
  '72192100': { named: [35975813] },
  '72204747': {
    families: ['destiny hero'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['destiny hero'],
        categories: ['monster'],
        uncertain: true,
      },
      { zone: 'grave', kind: 'revive', families: ['destiny hero'], categories: ['monster'] },
    ],
  },
  '72258771': { named: [36623431], families: ['koa ki meiru'] },
  '72278479': { families: ['blackwing'] },
  '72291078': { families: ['mecha phantom beast'], traits: 1032 },
  '72328962': { traits: 1288 },
  '72345736': { families: ['six samurai'] },
  '72405967': { named: [47355498] },
  '72426662': { named: [8198712] },
  '72439556': {
    families: ['gusto'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gusto'],
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '72443568': { traits: 128 },
  '72446038': { named: [84385264] },
  '72502414': { families: ['utopia'], traits: 1032 },
  '72537897': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 3,
        races: ['beast'],
        levelMax: 2,
        categories: ['monster'],
        uncertain: true,
      },
    ],
    traits: 512,
  },
  '72549351': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['dragon'],
        levelMin: 8,
        levelMax: 8,
        categories: ['monster'],
      },
      { zone: 'hand', kind: 'cost', min: 2, races: ['dragon'], categories: ['monster'] },
    ],
  },
  '72563071': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['machine'],
        attributes: ['dark'],
        levelMin: 6,
        levelMax: 6,
        categories: ['monster'],
      },
    ],
    traits: 4,
  },
  '72580321': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        races: ['rock'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '72634965': { traits: 512 },
  '72657739': { traits: 256 },
  '72677437': {
    named: [54306223],
    gates: [{ zone: 'grave', kind: 'cost', races: ['reptile'], categories: ['monster'] }],
    traits: 256,
  },
  '72709014': { named: [81383947, 46128076] },
  '72714392': {
    families: ['blackwing'],
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        families: ['blackwing'],
        categories: ['monster'],
        monsterKinds: ['synchro'],
        uncertain: true,
      },
    ],
    traits: 1032,
  },
  '72837335': {
    families: ['chronomaly'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['chronomaly'], categories: ['monster'] }],
  },
  '72881007': {
    families: ['crystal beast'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        min: 4,
        families: ['crystal beast'],
        categories: ['spell', 'trap'],
      },
    ],
  },
  '72896720': { traits: 64 },
  '72913666': { traits: 128 },
  '72926163': { named: [89943723] },
  '72930878': { families: ['blackwing'] },
  '72932673': { families: ['mermail'] },
  '72989439': {
    gates: [
      { zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
    ],
    traits: 128,
  },
  '73001017': { traits: 128 },
  '73040500': { families: ['fabled'] },
  '73061465': { families: ['ice barrier'] },
  '73136204': { families: ['sylvan'] },
  '73146473': {
    families: ['neo spacian'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['neo spacian'], categories: ['monster'] },
      { zone: 'deck', kind: 'search', families: ['neo spacian'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '73199638': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 3,
        races: ['sea serpent'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 512,
  },
  '73206827': { families: ['arcana force'] },
  '73262676': { families: ['alien'] },
  '73285669': { families: ['gladiator beast'] },
  '73289035': { families: ['bujin'] },
  '73333463': { families: ['roid'] },
  '73359475': {
    families: ['noble arms'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['noble arms'] }],
    traits: 1032,
  },
  '73398797': {
    named: [9786492, 89631139],
    gates: [{ zone: 'hand', kind: 'summon', named: [89631139] }],
  },
  '73417207': { families: ['nordic'] },
  '73428497': {
    families: ['geargia'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['geargia'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '73483491': {
    families: ['genex'],
    gates: [{ zone: 'deck', kind: 'search', families: ['genex'], categories: ['monster'] }],
  },
  '73551138': {
    families: ['gishki'],
    gates: [{ zone: 'field', kind: 'condition', families: ['gishki'], categories: ['monster'] }],
  },
  '73580471': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '73625877': { traits: 4 },
  '73652465': {
    families: ['blackwing'],
    gates: [{ zone: 'field', kind: 'condition', families: ['blackwing'], categories: ['monster'] }],
    traits: 1800,
  },
  '73665146': { named: [72443568], gates: [{ zone: 'hand', kind: 'summon', named: [72443568] }] },
  '73680966': {
    gates: [{ zone: 'grave', kind: 'cost', min: 5, attributes: ['dark'], categories: ['monster'] }],
  },
  '73702909': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['warrior'], levelMax: 2, categories: ['monster'] },
    ],
  },
  '73729209': { traits: 1032 },
  '73752131': { named: [46986414], gates: [{ zone: 'hand', kind: 'summon', named: [46986414] }] },
  '73783043': { families: ['genex'] },
  '73787254': { families: ['x saber'] },
  '73837870': { traits: 1032 },
  '73872164': { traits: 4 },
  '73879377': { traits: 128 },
  '73906480': {
    families: ['bujin'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['bujin'], categories: ['monster'] }],
  },
  '74010769': { traits: 256 },
  '74029853': { families: ['bamboo sword'] },
  '74094021': { named: [48505422], families: ['six samurai'], traits: 256 },
  '74095602': { families: ['elemental hero'] },
  '74100225': {
    families: ['evoltile', 'evolsaur', 'evolzar'],
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        families: ['evolzar'],
        categories: ['monster'],
        monsterKinds: ['xyz'],
      },
      {
        zone: 'grave',
        kind: 'revive',
        families: ['evoltile', 'evolsaur'],
        categories: ['monster'],
      },
    ],
  },
  '74117290': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '74130411': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['machine'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '74153887': {
    families: ['dark scorpion'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['dark scorpion'] },
      { zone: 'grave', kind: 'revive', families: ['dark scorpion'] },
    ],
  },
  '74157028': { named: [70095154] },
  '74168099': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['fire'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
    traits: 512,
  },
  '74298287': {
    families: ['mermail'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['mermail'],
        levelMax: 3,
        categories: ['monster'],
      },
      { zone: 'field', kind: 'condition', families: ['mermail'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '74311226': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['sea serpent'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 1032,
  },
  '74329404': { families: ['destiny hero'] },
  '74388798': { named: [37267041], gates: [{ zone: 'hand', kind: 'summon', named: [37267041] }] },
  '74439492': { families: ['scrap'] },
  '74506079': { families: ['worm'] },
  '74509280': { families: ['malefic'] },
  '74576482': {
    named: [36623431],
    gates: [{ zone: 'grave', kind: 'cost', named: [36623431], categories: ['spell'] }],
  },
  '74591968': {
    named: [60482781],
    gates: [{ zone: 'hand', kind: 'summon', named: [60482781] }],
    traits: 128,
  },
  '74657662': {
    families: ['vylon'],
    gates: [{ zone: 'deck', kind: 'search', families: ['vylon'], categories: ['spell'] }],
  },
  '74694807': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['fusion'] }],
  },
  '74711057': {
    families: ['elemental hero'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['elemental hero'], categories: ['monster'] }],
  },
  '74713516': { named: [1102515], gates: [{ zone: 'hand', kind: 'summon', named: [1102515] }] },
  '74717840': {
    families: ['naturia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['naturia'], categories: ['monster'] }],
  },
  '74730899': { families: ['batteryman'], traits: 256 },
  '74823665': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
    traits: 128,
  },
  '74848038': { traits: 4 },
  '74854609': { families: ['inzektor'] },
  '74860293': { named: [63977008] },
  '74875003': { traits: 512 },
  '74968065': {
    named: [1353770],
    gates: [{ zone: 'deck', kind: 'search', named: [1353770] }],
    traits: 4,
  },
  '75041269': { named: [40591390], gates: [{ zone: 'hand', kind: 'summon', named: [40591390] }] },
  '75043725': { traits: 8 },
  '75064463': {
    named: [76812113, 75782277],
    gates: [{ zone: 'deck', kind: 'search', named: [75782277] }],
    traits: 4,
  },
  '75081613': {
    gates: [{ zone: 'grave', kind: 'cost', races: ['insect'], categories: ['monster'] }],
    traits: 128,
  },
  '75116619': {
    families: ['six samurai'],
    gates: [
      { zone: 'grave', kind: 'cost', min: 2, families: ['six samurai'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '75132317': {
    families: ['fire formation'],
    gates: [
      {
        zone: 'field',
        kind: 'cost',
        min: 2,
        families: ['fire formation'],
        categories: ['spell', 'trap'],
      },
    ],
  },
  '75141056': {
    families: ['elemental hero'],
    sends: [{ zone: 'deck', kind: 'send', families: ['elemental hero'], categories: ['monster'] }],
    traits: 16,
  },
  '75180828': {
    families: ['mermail'],
    gates: [
      { zone: 'hand', kind: 'cost', min: 4, families: ['mermail'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', families: ['mermail'], categories: ['monster'] },
    ],
    traits: 260,
  },
  '75214390': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] }],
    traits: 1800,
  },
  '75252099': {
    gates: [{ zone: 'deck', kind: 'summon', min: 2, races: ['plant'], categories: ['monster'] }],
  },
  '75347539': {
    named: [99785935, 39256679, 11549357],
    gates: [{ zone: 'grave', kind: 'revive', named: [99785935, 39256679, 11549357] }],
    traits: 128,
  },
  '75367227': {
    families: ['ghostrick'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['ghostrick'] }],
    traits: 1032,
  },
  '75375465': { named: [94585852] },
  '75380687': {
    named: [46986414, 1784686],
    gates: [{ zone: 'grave', kind: 'revive', races: ['spellcaster'], categories: ['monster'] }],
  },
  '75417459': {
    named: [423705, 57046845],
    gates: [
      { zone: 'hand', kind: 'summon', named: [57046845] },
      { zone: 'hand', kind: 'cost', named: [423705] },
    ],
  },
  '75434695': { named: [24094653], gates: [{ zone: 'deck', kind: 'search', named: [24094653] }] },
  '75498415': { families: ['blackwing'] },
  '75525309': { families: ['six samurai'] },
  '75574498': {
    named: [81587028],
    gates: [
      { zone: 'deck', kind: 'summon', categories: ['monster'], monsterKinds: ['normal'] },
      { zone: 'grave', kind: 'revive', named: [81587028] },
    ],
  },
  '75622824': { named: [14778250], gates: [{ zone: 'field', kind: 'cost', named: [14778250] }] },
  '75673220': { traits: 1032 },
  '75732622': { traits: 128 },
  '75733063': {
    families: ['meklord', 'meklord army'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['meklord army'], categories: ['monster'] }],
  },
  '75775867': { families: ['morphtronic'] },
  '75797046': { families: ['butterspy'] },
  '75830094': { named: [11224103], gates: [{ zone: 'hand', kind: 'summon', named: [11224103] }] },
  '75833426': { named: [74641045] },
  '75840616': { families: ['bujin'] },
  '75917088': { traits: 128 },
  '75923050': { named: [92421852, 38916461, 1412158] },
  '75967082': { families: ['batteryman'] },
  '75991898': {
    gates: [{ zone: 'grave', kind: 'cost', min: 2, families: ['laval'], categories: ['monster'] }],
  },
  '76039636': {
    gates: [{ zone: 'grave', kind: 'cost', min: 2, races: ['insect'], categories: ['monster'] }],
    traits: 128,
  },
  '76052811': { traits: 8 },
  '76080032': { named: [56840427] },
  '76137276': { traits: 4 },
  '76203291': { gates: [{ zone: 'hand', kind: 'cost', races: ['fish'], categories: ['monster'] }] },
  '76214441': { traits: 4 },
  '76218643': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['tuner'] }],
  },
  '76263644': {
    named: [83965310, 17132130],
    families: ['destiny hero'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['destiny hero'] }],
    traits: 1288,
  },
  '76305638': { traits: 128 },
  '76348260': {
    families: ['nordic'],
    gates: [{ zone: 'field', kind: 'condition', families: ['nordic'], categories: ['monster'] }],
    traits: 1288,
  },
  '76384284': {
    gates: [
      { zone: 'hand', kind: 'summon', families: ['gladiator beast'], categories: ['monster'] },
    ],
  },
  '76407432': { families: ['assault mode'] },
  '76419637': { named: [40424929] },
  '76436988': { traits: 256 },
  '76442347': {
    families: ['penguin'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['penguin'], categories: ['monster'] }],
    traits: 8,
  },
  '76442616': {
    families: ['hero', 'elemental hero'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        min: 2,
        families: ['elemental hero'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '76459806': { named: [69537999], gates: [{ zone: 'deck', kind: 'search', named: [69537999] }] },
  '76543119': {
    families: ['gimmick puppet'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['gimmick puppet'], categories: ['monster'] },
    ],
    traits: 8,
  },
  '76589815': { families: ['battlin boxer'] },
  '76614340': {
    named: [91731841],
    families: ['gem knight', 'gem'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['gem'], categories: ['monster'] }],
  },
  '76683171': { families: ['worm'], traits: 256 },
  '76763417': { traits: 4 },
  '76774528': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['synchro'] }],
  },
  '76792184': { named: [30208479] },
  '76806714': { named: [91782219] },
  '76848240': { traits: 4 },
  '76895648': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '76913983': { families: ['blackwing'] },
  '76925842': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] }],
  },
  '76972801': { families: ['gagaga'] },
  '77044671': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['zombie'], categories: ['monster'], uncertain: true },
    ],
  },
  '77060848': {
    families: ['nordic'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['nordic'], categories: ['monster'] }],
  },
  '77121851': { traits: 1288 },
  '77135531': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['dragon'], categories: ['monster'] }],
  },
  '77205367': { named: [55727845] },
  '77207191': { named: [5818798], gates: [{ zone: 'deck', kind: 'search', named: [5818798] }] },
  '77229910': {
    families: ['morphtronic'],
    gates: [{ zone: 'deck', kind: 'search', families: ['morphtronic'] }],
  },
  '77330185': {
    families: ['x saber'],
    gates: [{ zone: 'deck', kind: 'search', families: ['x saber'], categories: ['monster'] }],
  },
  '77336644': {
    named: [70902743],
    gates: [{ zone: 'grave', kind: 'summon', named: [70902743] }],
    traits: 128,
  },
  '77414722': { traits: 4 },
  '77454922': { named: [62337487] },
  '77527210': { traits: 128 },
  '77558536': { families: ['lightsworn'], traits: 32 },
  '77608643': { families: ['destiny hero'] },
  '77642288': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '77700347': { traits: 1032 },
  '77778835': { named: [76812113], traits: 4 },
  '77799846': {
    families: ['super defense robot'],
    gates: [
      { zone: 'grave', kind: 'cost', families: ['super defense robot'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '77847678': { families: ['six samurai'] },
  '77864539': {
    families: ['meklord', 'meklord army'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['meklord army'], categories: ['monster'] }],
  },
  '77901552': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 256,
  },
  '77936940': { traits: 1032 },
  '77972406': { families: ['venom'] },
  '78004197': { traits: 257 },
  '78009994': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['dragon'], categories: ['monster'], uncertain: true },
    ],
  },
  '78033100': {
    families: ['hieratic'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
      {
        zone: 'hand',
        kind: 'summon',
        families: ['hieratic'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '78211862': { traits: 4 },
  '78243409': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['pyro'], categories: ['monster'] }],
  },
  '78275321': {
    gates: [{ zone: 'grave', kind: 'revive', levelMin: 5, levelMax: 5, categories: ['monster'] }],
  },
  '78349103': {
    gates: [
      { zone: 'deck', kind: 'search', categories: ['monster'], monsterKinds: ['union'] },
      { zone: 'field', kind: 'condition', races: ['machine'], categories: ['monster'] },
    ],
  },
  '78358521': {
    families: ['constellar'],
    gates: [
      { zone: 'grave', kind: 'cost', families: ['constellar'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['constellar'], categories: ['monster'] },
    ],
  },
  '78364470': { families: ['constellar'] },
  '78371393': { named: [4779091] },
  '78387742': {
    families: ['elemental hero'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['elemental hero'], categories: ['monster'] },
    ],
  },
  '78422252': {
    families: ['x saber'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['x saber'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '78474168': { traits: 1032 },
  '78486968': {
    families: ['constellar'],
    gates: [{ zone: 'deck', kind: 'search', families: ['constellar'], categories: ['monster'] }],
  },
  '78512663': { named: [80344569] },
  '78552773': {
    named: [42280216],
    gates: [{ zone: 'deck', kind: 'summon', named: [42280216] }],
    traits: 8,
  },
  '78577570': { named: [90844184] },
  '78586116': { families: ['morphtronic'] },
  '78697395': { named: [31076103] },
  '78734254': { named: [17955766], traits: 4 },
  '78792195': {
    families: ['six samurai'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['six samurai'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '78794994': {
    gates: [{ zone: 'field', kind: 'cost', categories: ['monster'], monsterKinds: ['normal'] }],
  },
  '78811937': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        attributes: ['dark'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
      { zone: 'grave', kind: 'cost', min: 2, attributes: ['dark'], categories: ['monster'] },
    ],
  },
  '78868119': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['sea serpent'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '78868776': {
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '78922939': {
    families: ['junk'],
    gates: [{ zone: 'field', kind: 'condition', families: ['junk'], categories: ['monster'] }],
    traits: 256,
  },
  '78933589': { families: ['evolsaur'] },
  '79080761': { traits: 128 },
  '79109599': {
    named: [24094653],
    gates: [{ zone: 'deck', kind: 'search', named: [24094653] }],
    traits: 4,
  },
  '79126789': { traits: 1 },
  '79178930': { families: ['karakuri'] },
  '79185500': { named: [80208158, 16796157, 43791861], traits: 256 },
  '79206750': {
    families: ['mermail'],
    gates: [{ zone: 'field', kind: 'condition', families: ['mermail'], categories: ['monster'] }],
  },
  '79229522': { named: [70095154] },
  '79333300': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['wind'], categories: ['monster'] }],
  },
  '79407975': {
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        min: 7,
        attributes: ['dark'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
    traits: 128,
  },
  '79569173': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['dinosaur'], categories: ['monster'] }],
  },
  '79580323': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['gladiator beast'], categories: ['spell'] },
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gladiator beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '79703905': { families: ['cloudian'] },
  '79759367': { named: [74641045] },
  '79759861': { traits: 4 },
  '79785958': { families: ['lswarm'] },
  '79798060': { families: ['earthbound immortal'] },
  '79814787': {
    named: [89631139],
    gates: [{ zone: 'deck', kind: 'search', named: [89631139] }],
    traits: 1032,
  },
  '79816536': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        levelMin: 5,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '79850798': { traits: 384 },
  '79852326': { traits: 256 },
  '79856792': { families: ['crystal beast'], traits: 128 },
  '79867938': {
    families: ['battlin boxer'],
    sends: [{ zone: 'deck', kind: 'send', families: ['battlin boxer'], categories: ['monster'] }],
    traits: 16,
  },
  '79875176': { named: [15259703] },
  '79965360': { families: ['amazoness'] },
  '80019195': { traits: 128 },
  '80033124': { named: [40418351, 41230939, 77625948, 3019642] },
  '80071763': { named: [52860176, 38742075] },
  '80075749': { named: [79979666] },
  '80163754': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['dragon'], categories: ['monster'] }],
  },
  '80168720': { traits: 4 },
  '80186010': {
    named: [10080320],
    gates: [{ zone: 'deck', kind: 'search', named: [10080320] }],
    traits: 4,
  },
  '80193355': { families: ['amazoness'] },
  '80204957': {
    families: ['karakuri'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['karakuri'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '80208158': { traits: 1288 },
  '80208323': { traits: 1288 },
  '80244114': { named: [44508094], traits: 1032 },
  '80280737': {
    families: ['assault mode'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['assault mode'],
        categories: ['monster'],
        uncertain: true,
      },
      { zone: 'hand', kind: 'cost', categories: ['monster'], monsterKinds: ['synchro'] },
    ],
  },
  '80316585': { named: [76812113] },
  '80367387': { named: [36623431] },
  '80368942': {
    families: ['chrysalis', 'neo spacian'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['chrysalis'], categories: ['monster'] }],
  },
  '80457744': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['tuner'] }],
    traits: 256,
  },
  '80513550': { traits: 1416 },
  '80538728': { families: ['wind up'] },
  '80549379': { families: ['dragunity'] },
  '80555062': { families: ['bujin'] },
  '80637190': {
    gates: [
      { zone: 'grave', kind: 'summon', races: ['insect'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '80651316': {
    families: ['evoltile'],
    gates: [{ zone: 'deck', kind: 'search', families: ['evoltile'], categories: ['monster'] }],
  },
  '80727721': { families: ['jurrac'] },
  '80744121': {
    families: ['destiny hero'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['destiny hero'], categories: ['monster'] }],
  },
  '80811661': { named: [30243636] },
  '80831721': {
    named: [57116033, 24094653],
    families: ['fusion'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        named: [24094653],
        families: ['fusion'],
        categories: ['spell'],
      },
    ],
    traits: 1032,
  },
  '80885284': { families: ['ghostrick'], traits: 128 },
  '80887952': { named: [54493213], traits: 1288 },
  '80908502': {
    named: [63035430],
    gates: [{ zone: 'deck', kind: 'search', named: [63035430] }],
    traits: 4,
  },
  '80925836': { named: [36623431] },
  '80978111': { traits: 256 },
  '81020140': { families: ['volcanic'] },
  '81020646': { traits: 64 },
  '81066751': { named: [56433456] },
  '81146288': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        min: 2,
        races: ['plant'],
        levelMin: 7,
        categories: ['monster'],
      },
    ],
    traits: 128,
  },
  '81167171': { families: ['elemental hero'] },
  '81191584': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        attributes: ['dark'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '81218874': {
    families: ['steelswarm'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        families: ['steelswarm'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '81254059': {
    families: ['worm'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['worm'],
        races: ['reptile'],
        categories: ['monster'],
      },
    ],
  },
  '81330115': { traits: 512 },
  '81336148': { traits: 256 },
  '81354330': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['warrior'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '81385346': {
    gates: [{ zone: 'field', kind: 'condition', races: ['dragon'], categories: ['monster'] }],
  },
  '81426505': { families: ['six samurai'] },
  '81434470': { traits: 128 },
  '81439173': { sends: [{ zone: 'deck', kind: 'send', categories: ['monster'] }], traits: 16 },
  '81443745': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] }],
  },
  '81471108': {
    families: ['utopia'],
    gates: [{ zone: 'field', kind: 'condition', families: ['utopia'], categories: ['monster'] }],
  },
  '81566151': { named: [89621922] },
  '81661951': { families: ['dragunity'] },
  '81756897': { named: [69123138] },
  '81791932': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['reptile'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '81816475': { traits: 1032 },
  '81846636': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['normal'] }],
    traits: 1032,
  },
  '81866673': { traits: 1032 },
  '81873903': {
    families: ['evolsaur'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['evolsaur'], categories: ['monster'] }],
  },
  '81907872': { families: ['ghostrick'], traits: 384 },
  '81913510': {
    families: ['neo spacian'],
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '81933259': { named: [31890399] },
  '81954378': { named: [18175965] },
  '81962318': {
    sends: [
      { zone: 'deck', kind: 'send', races: ['dragon'], levelMax: 3, categories: ['monster'] },
    ],
    traits: 16,
  },
  '81977953': {
    gates: [
      { zone: 'grave', kind: 'cost', min: 2, attributes: ['wind'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['earth'], categories: ['monster'] },
    ],
    traits: 132,
  },
  '81994591': {
    families: ['koa ki meiru'],
    gates: [{ zone: 'deck', kind: 'search', families: ['koa ki meiru'], excludeSelf: true }],
    traits: 1032,
  },
  '82005435': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['wind'], categories: ['monster'] }],
    traits: 4,
  },
  '82012319': {
    families: ['scrap'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['scrap'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '82016179': { families: ['sylvan'] },
  '82052602': { families: ['gagaga'] },
  '82112775': { traits: 4 },
  '82140600': { families: ['noble knight', 'artorigus', 'laundsallyn'] },
  '82213171': {
    gates: [{ zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] }],
  },
  '82263578': {
    gates: [
      { zone: 'grave', kind: 'revive', attributes: ['water', 'wind'], categories: ['monster'] },
    ],
  },
  '82293134': {
    families: ['heraldic beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['heraldic beast'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 1032,
  },
  '82308875': { discards: [{ zone: 'hand', kind: 'send', min: 2 }], traits: 2 },
  '82315772': { families: ['heraldic beast'], traits: 256 },
  '82340056': {
    families: ['earthbound immortal'],
    gates: [{ zone: 'deck', kind: 'search', families: ['earthbound immortal'] }],
  },
  '82377606': { families: ['ally of justice'] },
  '82382815': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        levelMin: 7,
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '82386016': {
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        races: ['beast warrior', 'winged beast', 'beast'],
        categories: ['monster'],
      },
    ],
  },
  '82422049': { families: ['gusto'] },
  '82452993': { named: [8508055, 3810071, 49814180] },
  '82498947': { families: ['ice barrier'] },
  '82529174': {
    gates: [
      { zone: 'grave', kind: 'search', min: 2, attributes: ['light'], categories: ['monster'] },
    ],
  },
  '82579942': { traits: 256 },
  '82593786': { traits: 1032 },
  '82639107': { families: ['neo spacian'] },
  '82642348': { traits: 1032 },
  '82670878': { traits: 256 },
  '82693042': {
    gates: [{ zone: 'deck', kind: 'search', levelMin: 3, levelMax: 3, categories: ['monster'] }],
  },
  '82760689': { families: ['cloudian'] },
  '82841979': { traits: 128 },
  '82944432': { families: ['ninja'] },
  '82962242': { families: ['vampire'], traits: 1288 },
  '83011278': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['dark'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '83039729': {
    families: ['six samurai'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['six samurai'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '83054225': { families: ['mecha phantom beast'] },
  '83108603': { families: ['hazy flame'] },
  '83135907': { families: ['scrap'] },
  '83239739': { traits: 8 },
  '83392426': { named: [57308711], gates: [{ zone: 'hand', kind: 'summon', named: [57308711] }] },
  '83438826': {
    families: ['noble knight'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['noble knight'],
        races: ['warrior'],
        categories: ['monster'],
      },
    ],
  },
  '83446909': {
    families: ['batteryman'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['batteryman'], categories: ['monster'] }],
  },
  '83500096': { families: ['genex'] },
  '83519853': {
    families: ['noble arms', 'noble knight'],
    gates: [{ zone: 'deck', kind: 'search', families: ['noble knight', 'noble arms'] }],
  },
  '83725008': { families: ['lightsworn'] },
  '83810690': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['warrior'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '83812099': { named: [75560629] },
  '83831356': { families: ['karakuri'] },
  '83903521': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['zombie'], levelMax: 4, categories: ['monster'] },
    ],
    traits: 1032,
  },
  '83965310': { traits: 128 },
  '83991690': { traits: 1032 },
  '84133008': { named: [24094653], gates: [{ zone: 'grave', kind: 'search', named: [24094653] }] },
  '84177693': { traits: 1032 },
  '84206435': {
    families: ['ice barrier'],
    gates: [{ zone: 'deck', kind: 'search', families: ['ice barrier'], categories: ['monster'] }],
  },
  '84220251': {
    families: ['heraldic beast'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['heraldic beast'], categories: ['monster'] },
    ],
  },
  '84243274': { named: [91998119] },
  '84290642': { traits: 4 },
  '84313685': {
    families: ['vylon'],
    gates: [
      { zone: 'grave', kind: 'summon', families: ['vylon'], levelMax: 4, categories: ['monster'] },
      { zone: 'grave', kind: 'revive', families: ['vylon'], levelMax: 4, categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['vylon'], categories: ['monster'] },
    ],
  },
  '84341431': {
    families: ['archfiend'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['archfiend'], categories: ['monster'] }],
  },
  '84385264': { named: [72446038] },
  '84451804': { named: [10456559] },
  '84472026': { families: ['ghostrick'], traits: 128 },
  '84488827': { families: ['steelswarm'] },
  '84613836': { families: ['six samurai'] },
  '84650463': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['sea serpent'],
        levelMin: 5,
        categories: ['monster'],
      },
    ],
    sends: [{ zone: 'deck', kind: 'send' }],
    traits: 1048,
  },
  '84747429': {
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        races: ['sea serpent', 'fish', 'aqua'],
        categories: ['monster'],
      },
    ],
  },
  '84766279': {
    gates: [{ zone: 'grave', kind: 'cost', min: 2, families: ['gusto'], categories: ['monster'] }],
  },
  '84808313': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['dinosaur'], categories: ['monster'] }],
  },
  '84814897': { named: [11321183], traits: 256 },
  '84824601': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['plant'], categories: ['monster'], uncertain: true },
    ],
    traits: 8,
  },
  '84834865': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['wind'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '84926738': { traits: 8 },
  '84968490': { traits: 32 },
  '85028288': {
    families: ['jurrac'],
    gates: [
      {
        zone: 'grave',
        kind: 'cost',
        families: ['jurrac'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '85066822': {
    named: [22587018, 58071123],
    gates: [{ zone: 'grave', kind: 'revive', min: 2, named: [22587018, 58071123] }],
    traits: 128,
  },
  '85101228': { families: ['morphtronic'] },
  '85121942': { named: [59627393] },
  '85138716': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        levelMax: 4,
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '85215458': { families: ['blackwing'] },
  '85313220': { named: [12817939], gates: [{ zone: 'hand', kind: 'summon', named: [12817939] }] },
  '85346853': {
    named: [34834619, 93717133],
    gates: [{ zone: 'hand', kind: 'summon', named: [93717133] }],
  },
  '85359414': { named: [59364406], traits: 256 },
  '85463083': { families: ['ghostrick'], traits: 128 },
  '85475641': { traits: 1352 },
  '85489096': {
    families: ['guardian'],
    gates: [{ zone: 'deck', kind: 'search', families: ['guardian'], excludedNamed: [91152256] }],
  },
  '85505315': {
    families: ['steelswarm'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['steelswarm'], categories: ['monster'] }],
  },
  '85507811': { named: [17732278] },
  '85519211': { named: [76321376] },
  '85541675': { families: ['karakuri'] },
  '85605684': { traits: 128 },
  '85646474': {
    families: ['gravekeeper s'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gravekeeper s'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '85684223': { named: [23205979, 59290628] },
  '85771019': {
    sends: [{ zone: 'deck', kind: 'send', races: ['fairy'], categories: ['monster'] }],
    traits: 1048,
  },
  '85775486': {
    families: ['meklord'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['meklord'] }],
  },
  '86016245': { traits: 64 },
  '86039057': { traits: 1352 },
  '86049351': { families: ['battlin boxer'] },
  '86099788': { named: [88472456, 71466592] },
  '86170989': {
    gates: [
      {
        zone: 'grave',
        kind: 'summon',
        races: ['machine'],
        attributes: ['light'],
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'grave',
        kind: 'revive',
        races: ['machine'],
        attributes: ['light'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '86174055': {
    gates: [
      { zone: 'grave', kind: 'revive', min: 2, levelMin: 2, levelMax: 2, categories: ['monster'] },
    ],
  },
  '86197239': { families: ['infernity'], traits: 1096 },
  '86308219': { named: [76812113, 12206212], traits: 512 },
  '86325573': { families: ['battlin boxer'] },
  '86327225': { named: [60365591] },
  '86346643': { named: [89943723] },
  '86445415': { named: [13839120], gates: [{ zone: 'deck', kind: 'search', named: [13839120] }] },
  '86555018': {
    families: ['chronomaly'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['chronomaly'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '86585274': {
    families: ['spellbook'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['spellbook'], categories: ['spell'] }],
    traits: 256,
  },
  '86676862': { named: [58554959, 94820406] },
  '86686671': {
    named: [70095154],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['machine'],
        attributes: ['light'],
        categories: ['monster'],
      },
    ],
  },
  '86690572': {
    families: ['laval'],
    gates: [
      { zone: 'hand', kind: 'cost', families: ['laval'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', min: 2, attributes: ['fire'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '86804246': { traits: 128 },
  '86821010': { named: [2403771] },
  '86827882': { families: ['aesir', 'nordic'] },
  '86840720': { families: ['fabled'] },
  '86868952': { families: ['bujin'] },
  '86997073': {
    families: ['meklord army'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['meklord army'], categories: ['monster'] }],
  },
  '87008374': { named: [56840427] },
  '87025064': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '87047074': { families: ['inzektor'] },
  '87047161': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['fish'],
        levelMin: 3,
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '87210505': {
    named: [46986414, 50725996],
    gates: [
      { zone: 'hand', kind: 'summon', named: [50725996] },
      { zone: 'hand', kind: 'cost', named: [46986414] },
    ],
  },
  '87257460': { named: [23756165], gates: [{ zone: 'hand', kind: 'summon', named: [23756165] }] },
  '87292536': {
    families: ['x saber'],
    gates: [{ zone: 'grave', kind: 'search', families: ['x saber'], categories: ['monster'] }],
  },
  '87294988': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['plant'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '87347365': { traits: 1288 },
  '87390067': { families: ['blackwing'] },
  '87430304': {
    families: ['chronomaly'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['chronomaly'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '87483942': { families: ['ninja'] },
  '87514539': { traits: 4 },
  '87526784': {
    named: [50319138, 23915499],
    gates: [{ zone: 'deck', kind: 'summon', named: [50319138] }],
  },
  '87608852': {
    families: ['spellbook'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['spellcaster'],
        attributes: ['dark', 'light'],
        levelMin: 5,
        categories: ['monster'],
      },
    ],
    traits: 512,
  },
  '87614611': { named: [70902743] },
  '87621407': { named: [8715625] },
  '87685879': {
    gates: [{ zone: 'field', kind: 'condition', races: ['beast'], categories: ['monster'] }],
  },
  '87756343': { named: [58192742, 40240595], traits: 128 },
  '87774234': { traits: 256 },
  '87798440': { traits: 256 },
  '87890143': {
    families: ['xyz'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['xyz'] },
      { zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] },
    ],
  },
  '87911394': { families: ['utopia'] },
  '87973893': { families: ['inzektor'] },
  '87997872': { traits: 128 },
  '88069166': { families: ['aesir'] },
  '88095331': {
    families: ['evolsaur'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['evolsaur'], categories: ['monster'] }],
  },
  '88205593': {
    families: ['watt'],
    gates: [{ zone: 'deck', kind: 'search', families: ['watt'], categories: ['monster'] }],
  },
  '88241506': { named: [89631139], gates: [{ zone: 'hand', kind: 'summon', named: [89631139] }] },
  '88264978': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['dragon'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 768,
  },
  '88305978': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['synchro'] }],
    traits: 1032,
  },
  '88307361': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['fish'], categories: ['monster'] }],
    traits: 4,
  },
  '88361177': { families: ['dragunity'] },
  '88409165': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['water'], categories: ['monster'] }],
    traits: 4,
  },
  '88494899': { traits: 256 },
  '88552992': { families: ['chronomaly'] },
  '88559132': { traits: 256 },
  '88619463': { traits: 128 },
  '88671720': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['machine'],
        attributes: ['dark'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '88686573': { families: ['nimble'] },
  '88696724': {
    gates: [
      {
        zone: 'extra',
        kind: 'summon',
        attributes: ['earth'],
        categories: ['monster'],
        monsterKinds: ['fusion'],
      },
    ],
  },
  '88728507': {
    families: ['vampire'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['vampire'],
        attributes: ['dark'],
        categories: ['monster', 'spell', 'trap'],
      },
    ],
    traits: 1032,
  },
  '88733579': { named: [27911549] },
  '88753985': { traits: 256 },
  '88760522': {
    families: ['evoltile', 'evolsaur'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['evoltile', 'evolsaur'], categories: ['monster'] },
    ],
  },
  '88789641': { traits: 4 },
  '88820235': { families: ['elemental hero'] },
  '88940154': {
    families: ['bujin'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['bujin'],
        races: ['beast warrior'],
        categories: ['monster'],
      },
    ],
    traits: 1032,
  },
  '88942504': { families: ['djinn'] },
  '88958576': { families: ['laval'], traits: 256 },
  '88989706': { named: [39711336], gates: [{ zone: 'hand', kind: 'summon', named: [39711336] }] },
  '89040386': { families: ['blackwing'] },
  '89194103': { families: ['fabled'] },
  '89211486': { named: [68505803] },
  '89235196': { traits: 256 },
  '89252153': { families: ['elemental hero'], traits: 1032 },
  '89258906': { traits: 256 },
  '89312388': { sends: [{ zone: 'deck', kind: 'send', uncertain: true }], traits: 16 },
  '89333528': { named: [68505803] },
  '89397517': { families: ['legendary knight'] },
  '89399912': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['dragon'], categories: ['monster'] },
      {
        zone: 'deck',
        kind: 'search',
        races: ['dragon'],
        attributes: ['wind'],
        categories: ['monster'],
      },
    ],
    traits: 1292,
  },
  '89493368': {
    named: [52286175, 15175429, 16898077],
    gates: [{ zone: 'hand', kind: 'summon', named: [16898077] }],
  },
  '89521713': { families: ['madolche'] },
  '89609515': { families: ['laval'], traits: 1032 },
  '89628781': { families: ['ninja'] },
  '89662736': { families: ['bujin'] },
  '89732524': {
    gates: [{ zone: 'deck', kind: 'search', races: ['fiend'], categories: ['monster'] }],
  },
  '89739383': {
    families: ['spellbook'],
    gates: [{ zone: 'deck', kind: 'search', families: ['spellbook'], excludeSelf: true }],
  },
  '89770167': {
    families: ['laval'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['laval'], categories: ['monster'] }],
  },
  '89856523': { families: ['fire formation'] },
  '89893715': {
    families: ['laval'],
    sends: [{ zone: 'deck', kind: 'send', min: 2, families: ['laval'], categories: ['monster'] }],
    traits: 16,
  },
  '89899996': {
    families: ['destiny hero'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['destiny hero'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '89914395': { families: ['aesir'] },
  '89997728': { families: ['toon'], gates: [{ zone: 'deck', kind: 'search', families: ['toon'] }] },
  '90011152': {
    families: ['ojama'],
    gates: [
      { zone: 'grave', kind: 'summon', families: ['ojama'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', families: ['ojama'], categories: ['monster'] },
    ],
  },
  '90019393': {
    families: ['gem knight'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gem knight'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
  },
  '90075978': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['reptile'],
        attributes: ['light'],
        levelMin: 7,
        categories: ['monster'],
      },
    ],
  },
  '90156158': {
    families: ['constellar'],
    gates: [
      { zone: 'grave', kind: 'revive', min: 2, families: ['constellar'], categories: ['monster'] },
    ],
  },
  '90200789': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['sea serpent', 'dinosaur', 'dragon'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '90219263': {
    named: [76812113, 12206212],
    gates: [{ zone: 'hand', kind: 'summon', named: [76812113, 12206212] }],
  },
  '90238142': {
    named: [76812113],
    families: ['harpie'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['harpie'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'hand', kind: 'cost', families: ['harpie'] },
    ],
    traits: 4,
  },
  '90239723': { families: ['morphtronic'] },
  '90337190': { named: [22702055] },
  '90397998': {
    families: ['six samurai'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '90411554': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        races: ['dragon'],
        attributes: ['earth'],
        categories: ['monster'],
      },
    ],
    traits: 1292,
  },
  '90434657': { named: [47355498], families: ['gravekeeper s'] },
  '90440725': { traits: 256 },
  '90576781': {
    families: ['reptilianne'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['reptilianne'], categories: ['monster'] },
    ],
  },
  '90592429': {
    families: ['vylon'],
    gates: [{ zone: 'deck', kind: 'search', families: ['vylon'], categories: ['spell'] }],
  },
  '90616316': {
    families: ['fabled'],
    sends: [{ zone: 'deck', kind: 'send', families: ['fabled'], categories: ['monster'] }],
    traits: 16,
  },
  '90654356': { traits: 8 },
  '90673413': {
    families: ['gagaga'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['gagaga'], categories: ['monster'] }],
    traits: 1032,
  },
  '90726340': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['dragon'], levelMin: 5, categories: ['monster'] },
    ],
  },
  '90727556': { traits: 1800 },
  '90743290': { families: ['spellbook'] },
  '90764875': { traits: 256 },
  '90844184': { named: [78577570] },
  '90887783': {
    gates: [
      { zone: 'deck', kind: 'search', races: ['dragon'], categories: ['monster'], uncertain: true },
    ],
  },
  '90951921': { families: ['chronomaly'], traits: 512 },
  '90957527': {
    named: [79580323],
    families: ['gladiator beast'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        families: ['gladiator beast'],
        categories: ['monster'],
        excludedNamed: [79580323],
      },
    ],
  },
  '90960358': { named: [15259703], traits: 128 },
  '91070115': { families: ['alien'] },
  '91078716': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '91123920': { named: [56433456] },
  '91148083': { families: ['aesir'] },
  '91188343': {
    named: [56433456, 55794644],
    families: ['the agent'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['the agent'],
        categories: ['monster'],
        excludeSelf: true,
      },
      { zone: 'deck', kind: 'search', named: [55794644] },
    ],
  },
  '91279700': {
    families: ['lswarm', 'infestation'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['infestation'], categories: ['spell', 'trap'] },
    ],
  },
  '91345518': { named: [56433456] },
  '91349449': { traits: 128 },
  '91350799': {
    families: ['madolche'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['madolche'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '91351370': {
    families: ['blackwing'],
    gates: [{ zone: 'deck', kind: 'search', families: ['blackwing'], categories: ['monster'] }],
  },
  '91422370': {
    families: ['wind up'],
    gates: [
      { zone: 'hand', kind: 'summon', families: ['wind up'], categories: ['monster'] },
      { zone: 'deck', kind: 'summon', families: ['wind up'], categories: ['monster'] },
      {
        zone: 'hand',
        kind: 'cost',
        families: ['wind up'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '91449144': {
    families: ['gusto'],
    gates: [{ zone: 'grave', kind: 'cost', min: 2, families: ['gusto'], categories: ['monster'] }],
  },
  '91596726': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['dark'], categories: ['monster'] }],
  },
  '91650245': {
    families: ['sylvan'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['sylvan'], categories: ['monster'] }],
  },
  '91662792': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['tuner'],
      },
    ],
  },
  '91782219': { named: [76806714] },
  '91798373': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        levelMax: 4,
        categories: ['monster'],
        monsterKinds: ['gemini'],
      },
    ],
  },
  '91812341': {
    families: ['hole'],
    gates: [{ zone: 'deck', kind: 'search', families: ['hole'], categories: ['trap'] }],
  },
  '91819979': { traits: 1032 },
  '91822647': {
    families: ['gusto'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['gusto'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '91842653': { named: [15259703], families: ['archfiend'], traits: 128 },
  '91895091': {
    gates: [{ zone: 'grave', kind: 'revive', attributes: ['earth'], categories: ['monster'] }],
  },
  '91903221': {
    families: ['evoltile'],
    gates: [{ zone: 'deck', kind: 'search', families: ['evoltile'], categories: ['monster'] }],
  },
  '91932350': { named: [76812113] },
  '91985515': {
    named: [36623431],
    families: ['koa ki meiru'],
    gates: [{ zone: 'deck', kind: 'search', named: [36623431] }],
  },
  '91989718': {
    named: [70095154, 68774379],
    gates: [{ zone: 'hand', kind: 'summon', named: [68774379] }],
  },
  '91998119': { named: [65622692, 64500000], traits: 4 },
  '92001300': { named: [31557782] },
  '92035412': { families: ['vylon'] },
  '92039899': {
    families: ['archfiend'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['archfiend'], categories: ['monster'] }],
  },
  '92099232': { traits: 256 },
  '92142169': { traits: 256 },
  '92361635': { families: ['scrap'] },
  '92373006': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['gladiator beast'] },
      { zone: 'field', kind: 'condition', families: ['gladiator beast'], categories: ['monster'] },
    ],
    traits: 256,
  },
  '92377303': { traits: 128 },
  '92408984': { traits: 4 },
  '92418590': {
    families: ['gimmick puppet'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['gimmick puppet'], categories: ['monster'] }],
    traits: 1288,
  },
  '92450185': {
    named: [9365703],
    gates: [{ zone: 'hand', kind: 'summon', named: [9365703] }],
    traits: 1032,
  },
  '92518817': {
    gates: [{ zone: 'hand', kind: 'summon', attributes: ['fire'], categories: ['monster'] }],
  },
  '92572371': { families: ['fire fist', 'fire formation'], traits: 1288 },
  '92609670': { families: ['heroic challenger'] },
  '92676637': { traits: 1032 },
  '92719314': {
    gates: [
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
      { zone: 'grave', kind: 'revive', attributes: ['dark'], categories: ['monster'] },
    ],
    traits: 128,
  },
  '92720564': { families: ['morphtronic'] },
  '92729410': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        races: ['beast'],
        levelMin: 2,
        levelMax: 2,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 512,
  },
  '92773018': { named: [70095154] },
  '92784374': {
    families: ['gishki'],
    gates: [{ zone: 'deck', kind: 'search', families: ['gishki'], categories: ['monster'] }],
  },
  '92821268': { families: ['gimmick puppet'], traits: 256 },
  '92826944': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['zombie'], categories: ['monster'] }],
    traits: 1032,
  },
  '92841002': {
    gates: [{ zone: 'field', kind: 'condition', attributes: ['earth'], categories: ['monster'] }],
    traits: 768,
  },
  '92890308': { families: ['morphtronic'] },
  '92901944': { families: ['scrap'], traits: 1288 },
  '93023479': {
    families: ['gravekeeper s'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['gravekeeper s'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '93085839': {
    families: ['noble knight'],
    gates: [
      { zone: 'grave', kind: 'cost', min: 2, families: ['noble knight'], categories: ['monster'] },
    ],
    traits: 1288,
  },
  '93107608': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['insect'], categories: ['monster'], uncertain: true },
    ],
  },
  '93157004': { families: ['vylon'] },
  '93187568': { traits: 256 },
  '93211810': { families: ['mecha phantom beast'] },
  '93220472': { traits: 128 },
  '93224848': { named: [6007213, 32491822] },
  '93238626': { families: ['number'] },
  '93294869': { families: ['fire formation'] },
  '93298460': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['spellcaster', 'warrior', 'dragon'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
    ],
    traits: 8,
  },
  '93379652': {
    families: ['gem knight'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['gem knight'] }],
  },
  '93382620': { traits: 4 },
  '93431518': {
    families: ['dark world'],
    gates: [
      { zone: 'grave', kind: 'summon', families: ['dark world'] },
      { zone: 'grave', kind: 'revive', families: ['dark world'], categories: ['monster'] },
    ],
  },
  '93431862': {
    families: ['destiny hero'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['destiny hero'] }],
  },
  '93451636': {
    families: ['wind up'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['wind up'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '93469007': { families: ['assault mode'] },
  '93483212': {
    families: ['nordic ascendant'],
    gates: [{ zone: 'grave', kind: 'cost', families: ['nordic ascendant'] }],
    traits: 1288,
  },
  '93504463': {
    families: ['evoltile'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['evoltile'], categories: ['monster'] }],
  },
  '93506862': { traits: 4 },
  '93542102': { families: ['morphtronic'] },
  '93543806': { families: ['chronomaly'], traits: 512 },
  '93554166': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '93568288': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['xyz'] }],
  },
  '93717133': { traits: 256 },
  '93751476': {
    families: ['fire fist', 'fire formation'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['fire fist'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 1032,
  },
  '93830681': { traits: 1032 },
  '93882364': {
    families: ['genex'],
    gates: [{ zone: 'hand', kind: 'summon', families: ['genex'], categories: ['monster'] }],
  },
  '94068856': { families: ['fortune lady'] },
  '94079037': { traits: 1032 },
  '94081496': { traits: 1032 },
  '94092230': { families: ['steelswarm'] },
  '94096616': { families: ['bujin'] },
  '94145683': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['winged beast'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', races: ['winged beast'], categories: ['monster'] },
    ],
  },
  '94203886': {
    families: ['gagaga'],
    gates: [{ zone: 'field', kind: 'condition', families: ['gagaga'], categories: ['monster'] }],
    traits: 256,
  },
  '94212438': { families: ['spirit message'] },
  '94220427': { families: ['cxyz'], traits: 1032 },
  '94243005': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        attributes: ['dark', 'light'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '94283662': {
    discards: [{ zone: 'hand', kind: 'send', races: ['fiend'], categories: ['monster'] }],
    traits: 2050,
  },
  '94331452': { families: ['symphonic warrior'], traits: 1032 },
  '94377247': { named: [49064413] },
  '94381039': { families: ['lightsworn'], traits: 32 },
  '94484482': { gates: [{ zone: 'hand', kind: 'summon', levelMax: 4, categories: ['monster'] }] },
  '94515289': { traits: 260 },
  '94568601': { traits: 1032 },
  '94573223': {
    families: ['inzektor'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['inzektor'], categories: ['monster'] },
      { zone: 'field', kind: 'condition', families: ['inzektor'], categories: ['monster'] },
    ],
    traits: 1032,
  },
  '94585852': { families: ['archfiend'] },
  '94626050': {
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        races: ['sea serpent', 'fish', 'aqua'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '94656263': { traits: 384 },
  '94662235': { families: ['fortune lady'] },
  '94681654': {
    families: ['blackwing'],
    gates: [{ zone: 'deck', kind: 'search', families: ['blackwing'], categories: ['monster'] }],
  },
  '94766498': { families: ['chronomaly'], traits: 256 },
  '94772232': { named: [94212438] },
  '94807487': { families: ['utopia'] },
  '94845226': { families: ['fabled'], traits: 4 },
  '94878265': {
    gates: [
      {
        zone: 'grave',
        kind: 'search',
        races: ['beast'],
        levelMin: 4,
        levelMax: 4,
        categories: ['monster'],
      },
    ],
  },
  '94886282': {
    families: ['lightsworn'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['lightsworn'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    traits: 32,
  },
  '94940436': {
    gates: [
      { zone: 'hand', kind: 'summon', races: ['machine'], levelMax: 2, categories: ['monster'] },
    ],
  },
  '94944637': {
    gates: [{ zone: 'hand', kind: 'summon', races: ['fiend'], categories: ['monster'] }],
  },
  '94950218': { families: ['utopia'] },
  '94973028': {
    families: ['mecha phantom beast'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['mecha phantom beast'],
        categories: ['monster'],
      },
    ],
  },
  '95027497': {
    families: ['ninjitsu art', 'ninja'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['ninjitsu art'] },
      {
        zone: 'deck',
        kind: 'search',
        families: ['ninja'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
  },
  '95090813': { named: [36623431] },
  '95239444': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['plant'], categories: ['monster'] }],
  },
  '95281259': {
    gates: [{ zone: 'grave', kind: 'revive', races: ['warrior'], categories: ['monster'] }],
  },
  '95291684': { traits: 384 },
  '95326659': {
    families: ['crystal beast'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['crystal beast'], categories: ['monster'] }],
  },
  '95360850': { traits: 1032 },
  '95395761': { families: ['inzektor'] },
  '95403418': { families: ['duston'], traits: 128 },
  '95442074': { named: [69058960] },
  '95448692': { traits: 1032 },
  '95453143': {
    families: ['earthbound immortal'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['earthbound immortal'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], levelMax: 6, categories: ['monster'] },
    ],
  },
  '95492061': {
    gates: [
      { zone: 'deck', kind: 'search', categories: ['monster', 'spell'], monsterKinds: ['ritual'] },
    ],
  },
  '95503687': {
    families: ['lightsworn'],
    gates: [
      {
        zone: 'hand',
        kind: 'cost',
        families: ['lightsworn'],
        levelMax: 4,
        categories: ['monster'],
      },
      {
        zone: 'grave',
        kind: 'revive',
        families: ['lightsworn'],
        levelMax: 4,
        categories: ['monster'],
      },
    ],
    traits: 36,
  },
  '95519486': {
    families: ['six samurai'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['six samurai'], categories: ['monster'] },
    ],
  },
  '95614612': { named: [22702055] },
  '95621257': { families: ['ally of justice'] },
  '95637655': { traits: 384 },
  '95714077': {
    families: ['wind up'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['wind up'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '95750695': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['normal'] }],
  },
  '95772051': {
    families: ['noble knight', 'noble arms'],
    gates: [
      { zone: 'deck', kind: 'search', families: ['noble arms'] },
      {
        zone: 'field',
        kind: 'cost',
        attributes: ['light'],
        categories: ['monster'],
        monsterKinds: ['normal'],
      },
      { zone: 'hand', kind: 'cost', families: ['noble knight'], categories: ['monster'] },
    ],
    traits: 1288,
  },
  '95929069': { named: [68535320], gates: [{ zone: 'deck', kind: 'summon', named: [68535320] }] },
  '95943058': { traits: 256 },
  '95956346': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['light'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '96051150': {
    gates: [{ zone: 'hand', kind: 'cost', attributes: ['fire'], categories: ['monster'] }],
  },
  '96099959': { families: ['saber'], traits: 1288 },
  '96142517': { families: ['cxyz'], traits: 512 },
  '96146814': { traits: 1032 },
  '96182448': { families: ['nitro'], traits: 1032 },
  '96216229': {
    families: ['gladiator beast'],
    gates: [
      { zone: 'field', kind: 'condition', families: ['gladiator beast'], categories: ['monster'] },
    ],
  },
  '96218085': { families: ['six samurai'] },
  '96235275': { traits: 32 },
  '96287685': { named: [83968380] },
  '96300057': {
    named: [51638941],
    gates: [{ zone: 'field', kind: 'condition', named: [51638941] }],
  },
  '96363153': {
    families: ['synchron'],
    gates: [{ zone: 'deck', kind: 'search', families: ['synchron'] }],
  },
  '96381979': {
    families: ['fire formation'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        min: 2,
        races: ['beast warrior'],
        levelMax: 4,
        categories: ['monster'],
        uncertain: true,
      },
      {
        zone: 'field',
        kind: 'cost',
        min: 3,
        families: ['fire formation'],
        categories: ['spell', 'trap'],
      },
    ],
    traits: 8,
  },
  '96383838': {
    gates: [{ zone: 'grave', kind: 'revive', min: 3, levelMax: 2, categories: ['monster'] }],
  },
  '96384007': { named: [22666164], gates: [{ zone: 'deck', kind: 'search', named: [22666164] }] },
  '96420087': { named: [97642679] },
  '96427353': { traits: 1032 },
  '96428622': { traits: 64 },
  '96458440': { named: [8508055, 3810071, 49814180] },
  '96553688': { named: [23558733], gates: [{ zone: 'hand', kind: 'summon', named: [23558733] }] },
  '96561011': { traits: 128 },
  '96594609': {
    families: ['fire king'],
    sends: [{ zone: 'deck', kind: 'send', attributes: ['fire'], categories: ['monster'] }],
    traits: 272,
  },
  '96653775': {
    gates: [{ zone: 'hand', kind: 'summon', families: ['naturia'], categories: ['monster'] }],
  },
  '96682430': {
    families: ['mermail'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['mermail'],
        categories: ['monster'],
        excludeSelf: true,
      },
    ],
    traits: 1032,
  },
  '96729612': {
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        levelMax: 7,
        categories: ['monster'],
        monsterKinds: ['ritual'],
      },
    ],
  },
  '96765646': {
    gates: [{ zone: 'grave', kind: 'revive', categories: ['monster'], monsterKinds: ['normal'] }],
  },
  '96864105': { named: [36076683] },
  '96875080': { families: ['alien'] },
  '96907086': {
    families: ['earthbound immortal'],
    gates: [
      {
        zone: 'field',
        kind: 'condition',
        families: ['earthbound immortal'],
        categories: ['monster'],
      },
    ],
  },
  '96914272': {
    gates: [{ zone: 'hand', kind: 'cost', races: ['beast'], categories: ['monster'] }],
    traits: 128,
  },
  '96930127': { traits: 1288 },
  '96947648': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        attributes: ['water'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '96965364': {
    gates: [
      { zone: 'deck', kind: 'summon', races: ['insect'], categories: ['monster'], uncertain: true },
    ],
  },
  '97000273': { families: ['scrap'] },
  '97017120': {
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        attributes: ['earth'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '97064649': { traits: 8 },
  '97093037': { named: [61505339], gates: [{ zone: 'hand', kind: 'summon', named: [61505339] }] },
  '97234686': { families: ['gladiator beast'] },
  '97362768': { named: [20721928] },
  '97385276': { traits: 256 },
  '97403510': { traits: 256 },
  '97433739': { traits: 512 },
  '97439806': {
    families: ['fabled'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['fabled'], categories: ['monster'] }],
    traits: 1036,
  },
  '97489701': { named: [70902743], traits: 256 },
  '97520701': {
    gates: [
      { zone: 'grave', kind: 'revive', races: ['machine'], categories: ['monster'] },
      {
        zone: 'grave',
        kind: 'revive',
        races: ['machine'],
        levelMin: 10,
        levelMax: 10,
        categories: ['monster'],
      },
    ],
  },
  '97570038': { named: [8508055, 3810071, 49814180] },
  '97574404': { families: ['arcana force'] },
  '97584500': { families: ['ghostrick'], traits: 640 },
  '97617181': {
    families: ['photon', 'galaxy'],
    gates: [
      { zone: 'grave', kind: 'revive', families: ['photon', 'galaxy'], categories: ['monster'] },
    ],
  },
  '97642679': { named: [96420087] },
  '97697447': { named: [22702055], gates: [{ zone: 'field', kind: 'cost', named: [22702055] }] },
  '97697678': {
    families: ['alien'],
    gates: [{ zone: 'deck', kind: 'search', families: ['alien'] }],
  },
  '97705809': { families: ['roid'] },
  '97738431': { families: ['number'] },
  '97750534': {
    named: [56433456],
    families: ['the agent'],
    sends: [{ zone: 'deck', kind: 'send', families: ['the agent'], categories: ['monster'] }],
    traits: 272,
  },
  '97806240': { traits: 4 },
  '97811903': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '97836203': { families: ['t g'], traits: 8 },
  '97885363': {
    gates: [{ zone: 'deck', kind: 'summon', families: ['watt'], categories: ['monster'] }],
  },
  '97904474': { traits: 256 },
  '97940434': { traits: 260 },
  '97970833': { named: [34487429] },
  '97997309': {
    families: ['spellbook'],
    gates: [{ zone: 'field', kind: 'condition', races: ['spellcaster'], categories: ['monster'] }],
  },
  '98024118': {
    gates: [{ zone: 'field', kind: 'condition', categories: ['monster'], monsterKinds: ['tuner'] }],
  },
  '98049038': {
    families: ['roid'],
    gates: [{ zone: 'field', kind: 'condition', families: ['roid'], categories: ['monster'] }],
  },
  '98126725': { families: ['six samurai'] },
  '98259197': { named: [90140980], families: ['ojama'] },
  '98263709': {
    families: ['galaxy'],
    gates: [
      { zone: 'deck', kind: 'summon', families: ['galaxy'], levelMax: 4, categories: ['monster'] },
    ],
  },
  '98266377': { families: ['elemental hero'] },
  '98358303': { traits: 1032 },
  '98437424': { traits: 256 },
  '98446407': { named: [61441708], gates: [{ zone: 'hand', kind: 'summon', named: [61441708] }] },
  '98494543': { traits: 4 },
  '98502113': { traits: 4 },
  '98555327': {
    families: ['galaxy'],
    gates: [{ zone: 'deck', kind: 'search', families: ['galaxy'], excludeSelf: true }],
  },
  '98585345': { traits: 128 },
  '98645731': { traits: 512 },
  '98707192': {
    families: ['ghostrick'],
    gates: [{ zone: 'deck', kind: 'summon', families: ['ghostrick'], categories: ['monster'] }],
    traits: 132,
  },
  '98719226': { families: ['alien'] },
  '98777036': { traits: 256 },
  '98780137': {
    families: ['malicevorous'],
    gates: [{ zone: 'grave', kind: 'revive', families: ['malicevorous'], categories: ['monster'] }],
  },
  '98867329': { traits: 8 },
  '98884569': {
    named: [73580471],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        named: [73580471],
        races: ['plant'],
        categories: ['monster'],
      },
    ],
  },
  '98891840': { families: ['gladiator beast'] },
  '98927491': { named: [24311595, 36378213] },
  '98954375': { traits: 64 },
  '98956134': { traits: 4 },
  '99000151': { named: [36405256], gates: [{ zone: 'deck', kind: 'summon', named: [36405256] }] },
  '99002135': {
    named: [36623431],
    families: ['koa ki meiru'],
    gates: [
      {
        zone: 'hand',
        kind: 'summon',
        families: ['koa ki meiru'],
        levelMax: 4,
        categories: ['monster'],
      },
      { zone: 'grave', kind: 'cost', named: [36623431] },
    ],
  },
  '99013397': { families: ['gladiator beast'] },
  '99064191': { traits: 4 },
  '99070951': { traits: 8 },
  '99075257': {
    families: ['elemental hero', 'destiny hero'],
    gates: [
      {
        zone: 'deck',
        kind: 'search',
        families: ['destiny hero'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '99150062': {
    gates: [
      { zone: 'deck', kind: 'summon', families: ['naturia'], levelMax: 3, categories: ['monster'] },
    ],
  },
  '99173029': { discards: [{ zone: 'hand', kind: 'send' }], traits: 2 },
  '99177923': {
    families: ['infernity'],
    gates: [{ zone: 'deck', kind: 'search', families: ['infernity'] }],
    traits: 320,
  },
  '99189322': { families: ['arcana force'] },
  '99234526': {
    named: [61901281],
    gates: [
      { zone: 'deck', kind: 'search', named: [61901281] },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
    ],
    traits: 648,
  },
  '99311109': { traits: 512 },
  '99342953': {
    families: ['alien'],
    gates: [
      { zone: 'grave', kind: 'summon', families: ['alien'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', min: 2, families: ['alien'], categories: ['monster'] },
    ],
  },
  '99348756': {
    gates: [
      { zone: 'grave', kind: 'cost', races: ['warrior'], levelMin: 5, categories: ['monster'] },
      { zone: 'grave', kind: 'revive', races: ['warrior'], levelMin: 5, categories: ['monster'] },
      { zone: 'grave', kind: 'cost', races: ['warrior'], categories: ['monster'] },
    ],
  },
  '99365553': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        races: ['dragon'],
        attributes: ['dark'],
        levelMin: 5,
        categories: ['monster'],
      },
      { zone: 'grave', kind: 'cost', attributes: ['light'], categories: ['monster'] },
      { zone: 'grave', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['light'], categories: ['monster'] },
      { zone: 'hand', kind: 'cost', attributes: ['dark'], categories: ['monster'] },
    ],
    traits: 264,
  },
  '99414168': { named: [23965037] },
  '99458769': { traits: 257 },
  '99523325': {
    families: ['gravekeeper s'],
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        families: ['gravekeeper s'],
        categories: ['monster'],
      },
    ],
  },
  '99594764': { gates: [{ zone: 'deck', kind: 'search', levelMax: 4, categories: ['monster'] }] },
  '99597615': { traits: 8 },
  '99659159': { families: ['dragunity'] },
  '99675356': {
    families: ['six samurai'],
    gates: [
      {
        zone: 'deck',
        kind: 'summon',
        families: ['six samurai'],
        levelMax: 3,
        categories: ['monster'],
      },
    ],
  },
  '99721536': { named: [31066283] },
  '99724761': { named: [62651957, 64500000], traits: 4 },
  '99789342': { named: [46986414], gates: [{ zone: 'deck', kind: 'summon', named: [46986414] }] },
  '99877698': {
    families: ['gravekeeper s'],
    gates: [{ zone: 'hand', kind: 'cost', families: ['gravekeeper s'], categories: ['monster'] }],
  },
  '99899504': {
    named: [26293219],
    gates: [
      { zone: 'hand', kind: 'summon', named: [26293219] },
      { zone: 'grave', kind: 'search', named: [26293219] },
    ],
  },
  '99902789': { traits: 4 },
  '99916754': { named: [33198837, 2956282] },
  '99995595': {
    gates: [
      {
        zone: 'grave',
        kind: 'revive',
        min: 2,
        races: ['thunder'],
        categories: ['monster'],
        uncertain: true,
      },
    ],
  },
  '111000561': { families: ['elemental hero', 'neo spacian'] },
};
