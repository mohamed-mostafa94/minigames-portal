// Sandhold - simulation. No DOM, no canvas: the React layer calls step() and
// draws whatever state it finds. Pure enough to run headless in node.

import { ARMIES, TUNING, WORLD } from './config.mjs';

export const PLAYER_FRONT = 200;
export const ENEMY_FRONT = 800;

let seq = 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mulberry32(a) {
    return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function makeSide(armyId, side) {
    const army = ARMIES[armyId];
    return {
        side,
        armyId,
        army,
        gold: TUNING.startGold,
        income: TUNING.baseIncome,
        farms: 0,
        castleHp: TUNING.castleHp,
        castleMax: TUNING.castleHp,
        repairTimer: 0,
        abilityActive: 0,
        abilityCooldown: 0,
        towerTimer: 0,
        shake: 0,
        upgrades: { forge: 0, camp: 0 },
        stats: { trained: 0, spent: 0, kills: 0 },
    };
}

export function createGame({ armyId = 'stonewatch', seed = 7 } = {}) {
    const rng = mulberry32(seed);
    const playerArmyId = ARMIES[armyId] ? armyId : 'stonewatch';
    const enemyArmyId = Object.keys(ARMIES).find((key) => key !== playerArmyId) || playerArmyId;
    const game = {
        seed,
        rng,
        phase: 'playing',
        time: 0,
        units: [],
        projectiles: [],
        effects: [],
        player: makeSide(playerArmyId, 'player'),
        enemy: makeSide(enemyArmyId, 'enemy'),
        result: null,
        message: '',
        messageTimer: 0,
        tributeTimer: TUNING.tributeEvery,
    };
    game.enemy.gold = TUNING.enemyStartGold;
    game.enemy.income = TUNING.enemyIncomeStart;
    game.enemy.aiTimer = TUNING.enemyFirstBuyDelay;
    game.enemy.growthTimer = TUNING.enemyGrowthEvery;
    return game;
}

export function capOf(game, side) {
    return TUNING.unitCap + armyOf(game, side).upgrades.camp * TUNING.campCap;
}

export function forgeMulOf(game, side) {
    return 1 + armyOf(game, side).upgrades.forge * TUNING.forgeDmg;
}

export function forgeCostOf(game, side) {
    return Math.round(TUNING.forgeCost * Math.pow(TUNING.forgeGrowth, armyOf(game, side).upgrades.forge));
}

export function campCostOf(game, side) {
    return Math.round(TUNING.campCost * Math.pow(TUNING.campGrowth, armyOf(game, side).upgrades.camp));
}

export function countUnits(game, side) {
    let n = 0;
    for (const u of game.units) if (u.side === side && u.hp > 0) n++;
    return n;
}

function armyOf(game, side) {
    return side === 'player' ? game.player : game.enemy;
}

function foeOf(side) {
    return side === 'player' ? 'enemy' : 'player';
}

function sideMods(game, side) {
    const s = armyOf(game, side);
    const ability = s.army.commander.ability;
    if (s.abilityActive > 0) {
        return { dmgMul: ability.dmgMul, dmgTakenMul: ability.dmgTakenMul, speedMul: ability.speedMul };
    }
    return { dmgMul: 1, dmgTakenMul: 1, speedMul: 1 };
}

function note(game, text) {
    game.message = text;
    game.messageTimer = 1.8;
}

function spawnUnit(game, side, type) {
    const s = armyOf(game, side);
    const front = side === 'player' ? PLAYER_FRONT : ENEMY_FRONT;
    const jitter = game.rng() * 10 - 5;
    const unit = {
        id: seq++,
        side,
        armyId: s.armyId,
        type,
        x: front + (side === 'player' ? 8 : -8) + jitter,
        y: WORLD.groundY + (game.rng() * 26 - 13),
        hp: type.hp,
        maxHp: type.hp,
        attackTimer: 0,
        lunge: 0,
        hitFlash: 0,
        walkPhase: game.rng() * 6,
        state: 'walk',
        shielding: false,
    };
    game.units.push(unit);
    return unit;
}

export function buyUnit(game, side, typeId) {
    if (game.phase !== 'playing') return { ok: false, reason: 'The battle is over.' };
    const s = armyOf(game, side);
    const type = s.army.units.find((u) => u.id === typeId);
    if (!type) return { ok: false, reason: 'Unknown unit.' };
    if (countUnits(game, side) >= capOf(game, side)) return { ok: false, reason: 'Your line is full. Send them in first.' };
    if (s.gold < type.cost) return { ok: false, reason: 'Not enough gold yet.' };
    s.gold -= type.cost;
    s.stats.spent += type.cost;
    s.stats.trained += 1;
    spawnUnit(game, side, type);
    return { ok: true };
}

export function buildFarm(game, side) {
    if (game.phase !== 'playing') return { ok: false, reason: 'The battle is over.' };
    const s = armyOf(game, side);
    if (s.farms >= TUNING.farmMax) return { ok: false, reason: 'All four farms are built.' };
    if (s.gold < TUNING.farmCost) return { ok: false, reason: 'Not enough gold for a farm.' };
    s.gold -= TUNING.farmCost;
    s.stats.spent += TUNING.farmCost;
    s.farms += 1;
    s.income += TUNING.farmIncome;
    return { ok: true };
}

export function repairCastle(game, side) {
    if (game.phase !== 'playing') return { ok: false, reason: 'The battle is over.' };
    const s = armyOf(game, side);
    if (s.repairTimer > 0) return { ok: false, reason: 'The masons are still working.' };
    if (s.castleHp >= s.castleMax) return { ok: false, reason: 'Your keep is already whole.' };
    if (s.gold < TUNING.repairCost) return { ok: false, reason: 'Not enough gold to repair.' };
    s.gold -= TUNING.repairCost;
    s.stats.spent += TUNING.repairCost;
    s.castleHp = Math.min(s.castleMax, s.castleHp + TUNING.repairAmount);
    s.repairTimer = TUNING.repairCooldown;
    return { ok: true };
}

export function activateAbility(game, side) {
    if (game.phase !== 'playing') return { ok: false, reason: 'The battle is over.' };
    const s = armyOf(game, side);
    if (s.abilityCooldown > 0) return { ok: false, reason: 'The commander is not ready.' };
    s.abilityActive = TUNING.abilityDuration;
    s.abilityCooldown = TUNING.abilityCooldown;
    const ability = s.army.commander.ability;
    for (const u of game.units) {
        if (u.side === side) u.shielding = true;
    }
    game.effects.push({ kind: 'ability', side, x: side === 'player' ? PLAYER_FRONT + 120 : ENEMY_FRONT - 120, y: WORLD.groundY - 40, life: 1.2, maxLife: 1.2, text: ability.name });
    return { ok: true };
}

function damageUnit(game, target, amount, bySide) {
    if (target.hp <= 0) return;
    const mods = sideMods(game, target.side);
    const dmg = amount * mods.dmgTakenMul * (1 - (target.type.armor || 0));
    target.hp -= dmg;
    target.hitFlash = 0.14;
    game.effects.push({ kind: 'spark', x: target.x, y: target.y - 14, life: 0.25, maxLife: 0.25 });
    if (target.hp <= 0) {
        target.hp = 0;
        const killer = armyOf(game, bySide);
        killer.stats.kills += 1;
        game.effects.push({ kind: 'dust', x: target.x, y: target.y, life: 0.5, maxLife: 0.5 });
    }
}

function damageCastle(game, side, amount) {
    const s = armyOf(game, side);
    if (s.castleHp <= 0) return;
    s.castleHp = Math.max(0, s.castleHp - amount);
    s.shake = 0.35;
    game.effects.push({
        kind: 'spark',
        x: side === 'player' ? PLAYER_FRONT - 4 : ENEMY_FRONT + 4,
        y: WORLD.groundY - 70 - game.rng() * 40,
        life: 0.3,
        maxLife: 0.3,
    });
    if (s.castleHp <= 0) finish(game, side === 'player' ? 'defeat' : 'victory');
}

export function surrender(game) {
    if (game.phase === 'playing') finish(game, 'defeat');
}

function finish(game, outcome) {
    if (game.phase !== 'playing') return;
    game.phase = outcome;
    game.result = {
        outcome,
        time: game.time,
        trained: game.player.stats.trained,
        spent: Math.round(game.player.stats.spent),
        kills: game.player.stats.kills,
        castleHp: Math.round(game.player.castleHp),
    };
}

function findTarget(game, unit) {
    const foe = foeOf(unit.side);
    let best = null;
    let bestDist = Infinity;
    for (const other of game.units) {
        if (other.side !== foe || other.hp <= 0) continue;
        const dx = Math.abs(other.x - unit.x);
        if (dx > unit.type.range) continue;
        if (dx < bestDist) {
            bestDist = dx;
            best = other;
        }
    }
    return best;
}

function blocked(game, unit) {
    const dir = unit.side === 'player' ? 1 : -1;
    for (const other of game.units) {
        if (other === unit || other.side !== unit.side || other.hp <= 0) continue;
        const ahead = (other.x - unit.x) * dir;
        if (ahead > 0 && ahead < 24 && Math.abs(other.y - unit.y) < 20) return true;
    }
    return false;
}

function attackUnit(game, unit, target) {
    const mods = sideMods(game, unit.side);
    unit.attackTimer = unit.type.attackInterval;
    unit.lunge = 0.18;
    if (unit.type.kind === 'ranged') {
        const fromX = unit.x;
        const fromY = unit.y - 20;
        game.projectiles.push({
            x: fromX,
            y: fromY,
            x0: fromX,
            y0: fromY,
            tx: target.x,
            ty: target.y - 16,
            t: 0,
            dur: clamp(Math.abs(target.x - fromX) / 420, 0.18, 0.6),
            dmg: unit.type.dmg * mods.dmgMul * forgeMulOf(game, unit.side),
            side: unit.side,
            targetId: target.id,
            kind: 'arrow',
        });
    } else {
        damageUnit(game, target, unit.type.dmg * mods.dmgMul * forgeMulOf(game, unit.side), unit.side);
    }
}

function updateUnit(game, unit, dt) {
    if (unit.hp <= 0) return;
    const mods = sideMods(game, unit.side);
    const foe = foeOf(unit.side);
    unit.attackTimer = Math.max(0, unit.attackTimer - dt);
    unit.lunge = Math.max(0, unit.lunge - dt);
    unit.hitFlash = Math.max(0, unit.hitFlash - dt);
    unit.shielding = armyOf(game, unit.side).abilityActive > 0;

    const target = findTarget(game, unit);
    if (target) {
        unit.state = 'fight';
        if (unit.attackTimer === 0) attackUnit(game, unit, target);
        return;
    }

    const castleFront = foe === 'player' ? PLAYER_FRONT : ENEMY_FRONT;
    const distToCastle = unit.side === 'player' ? castleFront - unit.x : unit.x - castleFront;
    if (distToCastle <= unit.type.range + 10) {
        unit.state = 'fight';
        if (unit.attackTimer === 0) {
            unit.attackTimer = unit.type.attackInterval;
            unit.lunge = 0.18;
            const s = armyOf(game, foe);
            damageCastle(game, foe, unit.type.dmg * mods.dmgMul * forgeMulOf(game, unit.side));
            if (s.castleHp <= 0) return;
        }
        return;
    }

    if (blocked(game, unit)) {
        unit.state = 'wait';
        return;
    }
    const dir = unit.side === 'player' ? 1 : -1;
    unit.x += dir * unit.type.speed * mods.speedMul * dt;
    unit.x = clamp(unit.x, PLAYER_FRONT - 40, ENEMY_FRONT + 40);
    unit.state = 'walk';
    unit.walkPhase += dt * 7 * mods.speedMul;
}

function updateProjectiles(game, dt) {
    for (const p of game.projectiles) {
        p.t += dt;
        const k = Math.min(1, p.t / p.dur);
        p.x = p.x0 + (p.tx - p.x0) * k;
        p.y = p.y0 + (p.ty - p.y0) * k - Math.sin(Math.PI * k) * 26;
        if (k >= 1 && !p.done) {
            p.done = true;
            const target = game.units.find((u) => u.id === p.targetId);
            if (target && target.hp > 0) damageUnit(game, target, p.dmg, p.side);
        }
    }
    game.projectiles = game.projectiles.filter((p) => !p.done);
}

function updateTower(game, side, dt) {
    const s = armyOf(game, side);
    s.towerTimer = Math.max(0, s.towerTimer - dt);
    if (s.towerTimer > 0) return;
    const front = side === 'player' ? PLAYER_FRONT : ENEMY_FRONT;
    const foe = foeOf(side);
    let best = null;
    let bestDist = Infinity;
    for (const u of game.units) {
        if (u.side !== foe || u.hp <= 0) continue;
        const dist = Math.abs(u.x - front);
        if (dist <= TUNING.towerRange && dist < bestDist) {
            bestDist = dist;
            best = u;
        }
    }
    if (!best) return;
    s.towerTimer = TUNING.towerInterval;
    game.projectiles.push({
        x: front + (side === 'player' ? 6 : -6),
        y: WORLD.groundY - 176,
        x0: front + (side === 'player' ? 6 : -6),
        y0: WORLD.groundY - 176,
        tx: best.x,
        ty: best.y - 16,
        t: 0,
        dur: clamp(bestDist / 520, 0.2, 0.5),
        dmg: TUNING.towerDamage,
        side,
        targetId: best.id,
        kind: 'tower',
    });
}

export function upgradeForge(game, side) {
    if (game.phase !== 'playing') return { ok: false, reason: 'The battle is over.' };
    const s = armyOf(game, side);
    const cost = forgeCostOf(game, side);
    if (s.gold < cost) return { ok: false, reason: 'Not enough gold for the forge.' };
    s.gold -= cost;
    s.stats.spent += cost;
    s.upgrades.forge += 1;
    return { ok: true };
}

export function upgradeCamp(game, side) {
    if (game.phase !== 'playing') return { ok: false, reason: 'The battle is over.' };
    const s = armyOf(game, side);
    if (s.upgrades.camp >= TUNING.campMax) return { ok: false, reason: 'The war camp is as big as it gets.' };
    const cost = campCostOf(game, side);
    if (s.gold < cost) return { ok: false, reason: 'Not enough gold for the war camp.' };
    s.gold -= cost;
    s.stats.spent += cost;
    s.upgrades.camp += 1;
    return { ok: true };
}

function aiTick(game, dt) {
    const s = game.enemy;
    s.growthTimer -= dt;
    if (s.growthTimer <= 0) {
        s.growthTimer = TUNING.enemyGrowthEvery;
        s.income += TUNING.enemyIncomeGrowth;
    }
    s.aiTimer -= dt;
    if (s.aiTimer > 0) return;
    s.aiTimer = 0.7;

    if (s.castleHp < s.castleMax * TUNING.enemyRepairBelow && s.gold >= TUNING.repairCost + TUNING.enemyRepairReserve) {
        repairCastle(game, 'enemy');
        return;
    }
    if (s.abilityCooldown === 0 && countUnits(game, 'enemy') >= 3) {
        const engaged = game.units.some((u) => u.side === 'enemy' && u.state === 'fight');
        if (engaged) activateAbility(game, 'enemy');
    }
    if (s.gold >= forgeCostOf(game, 'enemy') + 70) {
        upgradeForge(game, 'enemy');
        return;
    }
    if (s.upgrades.camp < TUNING.campMax && s.gold >= campCostOf(game, 'enemy') + 110) {
        upgradeCamp(game, 'enemy');
        return;
    }
    if (countUnits(game, 'enemy') >= capOf(game, 'enemy')) return;

    const late = game.time > 90;
    const weights = late ? [0.35, 0.25, 0.4] : [0.5, 0.3, 0.2];
    const roll = game.rng();
    let index = roll < weights[0] ? 0 : roll < weights[0] + weights[1] ? 1 : 2;
    const roster = s.army.units;
    for (let i = 0; i < roster.length; i++) {
        const type = roster[(index + i) % roster.length];
        if (s.gold >= type.cost) {
            buyUnit(game, 'enemy', type.id);
            return;
        }
    }
}

function updateEffects(game, dt) {
    for (const e of game.effects) e.life -= dt;
    game.effects = game.effects.filter((e) => e.life > 0);
    if (game.effects.length > 120) game.effects.splice(0, game.effects.length - 120);
    game.messageTimer = Math.max(0, game.messageTimer - dt);
}

export function step(game, dtRaw) {
    if (game.phase !== 'playing') {
        updateEffects(game, dtRaw);
        return;
    }
    const dt = Math.min(dtRaw, TUNING.simStepMax);
    game.time += dt;

    game.tributeTimer = (game.tributeTimer || 0) - dt;
    if (game.tributeTimer <= 0) {
        game.tributeTimer = TUNING.tributeEvery;
        for (const side of ['player', 'enemy']) armyOf(game, side).income += TUNING.tributeGrowth;
    }

    for (const side of ['player', 'enemy']) {
        const s = armyOf(game, side);
        s.gold += s.income * dt;
        s.repairTimer = Math.max(0, s.repairTimer - dt);
        s.abilityCooldown = Math.max(0, s.abilityCooldown - dt);
        s.abilityActive = Math.max(0, s.abilityActive - dt);
        s.shake = Math.max(0, s.shake - dt);
    }

    aiTick(game, dt);
    updateTower(game, 'player', dt);
    updateTower(game, 'enemy', dt);
    for (const unit of game.units) updateUnit(game, unit, dt);
    game.units = game.units.filter((u) => u.hp > 0);
    updateProjectiles(game, dt);
    updateEffects(game, dt);
}

export function snapshot(game) {
    const p = game.player;
    const e = game.enemy;
    const mods = sideMods(game, 'player');
    return {
        phase: game.phase,
        time: game.time,
        message: game.messageTimer > 0 ? game.message : '',
        gold: Math.floor(p.gold),
        income: Math.round(p.income * 10) / 10,
        farms: p.farms,
        farmMax: TUNING.farmMax,
        farmCost: TUNING.farmCost,
        repairCost: TUNING.repairCost,
        repairCooldown: p.repairTimer,
        repairReady: p.repairTimer === 0 && p.castleHp < p.castleMax,
        castleHp: Math.max(0, Math.round(p.castleHp)),
        castleMax: p.castleMax,
        enemyCastleHp: Math.max(0, Math.round(e.castleHp)),
        enemyCastleMax: e.castleMax,
        alive: countUnits(game, 'player'),
        enemyAlive: countUnits(game, 'enemy'),
        cap: capOf(game, 'player'),
        forge: { level: p.upgrades.forge, cost: forgeCostOf(game, 'player') },
        camp: { level: p.upgrades.camp, cost: campCostOf(game, 'player'), max: TUNING.campMax },
        enemyCap: capOf(game, 'enemy'),
        armyName: p.army.name,
        enemyArmyName: e.army.name,
        ability: {
            name: p.army.commander.ability.name,
            hint: p.army.commander.ability.hint,
            active: p.abilityActive > 0,
            activeLeft: Math.round(p.abilityActive * 10) / 10,
            cooldown: Math.ceil(p.abilityCooldown),
            ready: p.abilityCooldown === 0,
        },
        units: p.army.units.map((u) => ({
            id: u.id,
            name: u.name,
            hotkey: u.hotkey,
            cost: u.cost,
            affordable: p.gold >= u.cost,
            capped: countUnits(game, 'player') >= capOf(game, 'player'),
        })),
        abilityMods: mods,
        result: game.result,
        playerArmy: p.armyId,
        enemyArmy: e.armyId,
    };
}
