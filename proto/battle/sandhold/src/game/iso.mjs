// Sandhold - isometric renderer.
//
// The simulation still runs on one lane (engine.mjs). This module projects that
// lane onto a road across an isometric desert map: a castle at each end, sand,
// oasis, palms, and two armies meeting in the middle.

import { WORLD } from './config.mjs';
import { PLAYER_FRONT, ENEMY_FRONT } from './engine.mjs';
import { drawSoldier } from './figures.mjs';

const TILE_W = 64;
const TILE_H = 32;
const COLS = 14;
const ROWS = 14;
const ORIGIN_X = 520;
const ORIGIN_Y = 108;

export const SCENE = { w: 1040, h: 600 };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (i) => {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
};

export function iso(col, row) {
    return { x: ORIGIN_X + (col - row) * (TILE_W / 2), y: ORIGIN_Y + (col + row) * (TILE_H / 2) };
}

// The road from the player's gate to the enemy gate, in tiles.
const ROAD_TILES = [
    [4.5, 11.4],
    [6, 10],
    [6, 8],
    [8, 8],
    [8, 6],
    [10.4, 6],
    [11.1, 5.2],
];

const ROAD = (() => {
    const pts = ROAD_TILES.map(([c, r]) => iso(c, r));
    let total = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        segs.push({ a, b, len, start: total });
        total += len;
    }
    return { segs, total };
})();

export function roadPoint(t) {
    const target = clamp(t, 0, 1) * ROAD.total;
    for (const seg of ROAD.segs) {
        if (target <= seg.start + seg.len || seg === ROAD.segs[ROAD.segs.length - 1]) {
            const k = seg.len === 0 ? 0 : (target - seg.start) / seg.len;
            return { x: seg.a.x + (seg.b.x - seg.a.x) * k, y: seg.a.y + (seg.b.y - seg.a.y) * k };
        }
    }
    return ROAD.segs[0].a;
}

function laneToPath(x) {
    return clamp((x - PLAYER_FRONT) / (ENEMY_FRONT - PLAYER_FRONT), -0.06, 1.06);
}

// ---------------------------------------------------------------- primitives

function diamond(ctx, col, row, wTiles, dTiles) {
    const a = iso(col, row);
    const b = iso(col + wTiles, row);
    const c = iso(col + wTiles, row + dTiles);
    const d = iso(col, row + dTiles);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
}

function faceBlocks(ctx, a, b, height, yBase) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ux = dx / len, uy = dy / len;
    const course = 15;
    const blockW = 26;
    const rows = Math.max(1, Math.round(height / course));
    for (let r = 0; r < rows; r++) {
        const y0 = yBase + r * course;
        const y1 = Math.min(height, y0 + course);
        const stagger = (r % 2) * blockW * 0.5;
        let x = -stagger;
        while (x < len) {
            const x0 = Math.max(0, x);
            const x1 = Math.min(len, x + blockW);
            if (x1 - x0 > 1) {
                const tone = (Math.sin((r * 12.9898 + x * 78.233) * 43758.5453) % 1 + 1) % 1;
                ctx.fillStyle = tone > 0.5
                    ? `rgba(255, 246, 228, ${0.05 + tone * 0.05})`
                    : `rgba(90, 68, 44, ${0.04 + (1 - tone) * 0.05})`;
                ctx.beginPath();
                ctx.moveTo(a.x + ux * x0, a.y + uy * x0 - y0);
                ctx.lineTo(a.x + ux * x1, a.y + uy * x1 - y0);
                ctx.lineTo(a.x + ux * x1, a.y + uy * x1 - y1);
                ctx.lineTo(a.x + ux * x0, a.y + uy * x0 - y1);
                ctx.closePath();
                ctx.fill();
            }
            x += blockW;
        }
    }
    ctx.strokeStyle = 'rgba(150, 120, 86, 0.28)';
    ctx.lineWidth = 1;
    for (let y = course; y < height - 2; y += course) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - yBase - y);
        ctx.lineTo(b.x, b.y - yBase - y);
        ctx.stroke();
    }
    const grd = ctx.createLinearGradient(a.x, a.y - yBase, a.x, a.y - yBase - height);
    grd.addColorStop(0, 'rgba(120, 96, 68, 0.14)');
    grd.addColorStop(0.35, 'rgba(120, 96, 68, 0)');
    grd.addColorStop(1, 'rgba(74, 56, 36, 0.10)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - yBase);
    ctx.lineTo(b.x, b.y - yBase);
    ctx.lineTo(b.x, b.y - yBase - height);
    ctx.lineTo(a.x, a.y - yBase - height);
    ctx.closePath();
    ctx.fill();
}

function isoBox(ctx, col, row, wTiles, dTiles, height, colors) {
    const a = iso(col, row);
    const b = iso(col + wTiles, row);
    const c = iso(col + wTiles, row + dTiles);
    const d = iso(col, row + dTiles);
    const up = (p) => ({ x: p.x, y: p.y - height });

    // right face (b - c)
    ctx.fillStyle = colors.right;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(c.x, c.y - height);
    ctx.lineTo(b.x, b.y - height);
    ctx.closePath();
    ctx.fill();

    // left face (c - d)
    ctx.fillStyle = colors.left;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.lineTo(d.x, d.y - height);
    ctx.lineTo(c.x, c.y - height);
    ctx.closePath();
    ctx.fill();

    // top
    ctx.fillStyle = colors.top;
    ctx.beginPath();
    ctx.moveTo(up(a).x, up(a).y);
    ctx.lineTo(up(b).x, up(b).y);
    ctx.lineTo(up(c).x, up(c).y);
    ctx.lineTo(up(d).x, up(d).y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colors.line || 'rgba(120, 96, 68, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (colors.blocks) {
        faceBlocks(ctx, b, c, height, 0);
        faceBlocks(ctx, c, d, height, 0);
    }
}

function tower(ctx, col, row, radius, height, colors) {
    const base = iso(col + 0.5, row + 0.5);
    ctx.fillStyle = colors.left;
    ctx.beginPath();
    ctx.moveTo(base.x - radius, base.y);
    ctx.lineTo(base.x - radius, base.y - height);
    ctx.lineTo(base.x + radius, base.y - height);
    ctx.lineTo(base.x + radius, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.right;
    ctx.beginPath();
    ctx.moveTo(base.x + radius * 0.15, base.y);
    ctx.lineTo(base.x + radius * 0.15, base.y - height);
    ctx.lineTo(base.x + radius, base.y - height);
    ctx.lineTo(base.x + radius, base.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = colors.top;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y - height, radius, radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.line || 'rgba(120, 96, 68, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
}

// ---------------------------------------------------------------- terrain

function drawSky(ctx, now) {
    const sky = ctx.createLinearGradient(0, 0, 0, SCENE.h);
    sky.addColorStop(0, '#f8efe3');
    sky.addColorStop(0.45, '#f2ddc2');
    sky.addColorStop(1, '#e6c9a4');
    ctx.fillStyle = sky;
    ctx.fillRect(-40, -40, SCENE.w + 80, SCENE.h + 80);

    const sunX = 840;
    const sunY = 130;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 220);
    glow.addColorStop(0, 'rgba(255, 240, 208, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 226, 182, 0.4)');
    glow.addColorStop(1, 'rgba(255, 226, 182, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 232, 0.85)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();
}

function drawGround(ctx) {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const n = rnd(col * 31 + row * 17);
            const shade = 0.02 + n * 0.04;
            ctx.fillStyle = `rgba(${Math.round(217 - shade * 80)}, ${Math.round(196 - shade * 80)}, ${Math.round(160 - shade * 70)}, 1)`;
            diamond(ctx, col, row, 1, 1);
            ctx.fill();
        }
    }
    ctx.strokeStyle = 'rgba(168, 138, 100, 0.45)';
    ctx.lineWidth = 2;
    diamond(ctx, 0, 0, COLS, ROWS);
    ctx.stroke();

    // soft shadow under the plateau edge
    const bottom = iso(0, ROWS);
    const shadow = ctx.createLinearGradient(0, bottom.y, 0, bottom.y + 26);
    shadow.addColorStop(0, 'rgba(140, 110, 74, 0.22)');
    shadow.addColorStop(1, 'rgba(140, 110, 74, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.moveTo(iso(COLS, ROWS).x, bottom.y);
    ctx.lineTo(bottom.x, bottom.y);
    ctx.lineTo(bottom.x, bottom.y + 26);
    ctx.lineTo(iso(COLS, ROWS).x, bottom.y + 26);
    ctx.closePath();
    ctx.fill();
}

function drawOasis(ctx) {
    const patches = [
        { col: 4, row: 5, w: 3, d: 2 },
        { col: 11, row: 11, w: 2, d: 2 },
        { col: 7, row: 3, w: 2, d: 1 },
    ];
    for (const p of patches) {
        ctx.fillStyle = 'rgba(122, 148, 96, 0.55)';
        diamond(ctx, p.col, p.row, p.w, p.d);
        ctx.fill();
        ctx.fillStyle = 'rgba(108, 136, 84, 0.35)';
        diamond(ctx, p.col + 0.3, p.row + 0.3, p.w - 0.6, p.d - 0.6);
        ctx.fill();
    }
    // water
    const pond = iso(5, 5.4);
    ctx.fillStyle = 'rgba(126, 172, 176, 0.75)';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, 46, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 142, 148, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(150, 196, 196, 0.5)';
    ctx.beginPath();
    ctx.ellipse(pond.x - 8, pond.y - 4, 22, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
}

function drawRoad(ctx) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const trace = (width, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
            const p = roadPoint(i / 80);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
    };
    trace(34, 'rgba(198, 172, 136, 0.55)');
    trace(26, 'rgba(232, 214, 182, 0.95)');
    trace(18, 'rgba(242, 228, 202, 0.95)');
}

function palm(ctx, col, row, scale, now) {
    const p = iso(col, row);
    const sway = Math.sin(now * 0.0012 + col + row) * 3;
    ctx.strokeStyle = '#8a6a44';
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + 3 * scale, p.y - 26 * scale, p.x + sway, p.y - 52 * scale);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(96, 122, 72, 0.95)';
    ctx.lineWidth = 3.4 * scale;
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x + sway, p.y - 52 * scale);
        ctx.quadraticCurveTo(
            p.x + sway + Math.cos(a) * 16 * scale,
            p.y - 58 * scale + Math.sin(a) * 8 * scale,
            p.x + sway + Math.cos(a) * 26 * scale,
            p.y - 50 * scale + Math.sin(a) * 12 * scale,
        );
        ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70, 60, 44, 0.18)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 12 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
}

function rock(ctx, col, row, scale) {
    const p = iso(col, row);
    ctx.fillStyle = 'rgba(160, 138, 110, 0.95)';
    ctx.beginPath();
    ctx.moveTo(p.x - 11 * scale, p.y);
    ctx.lineTo(p.x - 6 * scale, p.y - 9 * scale);
    ctx.lineTo(p.x + 4 * scale, p.y - 11 * scale);
    ctx.lineTo(p.x + 11 * scale, p.y - 2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(190, 168, 138, 0.9)';
    ctx.beginPath();
    ctx.moveTo(p.x - 6 * scale, p.y - 9 * scale);
    ctx.lineTo(p.x + 4 * scale, p.y - 11 * scale);
    ctx.lineTo(p.x + 1 * scale, p.y - 5 * scale);
    ctx.closePath();
    ctx.fill();
}

function tent(ctx, col, row, color) {
    const p = iso(col, row);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x - 18, p.y);
    ctx.lineTo(p.x, p.y - 26);
    ctx.lineTo(p.x + 18, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 70, 50, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 26);
    ctx.lineTo(p.x, p.y - 34);
    ctx.stroke();
}

// ---------------------------------------------------------------- castle

function stoneFace(ctx, a, b, height, fill, yBase = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - yBase);
    ctx.lineTo(b.x, b.y - yBase);
    ctx.lineTo(b.x, b.y - yBase - height);
    ctx.lineTo(a.x, a.y - yBase - height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 120, 86, 0.28)';
    ctx.lineWidth = 1;
    for (let y = 13; y < height - 4; y += 14) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - yBase - y);
        ctx.lineTo(b.x, b.y - yBase - y);
        ctx.stroke();
    }
}

function merlons(ctx, a, b, height, color) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const n = Math.max(2, Math.round(len / 21));
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const x = a.x + dx * k;
        const y = a.y + dy * k - height;
        ctx.beginPath();
        ctx.moveTo(x - 5, y);
        ctx.lineTo(x + 5, y);
        ctx.lineTo(x + 5, y - 12);
        ctx.lineTo(x - 5, y - 12);
        ctx.closePath();
        ctx.fill();
    }
}

function roundTower(ctx, col, row, radius, height, palette, opts = {}) {
    // A stone drum like the Citadel's towers: nearly circular, with a projecting
    // gallery (machicolation) under the parapet and arrow slits in the wall.
    const base = iso(col + 0.5, row + 0.5);
    const topY = base.y - height;
    const lip = radius + 3;

    const grad = ctx.createLinearGradient(base.x - radius, 0, base.x + radius, 0);
    grad.addColorStop(0, palette.left);
    grad.addColorStop(0.42, palette.top);
    grad.addColorStop(1, palette.right);
    const rTop = radius * 0.93;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(base.x - radius, base.y);
    ctx.lineTo(base.x - rTop, topY);
    ctx.lineTo(base.x + rTop, topY);
    ctx.lineTo(base.x + radius, base.y);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(base.x - radius, base.y);
    ctx.lineTo(base.x - rTop, topY);
    ctx.lineTo(base.x + rTop, topY);
    ctx.lineTo(base.x + radius, base.y);
    ctx.closePath();
    ctx.clip();
    for (let i = 0; i < 7; i++) {
        const sx = base.x - radius + (i + 0.5) * (radius * 2 / 7);
        ctx.fillStyle = `rgba(88, 66, 44, ${0.05 + (i % 3) * 0.02})`;
        ctx.fillRect(sx, topY + 10 + (i % 4) * 8, 3 + (i % 3), height * 0.55);
    }
    const foot = ctx.createLinearGradient(0, base.y - 18, 0, base.y);
    foot.addColorStop(0, 'rgba(74, 56, 36, 0)');
    foot.addColorStop(1, 'rgba(74, 56, 36, 0.22)');
    ctx.fillStyle = foot;
    ctx.fillRect(base.x - radius, base.y - 18, radius * 2, 18);
    ctx.restore();

    ctx.strokeStyle = 'rgba(150, 120, 86, 0.2)';
    ctx.lineWidth = 1;
    for (let y = 12; y < height - 12; y += 13) {
        ctx.beginPath();
        const k = y / Math.max(1, height);
        const rr = radius + (rTop - radius) * k;
        ctx.moveTo(base.x - rr, base.y - y);
        ctx.lineTo(base.x + rr, base.y - y);
        ctx.stroke();
    }

    ctx.fillStyle = 'rgba(74, 56, 42, 0.5)';
    const slits = opts.slits === undefined ? 2 : opts.slits;
    for (let i = 0; i < slits; i++) {
        const sx = base.x - radius * 0.4 + i * radius * 0.8;
        ctx.fillRect(sx - 1.6, base.y - height * 0.6, 3.2, 13);
    }

    const ringH = 9;
    const ringY = topY + 13;
    ctx.fillStyle = palette.right;
    ctx.fillRect(base.x - lip, ringY, lip * 2, ringH);
    ctx.fillStyle = 'rgba(96, 74, 54, 0.35)';
    for (let x = -lip + 3; x < lip - 2; x += 7) ctx.fillRect(base.x + x, ringY + ringH, 3, 5);

    ctx.fillStyle = palette.top;
    ctx.beginPath();
    ctx.ellipse(base.x, topY, lip, lip * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 120, 86, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#e9d9ba';
    for (let i = 0; i <= 7; i++) {
        const ang = Math.PI * (i / 7);
        const x = base.x + Math.cos(ang) * lip * 0.9;
        const y = topY + Math.sin(ang) * lip * 0.45;
        ctx.fillRect(x - 3, y - 9, 6, 9);
    }
}

function curtainWall(ctx, col, row, w, d, baseH, wallH, thick, palette) {
    // The Citadel's walls are heavy: the walk on top reads as a wide band of stone.
    const b = iso(col + w, row);
    const c = iso(col + w, row + d);
    const e = iso(col, row + d);
    const bIn = iso(col + w - thick, row);
    const cIn = iso(col + w - thick, row + d - thick);
    const eIn = iso(col, row + d - thick);

    stoneFace(ctx, b, c, wallH, '#c2a67f', baseH);
    stoneFace(ctx, c, e, wallH, '#a5865f', baseH);

    ctx.fillStyle = '#e3cfac';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - baseH - wallH);
    ctx.lineTo(c.x, c.y - baseH - wallH);
    ctx.lineTo(e.x, e.y - baseH - wallH);
    ctx.lineTo(eIn.x, eIn.y - baseH - wallH);
    ctx.lineTo(cIn.x, cIn.y - baseH - wallH);
    ctx.lineTo(bIn.x, bIn.y - baseH - wallH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(140, 112, 80, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    merlons(ctx, { x: b.x, y: b.y - baseH }, { x: c.x, y: c.y - baseH }, wallH, '#e4d1b0');
    merlons(ctx, { x: c.x, y: c.y - baseH }, { x: e.x, y: e.y - baseH }, wallH, '#e4d1b0');

    // arrow slits along the curtain
    ctx.fillStyle = 'rgba(74, 56, 42, 0.45)';
    for (const t of [0.28, 0.72]) {
        const p1 = { x: b.x + (c.x - b.x) * t, y: b.y + (c.y - b.y) * t };
        ctx.fillRect(p1.x - 1.6, p1.y - baseH - wallH * 0.62, 3.2, 12);
        const p2 = { x: c.x + (e.x - c.x) * t, y: c.y + (e.y - c.y) * t };
        ctx.fillRect(p2.x - 1.6, p2.y - baseH - wallH * 0.62, 3.2, 12);
    }
}

function pointedArch(ctx, a, b, frac, height) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const inset = len * frac;
    const ax = a.x + ux * inset;
    const ay = a.y + uy * inset;
    const bx = b.x - ux * inset;
    const by = b.y - uy * inset;
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax, ay - height * 0.55);
    ctx.quadraticCurveTo(mx, my - height * 1.35, bx, by - height * 0.55);
    ctx.lineTo(bx, by);
    ctx.closePath();
}

function drawCastle(ctx, opts) {
    const { col, row, palette, hpFrac, now, shake, banner, gate = 'se' } = opts;
    const w = 4;
    const d = 4;
    const baseH = 24;
    const wallH = 52;
    const thick = 0.55;

    ctx.save();
    ctx.translate(Math.sin(now * 0.05) * shake * 6, Math.cos(now * 0.07) * shake * 3);

    // the rock the citadel is cut into
    isoBox(ctx, col - 0.3, row - 0.3, w + 0.6, d + 0.6, baseH, {
        top: '#c6ab83',
        left: '#9d7d57',
        right: '#b6976f',
        line: 'rgba(140, 112, 80, 0.4)',
        blocks: true,
    });

    // the keep: a stepped plinth, a main block with corner turrets, a smaller
    // upper stage and a crenellated parapet
    isoBox(ctx, col + 0.7, row + 0.7, 2.65, 2.65, baseH + 14, {
        top: '#d8c19c',
        left: '#94744e',
        right: '#b5946b',
        line: 'rgba(140, 112, 80, 0.45)',
        blocks: true,
    });
    isoBox(ctx, col + 0.85, row + 0.85, 2.35, 2.35, baseH + 82, {
        top: '#e6d3b2',
        left: '#9f7f57',
        right: '#c19f76',
        line: 'rgba(140, 112, 80, 0.45)',
        blocks: true,
    });
    // corner turrets on the keep, the way the Citadel's keeps are built
    roundTower(ctx, col + 0.55, row + 0.55, 8, baseH + 96, palette, { slits: 1 });
    roundTower(ctx, col + 2.85, row + 0.55, 8, baseH + 96, palette, { slits: 1 });
    roundTower(ctx, col + 0.55, row + 2.85, 8, baseH + 96, palette, { slits: 1 });
    roundTower(ctx, col + 2.85, row + 2.85, 8, baseH + 96, palette, { slits: 1 });
    isoBox(ctx, col + 1.35, row + 1.35, 1.4, 1.4, baseH + 118, {
        top: '#efdfc0',
        left: '#95764f',
        right: '#b6976d',
        line: 'rgba(140, 112, 80, 0.45)',
        blocks: true,
    });
    // a low vaulted hall along the inside of the front wall
    isoBox(ctx, col + 0.85, row + 3.05, 1.6, 0.85, baseH + 36, {
        top: '#ddc9a6',
        left: '#a0805a',
        right: '#c0a077',
        line: 'rgba(140, 112, 80, 0.4)',
        blocks: true,
    });

    curtainWall(ctx, col, row, w, d, baseH, wallH, thick, palette);

    roundTower(ctx, col + w - 0.4, row - 0.4, 20, baseH + 84, palette);
    roundTower(ctx, col - 0.4, row + d - 0.4, 20, baseH + 84, palette);
    roundTower(ctx, col + w - 0.4, row + d - 0.4, 24, baseH + 98, palette);

    // the gatehouse: a tall block on the wall with a pointed arch and its own
    // two small drums, the way the Citadel's gates are built
    const gateSpan = 1.5;
    const gateH = wallH + 40;
    let ga;
    let gb;
    let drums;
    if (gate === 'se') {
        const gCol = col + w - 0.85;
        const gRow = row + (d - gateSpan) / 2;
        isoBox(ctx, gCol, gRow, 0.85, gateSpan, baseH + gateH, {
            top: '#ecdcbd',
            left: '#a98a62',
            right: '#c9ad84',
            line: 'rgba(140, 112, 80, 0.45)',
            blocks: true,
        });
        ga = iso(gCol + 0.85, gRow);
        gb = iso(gCol + 0.85, gRow + gateSpan);
        drums = [
            { col: gCol + 0.05, row: gRow - 0.45 },
            { col: gCol + 0.05, row: gRow + gateSpan - 0.45 },
        ];
    } else {
        const gCol = col + (w - gateSpan) / 2;
        const gRow = row + d - 0.85;
        isoBox(ctx, gCol, gRow, gateSpan, 0.85, baseH + gateH, {
            top: '#ecdcbd',
            left: '#a98a62',
            right: '#c9ad84',
            line: 'rgba(140, 112, 80, 0.45)',
            blocks: true,
        });
        ga = iso(gCol, gRow + 0.85);
        gb = iso(gCol + gateSpan, gRow + 0.85);
        drums = [
            { col: gCol - 0.45, row: gRow + 0.05 },
            { col: gCol + gateSpan - 0.45, row: gRow + 0.05 },
        ];
    }

    ctx.save();
    ctx.translate(0, -baseH);
    pointedArch(ctx, ga, gb, 0.24, 44);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(46, 33, 24, 0.95)';
    ctx.fill();
    const ax0 = ga.x + (gb.x - ga.x) * 0.24;
    const ay0 = ga.y + (gb.y - ga.y) * 0.24;
    const bx0 = gb.x - (gb.x - ga.x) * 0.24;
    const by0 = gb.y - (gb.y - ga.y) * 0.24;
    const reveal = ctx.createLinearGradient(ax0, ay0, bx0, by0);
    reveal.addColorStop(0, 'rgba(214, 190, 154, 0.35)');
    reveal.addColorStop(0.12, 'rgba(214, 190, 154, 0)');
    reveal.addColorStop(0.88, 'rgba(214, 190, 154, 0)');
    reveal.addColorStop(1, 'rgba(214, 190, 154, 0.22)');
    ctx.fillStyle = reveal;
    ctx.fill();
    ctx.strokeStyle = 'rgba(38, 28, 20, 0.85)';
    ctx.lineWidth = 2;
    for (let k = 0.18; k < 0.95; k += 0.11) {
        const x = ax0 + (bx0 - ax0) * k;
        const y = ay0 + (by0 - ay0) * k;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 40);
        ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(58, 44, 32, 0.75)';
    for (let h = 8; h < 40; h += 9) {
        ctx.beginPath();
        ctx.moveTo(ax0, ay0 - h);
        ctx.lineTo(bx0, by0 - h);
        ctx.stroke();
    }
    ctx.restore();
    pointedArch(ctx, ga, gb, 0.24, 44);
    ctx.strokeStyle = '#8a6b48';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    for (const drum of drums) {
        roundTower(ctx, drum.col, drum.row, 11, baseH + gateH + 4, palette, { slits: 1 });
    }

    // machicolation over the gate: a band of corbels above the arch
    const gmx = (ga.x + gb.x) / 2;
    const gmy = (ga.y + gb.y) / 2 - baseH - gateH + 14;
    ctx.fillStyle = '#e0cba6';
    ctx.fillRect(gmx - 26, gmy, 52, 8);
    ctx.fillStyle = 'rgba(96, 74, 54, 0.35)';
    for (let x = -24; x < 24; x += 8) ctx.fillRect(gmx + x, gmy + 8, 4, 5);

    // crenellated parapet on the keep
    const kA = iso(col + 0.85, row + 3.2);
    const kB = iso(col + 3.2, row + 3.2);
    const kC = iso(col + 3.2, row + 0.85);
    merlons(ctx, { x: kA.x, y: kA.y }, { x: kB.x, y: kB.y }, baseH + 82, '#e6d3b2');
    merlons(ctx, { x: kB.x, y: kB.y }, { x: kC.x, y: kC.y }, baseH + 82, '#e6d3b2');

    // arrow slits on the keep
    ctx.fillStyle = 'rgba(74, 56, 42, 0.55)';
    for (let i = 0; i < 2; i++) {
        const s1 = iso(col + 1.15 + i * 0.8, row + 3.15);
        ctx.fillRect(s1.x - 2.5, s1.y - baseH - 58, 5, 14);
    }
    const s2 = iso(col + 3.15, row + 2.1);
    ctx.fillRect(s2.x - 2.5, s2.y - baseH - 58, 5, 14);

    const top = iso(col + 2, row + 2);
    const poleY = top.y - baseH - 118;
    ctx.strokeStyle = '#6a5540';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(top.x, poleY + 26);
    ctx.lineTo(top.x, poleY - 34);
    ctx.stroke();
    const wave = Math.sin(now * 0.004) * 4;
    ctx.fillStyle = banner;
    ctx.beginPath();
    ctx.moveTo(top.x, poleY - 34);
    ctx.quadraticCurveTo(top.x + 18, poleY - 30 + wave, top.x + 34, poleY - 22);
    ctx.lineTo(top.x + 34, poleY - 0);
    ctx.quadraticCurveTo(top.x + 18, poleY - 8 + wave, top.x, poleY - 10);
    ctx.closePath();
    ctx.fill();

    if (hpFrac < 0.66) {
        ctx.strokeStyle = 'rgba(96, 74, 56, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(top.x - 34, top.y - baseH - 26);
        ctx.lineTo(top.x - 22, top.y - baseH);
        ctx.lineTo(top.x - 38, top.y - baseH + 12);
        ctx.stroke();
    }
    if (hpFrac < 0.34) {
        for (let i = 0; i < 5; i++) {
            const t = (now * 0.00035 + i * 0.2) % 1;
            ctx.fillStyle = `rgba(120, 108, 96, ${0.3 * (1 - t)})`;
            ctx.beginPath();
            ctx.arc(top.x - 24 + i * 12, top.y - baseH - 70 - t * 80, 8 + t * 22, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
}

// ---------------------------------------------------------------- units

function unitPalette(game, side) {
    return side === 'player' ? game.player.army : game.enemy.army;
}

function drawUnit(ctx, game, u, now, i = 0) {
    const army = unitPalette(game, u.side);
    const p = roadPoint(laneToPath(u.x));
    // ranks: spread the line so a melee reads as soldiers, not a single pile
    const rankOff = ((i % 3) - 1) * 14;
    const sideOff = (i % 2 === 0 ? -1 : 1) * 11;
    const ux = p.x + sideOff;
    const uy = p.y + rankOff;
    const dir = u.side === 'player' ? 1 : -1;
    const s = (u.type.scale || 1) * 2.35;
    const mounted = u.type.id === 'horsearcher' || u.type.id === 'raider';
    const bob = u.state === 'walk' ? Math.sin(u.walkPhase * 2) * 1.6 : 0;
    const stride = u.state === 'walk' ? Math.sin(u.walkPhase) : 0;
    const charge = u.lunge > 0 ? Math.min(1, u.lunge / 0.18) : 0;

    // ground shadow
    ctx.fillStyle = 'rgba(84, 64, 44, 0.20)';
    ctx.beginPath();
    ctx.ellipse(ux, uy + 2, (mounted ? 18 : 11) * s * 0.5, (mounted ? 6.4 : 4.2) * s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // team ring
    ctx.strokeStyle = u.side === 'player' ? 'rgba(74, 107, 138, 0.34)' : 'rgba(156, 74, 60, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(ux, uy + 2, (mounted ? 16 : 10) * s * 0.5, (mounted ? 5.6 : 3.8) * s * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    const side = army.id === 'sandriders' ? 'ayyubid' : 'crusader';
    const FIGURE = {
        swordsman: 'swordsman', longbow: 'longbowman', knight: 'knight',
        spearman: 'spearman', horsearcher: 'horsearcher', raider: 'raider'
    };
    drawSoldier(ctx, {
        x: ux,
        y: uy + 2 + bob,
        scale: s,
        side,
        type: FIGURE[u.type.id] || 'swordsman',
        dir,
        stride,
        charge,
    });

    if (u.hitFlash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.6, u.hitFlash * 2)})`;
        ctx.beginPath();
        ctx.ellipse(ux, uy - (mounted ? 26 : 18) * s * 0.5, 9 * s * 0.5, 14 * s * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // health bar
    if (u.hp < u.maxHp) {
        const w = 22;
        const y = uy - (mounted ? 30 : 24) * s * 0.5 - 6;
        ctx.fillStyle = 'rgba(40, 32, 26, 0.35)';
        ctx.fillRect(ux - w / 2, y, w, 3.4);
        ctx.fillStyle = u.side === 'player' ? '#4a6b8a' : '#9c4a3c';
        ctx.fillRect(ux - w / 2, y, (w * u.hp) / u.maxHp, 3.4);
    }

    // ability dome
    if (u.shielding) {
        const pulse = 0.3 + Math.sin(now * 0.006) * 0.08;
        ctx.strokeStyle = `rgba(169, 194, 216, ${pulse})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(ux, uy - 6, 22, Math.PI, 0);
        ctx.stroke();
    }
}
function drawProjectile(ctx, game, p) {
    const from = roadPoint(laneToPath(p.x0));
    const to = roadPoint(laneToPath(p.tx));
    const k = clamp(p.t / p.dur, 0, 1);
    const x = from.x + (to.x - from.x) * k;
    const y = from.y + (to.y - from.y) * k - 26 - Math.sin(Math.PI * k) * 26;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    ctx.strokeStyle = p.kind === 'tower' ? '#7a6a55' : '#6b533a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (dx / len) * 12, y - (dy / len) * 12);
    ctx.stroke();
}

function drawEffects(ctx, game) {
    for (const e of game.effects) {
        const k = e.life / e.maxLife;
        if (e.kind === 'spark' || e.kind === 'dust') {
            const pos = roadPoint(laneToPath(e.x));
            if (e.kind === 'spark') {
                ctx.strokeStyle = `rgba(255, 226, 160, ${k})`;
                ctx.lineWidth = 1.6;
                for (let i = 0; i < 3; i++) {
                    const a = (i / 3) * Math.PI * 2 + (1 - k) * 2;
                    const r = 3 + (1 - k) * 7;
                    ctx.beginPath();
                    ctx.moveTo(pos.x + Math.cos(a) * r, pos.y - 18 + Math.sin(a) * r);
                    ctx.lineTo(pos.x + Math.cos(a) * (r + 4), pos.y - 18 + Math.sin(a) * (r + 4));
                    ctx.stroke();
                }
            } else {
                ctx.fillStyle = `rgba(196, 172, 140, ${0.3 * k})`;
                ctx.beginPath();
                ctx.arc(pos.x, pos.y - 8, 6 + (1 - k) * 14, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (e.kind === 'ability') {
            const pos = roadPoint(laneToPath(e.x));
            ctx.fillStyle = `rgba(255, 248, 230, ${0.65 * k})`;
            ctx.font = '600 15px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(e.text, pos.x, pos.y - 60 - (1 - k) * 24);
        }
    }
}

function drawWeather(ctx, game, now) {
    if (game.player.abilityActive <= 0) return;
    if (game.player.army.commander.ability.id !== 'sandstorm') return;
    ctx.save();
    ctx.fillStyle = 'rgba(226, 196, 152, 0.28)';
    ctx.fillRect(-40, -40, SCENE.w + 80, SCENE.h + 80);
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.45)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 30; i++) {
        const x = (rnd(i) * SCENE.w + now * 0.12) % SCENE.w;
        const y = rnd(i + 9) * SCENE.h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 30, y - 4);
        ctx.stroke();
    }
    ctx.restore();
}

// ---------------------------------------------------------------- camera

export function focusPoint(game) {
    const mine = game.units.filter((u) => u.side === 'player');
    const foes = game.units.filter((u) => u.side === 'enemy');
    let laneX = (PLAYER_FRONT + ENEMY_FRONT) / 2;
    if (mine.length && foes.length) {
        laneX = (Math.max(...mine.map((u) => u.x)) + Math.min(...foes.map((u) => u.x))) / 2;
    } else if (mine.length) {
        laneX = Math.max(...mine.map((u) => u.x));
    } else if (foes.length) {
        laneX = Math.min(...foes.map((u) => u.x));
    }
    return roadPoint(laneToPath(laneX));
}

export function drawIso(ctx, game, view, cssW, cssH, dpr, now) {
    const scale = view.scale;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // sky behind the map
    drawSky(ctx, now);

    ctx.setTransform(
        dpr * scale,
        0,
        0,
        dpr * scale,
        dpr * (cssW / 2 - view.cx * scale),
        dpr * (cssH / 2 - view.cy * scale),
    );

    drawGround(ctx);
    drawOasis(ctx);
    drawRoad(ctx);

    // ground clutter, sorted so nearer things draw last
    const clutter = [
        [5.2, 5.6, 'palm', 1.15],
        [5.9, 5.2, 'palm', 0.9],
        [11.4, 11.6, 'palm', 1.1],
        [10.8, 11.2, 'palm', 0.85],
        [7.6, 3.4, 'palm', 1],
        [8.2, 3.9, 'palm', 0.8],
        [6.4, 10.4, 'palm', 0.95],
        [12.2, 8.6, 'palm', 0.9],
        [3.6, 7.8, 'rock', 1],
        [9.4, 11.4, 'rock', 0.85],
        [12.6, 7.4, 'rock', 1.05],
        [6.6, 5.4, 'rock', 0.9],
    ].map(([col, row, kind, s]) => ({ col, row, kind, s, depth: col + row }));

    const castles = [
        { col: 0, row: 9, army: game.player.army, gate: 'se', hp: game.player.castleHp, max: game.player.castleMax, shake: game.player.shake },
        { col: 9, row: 1, army: game.enemy.army, gate: 'sw', hp: game.enemy.castleHp, max: game.enemy.castleMax, shake: game.enemy.shake },
    ];

    for (const c of castles) {
        drawCastle(ctx, {
            col: c.col,
            row: c.row,
            palette: { top: '#e4d1b0', left: '#ab8a63', right: '#c3a67d' },
            hpFrac: c.hp / c.max,
            now,
            shake: c.shake,
            banner: c.army.color,
            gate: c.gate,
        });
    }

    const units = game.units.map((u, idx) => {
        const p = roadPoint(laneToPath(u.x));
        return { u, p, i: idx, depth: (p.y - ORIGIN_Y) / (TILE_H / 2) };
    });

    const drawables = [
        ...clutter.map((c) => ({ depth: c.depth, kind: 'clutter', c })),
        ...units.map((s) => ({ depth: s.depth, kind: 'unit', s })),
    ].sort((a, b) => a.depth - b.depth);

    for (const item of drawables) {
        if (item.kind === 'clutter') {
            const c = item.c;
            if (c.kind === 'palm') palm(ctx, c.col, c.row, c.s, now);
            else rock(ctx, c.col, c.row, c.s);
        } else {
            drawUnit(ctx, game, item.s.u, now, item.s.i);
        }
    }

    drawEffects(ctx, game);
    for (const p of game.projectiles) drawProjectile(ctx, game, p);
    drawWeather(ctx, game, now);
}
