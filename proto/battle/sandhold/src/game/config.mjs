// Saladin: Battle of Hattin - tuning, armies and scenarios.
//
// An army is a unit roster plus one commander with one ability. Adding a new
// army (or later a commander per army) means adding an entry here; the
// simulation in engine.mjs reads whatever is in this table.

export const WORLD = { w: 1000, h: 560, groundY: 448 };

export const TUNING = {
    startGold: 120,
    baseIncome: 10,
    farmCost: 75,
    farmIncome: 4,
    farmMax: 4,
    repairCost: 90,
    repairAmount: 220,
    repairCooldown: 14,
    unitCap: 8,
    forgeCost: 120,
    forgeGrowth: 1.45,
    forgeDmg: 0.15,
    campCost: 150,
    campGrowth: 1.5,
    campCap: 2,
    campMax: 3,
    castleHp: 800,
    towerRange: 300,
    towerDamage: 22,
    towerInterval: 2.4,
    enemyStartGold: 50,
    enemyFirstBuyDelay: 6,
    enemyIncomeStart: 9,
    enemyIncomeGrowth: 0.32,
    enemyGrowthEvery: 12,
    enemyRepairBelow: 0.35,
    enemyRepairReserve: 60,
    abilityDuration: 8,
    abilityCooldown: 34,
    tributeEvery: 30,
    tributeGrowth: 1.2,
    simStepMax: 0.1,
};

export const ARMIES = {
    stonewatch: {
        id: 'stonewatch',
        name: 'Kingdom of Jerusalem',
        blurb: 'Guy of Lusignan\'s host: mailed knights, heavy foot and longbows. Slow to move, hard to break.',
        color: '#4a6b8a',
        dark: '#33506b',
        accent: '#a9c2d8',
        commander: {
            id: 'guy',
            name: 'Guy of Lusignan',
            ability: {
                id: 'shieldwall',
                name: 'Shield Wall',
                hint: 'Your units take 45% less damage for 8s.',
                dmgTakenMul: 0.55,
                dmgMul: 1,
                speedMul: 1,
            },
        },
        units: [
            { id: 'swordsman', name: 'Swordsman', hotkey: '1', cost: 40, hp: 110, dmg: 15, range: 26, attackInterval: 1.0, speed: 24, armor: 0.1, kind: 'melee', scale: 1 },
            { id: 'longbow', name: 'Longbowman', hotkey: '2', cost: 70, hp: 60, dmg: 13.5, range: 170, attackInterval: 1.15, speed: 22, armor: 0, kind: 'ranged', scale: 0.95 },
            { id: 'knight', name: 'Knight', hotkey: '3', cost: 110, hp: 240, dmg: 30, range: 28, attackInterval: 1.35, speed: 30, armor: 0.15, kind: 'melee', scale: 1.18 },
        ],
    },
    sandriders: {
        id: 'sandriders',
        name: 'Ayyubid host',
        blurb: 'Saladin\'s army: spears, horse bows and light raiders. Fast, hits first.',
        color: '#9c4a3c',
        dark: '#6f3128',
        accent: '#e0a58f',
        commander: {
            id: 'saladin',
            name: 'Saladin',
            ability: {
                id: 'sandstorm',
                name: 'Sandstorm',
                hint: 'Your units move 60% faster and hit 30% harder for 8s.',
                dmgTakenMul: 1,
                dmgMul: 1.3,
                speedMul: 1.6,
            },
        },
        units: [
            { id: 'spearman', name: 'Spearman', hotkey: '1', cost: 40, hp: 108, dmg: 13, range: 28, attackInterval: 0.95, speed: 30, armor: 0, kind: 'melee', scale: 1 },
            { id: 'horsearcher', name: 'Horse Archer', hotkey: '2', cost: 70, hp: 62, dmg: 12, range: 180, attackInterval: 1.0, speed: 40, armor: 0, kind: 'ranged', scale: 1.02 },
            { id: 'raider', name: 'Raider', hotkey: '3', cost: 110, hp: 185, dmg: 28, range: 28, attackInterval: 1.2, speed: 46, armor: 0.05, kind: 'melee', scale: 1.1 },
        ],
    },
};

export function armyIds() {
    return Object.keys(ARMIES);
}

export function otherArmyId(id) {
    return armyIds().find((key) => key !== id) || id;
}

// The campaign is the history in order. Open battles use the same entries:
// one scenario list, so a battle is never written twice.
export const SCENARIOS = [
    {
        id: 'hattin',
        name: 'Hattin',
        nameAr: 'حطين',
        date: '4 July 1187',
        place: 'The Horns of Hattin, Galilee',
        line: 'Saladin besieged Tiberias to pull the Crusader army off the springs at La Saphorie. Guy of Lusignan marched out to relieve it, and Saladin caught his host on the waterless slopes of the Horns of Hattin. Thirst and the climb broke the army: King Guy was taken prisoner and the road to Jerusalem lay open.',
        playable: true,
    },
    {
        id: 'jerusalem',
        name: 'Jerusalem',
        nameAr: 'القدس',
        date: '2 October 1187',
        place: 'Jerusalem',
        line: 'Balian of Ibelin held the city with few soldiers and many refugees. Terms were agreed, and the city passed to Saladin on 2 October. Those who could pay a ransom left; the surrender was far less bloody than the Crusader storming of 1099.',
        playable: false,
    },
];
