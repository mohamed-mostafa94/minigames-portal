// Original torch sprite and spill. These replace the old textures on the same two passes.
// No external image, no animated texture upload, and no additional dynamic lights.
export function makeTorchTextures(THREE) {
    function texture(draw) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        draw(canvas.getContext('2d'));
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        return map;
    }
    const flame = texture(ctx => {
        const halo = ctx.createRadialGradient(32, 42, 1, 32, 42, 22);
        halo.addColorStop(0, 'rgba(255,140,36,.27)');
        halo.addColorStop(1, 'rgba(255,90,18,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, 64, 64);
        const body = ctx.createLinearGradient(0, 8, 0, 55);
        body.addColorStop(0, 'rgba(255,126,45,0)');
        body.addColorStop(.22, 'rgba(255,144,48,.68)');
        body.addColorStop(.60, 'rgba(255,162,61,.98)');
        body.addColorStop(.88, 'rgba(255,205,99,1)');
        body.addColorStop(1, 'rgba(230,72,20,0)');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(31, 55);
        ctx.bezierCurveTo(13, 52, 13, 38, 23, 27);
        ctx.bezierCurveTo(23, 39, 27, 39, 29, 32);
        ctx.bezierCurveTo(36, 22, 25, 19, 36, 5);
        ctx.bezierCurveTo(33, 22, 48, 24, 42, 40);
        ctx.bezierCurveTo(47, 36, 48, 31, 48, 26);
        ctx.bezierCurveTo(54, 48, 44, 55, 31, 55);
        ctx.fill();
        const core = ctx.createLinearGradient(0, 23, 0, 52);
        core.addColorStop(0, 'rgba(255,212,115,0)');
        core.addColorStop(.55, 'rgba(255,232,147,.9)');
        core.addColorStop(.84, 'rgba(255,248,208,1)');
        core.addColorStop(1, 'rgba(245,127,36,.3)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.moveTo(32, 53);
        ctx.bezierCurveTo(21, 52, 23, 42, 29, 37);
        ctx.bezierCurveTo(36, 31, 34, 28, 34, 23);
        ctx.bezierCurveTo(42, 36, 40, 47, 37, 50);
        ctx.quadraticCurveTo(36, 52, 32, 53);
        ctx.fill();
    });
    const spill = texture(ctx => {
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255,202,126,.5)');
        gradient.addColorStop(.28, 'rgba(255,159,76,.35)');
        gradient.addColorStop(.65, 'rgba(226,103,35,.12)');
        gradient.addColorStop(1, 'rgba(224,82,20,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
    });
    return [flame, spill];
}

export function nearestTorchIndices(spots, count, selected, distances, x, z) {
    selected.fill(-1);
    distances.fill(Infinity);
    for (let i = 0; i < spots.length; ++i) {
        const spot = spots[i];
        const d = Math.abs(spot.x - x) + Math.abs(spot.z - z);
        for (let slot = 0; slot < count; ++slot) {
            if (d >= distances[slot]) continue;
            for (let j = count - 1; j > slot; --j) {
                selected[j] = selected[j - 1];
                distances[j] = distances[j - 1];
            }
            selected[slot] = i;
            distances[slot] = d;
            break;
        }
    }
}
