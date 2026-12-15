# Worker proof sources and test status

- MPFB 2.0.18: https://github.com/makehumancommunity/mpfb2/releases/tag/v2.0.18 ; CC0 core asset license https://static.makehumancommunity.org/about/license.html . Blender and add-on source are not embedded.
- MakeHuman System Assets CC0: https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html . Body/rig, male skin, brown eyes, short hair, eyebrows, and shoes03.
- Harem trousers by MargaretToigo, CC0: https://static.makehumancommunity.org/assets/assetpacks/pants01.html . Neutral material substituted, fitted and simplified.
- Asymmetric Tunic and Sash by DredNicolson, CC BY: https://static.makehumancommunity.org/assets/assetpacks/shirts03.html ; source `.mhclo` confirms creator and CCBY. Tunic mesh fitted to the worker, retextured in plain linen, simplified and posed. Record exact license version if available before shipping; preserve the creator name, pack URL and modification notice.
- Motion check made locally. One diagnostic loop, not an Adobe animation or final work cycle. The full mesh was loaded and animated in Chrome at 390px; this is not castle integration.
- Source workspace under /tmp/sal-model: worker-probe.py, worker-render.py, worker-export.py, worker-motion.py, worker-crowd-lod.py, worker-texture.py; corresponding `*.glb` files. Browser probe under /tmp/fbx-sal, `worker-bench.html`, `worker-vat.html`, `crate-vat.js`.
- In the simple 100-character local Chrome software comparison, the lower-detail vertex animation texture path used 9 draws and ~412,300 tris vs 11 draws and ~428,600 tris for existing instancing. Median frame times ~367 vs ~267 ms, not handset FPS. A single 24-frame clip needs 2.8 MiB runtime animation textures before compression. High-detail clones ruled out.
- Two military roles not tested/integrated. Work does not change b18-audio2 or the old live link.
