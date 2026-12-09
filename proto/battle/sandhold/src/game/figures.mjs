// Figures for the Hattin prototype. Each troop type is drawn from its own
// equipment, not from one body with a different hat:
//
// Ayyubid (Saladin): turban over a small steel cap, quilted or lamellar coat
// over padding, spear, recurve bow, straight sword, small round shield, and
// horse archers on horseback. Ayyubid cavalry carried both bow and lance.
// Kingdom of Jerusalem: mail hauberk with long sleeves, mail coif under a
// conical helm with a nasal, kite shield, lance for knights, and a surcoat
// over the mail.
//
// Sources used for the shapes: Ian Heath, Armies and Enemies of the Crusades
// (Ayyubid heavy cavalryman; Frankish knight c.1150), and the costume study of
// a 1187 Ayyubid faris (mail or scale coat, spherical bayda helmet, straight
// sword, bow and lance). Everything here is drawn by code.

export const SIDES = {
    ayyubid: {
        coat: '#8c6b45',
        coatDark: '#6f5335',
        cloth: '#f2ead8',
        metal: '#b9c2c9',
        metalDark: '#8b969f',
        shield: '#7d4a3a',
        skin: '#c39a70',
        leather: '#5a4433',
        horse: '#8d5f38',
        horseDark: '#5f3f26',
        horse2: '#9c8b72',
        horseDark2: '#6b5c48',
        trim: '#c9a24a',
    },
    crusader: {
        coat: '#a9b0b6',
        coatDark: '#868e95',
        cloth: '#e9e4d6',
        metal: '#c6ced6',
        metalDark: '#98a2ab',
        shield: '#e6e0d0',
        skin: '#d0a67c',
        leather: '#5c4632',
        horse: '#6d4f39',
        horseDark: '#432e20',
        trim: '#b23a34',
    },
};

function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (n & 255) + amount));
    return `rgb(${r},${g},${b})`;
}

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
}

function path(ctx, pts, fill, close = true) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close) ctx.closePath();
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
}

// ------------------------------------------------------------------ parts

function horseLeg(ctx, coat, hx, hy, swing, near, hind) {
    // heavy upper leg tapering into a slim cannon, with a joint, a tendon and a hoof on the ground
    const topW = near ? 3.1 : 2.4;
    const kneeX = hx + swing * 0.35 + (hind ? -1.5 : 0.6);
    const kneeY = hy + 8.6;
    const fetX = kneeX + swing * 0.55 + (hind ? 1.1 : 0);
    const fetY = -3.9;
    const kneeW = 1.85;
    path(ctx, [[hx - topW, hy], [hx + topW, hy], [kneeX + kneeW, kneeY], [kneeX - kneeW, kneeY]], coat);
    // a lit edge down the front of the upper leg
    path(ctx, [[hx + topW - 1.2, hy], [hx + topW, hy], [kneeX + kneeW, kneeY], [kneeX + kneeW - 0.85, kneeY]], shade(coat, 15));
    ellipse(ctx, kneeX, kneeY, kneeW * 1.1, kneeW * 0.95, coat);
    path(ctx, [[kneeX - 0.78, kneeY], [kneeX + 0.78, kneeY], [fetX + 0.66, fetY], [fetX - 0.66, fetY]], coat);
    ctx.strokeStyle = shade(coat, -16);
    ctx.lineWidth = 0.28;
    ctx.beginPath();
    ctx.moveTo(kneeX - 0.2, kneeY + 0.9);
    ctx.lineTo(fetX - 0.15, fetY - 0.7);
    ctx.stroke();
    ellipse(ctx, fetX, fetY, near ? 1.3 : 1.0, near ? 1.15 : 0.9, coat);
    // coronet band and hoof
    path(ctx, [[fetX - 1.15, fetY + 0.5], [fetX + 1.15, fetY + 0.5], [fetX + 1.02, fetY + 1.15], [fetX - 1.02, fetY + 1.15]], shade(coat, -14));
    path(ctx, [[fetX - 1.0, fetY + 1.15], [fetX + 1.0, fetY + 1.15], [fetX + 0.92, 0], [fetX - 0.92, 0]], near ? '#3a2c21' : '#443427');
}

// a fan of hair strands, each one its own curve, so a mane or a tail reads as hair
function strands(ctx, x0, y0, x1, y1, tones, n, len, drop, bend) {
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const bx = x0 + (x1 - x0) * t;
        const by = y0 + (y1 - y0) * t;
        const l = len * (0.62 + 0.75 * Math.abs(Math.sin(i * 2.399)));
        ctx.strokeStyle = tones[i % tones.length];
        ctx.lineWidth = 0.34 + (i % 3) * 0.14;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx - l * bend, by + l * drop * 0.55, bx - l * bend * 1.15, by + l * drop);
        ctx.stroke();
    }
}

function horseTail(ctx, moving, deep, shadow) {
    const sway = moving ? Math.sin(moving * 0.7) * 1.1 : 0;
    // dock
    ctx.strokeStyle = deep;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13.4, -24.8);
    ctx.quadraticCurveTo(-15.6, -24.2, -16.4, -22.4);
    ctx.stroke();
    strands(ctx, -16.4, -22.6, -15.6, -20.0, [deep, shadow, deep], 7, 9.4, 1.35, 0.42);
}

function horse(ctx, c, dir, moving, type) {
    const gait = moving ? Math.sin(moving) : 0;
    const gaitB = moving ? Math.sin(moving + 1.7) : 0;
    const isArcher = type === 'horsearcher';
    const coat = isArcher && c.horse2 ? c.horse2 : c.horse;
    const lit = shade(coat, 24);
    const litSoft = shade(coat, 12);
    const shadow = shade(coat, -20);
    const deep = shade(coat, -24);
    const ink = shade(coat, -46);

    // far legs, deep in shadow so the near side reads
    horseLeg(ctx, shade(coat, -30), -9.6, -18.8, gaitB * 0.9, false, true);
    horseLeg(ctx, shade(coat, -30), 10.2, -19.2, -gaitB * 0.9, false, false);

    horseTail(ctx, moving, ink, deep);

    // barrel: ribs, chest and rump
    ellipse(ctx, -1.2, -19.9, 8.8, 5.4, coat);
    ellipse(ctx, 7.6, -20.2, 4.9, 4.8, coat);
    ellipse(ctx, -9.8, -19.7, 5.0, 5.2, coat);
    // volume: light along the top, shadow under the belly, so the barrel turns
    ellipse(ctx, -3.6, -22.2, 7.0, 2.9, litSoft);
    ellipse(ctx, -4.0, -23.4, 5.6, 1.8, lit);
    ellipse(ctx, -10.8, -21.4, 3.4, 3.1, litSoft);
    ellipse(ctx, 7.6, -21.8, 3.1, 3.1, litSoft);
    ellipse(ctx, 0.4, -16.5, 7.4, 2.1, shadow);
    ellipse(ctx, -9.4, -16.3, 3.6, 1.8, shadow);
    ellipse(ctx, 7.4, -16.7, 3.1, 1.6, shadow);
    ellipse(ctx, -1.0, -14.9, 7.6, 1.1, 'rgba(48,32,18,0.16)');

    // haunch and shoulder, so the legs come out of muscle
    ellipse(ctx, -10.4, -18.8, 4.2, 4.7, coat);
    ellipse(ctx, -11.6, -19.8, 2.5, 3.0, litSoft);
    ellipse(ctx, 9.0, -19.5, 3.2, 4.2, coat);
    ellipse(ctx, 8.1, -20.5, 1.9, 2.5, litSoft);

    // near legs
    horseLeg(ctx, shade(coat, -4), -11.6, -18.6, gait * 0.9, true, true);
    horseLeg(ctx, shade(coat, 6), 9.6, -19.6, -gait * 0.9, true, false);

    // neck: broad at the withers, tapering to the poll
    path(ctx, [[2.6, -25.4], [4.6, -27.2], [8.4, -30.0], [12.8, -33.6], [14.8, -32.4], [15.4, -30.6], [12.4, -27.2], [10.8, -24.6]], coat);
    path(ctx, [[10.8, -24.8], [12.4, -27.4], [15.2, -30.6], [14.4, -31.2], [11.8, -28.2], [10.0, -25.6]], litSoft);
    path(ctx, [[2.8, -25.8], [4.8, -27.6], [8.6, -30.4], [12.6, -33.8], [12.0, -34.3], [8.0, -31.2], [4.2, -28.2], [2.2, -26.4]], shadow);
    // crease where the neck leaves the shoulder
    ellipse(ctx, 4.2, -24.2, 3.2, 1.5, 'rgba(48,32,18,0.10)');

    // mane: strands along the crest, falling on the near side
    strands(ctx, 3.8, -26.8, 12.6, -33.9, [ink, deep, shadow, deep], 19, 4.8, 0.95, 0.85);
    // forelock over the brow
    strands(ctx, 13.4, -34.2, 15.8, -33.6, [deep, shadow], 5, 2.6, 0.9, 0.55);

    // head: skull, cheek and a face that tapers to the muzzle
    path(ctx, [[12.8, -33.8], [16.2, -33.2], [20.4, -31.0], [22.6, -29.4], [22.2, -27.9], [20.2, -27.6], [17.2, -28.6], [14.6, -30.4]], coat);
    ellipse(ctx, 15.6, -31.4, 3.0, 3.0, coat);
    ellipse(ctx, 21.5, -29.2, 1.3, 1.35, shade(coat, -3));
    // lit top of the face and the cheek
    path(ctx, [[13.6, -33.6], [16.6, -33.0], [20.2, -31.0], [19.4, -30.4], [16.2, -31.8]], litSoft);
    ellipse(ctx, 15.0, -32.8, 1.9, 1.5, litSoft);
    // jaw in shadow, so the head has a side
    path(ctx, [[17.0, -28.8], [19.8, -27.9], [21.9, -28.2], [21.4, -29.0], [18.4, -29.6]], shade(coat, -26));
    // eye set in a socket
    ellipse(ctx, 17.0, -32.0, 1.05, 0.95, shade(coat, -18));
    ctx.fillStyle = '#241a12';
    ctx.beginPath();
    ctx.arc(17.2, -32.0, 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,235,0.5)';
    ctx.fillRect(16.95, -32.35, 0.4, 0.34);
    // nostril and mouth
    ellipse(ctx, 22.1, -29.3, 0.6, 0.45, shade(coat, -42));
    ctx.strokeStyle = shade(coat, -30);
    ctx.lineWidth = 0.32;
    ctx.beginPath();
    ctx.moveTo(22.5, -28.3);
    ctx.lineTo(21.2, -27.9);
    ctx.stroke();
    // ear with an inner shell
    path(ctx, [[13.2, -34.0], [14.5, -37.0], [16.0, -33.8]], coat);
    path(ctx, [[13.9, -34.0], [14.5, -36.2], [15.4, -33.9]], shade(coat, -28));

    // tack: blanket, seat, cantle, pommel and girth
    const blanket = isArcher ? c.cloth : c.trim;
    path(ctx, [[-5.8, -25.8], [3.6, -26.0], [4.4, -20.0], [-6.2, -19.8]], blanket);
    path(ctx, [[-5.8, -25.8], [3.6, -26.0], [3.9, -24.4], [-6.0, -24.2]], shade(blanket, -18));
    path(ctx, [[-5.6, -26.2], [3.2, -26.4], [3.6, -24.6], [-5.4, -24.4]], c.leather);
    path(ctx, [[-5.0, -26.4], [-6.0, -28.0], [-4.0, -28.2], [-3.4, -26.6]], c.leather);
    path(ctx, [[2.6, -26.6], [3.8, -27.8], [4.3, -27.0], [3.3, -26.2]], c.leather);
    path(ctx, [[-1.9, -20.0], [0.1, -20.0], [0.5, -14.6], [-1.5, -14.6]], c.leather);
    path(ctx, [[2.4, -24.2], [3.4, -24.2], [4.1, -14.0], [3.2, -14.0]], shade(c.leather, -6));

    // breast strap and a tassel at the chest
    ctx.strokeStyle = shade(c.leather, -4);
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(4.6, -22.4);
    ctx.quadraticCurveTo(11.4, -21.2, 13.2, -24.2);
    ctx.stroke();
    if (isArcher) {
        // bow case behind the saddle, and a soft saddle cloth
        path(ctx, [[-7.2, -24.6], [-4.4, -25.0], [-3.4, -18.4], [-6.4, -17.8]], shade(c.leather, 10));
        ctx.strokeStyle = shade(c.leather, -20);
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(-6.8, -23.0);
        ctx.lineTo(-4.0, -23.4);
        ctx.stroke();
        ellipse(ctx, 12.4, -22.2, 0.9, 1.6, c.trim);
    } else if (type === 'raider') {
        // chamfron on the face and a peytral across the chest
        path(ctx, [[15.4, -32.6], [19.6, -31.0], [21.8, -29.4], [21.4, -28.6], [19.0, -29.8], [15.0, -31.4]], c.metal);
        path(ctx, [[15.4, -32.6], [17.4, -31.8], [17.0, -31.0], [15.0, -31.4]], shade(c.metal, -26));
        path(ctx, [[8.6, -23.4], [13.2, -24.6], [13.4, -19.6], [9.0, -18.4]], shade(c.leather, 6));
        ctx.strokeStyle = shade(c.leather, -18);
        ctx.lineWidth = 0.45;
        for (let yy = -22.6; yy < -19.2; yy += 1.2) {
            ctx.beginPath();
            ctx.moveTo(8.9, yy);
            ctx.lineTo(13.2, yy - 0.6);
            ctx.stroke();
        }
    }

    // bridle: cheek strap, noseband, bit and the rein back to the rider's hand
    ctx.strokeStyle = c.leather;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(14.6, -32.6);
    ctx.lineTo(20.9, -29.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18.4, -31.8);
    ctx.lineTo(21.8, -29.2);
    ctx.stroke();
    ctx.fillStyle = shade(c.leather, -18);
    ctx.fillRect(20.4, -29.9, 1.3, 1.1);
    ctx.strokeStyle = shade(c.leather, -10);
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(21.0, -29.2);
    ctx.quadraticCurveTo(14.0, -27.4, 7.4, -25.4);
    ctx.stroke();

    // contact shadow, hugging the ground the hooves stand on
    ellipse(ctx, -1.4, 0.0, 15.0, 2.5, 'rgba(78, 58, 38, 0.20)');
}

function mailSkirt(ctx, c, top, bottom, halfWidth) {
    // hauberk skirt: a soft fan of mail below the belt
    path(ctx, [[-halfWidth, top], [halfWidth, top], [halfWidth + 1.6, bottom], [-halfWidth - 1.6, bottom]], c.coat);
    ctx.strokeStyle = shade(c.coatDark, -14);
    ctx.lineWidth = 0.5;
    for (let y = top + 1.4; y < bottom; y += 1.5) {
        ctx.beginPath();
        ctx.moveTo(-halfWidth - 0.6, y);
        ctx.lineTo(halfWidth + 0.6, y);
        ctx.stroke();
    }
}

function lamellarCoat(ctx, c, top, bottom, halfWidth) {
    path(ctx, [[-halfWidth, top], [halfWidth, top], [halfWidth + 1.2, bottom], [-halfWidth - 1.2, bottom]], c.coat);
    // rows of plates
    ctx.strokeStyle = shade(c.coatDark, -10);
    ctx.lineWidth = 0.6;
    for (let y = top + 1.6; y < bottom; y += 2.1) {
        ctx.beginPath();
        ctx.moveTo(-halfWidth - 0.4, y);
        ctx.lineTo(halfWidth + 0.4, y);
        ctx.stroke();
    }
    // plate stitching
    ctx.strokeStyle = 'rgba(40, 30, 20, 0.18)';
    for (let y = top + 2.6; y < bottom; y += 4.2) {
        for (let x = -halfWidth + 1; x < halfWidth; x += 3) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 2.1);
            ctx.stroke();
        }
    }
}

function head(ctx, c, cx, cy, kind) {
    // neck
    ctx.fillStyle = shade(c.skin, -14);
    ctx.fillRect(cx - 1.2, cy + 2, 2.4, 2.4);
    // face
    ellipse(ctx, cx, cy, 2.6, 2.9, c.skin);
    if (kind === 'turban') {
        // a cloth wrap over a small steel cap: dome on top, band across the brow,
        // one tail hanging at the back, the face left open
        path(ctx, [[cx - 2.9, cy - 1.4], [cx - 2.4, cy - 3.9], [cx, cy - 4.9], [cx + 2.4, cy - 3.9], [cx + 2.9, cy - 1.4]], c.cloth);
        path(ctx, [[cx - 3.1, cy - 1.6], [cx + 3.1, cy - 1.6], [cx + 3, cy - 0.2], [cx - 3, cy - 0.2]], shade(c.cloth, -30));
        // the cap's crown shows a little above the wrap
        path(ctx, [[cx - 1.2, cy - 4.7], [cx + 0.1, cy - 5.9], [cx + 1.4, cy - 4.5]], c.metal);
        // tail of the wrap at the back of the head
        path(ctx, [[cx - 2.9, cy - 1.2], [cx - 4.2, cy + 2.4], [cx - 3.2, cy + 2.8], [cx - 2.1, cy - 0.6]], c.cloth);
        // short veil under the chin, not across the face
        path(ctx, [[cx - 2.4, cy + 2.2], [cx + 2.2, cy + 2.2], [cx + 1.6, cy + 4], [cx - 1.8, cy + 4]], c.cloth);
        // beard line and eye
        ctx.fillStyle = 'rgba(60, 44, 32, 0.55)';
        ctx.fillRect(cx - 1.6, cy + 1.4, 3.2, 0.9);
        ctx.fillStyle = '#33261c';
        ctx.fillRect(cx + 1.1, cy - 0.9, 1, 1);
    } else if (kind === 'helm') {
        // conical helm with a nasal; the mail coif covers the neck and cheeks
        path(ctx, [[cx - 3.4, cy + 1.6], [cx + 3.4, cy + 1.6], [cx + 3.1, cy + 4.6], [cx - 3.1, cy + 4.6]], c.coat);
        ctx.strokeStyle = shade(c.coatDark, -12);
        ctx.lineWidth = 0.4;
        for (let yy = cy + 2; yy < cy + 4.6; yy += 1.2) {
            ctx.beginPath();
            ctx.moveTo(cx - 3.2, yy);
            ctx.lineTo(cx + 3.2, yy);
            ctx.stroke();
        }
        // a shaped dome rather than a flat triangle: an ellipse crown over a
        // straight brow, with a shadowed right side so it turns
        ellipse(ctx, cx, cy - 1.5, 3.5, 3.9, c.metal);
        path(ctx, [[cx - 3.5, cy - 1.5], [cx - 3.4, cy + 0.5], [cx + 3.4, cy + 0.5], [cx + 3.5, cy - 1.5]], c.metal);
        path(ctx, [[cx + 1.1, cy - 4.9], [cx + 3.5, cy - 2.0], [cx + 3.5, cy + 0.5], [cx + 1.4, cy + 0.5], [cx + 1.9, cy - 2.2]], 'rgba(38, 26, 16, 0.26)');
        path(ctx, [[cx - 0.9, cy - 5.2], [cx - 1.9, cy - 3.0], [cx - 0.6, cy - 3.4]], 'rgba(255, 252, 244, 0.45)');
        path(ctx, [[cx - 3.6, cy + 0.2], [cx + 3.6, cy + 0.2], [cx + 3.5, cy + 1.3], [cx - 3.5, cy + 1.3]], shade(c.metalDark, -12));
        // the shadow the brim throws on the face
        ctx.fillStyle = 'rgba(40, 28, 18, 0.28)';
        ctx.fillRect(cx - 2.8, cy + 1.3, 5.6, 1.2);
        ctx.fillStyle = shade(c.metalDark, -18);
        ctx.fillRect(cx + 1.9, cy + 0.8, 1.2, 3.4);
        ctx.fillStyle = '#33261c';
        ctx.fillRect(cx + 1.2, cy - 1.1, 1, 1);
    } else {
        // cloth cap for the bowmen
        path(ctx, [[cx - 2.8, cy - 0.6], [cx - 2.3, cy - 3.6], [cx + 0.3, cy - 4.2], [cx + 2.8, cy - 2.8], [cx + 2.8, cy - 0.5]], c.cloth);
        ctx.fillStyle = '#33261c';
        ctx.fillRect(cx + 1.1, cy - 0.9, 1, 1);
    }
}

function riderLegs(ctx, c) {
    // thigh along the saddle and the horse's flank, shin down to the stirrup
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = shade(c.coatDark, -8);
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-1.0, -12.4);
    ctx.lineTo(4.0, -10.2);
    ctx.lineTo(4.6, -3.4);
    ctx.stroke();
    ctx.strokeStyle = c.coat;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-1.0, -12.7);
    ctx.lineTo(3.8, -10.6);
    ctx.lineTo(4.4, -5.0);
    ctx.stroke();
    ctx.strokeStyle = shade(c.leather, -18);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(4.3, -5.2);
    ctx.lineTo(4.5, -2.4);
    ctx.stroke();
    // boot in the stirrup
    ctx.fillStyle = c.leather;
    ctx.fillRect(3.2, -2.6, 2.8, 2.2);
    ctx.strokeStyle = shade(c.metal, -10);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(4.3, -0.4);
    ctx.lineTo(3.9, 0.6);
    ctx.lineTo(5.3, 0.6);
    ctx.lineTo(5.1, -0.4);
    ctx.stroke();
}

function roundShield(ctx, c, x, y, r) {
    ellipse(ctx, x, y, r, r * 1.05, c.shield);
    ellipse(ctx, x, y, r * 0.62, r * 0.66, shade(c.shield, 16));
    ellipse(ctx, x, y, r * 0.18, r * 0.2, c.metal);
    ctx.strokeStyle = c.trim;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.05, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function kiteShield(ctx, c, x, y, w, h, cross) {
    path(ctx, [[x - w / 2, y - h * 0.45], [x + w / 2, y - h * 0.45], [x + w / 2, y + h * 0.12], [x, y + h * 0.55], [x - w / 2, y + h * 0.12]], c.shield);
    ctx.strokeStyle = shade(c.shield, -40);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h * 0.45);
    ctx.lineTo(x + w / 2, y - h * 0.45);
    ctx.lineTo(x + w / 2, y + h * 0.12);
    ctx.lineTo(x, y + h * 0.55);
    ctx.lineTo(x - w / 2, y + h * 0.12);
    ctx.closePath();
    ctx.stroke();
    // thickness and curvature: dark edge on the back side, highlight across the face
    path(ctx, [[x + w / 2 - w * 0.16, y - h * 0.45], [x + w / 2, y - h * 0.45], [x + w / 2, y + h * 0.12], [x + w * 0.08, y + h * 0.5], [x + w * 0.02, y + h * 0.42], [x + w / 2 - w * 0.14, y + h * 0.1]], shade(c.shield, -34));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h * 0.45);
    ctx.lineTo(x + w / 2, y - h * 0.45);
    ctx.lineTo(x + w / 2, y + h * 0.12);
    ctx.lineTo(x, y + h * 0.55);
    ctx.lineTo(x - w / 2, y + h * 0.12);
    ctx.closePath();
    ctx.clip();
    const curve = ctx.createLinearGradient(x - w / 2, y - h * 0.4, x + w / 2, y + h * 0.4);
    curve.addColorStop(0, 'rgba(255, 252, 244, 0.55)');
    curve.addColorStop(0.35, 'rgba(255, 252, 244, 0.06)');
    curve.addColorStop(1, 'rgba(40, 28, 18, 0.30)');
    ctx.fillStyle = curve;
    ctx.fillRect(x - w / 2, y - h * 0.5, w, h);
    ctx.restore();
    if (cross) {
        ctx.fillStyle = c.trim;
        ctx.fillRect(x - w * 0.07, y - h * 0.34, w * 0.14, h * 0.6);
        ctx.fillRect(x - w * 0.3, y - h * 0.2, w * 0.6, w * 0.14);
    }
}

function spear(ctx, x, yTop, yBottom, shaftColor, headColor, angle = 0) {
    ctx.save();
    ctx.translate(x, yBottom);
    ctx.rotate(angle);
    ctx.strokeStyle = shaftColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -(yBottom - yTop));
    ctx.stroke();
    // leaf head
    path(ctx, [[0, -(yBottom - yTop) - 4.2], [1.5, -(yBottom - yTop) - 1.2], [0, -(yBottom - yTop) + 0.6], [-1.5, -(yBottom - yTop) - 1.2]], headColor);
    ctx.restore();
}

function lance(ctx, x, y, angle, shaftColor, tipColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = shaftColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
    // pennon
    path(ctx, [[12, -0.6], [16.5, -1.6], [15.5, 0.6]], tipColor);
    path(ctx, [[16, 0], [20.5, -1.1], [20.5, 1.1]], tipColor);
    ctx.restore();
}

function bow(ctx, x, y, dir, c, drawn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.strokeStyle = c.leather;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(4.4, 0, 0, 9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 232, 214, 0.85)';
    ctx.lineWidth = 0.5;
    if (drawn) {
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(-3.2, 0);
        ctx.lineTo(0, 9);
        ctx.stroke();
        // arrow
        ctx.strokeStyle = c.leather;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-3.2, 0);
        ctx.lineTo(5.6, 0);
        ctx.stroke();
    } else {
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(0.8, 0);
        ctx.lineTo(0, 9);
        ctx.stroke();
    }
    ctx.restore();
}

function sword(ctx, x, y, angle, blade, hilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = hilt;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 1.6);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.fillStyle = blade;
    path(ctx, [[-0.8, 0], [0.8, 0], [0.7, -8.4], [0, -9.6], [-0.7, -8.4]], blade);
    ctx.fillStyle = hilt;
    ctx.fillRect(-1.8, 0, 3.6, 0.9);
    ctx.restore();
}

function legs(ctx, c, dir, stride, color, heavy) {
    const swing = Math.sin(stride) * 2.2;
    const w = heavy ? 3.4 : 3;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    // back leg
    ctx.beginPath();
    ctx.moveTo(-1.2, -12.4);
    ctx.lineTo(-1.2 - swing, -6.4);
    ctx.lineTo(-1.2 - swing * 1.4, -1.2);
    ctx.stroke();
    // front leg
    ctx.beginPath();
    ctx.moveTo(1.4, -12.4);
    ctx.lineTo(1.4 + swing, -6.4);
    ctx.lineTo(1.4 + swing * 1.4, -1.2);
    ctx.stroke();
    // boots
    ctx.fillStyle = c.leather;
    ctx.beginPath();
    ctx.moveTo(-3.4 - swing * 1.4, -1.6);
    ctx.lineTo(-1.2 - swing * 1.4, -1.6);
    ctx.lineTo(-1.2 - swing * 1.4, 0.2);
    ctx.lineTo(-4.2 - swing * 1.4, 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.6 + swing * 1.4, -1.6);
    ctx.lineTo(1.6 + swing * 1.4, -1.6);
    ctx.lineTo(1.6 + swing * 1.4, 0.2);
    ctx.lineTo(-1.4 + swing * 1.4, 0.2);
    ctx.closePath();
    ctx.fill();
}

// ------------------------------------------------------------------ figures

let _buf = null;
let _bctx = null;
function figureBuffer() {
    if (!_buf) {
        _buf = document.createElement('canvas');
        _buf.width = 192;
        _buf.height = 192;
        _bctx = _buf.getContext('2d');
    }
    return { buf: _buf, bctx: _bctx };
}

export function drawSoldier(out, opts) {
    const {
        x, y, scale = 1, side = 'crusader', type = 'swordsman',
        dir = 1, stride = 0, charge = 0,
    } = opts;
    const c = SIDES[side] || SIDES.crusader;

    // the figure is drawn into a buffer at higher resolution, then shaded and
    // composited, so every form gets a light side and a shadow side
    const { buf, bctx } = figureBuffer();
    const S = 2.6;
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, 192, 192);
    bctx.save();
    bctx.translate(96, 150);
    bctx.scale(S * dir * 0.9, S);
    bctx.lineJoin = 'round';
    const ctx = bctx;

    ellipse(ctx, 0, 0, 12, 3.6, 'rgba(90, 68, 44, 0.22)');

    const mounted = type === 'horsearcher' || type === 'raider' || type === 'knight';
    const isMail = side === 'crusader' && (type === 'swordsman' || type === 'knight');
    const isLamellar = side === 'ayyubid' && (type === 'spearman' || type === 'raider');
    const bodyColor = isMail || isLamellar ? c.coat : c.cloth;
    const hipY = -12.2;
    const shoulderY = -20.4;

    if (mounted) {
        // a horse carries a man: it is bigger than he is, so it is drawn larger
        ctx.save();
        const hscale = type === 'raider' ? 0.97 : 0.92;
        ctx.scale(hscale, hscale);
        horse(ctx, c, 1, stride, type);
        ctx.restore();
    } else {
        legs(ctx, c, 1, stride, bodyColor, isMail);
    }

    ctx.save();
    ctx.translate(0, mounted ? -12.2 : 0);
    if (mounted) riderLegs(ctx, c);

    // torso: broad at the shoulders, narrowing to the waist
    const torso = [[-5.2, shoulderY], [5.2, shoulderY], [3.9, hipY], [-3.9, hipY]];
    path(ctx, torso, bodyColor);
    // the body has a side: shaded back plane, lit front edge
    path(ctx, [[1.4, shoulderY], [5.2, shoulderY], [3.9, hipY], [1.0, hipY]], shade(bodyColor, -28));
    ctx.strokeStyle = 'rgba(255, 249, 234, 0.30)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-5.0, shoulderY + 0.5);
    ctx.lineTo(-3.8, hipY - 0.5);
    ctx.stroke();

    if (isLamellar) {
        // rows of plates across the coat
        ctx.strokeStyle = shade(c.coatDark, -12);
        ctx.lineWidth = 0.55;
        for (let yy = shoulderY + 1.8; yy < hipY; yy += 2) {
            const t = (yy - shoulderY) / (hipY - shoulderY);
            const hw = 5.2 + (3.9 - 5.2) * t;
            ctx.beginPath();
            ctx.moveTo(-hw + 0.4, yy);
            ctx.lineTo(hw - 0.4, yy);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(40, 30, 20, 0.16)';
        for (let yy = shoulderY + 3; yy < hipY; yy += 4) {
            const t = (yy - shoulderY) / (hipY - shoulderY);
            const hw = 5.2 + (3.9 - 5.2) * t;
            for (let xx = -hw + 1.4; xx < hw - 1; xx += 2.6) {
                ctx.beginPath();
                ctx.moveTo(xx, yy);
                ctx.lineTo(xx, yy + 2);
                ctx.stroke();
            }
        }
    } else if (isMail) {
        // mail rings: fine verticals and a few horizontals
        ctx.strokeStyle = shade(c.coatDark, -10);
        ctx.lineWidth = 0.45;
        for (let yy = shoulderY + 1.6; yy < hipY; yy += 1.6) {
            const t = (yy - shoulderY) / (hipY - shoulderY);
            const hw = 5.2 + (3.9 - 5.2) * t;
            ctx.beginPath();
            ctx.moveTo(-hw + 0.3, yy);
            ctx.lineTo(hw - 0.3, yy);
            ctx.stroke();
        }
    } else {
        // quilted lines
        ctx.strokeStyle = shade(c.coatDark, -6);
        ctx.lineWidth = 0.5;
        for (let yy = shoulderY + 2; yy < hipY; yy += 2.2) {
            const t = (yy - shoulderY) / (hipY - shoulderY);
            const hw = 5.2 + (3.9 - 5.2) * t;
            ctx.beginPath();
            ctx.moveTo(-hw + 0.4, yy);
            ctx.lineTo(hw - 0.4, yy);
            ctx.stroke();
        }
    }

    // surcoat over the mail for the knight, with the cross
    if (side === 'crusader' && type === 'knight') {
        path(ctx, [[-5, shoulderY + 0.4], [5, shoulderY + 0.4], [4.2, -9.4], [-4.2, -9.4]], c.cloth);
        ctx.fillStyle = c.trim;
        ctx.fillRect(-0.8, -19.6, 1.7, 9.8);
        ctx.fillRect(-3.1, -17.2, 6.4, 1.7);
    }

    // belt
    ctx.fillStyle = c.leather;
    ctx.fillRect(-4, hipY - 0.4, 8, 1.7);

    // arms: a sleeve from the shoulder to the hand
    const sleeve = (x1, y1, x2, y2, w = 2.2) => {
        ctx.strokeStyle = bodyColor;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        // hand
        ellipse(ctx, x2, y2, 1.15, 1.15, c.skin);
    };

    if (type === 'spearman') {
        // both hands on the shaft, shield on the left arm
        sleeve(-4.4, shoulderY + 1.2, -1.6, -15.4);
        sleeve(4.4, shoulderY + 1.2, 5.2, -17);
        spear(ctx, 5.6, -28, 0, '#8a6b45', c.metal);
        roundShield(ctx, c, -6.8, -14.8, 4.2);
        head(ctx, c, 0, shoulderY - 3.2, 'turban');
    } else if (type === 'archer') {
        sleeve(-4.4, shoulderY + 1.2, 3.4, -16.4);
        bow(ctx, 5.2, -16.2, 1, c, charge > 0.2);
        sleeve(4.2, shoulderY + 1.4, 1.6, -17.6, 1.8);
        // quiver at the hip
        ctx.save();
        ctx.rotate(-0.22);
        ctx.fillStyle = c.leather;
        ctx.fillRect(-7.4, -14.4, 2.4, 6.6);
        ctx.restore();
        head(ctx, c, 0, shoulderY - 3.2, 'cap');
    } else if (type === 'horsearcher') {
        // bow arm out along the horse's neck, string hand back at the ear
        sleeve(-4.4, shoulderY + 1.4, 2.2, -19.0, 2.0);
        ctx.save();
        ctx.translate(5.2, -18.4);
        ctx.rotate(-0.5);
        bow(ctx, 0, 0, 1, c, true);
        ctx.restore();
        sleeve(4.4, shoulderY + 1.4, 0.6, -20.2, 1.7);
        ctx.save();
        ctx.rotate(-0.3);
        ctx.fillStyle = c.leather;
        ctx.fillRect(-7.8, -15.2, 2.6, 7.2);
        ctx.fillStyle = shade(c.leather, -18);
        ctx.fillRect(-7.8, -15.2, 2.6, 1.2);
        ctx.restore();
        head(ctx, c, 0, shoulderY - 3.2, 'turban');
    } else if (type === 'raider') {
        // upright, sword up, round shield on the left arm
        sleeve(-4.4, shoulderY + 1.2, -7.0, -16.2);
        roundShield(ctx, c, -7.8, -12.4, 3.6);
        sleeve(4.4, shoulderY + 1.0, 7.0, -22.0);
        sword(ctx, 7.4, -22.4, -0.42, c.metal, c.leather);
        head(ctx, c, 0, shoulderY - 3.2, 'turban');
    } else if (type === 'swordsman') {
        sleeve(4.4, shoulderY + 1.2, 6.8, -20.6);
        sword(ctx, 7.2, -21, -0.35, c.metal, c.leather);
        sleeve(-4.4, shoulderY + 1.2, -6, -16.4);
        kiteShield(ctx, c, -7.4, -14.6, 7.6, 12.2, true);
        head(ctx, c, 0, shoulderY - 3.2, 'helm');
    } else if (type === 'longbowman') {
        sleeve(-4.4, shoulderY + 1.2, 3.6, -17);
        ctx.strokeStyle = c.leather;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(5.6, -28);
        ctx.quadraticCurveTo(9.2, -15.4, 5.6, -2.6);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(240, 232, 214, 0.8)';
        ctx.lineWidth = 0.45;
        ctx.beginPath();
        ctx.moveTo(5.6, -28);
        ctx.lineTo(4.3, -15.4);
        ctx.lineTo(5.6, -2.6);
        ctx.stroke();
        sleeve(4.2, shoulderY + 1.4, 2, -18.4, 1.8);
        head(ctx, c, 0, shoulderY - 3.2, 'cap');
    } else if (type === 'knight') {
        sleeve(2.8, shoulderY + 1.6, 5.6, -17.4);
        lance(ctx, 3.4, -17, charge > 0.4 ? -0.08 : -1.12, c.leather, c.trim);
        sleeve(-4.4, shoulderY + 1.2, -6.2, -16.6);
        kiteShield(ctx, c, -7.8, -11.4, 7.0, 11.2, true);
        head(ctx, c, 0, shoulderY - 3.2, 'helm');
    }

    ctx.restore();
    ctx.restore();

    // directional light: warm from the upper left, shadow falling to the lower right
    bctx.restore();
    bctx.globalCompositeOperation = 'source-atop';
    const lightGrad = bctx.createLinearGradient(38, 34, 162, 172);
    lightGrad.addColorStop(0, 'rgba(255, 249, 232, 0.34)');
    lightGrad.addColorStop(0.34, 'rgba(255, 249, 232, 0.04)');
    lightGrad.addColorStop(1, 'rgba(38, 25, 16, 0.44)');
    bctx.fillStyle = lightGrad;
    bctx.fillRect(0, 0, 192, 192);
    bctx.globalCompositeOperation = 'source-over';

    out.save();
    out.translate(x, y);
    // a few degrees off square, so the body shows a side rather than a flat card
    out.transform((scale / S) * dir * 0.9, 0, 0, scale / S, 0, 0);
    out.shadowColor = 'rgba(56, 38, 22, 0.30)';
    out.shadowBlur = 5;
    out.shadowOffsetX = 3;
    out.shadowOffsetY = 2;
    out.drawImage(buf, -96, -150);
    out.restore();
}

// harness hook: the horse on its own, for checking its shape
export function horseOnly(ctx, side, moving) {
    horse(ctx, SIDES[side] || SIDES.crusader, 1, moving);
}
