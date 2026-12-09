// Sandhold - canvas renderer. Draws one frame from the engine state.
// World coordinates: 1000 x 560, ground line at WORLD.groundY.

import { WORLD } from './config.mjs';
import { PLAYER_FRONT, ENEMY_FRONT } from './engine.mjs';

const GROUND = WORLD.groundY;
const UNIT_SCALE = 1.45;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

export function viewWidthFor(cssWidth) {
    return Math.max(600, Math.min(WORLD.w, cssWidth * 1.35));
}

export function cameraTarget(game, viewW) {
    if (viewW >= WORLD.w) return 0;
    const mine = game.units.filter((u) => u.side === 'player');
    const foes = game.units.filter((u) => u.side === 'enemy');
    let focus = WORLD.w / 2;
    if (mine.length && foes.length) {
        const frontMine = Math.max(...mine.map((u) => u.x));
        const frontFoe = Math.min(...foes.map((u) => u.x));
        focus = (frontMine + frontFoe) / 2;
    } else if (mine.length) focus = Math.max(...mine.map((u) => u.x));
    else if (foes.length) focus = Math.min(...foes.map((u) => u.x));
    return clamp(focus - viewW / 2, 0, WORLD.w - viewW);
}

function drawSky(ctx, view, now) {
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#f7ece0');
    sky.addColorStop(0.55, '#f1dcc3');
    sky.addColorStop(1, '#e9cdaa');
    ctx.fillStyle = sky;
    ctx.fillRect(view.x0 - 20, -20, view.w + 40, GROUND + 40);

    // low sun
    const sunX = 720;
    const sunY = 150;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 236, 200, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 224, 180, 0.45)');
    glow.addColorStop(1, 'rgba(255, 224, 180, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 245, 225, 0.9)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    // far dunes
    const layers = [
        { y: GROUND - 118, h: 34, color: '#e6cbaa', off: 0.004 },
        { y: GROUND - 78, h: 26, color: '#dfc09c', off: 0.007 },
    ];
    for (const layer of layers) {
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(view.x0 - 40, GROUND);
        for (let x = view.x0 - 40; x <= view.x0 + view.w + 40; x += 20) {
            const y = layer.y + Math.sin(x * layer.off + now * 0.00004) * layer.h * 0.5 + Math.sin(x * layer.off * 2.7) * layer.h * 0.28;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(view.x0 + view.w + 40, GROUND);
        ctx.closePath();
        ctx.fill();
    }
}

function drawGround(ctx, view, now) {
    const grad = ctx.createLinearGradient(0, GROUND, 0, WORLD.h);
    grad.addColorStop(0, '#dcc59f');
    grad.addColorStop(1, '#bfa079');
    ctx.fillStyle = grad;
    ctx.fillRect(view.x0 - 20, GROUND, view.w + 40, WORLD.h - GROUND);

    // trodden path
    ctx.fillStyle = 'rgba(240, 224, 197, 0.55)';
    ctx.fillRect(view.x0 - 20, GROUND + 2, view.w + 40, 16);

    // pebbles and grass tufts
    for (let i = 0; i < 90; i++) {
        const x = rnd(i) * WORLD.w;
        if (x < view.x0 - 20 || x > view.x0 + view.w + 20) continue;
        const y = GROUND + 6 + rnd(i + 90) * (WORLD.h - GROUND - 8);
        const size = 1 + rnd(i + 180) * 2.2;
        ctx.fillStyle = `rgba(150, 120, 88, ${0.18 + rnd(i + 270) * 0.22})`;
        ctx.beginPath();
        ctx.ellipse(x, y, size * 1.6, size, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
        const x = rnd(i + 400) * WORLD.w;
        if (x < view.x0 - 20 || x > view.x0 + view.w + 20) continue;
        const y = GROUND + 14 + rnd(i + 500) * 40;
        ctx.strokeStyle = 'rgba(133, 129, 88, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let b = -1; b <= 1; b++) {
            ctx.moveTo(x + b * 2.4, y);
            ctx.lineTo(x + b * 4.4, y - 6 - rnd(i + b + 600) * 4);
        }
        ctx.stroke();
    }
}

function drawCastle(ctx, opts) {
    const { front, facing, color, dark, accent, hpFrac, now, shake } = opts;
    const dir = facing; // 1 = player castle (body extends to -x), -1 = enemy
    const bodyW = 190;
    const outer = front - dir * bodyW;
    const keepTop = GROUND - 178;
    const towerW = 66;
    const towerTop = GROUND - 244;

    ctx.save();
    const shakeX = Math.sin(now * 0.05) * shake * 5;
    const shakeY = Math.cos(now * 0.07) * shake * 2.5;
    ctx.translate(shakeX, shakeY);

    // keep body
    const stone = ctx.createLinearGradient(0, keepTop, 0, GROUND);
    stone.addColorStop(0, '#e0cdae');
    stone.addColorStop(1, '#c4a884');
    ctx.fillStyle = stone;
    ctx.fillRect(Math.min(outer, front), keepTop, bodyW, GROUND - keepTop);

    // stone courses
    ctx.strokeStyle = 'rgba(160, 133, 99, 0.35)';
    ctx.lineWidth = 1;
    for (let y = keepTop + 16; y < GROUND; y += 18) {
        ctx.beginPath();
        ctx.moveTo(Math.min(outer, front), y);
        ctx.lineTo(Math.max(outer, front), y);
        ctx.stroke();
    }
    for (let y = keepTop + 16, row = 0; y < GROUND; y += 18, row++) {
        for (let x = Math.min(outer, front) + (row % 2 ? 12 : 0); x < Math.max(outer, front); x += 30) {
            ctx.beginPath();
            ctx.moveTo(x, y - 18);
            ctx.lineTo(x, y);
            ctx.stroke();
        }
    }

    // battlements along the keep
    ctx.fillStyle = '#d9c4a3';
    for (let x = Math.min(outer, front); x < Math.max(outer, front) - 4; x += 22) {
        ctx.fillRect(x, keepTop - 12, 13, 12);
    }

    // front tower
    const towerX = dir === 1 ? front - towerW : front;
    ctx.fillStyle = stone;
    ctx.fillRect(towerX, towerTop, towerW, GROUND - towerTop);
    ctx.fillStyle = 'rgba(160, 133, 99, 0.22)';
    ctx.fillRect(dir === 1 ? towerX : towerX + towerW - 12, towerTop, 12, GROUND - towerTop);

    // tower battlements
    ctx.fillStyle = '#e3d0b2';
    for (let i = 0; i < 3; i++) {
        ctx.fillRect(towerX + 4 + i * 18, towerTop - 14, 11, 14);
    }

    // windows
    ctx.fillStyle = 'rgba(70, 54, 42, 0.55)';
    for (let i = 0; i < 2; i++) {
        ctx.fillRect(towerX + towerW / 2 - 3, towerTop + 34 + i * 46, 6, 20);
    }
    ctx.fillRect(dir === 1 ? outer + 46 : outer + bodyW - 58, keepTop + 40, 7, 22);
    ctx.fillRect(dir === 1 ? outer + 96 : outer + bodyW - 108, keepTop + 40, 7, 22);

    // gate
    const gateX = front - dir * 16;
    ctx.fillStyle = 'rgba(58, 42, 32, 0.82)';
    ctx.beginPath();
    ctx.moveTo(gateX - 15, GROUND);
    ctx.lineTo(gateX - 15, GROUND - 44);
    ctx.quadraticCurveTo(gateX, GROUND - 66, gateX + 15, GROUND - 44);
    ctx.lineTo(gateX + 15, GROUND);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // banner
    const poleX = towerX + towerW / 2;
    ctx.strokeStyle = '#6a5540';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(poleX, towerTop - 14);
    ctx.lineTo(poleX, towerTop - 74);
    ctx.stroke();
    const wave = Math.sin(now * 0.004 + front) * 4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(poleX, towerTop - 74);
    ctx.quadraticCurveTo(poleX - dir * 20, towerTop - 68 + wave, poleX - dir * 34, towerTop - 62);
    ctx.lineTo(poleX - dir * 34, towerTop - 40);
    ctx.quadraticCurveTo(poleX - dir * 20, towerTop - 44 + wave, poleX, towerTop - 46);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // damage
    if (hpFrac < 0.66) {
        ctx.strokeStyle = 'rgba(96, 74, 56, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(front - dir * 40, keepTop + 30);
        ctx.lineTo(front - dir * 52, keepTop + 62);
        ctx.lineTo(front - dir * 38, keepTop + 84);
        ctx.lineTo(front - dir * 50, keepTop + 116);
        ctx.stroke();
    }
    if (hpFrac < 0.33) {
        ctx.strokeStyle = 'rgba(96, 74, 56, 0.6)';
        ctx.beginPath();
        ctx.moveTo(front - dir * 88, keepTop + 20);
        ctx.lineTo(front - dir * 74, keepTop + 58);
        ctx.lineTo(front - dir * 90, keepTop + 76);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
            const t = (now * 0.00035 + i * 0.33) % 1;
            const sx = front - dir * (60 + i * 26);
            const sy = keepTop - 6 - t * 60;
            ctx.fillStyle = `rgba(120, 108, 96, ${0.22 * (1 - t)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 7 + t * 16, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

function drawHorse(ctx, u, t, dir, color, dark) {
    const s = u.type.scale * UNIT_SCALE;
    const gallop = u.state === 'walk' ? Math.sin(u.walkPhase * 1.6) : Math.sin(t * 0.008);
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.scale(dir * s, s);
    // legs
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
        const lx = -11 + i * 7.5;
        const swing = Math.sin(u.walkPhase * 1.6 + i * 1.7) * 3 * (u.state === 'walk' ? 1 : 0.3);
        ctx.beginPath();
        ctx.moveTo(lx, -13);
        ctx.lineTo(lx + swing, 0);
        ctx.stroke();
    }
    // body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, -18, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // neck and head
    ctx.beginPath();
    ctx.moveTo(10, -22);
    ctx.lineTo(17, -31);
    ctx.lineTo(21, -29);
    ctx.lineTo(14, -18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(21, -30, 4.4, 2.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // tail
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, -20);
    ctx.quadraticCurveTo(-21, -18 + gallop, -22, -12);
    ctx.stroke();
    ctx.restore();
}

function drawUnit(ctx, u, t, now) {
    const army = u.side === 'player' ? u.armyPalette : u.armyPalette;
    const color = army.color;
    const dark = army.dark;
    const accent = army.accent;
    const dir = u.side === 'player' ? 1 : -1;
    const s = u.type.scale * UNIT_SCALE;
    const lunge = u.lunge > 0 ? Math.sin((u.lunge / 0.18) * Math.PI) * 4 : 0;
    const mounted = u.type.id === 'horsearcher' || u.type.id === 'raider';

    ctx.save();
    // shadow
    ctx.fillStyle = 'rgba(90, 70, 50, 0.18)';
    ctx.beginPath();
    ctx.ellipse(u.x, u.y + 1, 13 * s, 4.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (mounted) drawHorse(ctx, u, t, dir, color, dark);

    ctx.translate(u.x + dir * lunge, u.y - (mounted ? 16 : 0));
    ctx.scale(dir * s, s);

    if (!mounted) {
        // legs
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2.4;
        const swing = u.state === 'walk' ? Math.sin(u.walkPhase) * 4 : 0;
        ctx.beginPath();
        ctx.moveTo(-1, -12);
        ctx.lineTo(-1 + swing, 0);
        ctx.moveTo(1, -12);
        ctx.lineTo(1 - swing, 0);
        ctx.stroke();
    }

    // torso
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(-5, -26, 10, 15, 3);
    ctx.fill();
    // belt
    ctx.fillStyle = accent;
    ctx.fillRect(-5, -15, 10, 2.4);

    // head
    ctx.fillStyle = '#e8c9a0';
    ctx.beginPath();
    ctx.arc(0.5, -30, 4.6, 0, Math.PI * 2);
    ctx.fill();
    // helmet
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0.5, -31, 5.2, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-4.7, -31, 10.4, 1.8);

    // weapon
    if (u.type.kind === 'ranged') {
        ctx.strokeStyle = '#7b5a3a';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(6, -22, 7, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(250, 250, 245, 0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(8.4, -28.6);
        ctx.lineTo(8.4, -15.4);
        ctx.stroke();
    } else if (u.type.id === 'spearman') {
        ctx.strokeStyle = '#8a6a45';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(2, -20);
        ctx.lineTo(15, -34);
        ctx.stroke();
        ctx.fillStyle = '#cfd6dd';
        ctx.beginPath();
        ctx.moveTo(15, -34);
        ctx.lineTo(18.5, -37);
        ctx.lineTo(16.5, -32.5);
        ctx.closePath();
        ctx.fill();
    } else {
        ctx.strokeStyle = '#cfd6dd';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(4, -22);
        ctx.lineTo(12 + lunge * 0.4, -34);
        ctx.stroke();
        ctx.strokeStyle = dark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(3, -20);
        ctx.lineTo(6, -23);
        ctx.stroke();
        // shield
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(-5.5, -22, 3.4, 5.6, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    if (u.hitFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${u.hitFlash * 3})`;
        ctx.beginPath();
        ctx.roundRect(-6, -34, 12, 24, 4);
        ctx.fill();
    }
    ctx.restore();

    // health bar
    if (u.hp < u.maxHp) {
        const w = 26;
        const y = u.y - (mounted ? 62 : 56);
        ctx.fillStyle = 'rgba(40, 32, 26, 0.35)';
        ctx.fillRect(u.x - w / 2, y, w, 3);
        ctx.fillStyle = u.side === 'player' ? '#4a6b8a' : '#9c4a3c';
        ctx.fillRect(u.x - w / 2, y, (w * u.hp) / u.maxHp, 3);
    }

    // shield wall dome
    if (u.shielding) {
        const pulse = 0.35 + Math.sin(now * 0.006) * 0.08;
        ctx.strokeStyle = `rgba(169, 194, 216, ${pulse})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(u.x, u.y - 6, 26, Math.PI, 0);
        ctx.stroke();
    }
}

function drawProjectile(ctx, p) {
    const dx = p.tx - p.x0;
    const dy = p.ty - p.y0;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    ctx.strokeStyle = p.kind === 'tower' ? '#7a6a55' : '#6b533a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - ux * 13, p.y - uy * 13);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 235, 225, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x - ux * 13, p.y - uy * 13);
    ctx.lineTo(p.x - ux * 18 + uy * 3, p.y - uy * 18 - ux * 3);
    ctx.stroke();
}

function drawEffects(ctx, game, now) {
    for (const e of game.effects) {
        const k = e.life / e.maxLife;
        if (e.kind === 'spark') {
            ctx.strokeStyle = `rgba(255, 226, 160, ${k})`;
            ctx.lineWidth = 1.6;
            for (let i = 0; i < 3; i++) {
                const a = (i / 3) * Math.PI * 2 + (1 - k) * 2;
                const r = 3 + (1 - k) * 7;
                ctx.beginPath();
                ctx.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r);
                ctx.lineTo(e.x + Math.cos(a) * (r + 4), e.y + Math.sin(a) * (r + 4));
                ctx.stroke();
            }
        } else if (e.kind === 'dust') {
            ctx.fillStyle = `rgba(196, 172, 140, ${0.35 * k})`;
            ctx.beginPath();
            ctx.arc(e.x, e.y - 6, 6 + (1 - k) * 14, 0, Math.PI * 2);
            ctx.fill();
        } else if (e.kind === 'ability') {
            ctx.fillStyle = `rgba(255, 248, 230, ${0.5 * k})`;
            ctx.font = '600 15px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(e.text, e.x, e.y - (1 - k) * 26);
        }
    }
}

function drawAbilityWeather(ctx, game, view, now) {
    const p = game.player;
    const ability = p.army.commander.ability;
    if (p.abilityActive <= 0) return;
    if (ability.id === 'sandstorm') {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = 'rgba(226, 196, 152, 0.35)';
        ctx.fillRect(view.x0 - 20, -20, view.w + 40, WORLD.h + 40);
        ctx.strokeStyle = 'rgba(255, 244, 224, 0.5)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 26; i++) {
            const speed = 220 + rnd(i) * 320;
            const x = view.x0 + ((rnd(i + 7) * WORLD.w + now * 0.001 * speed) % view.w);
            const y = 60 + rnd(i + 13) * (WORLD.h - 120);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 26, y - 3);
            ctx.stroke();
        }
        ctx.restore();
    }
}

export function draw(ctx, game, view, cssWidth, cssHeight, dpr, now) {
    const scale = cssWidth / view.w;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, -view.x0 * scale * dpr, 0);
    ctx.clearRect(view.x0, 0, view.w, WORLD.h);

    drawSky(ctx, view, now);
    drawGround(ctx, view, now);

    const player = game.player.army;
    const enemy = game.enemy.army;
    drawCastle(ctx, {
        front: PLAYER_FRONT,
        facing: 1,
        color: player.color,
        dark: player.dark,
        accent: player.accent,
        hpFrac: game.player.castleHp / game.player.castleMax,
        now,
        shake: game.player.shake,
    });
    drawCastle(ctx, {
        front: ENEMY_FRONT,
        facing: -1,
        color: enemy.color,
        dark: enemy.dark,
        accent: enemy.accent,
        hpFrac: game.enemy.castleHp / game.enemy.castleMax,
        now,
        shake: game.enemy.shake,
    });

    const sorted = [...game.units].sort((a, b) => a.y - b.y);
    for (const u of sorted) {
        u.armyPalette = u.side === 'player' ? player : enemy;
        drawUnit(ctx, u, game.time * 1000, now);
    }
    for (const p of game.projectiles) drawProjectile(ctx, p);
    drawEffects(ctx, game, now);
    drawAbilityWeather(ctx, game, view, now);

    // soft vignette so the field reads as one scene
    const vign = ctx.createLinearGradient(0, 0, 0, 90);
    vign.addColorStop(0, 'rgba(255, 250, 240, 0.35)');
    vign.addColorStop(1, 'rgba(255, 250, 240, 0)');
    ctx.fillStyle = vign;
    ctx.fillRect(view.x0 - 20, -20, view.w + 40, 110);
}
