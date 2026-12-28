import {makeVictoryAudio} from './victory-audio.js';
import {chapterVideo,preludeVideo,quietFilm,troopVoice} from './story-media.js';
import {makeTorchTextures,nearestTorchIndices} from './stage-fire-art.js';
import {makeAdvisor} from './advisor.js';
import {LESSON_LANGS,LESSON_COPY,LESSON_UI} from './classic-lesson-copy.js?v=b225';
import {enginePreview,fullTowerMix} from './engine-preview.js';
import {sealedInterior} from './draft.js';
import {auditGroundedDraft} from './grounded-audit.js';
import {confirmLocalDraft,checkpointLocalPiece,stopLocalDraft} from './local-checkpoint.js';
import {openAutoPerimeter} from './auto-perimeter-ui.js?v=b228';
import {FULL_GAME} from './full-game.js';
import { makeBanners } from './battle-banners.js?v=b208';
import { BRIEFING_AR } from './battle-briefings.js?v=b209';
import { readPerimeterGrid, showPerimeterGrid } from './perimeter-local.js';
import {storyOpening} from './story-openings.js';
import {coastalOpening} from './story-coastal-opening.js';
import {createEgyptHarborIntro,alexandriaProfile} from './egypt-harbor-intro.js';
import {arabicStoryTracks,playArabicStory} from './story-arabic-narration.js';
import {makeSyriaFort,stageSyriaMarch} from './story-syria-march.js';
import {storyCampTents} from './story-camp-tents.js';
import {guestOffers,guestSnapshot,practiceOffers} from './test-online.js';
import {ARENA,mirrorArenaSnapshot,closestPublished} from './arena-layout.js';
import {commanderIds,commanderPortrait,readPortrait,setPortrait,portraitSource,importPortrait} from './commander-portrait.js';
import {makeWaterStage,stepWaterStage,WATER_FEATURE} from './hattin-water-stage.js';
import {makeTestLive,publicCastle} from './test-live-online.js';
import {makeLiveDuel,liveSearch} from './live-duel.js?v=b221';
import {makeTestGoogle} from './test-google.js';
import {storyFormation} from './story-formation.js';
import {legacyCapturePlan,commitLegacyCapture} from './legacy-capture.js';
import {storyOpeningTrial,storyArmy} from './story-scale-profiles.js?v=b212';
import { UTILITY_TRACK, utilityTier } from './district-utility.js';
import { FORTIFICATIONS, fortificationTier } from './district-fortifications.js';
import {DISTRICT_KINDS,districtRoadNetwork} from './district-layout.js';
import {streetEnvelope,snappedPlot,auditWholeDistrict,planWholeDistrict,keepsLocalExit,applyStreetRows} from './street-layout.js?v=whole1';
import {makeReviewBuilding} from './building-choice.js';
import {makeGranary} from './district-granary.js';
import { WORKSHOPS,workshopWing } from './district-workshops.js';
import {fieldShares} from './field-mix.js';
import { campaignWaveDue, campaignWaveSize } from './wave-balance.js?v=b207-waves';

import { makeReserve, enlist, deployNext, elimination } from './reserve.js';
// صلاح الدين: ابنِ قلعتك. The castle game: a keep, peasants round the fire, workshops whose men
// walk every load from the work to the store, walls of fired brick, and a computer lord across
// the river who builds the same way and comes for you.
import * as THREE from '../three.module.js?v=b11dec-a';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import * as W from './world.js?v=b228';
import { createCrowd, createHerds } from './crowd.js?v=b101';
import { makeBuilding, makeGranaryStock, materials, setStock, releaseBuildingAssets } from './models.js?v=b229';
const SIEGE = ['mangonel', 'springald', 'ballista'];
const BREACH = ['ram', 'ladder', 'siegetower'];
const NEWT = ['cav', 'slinger', 'naft', 'assassin'];
import { DEF, RES, FOODS, WEAPONS, STORE_OF, CATS, TROOPS, SIDES, TAX } from './defs.js?v=b91';
import * as SND from './sound.js?v=b36';
import { createHeroes } from './hero.js?v=b106b';
import * as PR from './progress.js?v=b228';
import {parseEntryPage, entryLabel, entrySaveKey, entryURL, entryHandled, stageEntry, takeEntry, markEntrySeen} from './first-entry.js?v=b228';
import * as ON from './online.js?v=b72';
import { guard as makeCastleGuard } from './castle-guard.js?v=b138-guard-local1';
import { createFish, createFlocks, graze, boatModel, shipModel, createWeather, cityModel, createDust, createBeasts } from './life.js?v=b91';
import { makeHattinScene, TRACKS } from './story-hattin.js?v=b232';
import { makeHattinEnding } from './story-ending.js?v=2';
import { campaignProgress,routeCopy,CHAPTERS,MAIN,BONUS } from './history-route.js';
import { BOOK_SVG,bookCopy,voiceTrack,splitCaptions } from './campaign-book.js?v=b232';
import { HISTORIC_FIGHTS, fightLine } from './history-fights.js';
import { ROAD_TO_HATTIN,EPISODES_1179 } from './road-to-hattin.js';
import { fordStonework } from './jacobs-ford-scene.js';
import {JERUSALEM_PILOT as JP, selectedJerusalemUnits as jSelected, eligibleJerusalemUnit as jLive} from './jerusalem-field-pilot.js';
import {formationMembers} from './jerusalem-formation-members.js';
import { makeJerusalem1187 } from './jerusalem-1187.js';
import { makeProloguePlaces } from './prologue-places.js';
import { CAMPAIGN_AUDIO,CAMPAIGN_EXTRA_AUDIO } from './campaign-audio.js';
import { chapterCopy } from './later-chapters.js';
import { HATTIN_PROFILES, hattinAi, storyGrade, storyCounts, buildStoryFort, deployStory } from './story-army.js?v=roster-review';
import { L, LANG, LANGS, setLang, paint, dir as textDir } from './i18n.js?v=reminder-handset-review';
import {MORE_COPY} from './extra-copy.js';
function AE(ar,en){return LANG==='ar'?ar:LANG==='en'?en:(MORE_COPY[en]?.[LANG]||en);}

function sideName(sd) { if(S.raid?.testGuest&&!S.raid.localDefense&&sd?.matchName)return sd.matchName; return sd && sd.leader ? L('ld_' + sd.leader) : L('l_' + (sd ? sd.style : 'cr')); }
const bn = k => k === 'worship' ? L(S.sides[0] && S.sides[0].style === 'cr' ? 'b_church' : 'b_mosque') : L('b_' + k), rn = r => L('r_' + r), tn = t => L(STORY&&t==='lord'?'hattinLeader':STORY&&t==='assassin'?'hattinScout':'tr_'+t), lordOf = st => L('l_' + st);
const infoOf = k => { const v = L('i_' + k); return v === 'i_' + k ? '' : v; };

const BUILD = 'b231-languages';

window.__BUILD = BUILD;
const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
let appBackgrounded=false;
const PRIVATE_TEST_APP=FULL_GAME;   // Test 228: the app and the website run the same full game
const entryPage=parseEntryPage(location.origin,q,location.hash);
const isolatedEntry=!!entryPage.practice||entryPage.landing;
const practiceKey=entrySaveKey(entryPage.practice);
const onboardingKey=key=>practiceKey?`${practiceKey}:${key}`:key;
// Test 227: the online system (account, castle publication, rooms, live duels) was built only inside the
// private Test app, so the website and any other build had no online play and no rooms at all.
const testLive=makeTestLive({storage:{getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)}});
// Test 229: the Google session and the chosen account lane lived in sessionStorage, which the app loses every time
// it is closed, so the player had to sign in again on every launch. Both are kept on the device now.
const testGoogle=makeTestGoogle({storage:localStorage});
const liveDuel=makeLiveDuel();
const googleMode=()=>testGoogle?.available()&&localStorage.getItem('saladin-test-lane')==='google';
const testService=()=>googleMode()?testGoogle:testLive;
// Retire the former Online shortcut without opening or writing the saved simulator castle.
const legacyPracticeLink=PRIVATE_TEST_APP&&q.getAll('mode').includes('ai-practice');
if(legacyPracticeLink){
    for(const k of [...q.keys()])if(k!=='lang')q.delete(k);
    q.set('nointro','1');try{sessionStorage.setItem('introSeen','1');history.replaceState(null,'',location.pathname+'?'+q);}catch{}
}
const STORY_CHAPTER=PRIVATE_TEST_APP?q.get('story'):null;
const JERUSALEM=STORY_CHAPTER==='jerusalem';
const PROLOGUE=STORY_CHAPTER==='prologue';
const LATER_STORY = CHAPTERS.includes(STORY_CHAPTER)&&!['prologue','hattin','jerusalem'].includes(STORY_CHAPTER);
const STORY=CHAPTERS.includes(STORY_CHAPTER);
const historyProgress=campaignProgress(()=>['localStorage','sessionStorage'].flatMap(k=>{try{return [window[k]];}catch{return [];}}));
const route=key=>routeCopy(LANG,key);
if(JERUSALEM||LATER_STORY)document.body.classList.add('history-jerusalem');
const STORY_STANDALONE=STORY&&q.has('standalone');
const STORY_HANDOFF=STORY;
if(STORY)document.body.classList.add('hattin-mode');
const RESERVE_ONLY = !STORY&&q.get('mode') === 'reserves';
const TEST_HOME=PRIVATE_TEST_APP&&!STORY&&!RESERVE_ONLY&&q.has('oncastle')&&!q.has('mode');
const TEST_DEFENSE=TEST_HOME&&q.has('defense');
const ADVISOR_TEST=PRIVATE_TEST_APP&&!STORY&&!q.has('mode')&&!q.has('oncastle')&&q.has('train')&&q.has('advisor')&&LANG==='ar';
const ADVISOR_SAVE='saladin-advisor-rehearsal-1';
let advisorUI=null;
const TEST_HOME_SAVE='saladin-test-online-castle-1',TEST_ARENA_SAVE='saladin-test-online-arena-1';
const testSlotKey=map=>map===ARENA?TEST_ARENA_SAVE:TEST_HOME_SAVE;
const CORE_BUILD_REACH=70, GREEN_TEST_BUILD_REACH=112;
let testCastlePlaced=false;
const TEST_FIELD_MIX=PRIVATE_TEST_APP&&!STORY&&!RESERVE_ONLY&&!q.has('online')&&(!q.has('oncastle')||TEST_HOME)&&!q.has('raid')&&q.get('mode')!=='raid';
const TEST_SECTIONS=PRIVATE_TEST_APP&&!STORY&&!q.has('online')&&!q.has('oncastle')&&!q.has('raid')&&q.get('mode')!=='raid';
const LEGACY_TEST_TROOP_ART=PRIVATE_TEST_APP&&!q.has('online')&&!q.has('oncastle')&&!q.has('raid');
// The same troop art can be selected for the private home castle. Raid and production remain out of scope.
const HOME_TEST_TROOP_ART=TEST_HOME&&!TEST_DEFENSE&&!q.has('online')&&!q.has('raid');
const TEST_TROOP_ART=LEGACY_TEST_TROOP_ART||HOME_TEST_TROOP_ART;
let troopMounts=null,troopFoot=null,troopArtState='off',homeArtFallback=false;
if (RESERVE_ONLY) document.body.classList.add('reserve-only');
const reserveText = (ar, en) => AE(ar,en);
// every figure on the field stands for a company of men: the counts the player reads are men
const MEN = RESERVE_ONLY ? 1 : 50;
const menN = n => (Math.max(0, Math.round(n)) * MEN).toLocaleString('en-US');
let fpsCap = 30;

// ---------------------------------------------------------------- renderer and scene
// Numeric-only diagnostic markers, consumed locally by the test shell.
function renderProbe() {}
const probeContactBattles = new WeakSet();
let lastSlowProbe = -Infinity, battleStartWall = -Infinity, contactWall = -Infinity;
let prevFrameMs = 0, prevSteps = 0, prevSimMs = 0, prevPrepMs = 0, prevRenderMs = 0, prevMeasured = false;
addEventListener('visibilitychange', () => { prevMeasured = false; });
let lastPanProbe = -Infinity, probeNewGeometry = 0, probeNewTexture = 0;
function probePan(now, dx, dz) {
    if (!S.sides[0] || document.hidden || now-lastPanProbe<1500 || Math.abs(dx)+Math.abs(dz)<0.01) return;
    lastPanProbe=now;
    renderProbe('PAN', [now,S.t,S.battle?.n||0,cam.tx,cam.tz,cam.dist,dx*100,dz*100]);
}
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// the film look kept, with the colour brought back: ACES alone washes everything toward grey, so the
// tone map adds saturation back after it and a touch of contrast (deep shadows, rich greens, warm stone)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
        vec3 c = ACESFilmicToneMapping( color );
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = max( vec3( 0.0 ), mix( vec3( l ), c, 1.16 ) );
        c = pow( c, vec3( 1.06 ) );
        return clamp( c, 0.0, 1.0 );
    }`);
renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.24;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
let loadSaveFence = false, loadPrepared = false;
let recovery = 0, recoveryAttempts = 0, recoveryLostAt = null;
// Lower the GPU budget only after genuine context loss. This is a session flag, not a saved-game preference.
let recoveryGraphics = false;
try { recoveryGraphics = sessionStorage.getItem('saladin-graphics-safe-v1') === '1'; } catch (_) {}
function rememberRecoveryGraphics() {
    recoveryGraphics = true;
    try { sessionStorage.setItem('saladin-graphics-safe-v1', '1'); } catch (_) {}
}
function applyRecoveryGraphics() {
    if (!recoveryGraphics) return;
    renderer.setPixelRatio(Math.min(0.85, renderer.getPixelRatio()));
    renderer.shadowMap.enabled = false;
}

function recoveryScreen(next, key) {
    recovery = next;
    $('render-recovery-status').textContent = L(key);
    $('render-recovery-resume').hidden = next !== 3;
    $('render-recovery').hidden = false;
    $(next === 3 ? 'render-recovery-resume' : 'render-recovery-menu').focus();
}
function noteBattlefieldLoss(now){
    if(recoveryLostAt!==null)return;
    recoveryLostAt=now;
    renderProbe('LOST',[now]);
    rememberRecoveryGraphics();
    recoveryScreen(1,'graphicsLost');
}
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();noteBattlefieldLoss(performance.now());});
renderer.domElement.addEventListener('webglcontextrestored', () => {
    renderProbe('RESTORE', [performance.now()]);
    if (recoveryLostAt!==null) {
        recoveryLostAt=null;recovery = 2; recoveryAttempts = 0;
        try { applyRecoveryGraphics(); } catch (_) {}
    }
});
$('render-recovery-resume').onclick = () => {
    if (recovery === 3) { recovery = 0; $('render-recovery').hidden = true; }
};
$('render-recovery-menu').onclick = () => {
    if(entryPage.practice){leaveEntryPractice(false);return;}
    // Keep the save fence up during pagehide. Remove automatic jumps back into the failed view.
    try { for (const key of ['loadsave','resume','castlego','raid','qbgo']) sessionStorage.removeItem(key); sessionStorage.setItem('introSeen','1'); } catch (_) {}
    const u = new URL(location.href); u.search = ''; u.hash = ''; location.replace(u.href);
};
const scene = new THREE.Scene();
const FOG = new THREE.Color('#cfc6ad');
scene.fog = new THREE.Fog(FOG, 110, 300);
scene.background = FOG;
// a phone looks less far (the far zoom over the whole map uploaded thousands of models at once in the middle
// of a battle: renders of 5–7 s, the memory past 700 MB, and Android closed the game)
const PHONE_VIEW = matchMedia('(pointer: coarse)').matches;
const MAX_DIST = PHONE_VIEW ? 118 : 200;
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, PHONE_VIEW ? 340 : 700);

// light: a warm afternoon sun from the west, a cool sky, warm bounce off the ground
const SUN_DIR = new THREE.Vector3(-0.62, 0.62, 0.32).normalize();
scene.add(new THREE.HemisphereLight('#d4e2ee', '#8a7a58', 0.62));
const sun = new THREE.DirectionalLight('#ffe7c8', 2.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#b8c8d8', 0.25); fill.position.set(40, 30, -30); scene.add(fill);
const fieldBanners = makeBanners(scene);
const BANNER_HUE = { ay: '#3f8a4d', cr: '#b8352a' };
function bannerColor(side) { const st = S.sides[side]?.style || (side ? 'cr' : 'ay'), mine = S.sides[0]?.style; return side !== 0 && st === mine ? (st === 'ay' ? BANNER_HUE.cr : BANNER_HUE.ay) : (BANNER_HUE[st] || '#8a7a5a'); }

function skyDome() {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#5b84a8'); g.addColorStop(0.35, '#91aec4'); g.addColorStop(0.5, '#c9cfc6'); g.addColorStop(0.56, '#d8cdb2'); g.addColorStop(1, '#cfc6ad');
    x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.renderOrder = -10;
    return m;
}
const sky = skyDome();
scene.add(sky);

// ---------------------------------------------------------------- the land
const terrain = await W.buildTerrain();
scene.add(terrain);
await W.loadStep(0.76);
const water = W.buildWater({clearShallows:!STORY});
scene.add(water);
W.plantTrees();
await W.loadStep(0.8);
const forest = await W.buildForest(W.trees);
scene.add(forest);
scene.add(W.buildScatter());
await W.loadStep(0.84);
// the city and the ships on a named field
const harbour = [];
let cityObj = null;
if (W.CFG.cityAt) {
    const c = W.CFG.cityAt;
    const siteGround=(x,z)=>W.groundHeight(c.x+x,c.z+z);
    const city = cityObj = JERUSALEM ? makeJerusalem1187(c.w,c.d,siteGround) : cityModel(W.CFG.city,c.w,c.d,siteGround,STORY,W.CFG.cityHolder||null);
    city.position.set(c.x, 0, c.z); scene.add(city);
}
if (W.CFG.sea !== undefined) for (const [x, z, r] of [[-126, -30, 0.4], [-134, 20, 2.2], [-122, 70, 1.2], [-140, -90, 2.8]]) {
    const s = boatModel(); s.scale.setScalar(2.6); s.position.set(x, W.WATER_Y - 0.3, z); s.rotation.y = r; scene.add(s); harbour.push(s);
}
await W.loadStep(0.87);
const crowd = createCrowd(scene, (type, args) => renderProbe(type, [performance.now(), ...args]));
const heroes = createHeroes(scene);
function startTroopArt(){
 if(!TEST_TROOP_ART||troopArtState!=='off'||homeArtFallback||recoveryGraphics||pref('quality','high')==='low'||!renderer.capabilities.isWebGL2)return;
 troopArtState='loading';
 (async()=>{const foot=await import('./soldier-field-atlas.js');troopFoot=await foot.makeFieldLooks(scene,renderer,true,true,true,93,true);
 const mounts=await import('./cavalry-atlas.js');troopMounts=await mounts.makeLiveMounts(scene,renderer,true,true,true);troopArtState='ready';})().catch(e=>{troopArtState='fallback';console.warn('Test troop art fallback',String(e));});
}
{ const iv = setInterval(() => { if (heroes.ready) { clearInterval(iv); heroes.warm(renderer, camera); } }, 1000); }
const fishes = createFish(scene, W);
const beasts = createBeasts(scene);
await W.loadStep(0.9);
const weather = createWeather(scene);
const dustStorm = createDust(scene);
let stormK = 0, stormT = 90 + Math.random() * 60, stormLeft = 0;
const SAND = new THREE.Color('#c9a878');
const sheep = [], camels = [];
const MAT = materials();

// land beyond the edge, so the view never runs off into empty sky
{
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#a99a6c'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60},${85 + Math.random() * 50},${50 + Math.random() * 30},0.35)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.colorSpace = THREE.SRGBColorSpace;
    const sh = new THREE.Shape([new THREE.Vector2(-800, -800), new THREE.Vector2(800, -800), new THREE.Vector2(800, 800), new THREE.Vector2(-800, 800)]);
    const HB = W.HALF - 1; sh.holes.push(new THREE.Path([new THREE.Vector2(-HB, -HB), new THREE.Vector2(-HB, HB), new THREE.Vector2(HB, HB), new THREE.Vector2(HB, -HB)]));
    const og = new THREE.ShapeGeometry(sh);
    const uv = og.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 800) / 1600, (uv.getY(i) + 800) / 1600);
    const outer = new THREE.Mesh(og, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.2; outer.receiveShadow = true; outer.renderOrder = -1;
    scene.add(outer);
}
// the day turns slowly (eight minutes) and never too dark to play; the year turns every twenty
const SEASON_TINT = [['#ffffff'], ['#f2e6a8'], ['#ffaa55'], ['#d6dccc']];
let seasonI = -1, nightK = 0;
// ---------------------------------------------------------------- torches at night
// every building gets a torch on a post by its door and the keep and towers a brazier; after dusk the
// flames burn, the nearest ones throw real light, and each casts a warm pool on the ground
const TORCH_MAX = 700;
const [flameTex, torchGlowTex] = makeTorchTextures(THREE);
const torchPoleGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.4, 5); torchPoleGeo.translate(0, 1.2, 0);
const torchPoles = new THREE.InstancedMesh(torchPoleGeo, new THREE.MeshStandardMaterial({ color: '#4a3422', roughness: 1 }), TORCH_MAX);
torchPoles.count = 0; torchPoles.frustumCulled = false; scene.add(torchPoles);
const flamePos = new Float32Array(TORCH_MAX * 3), flameGeo = new THREE.BufferGeometry(); flameGeo.setAttribute('position', new THREE.BufferAttribute(flamePos, 3));
const flames = new THREE.Points(flameGeo, new THREE.PointsMaterial({ map: flameTex, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
flames.frustumCulled = false; scene.add(flames);
const glowGeo = new THREE.PlaneGeometry(1, 1); glowGeo.rotateX(-Math.PI / 2);
const glows = new THREE.InstancedMesh(glowGeo, new THREE.MeshBasicMaterial({ map: torchGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), TORCH_MAX);
glows.count = 0; glows.frustumCulled = false; glows.renderOrder = 2; scene.add(glows);
const torchLights = [];
// three real lights at most, and none on the low picture setting, so the phone does not pay for them by day
if ((() => { try { return localStorage.getItem('quality') !== 'low'; } catch (e) { return true; } })()) for (let i = 0; i < 3; i++) { const l = new THREE.PointLight('#ffb060', 0, 22, 1.6); scene.add(l); torchLights.push(l); }
const nearestTorches = new Int32Array(torchLights.length);
const torchDistances = new Float64Array(torchLights.length);
let torchDirty = true, torchList = [], torchT = 0, lastTorchX = NaN, lastTorchZ = NaN;
function torchSpots() {
    const out = [];
    for (const b of S.buildings) {
        if (!b.alive || b.rise < 1 || b.def.moat || b.kind === 'campfire' || b.kind === 'farm' || b.kind === 'garden') continue;
        if (b.kind === 'wall' && (b.id % 4)) continue;
        const hx = b.def.w * W.CELL / 2, hz = b.def.d * W.CELL / 2;
        const tall = b.kind === 'keep' || b.kind === 'tower';
        const x = b.x + (tall ? 0 : hx + 0.3), z = b.z + (tall ? hz + 0.6 : hz + 0.3);
        out.push({ x, z, y: W.groundHeight(x, z), top: tall ? (b.kind === 'keep' ? 3 : 2.6) : 2.4, big: tall });
        if (b.kind === 'keep') out.push({ x: b.x - hx - 0.6, z: b.z + hz + 0.6, y: W.groundHeight(b.x - hx, b.z + hz), top: 2.4 });
    }
    return out.slice(0, TORCH_MAX);
}
const _tm = new THREE.Matrix4();
function torchesTick(dt) {
    torchT -= dt;
    if (torchT <= 0 || torchDirty) {
        torchT = 2; torchDirty = false; torchList = torchSpots();
        lastTorchX = lastTorchZ = NaN;
        torchList.forEach((t, i) => {
            _tm.makeTranslation(t.x, t.y, t.z); torchPoles.setMatrixAt(i, _tm);
            flamePos[i * 3] = t.x; flamePos[i * 3 + 1] = t.y + t.top + 0.15; flamePos[i * 3 + 2] = t.z;
            const r = t.big ? 13 : 9; _tm.makeScale(r, 1, r).setPosition(t.x, t.y + 0.08, t.z); glows.setMatrixAt(i, _tm);
        });
        torchPoles.count = glows.count = torchList.length; flameGeo.setDrawRange(0, torchList.length);
        torchPoles.instanceMatrix.needsUpdate = glows.instanceMatrix.needsUpdate = flameGeo.attributes.position.needsUpdate = true;
    }
    const on = Math.max(0, Math.min(1, (nightK - 0.1) / 0.4));
    flames.material.opacity = on * (0.85 + Math.sin(clock * 13) * 0.08);
    flames.material.size = 1.65 + Math.sin(clock * 9.3) * 0.17;
    glows.material.opacity = on * (0.8 + Math.sin(clock * 11.8) * 0.08);
    flames.visible = glows.visible = on > 0.01;
    // the torches nearest the middle of the view throw real light
    if (on > 0.01 && torchLights.length) {
        if (cam.tx !== lastTorchX || cam.tz !== lastTorchZ) {
            nearestTorchIndices(torchList, torchLights.length, nearestTorches, torchDistances, cam.tx, cam.tz);
            lastTorchX = cam.tx; lastTorchZ = cam.tz;
        }
        for (let i = 0; i < torchLights.length; i++) {
            const l = torchLights[i], t = torchList[nearestTorches[i]];
            if (!t) { l.intensity = 0; continue; }
            const phase = t.x * .71 + t.z * 1.29;
            l.position.set(t.x, t.y + t.top + .6, t.z);
            l.intensity = on * (14 + Math.sin(clock * 11 + phase) * 1.9 + Math.sin(clock * 17 + phase) * .6);
        }
    } else for (const l of torchLights) l.intensity = 0;
}
const hemiLight = scene.children.find(o => o.isHemisphereLight);
let battleGlow = 0; const SUN_GOLD = new THREE.Color('#ffbe73');
const SUN_DAY = new THREE.Color('#ffe7c8'), SUN_DUSK = new THREE.Color('#ff9a5a'), SUN_NIGHT = new THREE.Color('#8aa0d8');
const FOG_DAY = new THREE.Color(FOG), FOG_NIGHT = new THREE.Color('#5a6478');
function seasonTick(dt) {
    if (!S.sides[0]) return;
    // a long day and a short night: four fifths of the turn the sun is up, the night only gives the feeling
    const day = STORY ? .42 : ((S.t + 80) / 480) % 1;   // every game opens in the bright morning, not at a dim dawn
    const h = day < 0.82 ? Math.sin(day / 0.82 * Math.PI) : -Math.sin((day - 0.82) / 0.18 * Math.PI) * 0.75;
    nightK = Math.max(0, Math.min(1, (0.18 - h) / 0.4));
    const lightK = 0.74 + 0.26 * Math.max(0, h);       // the night is dim, never dark
    sun.intensity = 2.9 * (0.5 + 0.5 * Math.max(0, h)) + 0.25;
    sun.color.copy(SUN_DAY).lerp(h < 0.25 ? (h < 0 ? SUN_NIGHT : SUN_DUSK) : SUN_DAY, h < 0.25 ? Math.min(1, (0.25 - h) * 3) : 0);
    // a battle is fought in a warmer, golden light (eases in and out, never at night)
    battleGlow += ((S.battle && !S.battle.pending ? 1 : 0) - battleGlow) * Math.min(1, dt * 0.5);
    if (battleGlow > 0.01 && h > 0) sun.color.lerp(SUN_GOLD, 0.38 * battleGlow);
    if (hemiLight) hemiLight.intensity = 0.62 * lightK + 0.1;
    scene.fog.color.copy(FOG_DAY).lerp(FOG_NIGHT, Math.max(0, -h) * 0.55);
    torchesTick(dt);
    scene.background = scene.fog.color;
    // the season: the foliage colour of the trees
    const si = STORY ? 1 : Math.floor(S.t / 300) % 4;
    if (si !== seasonI) {
        seasonI = si;
        const [a] = SEASON_TINT[si];
        for (const m of forest.userData.foliage || []) if (m.material && m.material.color) m.material.color.set(a);
        if (!STORY && S.t > 5) toast(L('season' + si));
    }
}

// ---------------------------------------------------------------- state
const S = { t: 0, speed: 1, paused: true, over: false, sides: [], buildings: [], people: [], deer: [], arrows: [], nextId: 1, msg: [],
    glory: 0, record: { won: 0, lost: 0, streak: 0, attackWins: 0 }, lv: { keep: 1, walls: 1, spear: 1, archer: 1, sword: 1, work: 1, lord: 1, armor: 1, horse: 1, fire: 1, siege: 1, drill: 1 },
    battle: null, battleN: 0, giftT: 90 };
// levels: the player's are bought with glory, the computer's grow with the battles fought
const MAXLV = 5;
// which level counts for which troop: horsemen ride on the horse line, engines on the siege line…
const LV_KEY = { cav: 'horse', mangonel: 'siege', springald: 'siege', ballista: 'siege', ram: 'siege', siegetower: 'siege', ladder: 'siege', naft: 'fire', slinger: 'archer', assassin: 'sword' };
function lvKey(k) { return LV_KEY[k] || k; }
// how hard the computer plays: when his first army comes, how big the waves are, how fast he arms, how tough his men are
const DIFF = {
    easy: { first: 600, gap: 240, size: 0.45, cap: 0.6, arms: 0.6, dmg: 0.8, hp: 0.8, qb: 0.7 },
    normal: { first: 420, gap: 160, size: 0.7, cap: 1, arms: 1, dmg: 1, hp: 1, qb: 1 },
    hard: { first: 300, gap: 110, size: 1.0, cap: 1.3, arms: 1.35, dmg: 1.15, hp: 1.15, qb: 1.3 }
};
let diffPick = (() => { try { return localStorage.getItem('diff') || 'normal'; } catch (e) { return 'normal'; } })();
function D() { return DIFF[S.diff] || DIFF.normal; }
function isFoe(side) { return side !== 0 && !sameTeam(side, 0); }
function diffRow(id) {
    return `<div class="langs diffrow" id="${id}">${['easy', 'normal', 'hard'].map(d => `<button data-diff="${d}" class="${diffPick === d ? 'on' : ''}">${L('df_' + d)}</button>`).join('')}</div><p class="note">${L('dfi_' + diffPick)}</p>`;
}
function wireDiff(box, redraw) { box.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { diffPick = b.dataset.diff; try { localStorage.setItem('diff', diffPick); } catch (e) { /* storage off */ } redraw(); }); }
function lvOf(side, key) { if(side===1&&S.raid?.visualLevels)return S.raid.visualLevels[lvKey(key)]||1; return side === 0 && !S.qb ? (S.lv[lvKey(key)] || 1) : side === 0 ? 1 : Math.min(MAXLV, 1 + Math.floor(S.battleN / 2)); }
function armorMul(side) { return 1 - 0.07 * (lvOf(side, 'armor') - 1); }
function drillMul(side) { return 1 + 0.05 * (lvOf(side, 'drill') - 1); }
function hpMul(side, key, per) { return 1 + per * (lvOf(side, key) - 1); }
function buildingMul(side, kind) { return kind === 'keep' ? hpMul(side, 'keep', 0.25) : /wall|gate|tower/.test(kind) ? hpMul(side, 'walls', 0.25) : kind==='shipyard'&&(side===0&&cityStreetRules()||side===1&&S.raid?.visualLevels) ? hpMul(side,'harborStrength',.15) : 1; }
function troopKey(p) { return p.role === 'lord' ? 'lord' : p.troop; }
// ---------------------------------------------------------------- the leaders' powers
// each leader has one power, used now and then: for a while his men strike harder, stand firmer, or
// fresh men arrive. The computer's leaders use theirs too.
const ABIL = {
    saladin: { ic: '🌙', dur: 15, cd: 70 }, nuraldin: { ic: '🏹', dur: 15, cd: 60 }, baybars: { ic: '🐎', dur: 15, cd: 60 }, qutuz: { ic: '🛡️', dur: 15, cd: 70 },
    richard: { ic: '🦁', dur: 15, cd: 65 }, philip: { ic: '🎯', dur: 15, cd: 60 }, barbarossa: { ic: '🔱', dur: 15, cd: 60 }, baldwin: { ic: '✝️', dur: 0, cd: 75 }
};
function leaderOf(side) { const sd = S.sides[side]; return sd ? sd.leader || (sd.style === 'ay' ? 'saladin' : 'richard') : null; }
function buffOn(side) { const sd = S.sides[side]; return sd && sd.buff && S.t < sd.buff.until ? sd.buff.id : null; }
function buffDmg(p) {
    const b = buffOn(p.side); if (!b) return 1;
    const tr = TROOPS[p.troop] || {};
    if (b === 'saladin') return 1.35;
    if (b === 'nuraldin') return tr.ranged ? 1.7 : 1;
    if (b === 'baybars') return tr.mounted ? 1.8 : 1;
    if (b === 'richard') return !tr.ranged && !tr.siege ? 1.5 : 1;
    if (b === 'philip') return tr.ranged || tr.siege ? 1.6 : 1;
    if (b === 'barbarossa') return p.troop === 'spear' ? 1.5 : 1;
    return 1;
}
function buffArmor(p) {
    const b = buffOn(p.side); if (!b) return 1;
    if (b === 'qutuz') return 0.6;
    if (b === 'barbarossa' && p.troop === 'spear') return 0.6;
    return 1;
}
function abilityLeft(side) { const sd = S.sides[side]; return Math.max(0, (sd.abilReady || 0) - S.t); }
function useAbility(side) {
    if(STORY&&(S.qb?.storyPending||S.qb?.historyFight))return false;
    const sd = S.sides[side], id = leaderOf(side), a = ABIL[id];
    if (!sd || !a || abilityLeft(side) > 0) return false;
    sd.abilReady = S.t + a.cd;
    if (side === 0 && !STORY&&!capturePractice&&!ADVISOR_TEST) PR.event('ability');
    const men = soldiersOf(side);
    if (id === 'baldwin') {
        const [rx, rz] = sd.rally || [sd.keep.x, sd.keep.z];
        for (let i = 0; i < 8; i++) { if (S.qb) qbRaise(side, 'spear', true); else { const p = addSoldier(side, 'spear', rx + (Math.random() - 0.5) * 8, rz + (Math.random() - 0.5) * 8); p.post = [p.x, p.z]; } }
    } else {
        sd.buff = { id, until: S.t + a.dur };
        if (id === 'saladin') for (const p of men) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
    }
    // a glow rises from his men where they stand
    for (let i = 0; i < Math.min(40, men.length); i++) { const p = men[(Math.random() * men.length) | 0]; puff(p.x, p.y + 1, p.z, 0.8, 1.2, 1.4, 1); }
    if (side === 0) floatBig(a.ic + ' ' + L('ab_' + id));
    else toast(a.ic + ' ' + L('abFoe', ldrName(id), L('ab_' + id)), true);
    return true;
}
function abilityAI(dt) {
    for (let s = 1; s < S.sides.length; s++) {
        const sd = S.sides[s];
        if (!sd || sd.out || abilityLeft(s) > 0) continue;
        if (!S.qb && !S.battle) continue;
        if (soldiersOf(s).length >= 12 && Math.random() < dt * 0.04) useAbility(s);
    }
}
// how far a bowman sees and shoots: less at night, in the rain and in a sandstorm (engines are not affected)
function viewK() { return Math.max(0.55, 1 - 0.22 * nightK - 0.12 * wetNow - 0.2 * stormK); }
// ---------------------------------------------------------------- the rules of the field (Test 208)
// each arm has the one it beats: the spear the horse, the horse the bow, the sword the spear, the arrow the
// unarmoured spearman. A blow from the side or the back hurts more; arrows from the hill fly further and
// harder; swordsmen and spearmen standing in ranks lock their shields against arrows; men fighting near their
// own leader fight harder. Nothing here changes who can hit whom, only how hard.
const COUNTER = { spear: { cav: 1.7 }, cav: { archer: 1.5, slinger: 1.5, naft: 1.5 }, sword: { spear: 1.3 }, archer: { spear: 1.25 }, slinger: { spear: 1.25 } };
const SHIELDED = { sword: 1, spear: 1, lord: 1 };
function hillGain(p, t) { return W.groundHeight(p.x, p.z) - W.groundHeight(t.x, t.z) > 1.2; }
function nearLeader(p) { const l = S.sides[p.side]?.lord; return !!(l && l !== p && !l.dead && !l.down && Math.abs(l.x - p.x) < 16 && Math.abs(l.z - p.z) < 16 && Math.hypot(l.x - p.x, l.z - p.z) < 16); }
function combatMul(p, t, ranged) {
    if (!t || t.kind || p.role === 'peasant') return { k: 1 };
    let k = COUNTER[p.troop]?.[t.troop] || 1, tag = k > 1 ? 'counter' : '';
    if (nearLeader(p)) k *= 1.15;
    if (ranged) {
        if (hillGain(p, t)) { k *= 1.25; tag = tag || 'hill'; }
        // the shield wall: a sword or spear man who stands (not walking) in ranks takes the arrow on his shield
        if (SHIELDED[t.troop] && !t.fig?.walk && (t.side !== 0 || formation === 'line')) { k *= 0.6; tag = 'shield'; }
        return { k, tag };
    }
    // where does the blow come from, seen from the man who takes it?
    const from = Math.atan2(p.x - t.x, p.z - t.z), off = Math.abs(Math.atan2(Math.sin(from - (t.rot || 0)), Math.cos(from - (t.rot || 0))));
    if (off > 2.2) { k *= 1.5; tag = 'rear'; } else if (off > 1.2) { k *= 1.25; tag = tag || 'flank'; }
    // the horse's charge: the first blow after a run lands with the weight of the horse, unless he rides
    // onto the points of spearmen who face him
    if (TROOPS[p.troop].mounted && (p.runUp || 0) > 1.2) { k *= (t.troop === 'spear' && off < 1.0) ? 0.9 : 1.9; tag = 'charge'; }
    return { k, tag };
}
const COMBAT_ICON = { counter: '⚔', rear: '⤵', flank: '↪', charge: '⚡', hill: '⛰', shield: '🛡' };
// 24 Dec 2026: he did not want the little sword/shield icons over the men; the rules stay, the icons are gone
function combatMark() {}
// at the start of a battle, one line on what beats the arm the enemy has most of
function counterHint(foes) {
    const n = {}; for (const p of foes) if (!p.dead && TROOPS[p.troop] && !TROOPS[p.troop].siege) n[p.troop] = (n[p.troop] || 0) + 1;
    const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0];
    const key = { cav: 'cntCav', archer: 'cntArcher', slinger: 'cntArcher', spear: 'cntSpear', sword: 'cntSword', naft: 'cntArcher' }[top];
    if (key) toast(L(key));
}
function dmgOf(p) { const tr = TROOPS[p.troop]; return tr.dmg * hpMul(p.side, troopKey(p), p.role === 'lord' ? 0.2 : 0.15) * (tr.ranged && stormK > 0.5 ? 0.6 : 1) * buffDmg(p) * (isFoe(p.side) ? D().dmg : 1); }
// more buildings of one kind work together: each one also works faster (+15% for every other one, up to +75%)
const crewN = {}; let crewT = -1;
function crewMul(p) {
    if (p.role !== 'worker' || !p.home) return 1;
    if (crewT !== S.t) { crewT = S.t; for (const k in crewN) delete crewN[k]; }
    const key = p.side + ':' + p.home.kind;
    if (crewN[key] === undefined) crewN[key] = S.buildings.filter(b => b.side === p.side && b.kind === p.home.kind && b.alive && b.rise >= 1).length;
    return Math.min(1.75, 1 + 0.15 * (crewN[key] - 1));
}
function workMul(side) { return 1 / hpMul(side, 'work', 0.12); }
const byId = new Map();
const ruins = new Set();
function newSide(id, style, ai) {
    const res = {};
    for (const k of Object.keys(RES)) res[k] = 0;
    Object.assign(res, { gold: 0, wood: 100, bricks: 40, iron: 10, bread: 40, spear: 4, bow: 2 });
    return { id, style, ai, res, popularity: 62, tax: ai ? 1 : 0, keep: null, fire: null, foodT: 0, armyT: 0, waveT: 0, lord: null, plan: 0, buildT: 0, rally: null, lost: false };
}

// ---------------------------------------------------------------- buildings
function footprintCells(i0, j0, w, d) {
    const out = [];
    for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) out.push([i, j]);
    return out;
}
// the big water (sea or river, the way across): a ship has nowhere to go on a fishing pond
let bigW = null;
function bigWater() {
    if (bigW) return bigW;
    const N = W.N, lab = new Int32Array(N * N).fill(-1), wet = k => W.flags[k] & (W.F_WATER | W.F_FORD);
    bigW = new Uint8Array(N * N);
    for (let s0 = 0; s0 < N * N; s0++) {
        if (!wet(s0) || lab[s0] >= 0) continue;
        const part = [s0], st = [s0]; lab[s0] = s0;
        while (st.length) {
            const k = st.pop(), i = k % N, j = (k / N) | 0;
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
                const q = W.idx(ii, jj); if (lab[q] < 0 && wet(q)) { lab[q] = s0; st.push(q); part.push(q); }
            }
        }
        if (part.length >= 1000) for (const k of part) bigW[k] = 1;
    }
    return bigW;
}
function centreOf(i0, j0, w, d) {
    return [-W.HALF + (i0 + w / 2) * W.CELL, -W.HALF + (j0 + d / 2) * W.CELL];
}
// why a building cannot stand here, or null when it can
// what can be set into a standing wall, replacing the pieces under it
const INWALL = new Set(['gate', 'tower', 'mangtower', 'volleytower', 'mangonel', 'ballista']);
const ON_WALL = new Set(['mangonel', 'ballista']);   // engines set on the wall stand on a stone bastion at the wall's height
function placeProblem(side, kind, i0, j0) {
    const def = DEF[kind];
    if (i0 < 1 || j0 < 1 || i0 + def.w > W.N - 1 || j0 + def.d > W.N - 1) return L('pOut');
    if(W.MAP===ARENA&&footprintCells(i0,j0,def.w,def.d).some(([i,j])=>!W.inGrid(i,j)||(side===0?1:-1)*W.cellCenter(i,j)[1]<16))return L('pFar');
    if(kind==='shipyard'){if(footprintCells(i0,j0,def.w,def.d).some(p=>W.occ[W.idx(...p)]>=0))return L('pBuilding');return harborPlot(side,i0,j0)?null:L('pBigWater');}
    let clay = 0, iron = 0, shore = 0;
    const cells = footprintCells(i0, j0, def.w, def.d);
    for (const [i, j] of cells) {
        const k = W.idx(i, j), f = W.flags[k];
        if (def.bridge) {
            if (f & W.F_EDGE) return L('pOut');
            const ob = W.occ[k] >= 0 ? byId.get(W.occ[k]) : null;
            if (ob && ob.alive && !(ob.def.moat && ob.side === side)) return L('pBuilding');
            if (!(f & (W.F_WATER | W.F_FORD)) && !(ob && ob.alive && ob.def.moat)) return L('pBridgeLand');
            continue;
        }
        if (f & (W.F_WATER | W.F_FORD | W.F_EDGE)) return L('pWater');
        if (W.occ[k] >= 0) {
            const ob = byId.get(W.occ[k]);
            if (!(INWALL.has(kind) && ob && ob.side === side && ob.kind === 'wall' && ob.alive)) return L('pBuilding');
        }
        if ((f & W.F_TREE) && W.trees[W.treeAt[k]] && W.trees[W.treeAt[k]].alive) return L('pTrees');
        if (f & W.F_CLAY) clay++;
        if (f & W.F_IRON) iron++;
        if (f & W.F_SHORE) shore++;
    }
    // woodcutters cost nothing, so a castle can never be stuck without wood; but only so many, more as the work upgrade grows
    if (def.max) { const cap = maxOf(kind); if (S.buildings.filter(b => b.side === side && b.kind === kind && b.alive).length >= cap) return L('pMax', cap); }
    if (def.need === 'clay' && clay < cells.length / 2) return L('pClay');
    if (def.need === 'iron' && iron < cells.length / 2) return L('pIron');
    const [x,z]=centreOf(i0,j0,def.w,def.d);
    if(def.need==='shore'&&!shore)return L('pShore');
    // own land: within reach of the keep
    const k = S.sides[side].keep;
    // Test 228: clay and iron lie where the land has them; on some lands that is past the castle's usual reach, so
    // a clay pit or a mine may stand on its source wherever it is (an outpost), on every land alike.
    if(k&&!def.bridge&&!(def.need==='clay'||def.need==='iron')&&!withinCastleLand(side,k,x,z))return L('pFar');
    // the ground must not be too steep
    let lo = 99, hi = -99;
    for (const [i, j] of cells) { const [cx, cz] = W.cellCenter(i, j); const h = W.groundHeight(cx, cz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > (kind === 'mine' ? 6 : 2.4)) return L('pSteep');
    return null;
}
const districtPreviewKey='saladin-district-preview-v1';
let districtPreviewAtOpen=(()=>{try{return localStorage.getItem(districtPreviewKey)==='on';}catch{return false;}})();
function districtMode(){return PRIVATE_TEST_APP&&(q.has('district')||districtPreviewAtOpen)&&!STORY&&!S.qb&&!S.raid&&!ONCASTLE&&!TRAIN;}
function paintDistrictSetting(){
    const box=$('district-settings'),button=$('district-preview'),hint=$('district-status'),ar=LANG==='ar';
    if(!box||!button||!hint)return;
    box.hidden=!PRIVATE_TEST_APP||STORY||QB||RAID||ONCASTLE||TRAIN;if(box.hidden)return;
    let want=districtPreviewAtOpen;try{want=localStorage.getItem(districtPreviewKey)==='on';}catch{}
    $('district-title').textContent=AE('معاينة المباني والممرات','Preview of buildings and paths');
    button.textContent=ar?(want?'المعاينة: شغّالة':'المعاينة: مقفولة'):(want?'Preview: on':'Preview: off');
    button.setAttribute('aria-pressed',String(want));
    hint.textContent=AE('الاختيار يتطبق لما تفتح قلعتك العادية المرة الجاية. المباني الموجودة مش هتتنقل.','Applies the next time you open your ordinary castle. Existing buildings are not moved.');
    button.onclick=()=>{
        try{localStorage.setItem(districtPreviewKey,want?'off':'on');if(!S.sides[0])districtPreviewAtOpen=!want;paintDistrictSetting();}
        catch{hint.textContent=AE('الاختيار ما اتحفظش.','The preference could not be saved.');}
    };
}
let streetLayoutRev=0,streetContext=null,streetApplied=null,streetLoadPermit=false;
const streetScope=TEST_HOME?'test-online':'local';
const STREET_REV=3,STREET_BACKUP=`saladin-${streetScope}-street-backup-v3`,STREET_STAGE=`saladin-${streetScope}-street-stage-v3`,STREET_ATTEMPT=`saladin-${streetScope}-street-attempt-v3`;
const STREET_EXEMPT=new Set(['wall','moat','gate','bridge','campfire']);
const STREET_MOUNT=new Set(['tower','mangtower','volleytower','mangonel','ballista']);
const PERIMETER_TOWERS=new Set(['tower','mangtower','volleytower']);
const STREET_ANCHORS=new Set(['keep','campfire','shipyard','dock','fisher','claypit','mine']);
function cityStreetRules(){return PRIVATE_TEST_APP&&!STORY&&!S.qb&&!S.raid&&(!ONCASTLE||TEST_HOME&&!TEST_DEFENSE)&&!ADVISOR_TEST&&!RESERVE_ONLY;}
function cityGapKind(kind){return !!DEF[kind]&&!STREET_EXEMPT.has(kind);}
function cityMountAt(kind,i,j){
    if(!STREET_MOUNT.has(kind))return false;const d=DEF[kind];
    return footprintCells(i,j,d.w,d.d).some(([x,z])=>{const b=W.inGrid(x,z)&&byId.get(W.occ[W.idx(x,z)]);return b?.side===0&&b.alive&&b.kind==='wall';});
}
function streetTouch(a,b){return a.i<=b.i+b.w&&a.i+a.w>=b.i&&a.j<=b.j+b.d&&a.j+a.d>=b.j;}
function streetStructures(){return S.buildings.filter(b=>b.side===0&&b.alive&&['wall','gate'].includes(b.kind)).map(b=>({i:b.i0,j:b.j0,w:b.def.w,d:b.def.d}));}
function streetWallAttached(b,struct){return STREET_MOUNT.has(b.kind)&&(b.wallUp||struct.some(r=>streetTouch({i:b.i0,j:b.j0,w:b.def.w,d:b.def.d},r)));}
function districtSpacing(side,kind,i,j,except=null,perimeterTower=false){
    if(!cityStreetRules()||side!==0||!cityGapKind(kind)||cityMountAt(kind,i,j))return null;
    const {w,d}=DEF[kind],struct=streetStructures();const desired={i,j,w,d,needsGap:true};
    for(const b of S.buildings){if(!b.alive||b.side!==side||b===except||b.kind==='campfire'||b.kind==='bridge'||b.kind==='moat')continue;
        // An audited perimeter tower is meant to meet the wall. Ordinary buildings still need their gap.
        if(perimeterTower&&PERIMETER_TOWERS.has(kind)&&(b.kind==='wall'||b.kind==='gate'||PERIMETER_TOWERS.has(b.kind)))continue;
        const current={i:b.i0,j:b.j0,w:b.def.w,d:b.def.d,needsGap:cityGapKind(b.kind)&&!streetWallAttached(b,struct)};
        if(streetEnvelope(desired,current))return AE('سيب ممرّ واضح بين المباني.','Leave a clear passage between buildings.');
    }
    return null;
}
function playerPlaceProblem(kind,i,j,except=null){return placeProblem(0,kind,i,j)||districtSpacing(0,kind,i,j,except,PERIMETER_TOWERS.has(kind));}
function snapCityPlacement(kind,i,j,moving=null){
    if(!cityStreetRules()||!cityGapKind(kind)||!districtSpacing(0,kind,i,j,moving))return [i,j];
    const {w,d}=DEF[kind],k=S.sides[0]?.keep,home=k&&riverBank(k.x,k.z);
    const same=(a,b)=>!home||riverBank(...centreOf(a,b,w,d))===riverBank(...centreOf(i,j,w,d));
    return snappedPlot(i,j,(a,b)=>same(a,b)&&!playerPlaceProblem(kind,a,b,moving),7)||[i,j];
}
function keepNearbyTroopLanes(kind,i,j){
    if(!cityStreetRules()||!cityGapKind(kind)||kind==='farm'||cityMountAt(kind,i,j))return true;
    const {w,d}=DEF[kind],span=15,units=[];
    for(const p of S.people){
        if(p.side!==0||p.dead||p.boarded||p.onWall||p.climb||p.docked||p.role!=='soldier'&&p.role!=='lord')continue;
        const [x,z]=W.cellOf(p.x,p.z);if(x>=i-span&&x<i+w+span&&z>=j-span&&z<j+d+span)units.push(W.idx(x,z));
    }
    if(!units.length)return true;
    const pass=passFor({side:0,role:'soldier',order:'move'});
    return keepsLocalExit({N:W.N,pass:k=>pass(k)>=0,plot:{i,j,w,d},units,span});
}
function canAfford(side, cost, times = 1) {
    const r = S.sides[side].res;
    for (const [k, v] of Object.entries(cost)) if (r[k] < v * times) return false;
    return true;
}
function pay(side, cost, times = 1) {
    if(side===0&&resourceCoach?.ready&&Object.keys(cost).some(k=>cost[k]>0&&resourceCoach.cost[k]>0))resourceCoach=null;
    const r = S.sides[side].res; for (const [k, v] of Object.entries(cost)) r[k] -= v * times;
}
function practiceBuildFree(){return classicTraining()&&tut.resourceLessonDone===true;}
function canBuild(cost,times=1){return practiceBuildFree()||canAfford(0,cost,times);}
function payBuild(cost){if(!practiceBuildFree())pay(0,cost);}
function buildCostText(cost){return practiceBuildFree()?L('free'):costText(cost);}
function maxOf(kind) { return DEF[kind].max + 2 * Math.max(0, ((S.lv && S.lv.work) || 1) - 1); }
function costText(cost) {
    const parts = Object.entries(cost).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${rn(k)}`);
    return parts.length ? parts.join(' · ') : L('free');
}

// ---- every model is sent to the graphics card a little at a time, not when the camera first sees it.
// The phone logs showed renders of 5 s carrying 2,200–3,500 new models at once: the battle view swinging over
// the enemy's castle, seen then for the first time. A new building is drawn once (out of sight, past the
// screen's edge) within a few frames of being made; a loaded game is drawn whole behind the loading screen.
const warmQ = [];
function warmLater(obj) { if (obj && !PHONE_VIEW) warmQ.push(obj); }
function warmTake() {
    const out = [];
    let budget = 60;   // desktop only; the phone has a bound on actual new scene geometries
    while (warmQ.length && budget > 0) {
        const o = warmQ.pop();
        if (!o || (!o.parent && o !== scene)) continue;
        if (o.isMesh || o.isPoints || o.isLine) { if (o.frustumCulled && o.visible) { o.frustumCulled = false; out.push(o); budget--; } }
        if (o.children && o.children.length) for (let i = o.children.length - 1; i >= 0; i--) warmQ.push(o.children[i]);
    }
    return out;
}
function warmAll() {
    // the whole world, a little each frame after loading (b107 drew it all in one go behind the loading
    // screen: 5,000 models in one frame, and the phone's graphics crashed before the game appeared)
    warmQ.length = 0;
    if (PHONE_VIEW) return; // do not force offscreen geometry into the phone render passes
    for (let i = scene.children.length - 1; i >= 0; i--) warmQ.push(scene.children[i]);
}
// An original tree cell once occupied by a structure stays closed to regrowth.
// Keep only candidate tree cells, not every empty cell in the castle grid.
const groveClosed = new Set();
const groveArmy = new Set();
const GROVE_EDGE = 7;
let groveZoneT = 0, groveBattle = null;
function groveZoneKey(x, z) { return (x + 256) * 1024 + z + 256; }
function noteGroveFootprint(cells) {
    const cancel = new Set();
    for (const [i,j] of cells) {
        const k = W.idx(i,j);
        if (W.treeAt[k] >= 0) groveClosed.add(k);
        for (let v=j-1; v<=j+1; v++) for (let u=i-1; u<=i+1; u++) if (W.inGrid(u,v)) {
            const t = W.trees[W.treeAt[W.idx(u,v)]];
            if (t?.grow !== undefined) cancel.add(t);
        }
    }
    for (const t of cancel) clearGroveSapling(t);
}
function clearGroveSapling(t) {
    forest.userData.cancelGrowth(t); W.flags[t.k] &= ~W.F_TREE;
}
function refreshGroveArmy(dt) {
    groveZoneT -= dt;
    if (groveZoneT > 0 && groveBattle === S.battle) return;
    groveZoneT = 0.35; groveBattle = S.battle; groveArmy.clear();
    for (const p of S.people) if (!p.dead && !p.boarded && (p.role === 'soldier' || p.role === 'lord')) {
        groveArmy.add(groveZoneKey(Math.floor(p.x/GROVE_EDGE), Math.floor(p.z/GROVE_EDGE)));
    }
    if (S.battle) {
        const keep = S.sides[1-S.battle.att]?.keep;
        if (keep?.alive) {
            const i = Math.floor(keep.x/GROVE_EDGE), j = Math.floor(keep.z/GROVE_EDGE);
            for (let dz=-2; dz<=2; dz++) for (let dx=-2; dx<=2; dx++) groveArmy.add(groveZoneKey(i+dx,j+dz));
        }
    }
}
function groveEligible(t) {
    if (QB || RAID || S.qb || S.raid || groveClosed.has(t.k)) return false;
    const i = t.k % W.N, j = (t.k / W.N) | 0;
    for (let v=j-1; v<=j+1; v++) for (let u=i-1; u<=i+1; u++) if (W.inGrid(u,v) && W.occ[W.idx(u,v)] >= 0) return false;
    const x = Math.floor(t.x/GROVE_EDGE), z = Math.floor(t.z/GROVE_EDGE);
    for (let dz=-1; dz<=1; dz++) for (let dx=-1; dx<=1; dx++) if (groveArmy.has(groveZoneKey(x+dx,z+dz))) return false;
    return true;
}
// Bridge parts share a saved construction clock; only a completed whole span opens.
const bridgeWorks = new Map();
function bridgeOpen(b) { return b?.alive && b.def.bridge && b.rise >= 1 && (!b.bridgeWork || b.bridgeWork.ready); }
let bridgeRevision = 0, spanRevision = -1;
const crossingSpanAt = new Map(), crossingSpans = new Map();
function refreshCrossingSpans() {
    if (spanRevision === bridgeRevision) return;
    spanRevision = bridgeRevision; crossingSpanAt.clear(); crossingSpans.clear();
    const at = new Map();
    for (const b of S.buildings) if (bridgeOpen(b)) for (const [i,j] of b.cells) at.set(W.idx(i,j), b);
    const visited = new Set();
    for (const [k,b] of at) {
        if (visited.has(k)) continue;
        const axis = b.bridgeWork ? b.bridgeWork.axis : Math.abs(Math.sin(b.mesh.rotation.y)) > .5 ? 0 : 1;
        const dx = axis === 0 ? 1 : 0, dz = axis === 1 ? 1 : 0;
        const cells = [k]; visited.add(k);
        for (const sign of [-1,1]) for (let v=1; v<=24; v++) {
            const i=b.i0+sign*dx*v, j=b.j0+sign*dz*v, q = W.idx(i,j), other = at.get(q);
            if (!W.inGrid(i,j) || !other || visited.has(q) || (b.bridgeWork && other.bridgeWork !== b.bridgeWork)) break;
            visited.add(q); if (sign<0) cells.unshift(q); else cells.push(q);
        }
        const [lo,hi] = [cells[0],cells.at(-1)];
        const a = [lo%W.N-dx, (lo/W.N|0)-dz], z = [hi%W.N+dx,(hi/W.N|0)+dz];
        const validLanding = ([i,j]) => W.inGrid(i,j) && !(W.flags[W.idx(i,j)] & (W.F_WATER|W.F_FORD|W.F_EDGE)) && W.occ[W.idx(i,j)] < 0;
        const ends = [W.cellCenter(...a),W.cellCenter(...z)];
        const banks = ends.map(e=>riverBank(...e));
        const key = 'bridge:'+cells.join(',');
        const span = { key,cells,ends,banks,through:cells.length>1 && validLanding(a) && validLanding(z) && banks[0]!==banks[1] };
        crossingSpans.set(key,span); for (const q of cells) crossingSpanAt.set(q,span);
    }
}
function preferredCrossing(men, x, z, bank) {
    if (!bank) return null;
    let a=0,b=0,n=0;
    for (const p of men) if (riverBank(p.x,p.z)!==bank) { a+=p.x;b+=p.z;n++; }
    if (!n) return null;
    a/=n; b/=n;
    refreshCrossingSpans();
    let best=null, score=Infinity;
    for (const span of crossingSpans.values()) if (span.through) {
        const i=span.banks[0]===bank ? 1 : 0;
        const near=span.ends[i], far=span.ends[1-i];
        const d1=Math.hypot(a-near[0],b-near[1]), d2=Math.hypot(x-far[0],z-far[1]);
        const d=d1+d2+span.cells.length*W.CELL;
        if (d1<=38 && d2<=38 && d<=Math.hypot(a-x,b-z)+23 && d<score) { best=span; score=d; }
    }
    return best;
}
function spanPass(pass,key) {
    return k => {
        if ((W.flags[k] & (W.F_WATER|W.F_FORD)) && crossingSpanAt.get(k)?.key!==key) return -1;
        return pass(k);
    };
}
function setBridgePart(b, meta) {
    const [key, index, count, axis, time, ready] = meta;
    if (typeof key !== 'string' || !Number.isInteger(index) || !Number.isInteger(count) || index < 0 ||
        index >= count || count > 20 || (axis !== 0 && axis !== 1) || !Number.isFinite(time)) return;
    let w = bridgeWorks.get(key);
    if (!w) { w = { key, parts: new Map(), count, axis, time: Math.max(0, time), ready: !!ready }; bridgeWorks.set(key, w); }
    b.bridgeWork = w; b.bridgeIndex = index; w.parts.set(index, b);
    b.mesh.rotation.y = axis === 0 ? Math.PI / 2 : 0;
    // Geometry comes in on the chosen approach and leaves to the far landing.
    b.mesh.traverse(o => {
        if (o.name === 'bridge-ramp-in') o.visible = index === 0;
        if (o.name === 'bridge-ramp-out') o.visible = index === count - 1;
    });
}
function bridgeTick(dt) {
    for (const [key, w] of bridgeWorks) {
        if (!w.parts.size) { bridgeWorks.delete(key); continue; }
        if (w.frozen || w.ready || w.parts.size !== w.count) continue;
        w.time += dt;
        let complete = true;
        for (const [index, b] of w.parts) {
            if (!b.alive) { complete = false; continue; }
            b.rise = Math.max(0, Math.min(1, (w.time - index * 0.32) / 2.7));
            b.mesh.scale.y = 0.02 + b.rise * 0.98;
            complete &&= b.rise >= 1;
        }
        if (complete) { w.ready = true; pathVer++; bridgeRevision++; }
    }
}
// Place automatic perimeter pieces without changing terrain or moving existing buildings.
const AUTO_DRY_TYPES=new Set(['wall','gate','tower','mangtower','volleytower','ballista','mangonel']);
let autoPerimeterJournal=null;
function autoPerimeterPlaceProblem(kind,i,j){return placeProblem(0,kind,i,j)||districtSpacing(0,kind,i,j,null,PERIMETER_TOWERS.has(kind));}
function autoDryPreview(side,kind,i0,j0,loading=false){
    if (!PRIVATE_TEST_APP || !(cityStreetRules()||ADVISOR_TEST) || TEST_DEFENSE || side!==0 || !AUTO_DRY_TYPES.has(kind))return false;
    if (!loading&&autoPerimeterPlaceProblem(kind,i0,j0))return false;
    const d=DEF[kind],cells=footprintCells(i0,j0,d.w,d.d);
    let lo=Infinity,hi=-Infinity;
    for(const [i,j] of cells){
        if(!W.inGrid(i,j))return false;
        const k=W.idx(i,j),flag=W.flags[k];
        if(W.occ[k]>=0||flag&(W.F_WATER|W.F_FORD|W.F_EDGE|W.F_TREE|W.F_CLAY|W.F_IRON))return false;
        const h=W.groundHeight(...W.cellCenter(i,j));lo=Math.min(lo,h);hi=Math.max(hi,h);
    }
    // Reject uneven ground rather than flatten, bury, or float a structure.
    return hi-lo<=.45;
}
const trainingAutoWall=()=>trainLock()&&GOALS[goalI]?.key==='g9'&&(!wallLessonDone()||autoPerimeterJournal?.status==='active');
const manualAutoWall=()=>placing?.kind==='wall'&&!placing.moving;
const autoMode=()=>PRIVATE_TEST_APP&&(cityStreetRules()||ADVISOR_TEST)&&!TEST_DEFENSE&&!S.over&&!!S.sides[0]?.keep?.alive;
const autoCopy=(ar,en)=>AE(ar,en);
let autoNext=0,autoStatus='',autoRetryBlocked=false;
// pieces the ring cannot place right now (a plot or a path in the way); they are skipped, not fatal
const autoBlockedPieces=new Set();
function autoGround(){
    drawDistrictRoad(.5);
    const keep=S.sides[0].keep,root=W.cellOf(...doorOf(keep)),pass=passFor({side:0,role:'soldier',order:'move'});
    const structures=S.buildings.filter(b=>b.side===0&&b.alive&&!b.def.line&&!b.harbor&&!['gate','tower','mangtower','volleytower','ballista','mangonel','campfire'].includes(b.kind));
    const exits=structures.filter(b=>b!==keep).map(b=>({kind:b.kind,p:W.cellOf(...doorOf(b))}));
    const valid=({p})=>W.inGrid(...p)&&pass(W.idx(...p))>=0&&W.findPath(...W.cellCenter(...root),...W.cellCenter(...p),pass).reached;
    const units=S.people.filter(p=>p.side===0&&!p.dead&&!p.onWall&&!p.boarded).map(p=>W.cellOf(p.x,p.z));
    return {W,defs:DEF,structures,root,entrances:[root,...exits.filter(valid).map(b=>b.p)],missingDoors:exits.filter(b=>!valid(b)).map(b=>b.kind),existingTowers:S.buildings.filter(b=>b.side===0&&b.alive&&b.rise>=1&&['tower','mangtower','volleytower'].includes(b.kind)),check:autoPerimeterPlaceProblem,pass,read:k=>{const b=byId.get(W.occ[k]);return b?.alive?b:null;},roadCells:Array.from(districtRoad?.userData.cells||[]),units};
}
function autoStop(){
    const fail=autoCopy('ما قدرناش نحفظ وقف البناء.','Could not save the stop request.');
    if(!autoMode()||!saveGame(true,false))return fail;
    const result=stopLocalDraft({storage:localStorage,key:SAVE_KEY,expected:localStorage.getItem(SAVE_KEY)});
    if(result.status!=='saved')return fail;
    autoPerimeterJournal=JSON.parse(result.raw).autoPerimeter;autoStatus='';autoRetryBlocked=false;
    toast(autoCopy('اتوقف البناء. الأجزاء اللي اتبنت فضلت مكانها.','Construction stopped. Completed pieces were kept.'));
    return true;
}
let autoWallDeferred=false;
function openAutoWall(fromEditor=false){
    if(!autoMode()||loadSaveFence||recovery)return;
    if(trainLock()&&!trainingAutoWall())return;
    const draftFrom=fromEditor&&manualAutoWall()?placing:null;
    if(placing&&!draftFrom){toast(autoCopy('اقفل معاينة البناء الحالية الأول.','Close the current building preview first.'),true);return;}
    const arabic=LANG==='ar';
    if(autoPerimeterJournal?.status==='active'){
        const {cursor,ops}=autoPerimeterJournal;
        const n=autoCopy(`تم وضع ${cursor} من ${ops.length} قطعة.`,`${cursor} of ${ops.length} pieces placed.`);
        const guided=classicTraining();
        openAutoPerimeter({lang:LANG,arabic,progress:n+(autoStatus?' '+autoStatus:''),practice:guided,
            guide:guided?trainCopy('perimeterActive'):'',stop:guided?null:autoStop});return;
    }
    // Test 224: the full-wall plan is worked out on the next tick so the button answers at once
    // instead of freezing for about three seconds before the panel appears.
    // Test 228: the flag was cleared before the second call, so the second call deferred again, forever: the wall
    // panel never opened («بنجهّز مكان السور…» and nothing). The second call now goes straight to the plan.
    if(!autoWallDeferred){autoWallDeferred=true;toast(autoCopy('بنجهّز مكان السور…','Working out the wall…'));
        setTimeout(()=>{try{openAutoWall(fromEditor);}catch(e){console.error('auto wall',e);toast(autoCopy('ما قدرناش نجهّز السور. جرّب تاني.','Could not work out the wall. Try again.'),true);}finally{autoWallDeferred=false;}},30);return;}
    const model=autoGuideModel();
    const training=trainingAutoWall();
    const firstFree=!training&&autoWallFreeNow();
    const dialog=openAutoPerimeter({lang:LANG,arabic,model,onAdvice:training?showDefenseAdvice:null,available:()=>S.sides[0].res,practice:training,free:firstFree,guide:training?trainCopy('perimeterLive'):'',confirm:(draft)=>{
        const stale=autoCopy('الأرض اتغيرت. افتح معاينة جديدة من غير ما يتخصم منك حاجة.','The ground changed. Open a new preview; nothing was charged.');
        if(!autoMode()||(placing&&placing!==draftFrom)||(training&&!trainingAutoWall())||!draft?.ok||draft.gates?.length!==2||!fullTowerMix(draft.towers)||autoPerimeterJournal?.status==='active')return stale;
        const world=autoGround();world.transientUnits=true;if(world.missingDoors.length||!auditGroundedDraft(world,draft).ok||!draft.ops.every(o=>autoDryPreview(0,o.kind,...o.base))||draft.protectedPlots?.some(p=>playerPlaceProblem(p.kind,...p.base)||!keepNearbyTroopLanes(p.kind,...p.base)))return stale;
        if(!saveGame(true,false))return autoCopy('ما قدرناش نحفظ خطة السور.','Could not save the perimeter plan.');
        const ops=draft.ops.map(o=>({kind:o.kind,base:o.base,...(o.kind==='gate'?{axis:o.link.axis==='north-south'?1:2}:{})}));
        const gates=draft.gates.map(x=>({base:x.base,cells:x.cells,link:{axis:x.link.axis,near:x.link.near,far:x.link.far}}));
        const result=confirmLocalDraft({storage:localStorage,key:SAVE_KEY,expected:localStorage.getItem(SAVE_KEY),plan:ops,defs:DEF,gates,edge:draft.edge,suggested:(draft.protectedPlots||[]).map(p=>[p.kind,...p.base]),verifyPlan:checked=>JSON.stringify(checked)===JSON.stringify(ops)});
        if(result.status!=='saved')return autoCopy('ما قدرناش نحفظ خطة السور.','Could not save the perimeter plan.');
        autoPerimeterJournal=JSON.parse(result.raw).autoPerimeter;autoNext=S.t;autoStatus='';autoRetryBlocked=false;autoBlockedPieces.clear();
        if(firstFree){autoPerimeterJournal.free=true;S.autoWallFreeUsed=true;saveGame(true,false);}   // Test 228: the first wall costs nothing
        if(draftFrom)cancelPlace();
        if(training){
            tut.wallAutoSeen=true;saveGame(true,false);coachAim(null);const b=draft.bounds,[x,z]=W.cellCenter(Math.round((b.left+b.right)/2),Math.round((b.top+b.bottom)/2));
            cam.goal=[x,z,Math.max(78,Math.min(118,Math.max(b.right-b.left,b.bottom-b.top)*W.CELL*1.35))];
        }
        if($('settings').classList.contains('on'))$('set-close').click();
        toast(training?autoCopy('بدأ بناء السور. استنى لحد ما يلف حوالين القلعة.','Construction started. Wait for the walls to close around the castle.'):autoCopy('بدأ بناء السور. تقدر توقفه من نفس الزر.','Perimeter started. You can stop it from the same button.'));
        return true;
    }});
    if(training){
        if(!model?.initial?.ok)tut.wallAutoSeen=true;
        dialog.addEventListener('close',()=>{if(coachOn){coachTick();saveGame(true,false);}}, {once:true});
    }
}
function autoOccupied(op){
    const d=DEF[op.kind];if(!d)return true;
    return S.people.some(p=>{if(p.dead||p.boarded||p.onWall)return false;const [i,j]=W.cellOf(p.x,p.z);return i>=op.base[0]&&i<op.base[0]+d.w&&j>=op.base[1]&&j<op.base[1]+d.d;});
}
function paintTrainingPerimeterProgress(){
    const out=document.querySelector('#auto-perimeter-dialog[data-wall-progress] #ap-status'),j=autoPerimeterJournal;
    if(!out||!j)return;
    const msg=autoCopy(`تم وضع ${j.cursor} من ${j.ops.length} قطعة.`,`${j.cursor} of ${j.ops.length} pieces placed.`)+(autoStatus?' '+autoStatus:'');
    if(out.textContent!==msg)out.textContent=msg;
}
function autoWarn(ar,en){const text=autoCopy(ar,en);if(text===autoStatus)return;autoStatus=text;paintTrainingPerimeterProgress();toast(text,true);}
// Test 228: the ring used to save the whole game twice per piece (a full JSON write and read-back), find a path to
// every building and audit the whole remaining ring before each piece. A 170-piece ring took minutes and the
// heavy frames froze the game. The ring was checked in full when it was confirmed, so now each frame places up to
// 8 pieces with only the cheap per-piece check (ground free and level, nobody standing there), pays for them, and
// the game is saved once every half second and at the end.
// The first wall of a castle is free (Mohamed, 27 Dec): it is built at once without materials; later rings cost.
const AUTO_BATCH=8;let autoSaveAt=0;
function autoWallFreeNow(){return !S.autoWallFreeUsed;}
function autoWallTick(){
    const j=autoPerimeterJournal;if(!autoMode()||!j||j.status!=='active'||autoRetryBlocked||placing||loadSaveFence||recovery)return;
    if(!Array.isArray(j.ops)||!Array.isArray(j.gates)||!j.gates.length){autoRetryBlocked=true;autoWarn('خطة السور محتاجة مراجعة.','Perimeter plan needs review.');return;}
    const practice=trainLock()&&GOALS[goalI]?.key==='g9',free=j.free===true||practiceBuildFree()||practice;
    let placed=0,waiting=false;
    while(placed<AUTO_BATCH&&j.cursor<j.ops.length){
        const o=j.ops[j.cursor],d=DEF[o?.kind];
        if(!d||!o.base){j.skipped=(j.skipped||0)+1;j.cursor++;continue;}
        if(autoOccupied(o)){break;}                       // someone is standing on the plot: try again next frame
        if(!autoDryPreview(0,o.kind,...o.base)){j.skipped=(j.skipped||0)+1;j.cursor++;continue;}   // plot taken since: skip it
        if(!free&&!canAfford(0,d.cost)){waiting=true;break;}
        const b=addBuilding(0,o.kind,...o.base,false,{dry:true});
        if(!b){j.skipped=(j.skipped||0)+1;j.cursor++;continue;}
        if(!free)pay(0,d.cost);
        if(o.kind==='gate'){b.chainGateAxis=o.axis;b.mesh.rotation.y=o.axis===1?0:Math.PI/2;b.gateMode='open';}
        j.cursor++;placed++;
    }
    if(waiting)autoWarn('البناء مستني الموارد. هيكمّل لما تتوفر.','Waiting for materials. Construction will continue when they are available.');
    else if(placed&&autoStatus){autoStatus='';}
    if(placed){refreshBar();paintTrainingPerimeterProgress();}
    const done=j.cursor>=j.ops.length;
    if(done){
        j.status='finished';
        toast(autoCopy('السور اتبنى حوالين القلعة.','The wall is built around the castle.'));
        if(practice){tut.wallLessonBuilt=true;document.querySelector('#auto-perimeter-dialog[data-wall-progress][open]')?.close();tickGoal();coachTick();}
    }
    if(placed&&(done||performance.now()>autoSaveAt)){autoSaveAt=performance.now()+500;saveGame(true,false);}
}
function addBuilding(side, kind, i0, j0, instant = false, placement = null) {
    const storyWall=STORY&&side===1&&kind==='wall'&&placement?.storyWall===true;
    const harbor=kind==='shipyard'?(placement?.harbor||harborPlot(side,i0,j0,null,instant)):null;
    const noLevel=storyWall||placement?.dry===true||placement?.arenaDry===true;
    if(noLevel&&!storyWall&&!placement?.arenaDry&&!autoDryPreview(side,kind,i0,j0,placement.load===true))return null;
    const def = DEF[kind];
    const [x, z] = centreOf(i0, j0, def.w, def.d);
    const cells = footprintCells(i0, j0, def.w, def.d);
    // level the ground under it to the mean height, and blend the edge
    let sum = 0;
    for (const [i, j] of cells) { const [cx, cz] = W.cellCenter(i, j); sum += W.groundHeight(cx, cz); }
    // a bridge leaves the water as it is and stands on posts at the level of the banks
    const y = harbor ? W.WATER_Y+.24 : def.bridge ? Math.max(W.WATER_Y + 0.12, W.groundHeight(x, z)) : kind === 'mine' ? W.groundHeight(x, z) : Math.max(W.WATER_Y + 0.15, sum / cells.length);
    const x0 = x - def.w, x1 = x + def.w, z0 = z - def.d, z1 = z + def.d;
    const oldWetYard=instant&&kind==='shipyard'&&cells.some(([i,j])=>W.flags[W.idx(i,j)]&(W.F_WATER|W.F_FORD));
    if (!noLevel && !harbor && !oldWetYard && kind !== 'mine' && !def.bridge) { W.levelGround(x0, z0, x1, z1, y); W.refreshTerrain(terrain, x0, z0, x1, z1); }
    const mesh = districtModel(side,kind,lvOf(side,'keep')) || makeBuilding(kind,S.sides[side].style,districtMode(),lvOf(side,'keep'),side===1&&!!S.raid?.visualLevels);
    try { mergeStatic(mesh); } catch (e) { /* the building stays in its parts */ }
    if(mesh.userData.keepCitadelTier!==undefined)mesh.userData.citadelArt=mesh.children.slice();
    mesh.position.set(x, y, z);
    if(harbor){prepareHarbor(x,z,harbor);fitHarborPier(mesh,x,z,harbor);}
    // walls turn to run along their neighbours; a gate turns so its passage goes through the wall
    if (kind === 'wall') mesh.rotation.y = wallTurn(i0, j0);
    if (kind === 'gate') mesh.rotation.y = gateTurn(i0, j0, def.w, def.d);
    if (def.bridge) mesh.rotation.y = bridgeTurn(i0, j0);
    if (def.moat) mesh.rotation.y = moatTurn(i0, j0);
    if (kind === 'dock') {
        // the jetty points at the nearest open water
        let best = null, bd = 1e9;
        for (let a = 0; a < 24; a++) for (const r of [4, 6, 8, 10]) { const px = x + Math.cos(a / 24 * 6.283) * r, pz = z + Math.sin(a / 24 * 6.283) * r; if (W.groundHeight(px, pz) < W.WATER_Y - 0.5 && r < bd) { bd = r; best = [px, pz]; } }
        if (best) mesh.rotation.y = Math.atan2(best[0] - x, best[1] - z) + Math.PI;
    }
    let wallUp = false, overWall = false;
    if (!noLevel && (INWALL.has(kind) || def.bridge)) {
        // a gate or a tower planned over wall pieces takes their place, anywhere along the wall; a bridge, a moat's
        const replaced = new Set();
        for (const [i, j] of cells) { const o = W.occ[W.idx(i, j)]; if (o >= 0) { const ob = byId.get(o); if (ob && ob.side === side && ob.alive && (def.bridge ? ob.def.moat : ob.kind === 'wall')) replaced.add(ob); } }
        for (const ob of replaced) removeBuilding(ob);
        if (ON_WALL.has(kind) && replaced.size) wallUp = true;
        if (replaced.size && !def.bridge) overWall = true;
    }
    scene.add(mesh); warmLater(mesh);
    const hp0 = Math.round(def.hp * buildingMul(side, kind));
    const b = { id: S.nextId++, side, kind, def, i0, j0, x, z, y, mesh, hp: hp0, maxHp: hp0, rise: instant ? 1 : 0, worker: null, alive: true,
        note: '', t: 0, grow: 0, busy: 0, cells, ...(noLevel&&!storyWall?{autoDry:true}:{}) };
    for (const [i, j] of cells) W.occ[W.idx(i, j)] = b.id;
    noteGroveFootprint(cells);
    if (wallUp) raiseOnWall(b);
    if (overWall) b.overWall = true;
    S.buildings.push(b); byId.set(b.id, b); torchDirty = true; pathVer++; if (def.bridge) bridgeRevision++;
    // a wall piece laid beside a gate: the gate turns to meet it
    if (!noLevel && kind === 'wall') for (const o of S.buildings) if (o.kind === 'gate' && !o.chainGateAxis && o.side === side && Math.abs(o.i0 - i0) <= 3 && Math.abs(o.j0 - j0) <= 3) o.mesh.rotation.y = gateTurn(o.i0, o.j0, o.def.w, o.def.d);
    if (def.moat) for (const o of S.buildings) if (o.def.moat && o.alive && Math.abs(o.i0 - i0) + Math.abs(o.j0 - j0) <= 1) o.mesh.rotation.y = moatTurn(o.i0, o.j0);
    if (def.bridge) for (const o of S.buildings) if (o.def.bridge && o.alive && !o.bridgeWork && Math.abs(o.i0 - i0) + Math.abs(o.j0 - j0) <= 1) o.mesh.rotation.y = bridgeTurn(o.i0, o.j0);
    dressBuilding(b);
    if (kind === 'dock') { const bm = boatModel(); scene.add(bm); b.boat = { mesh: bm, state: 'home', t: 0, x, z, home: null, catch: 0 }; placeBoatHome(b); }
    if (kind === 'shipyard') { const sm = shipModel(S.sides[side] && S.sides[side].style === 'cr' ? '#8e2a20' : '#2f5a3a'); sm.scale.setScalar(1.95); scene.add(sm); b.ship = { mesh: sm, state: 'dock', x, z, home: harbor?.mooring.slice()||null, aboard: [] }; if(harbor)b.harbor=harbor;placeShipHome(b); }
    if (kind === 'sheepfold') for (let n = 0; n < 7; n++) sheep.push({ fold: b, hx: x, hz: z, x: x + (Math.random() - 0.5) * 5, z: z + (Math.random() - 0.5) * 5, y: y, rot: Math.random() * 6, tx: x, tz: z, t: Math.random() * 4, walk: 0, phase: 0, range: 2.6, speed: 0.6, size: 0.9 + Math.random() * 0.2 });
    if (!instant) {
        b.mesh.scale.y = 0.02;
        if(TEST_HOME&&!TEST_DEFENSE&&side===0&&guardOwnerReady&&!testCastlePlaced){testCastlePlaced=true;paintTestCastle();savePlayerIntentSoon();}
    }
    // fix the figures already standing where the ground moved
    for (const p of S.people) if (Math.abs(p.x - x) < def.w + 2 && Math.abs(p.z - z) < def.d + 2) p.y = W.groundHeight(p.x, p.z);
    return b;
}
// a gate turns so its passage crosses the wall: it looks at the wall pieces it stands on and those that touch it
function gateTurn(i0, j0, w = 2, d = 2) {
    const isWall = (i, j) => { if (!W.inGrid(i, j)) return false; const o = W.occ[W.idx(i, j)]; const b = o >= 0 && byId.get(o); return !!(b && b.alive !== false && /wall|gate|tower/.test(b.kind)); };
    let alongX = 0, alongZ = 0;
    for (let j = j0; j < j0 + d; j++) { if (isWall(i0 - 1, j)) alongX++; if (isWall(i0 + w, j)) alongX++; }
    for (let i = i0; i < i0 + w; i++) { if (isWall(i, j0 - 1)) alongZ++; if (isWall(i, j0 + d)) alongZ++; }
    // the pieces under it: a column of them is a wall running along z, a row of them along x
    const cols = new Set(), rows = new Set();
    for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) if (isWall(i, j)) { cols.add(i); rows.add(j); }
    if (cols.size && rows.size) { if (rows.size > cols.size) alongZ += 2; else if (cols.size > rows.size) alongX += 2; }
    return alongZ > alongX ? Math.PI / 2 : 0;
}
function wallTurn(i, j) {
    const n = (a, b) => { const k = W.idx(i + a, j + b); return W.inGrid(i + a, j + b) && W.occ[k] >= 0 && byId.get(W.occ[k]) && /wall|gate|tower/.test(byId.get(W.occ[k]).kind); };
    return (n(0, 1) || n(0, -1)) && !(n(1, 0) || n(-1, 0)) ? Math.PI / 2 : 0;
}
function raiseOnWall(b) {
    if (b.wallUp) return;
    b.wallUp = true;
    const h = WALL_TOP.wall, w = b.def.w * W.CELL, d = b.def.d * W.CELL;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h, d * 0.96), new THREE.MeshStandardMaterial({ color: '#b9a37c', roughness: 0.9 }));
    base.position.y = -h / 2; base.castShadow = true; base.receiveShadow = true; b.mesh.add(base);
    // a low parapet round the platform
    for (const [x, z, sx, sz] of [[0, d / 2 - 0.15, w, 0.3], [0, -d / 2 + 0.15, w, 0.3], [w / 2 - 0.15, 0, 0.3, d], [-w / 2 + 0.15, 0, 0.3, d]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.96, 0.6, sz * 0.96), base.material); r.position.set(x, 0.3, z); r.castShadow = true; b.mesh.add(r); }
    b.mesh.position.y += h;
    b.lift = h;
}
// a moat piece runs along its neighbours, so its banks make one straight ditch like the wall
function moatTurn(i, j) {
    const m = (a, b) => { if (!W.inGrid(i + a, j + b)) return false; const o = W.occ[W.idx(i + a, j + b)]; const ob = o >= 0 ? byId.get(o) : null; return !!(ob && ob.alive && ob.def.moat); };
    return (m(1, 0) || m(-1, 0)) && !(m(0, 1) || m(0, -1)) ? Math.PI / 2 : 0;
}
// a bridge runs along its neighbouring pieces, or across the water it spans; its rails follow it
function bridgeTurn(i, j) {
    const br = (a, b) => { if (!W.inGrid(i + a, j + b)) return false; const o = W.occ[W.idx(i + a, j + b)]; const ob = o >= 0 ? byId.get(o) : null; return !!(ob && ob.alive && ob.def.bridge); };
    const wet = (a, b) => W.inGrid(i + a, j + b) && !!(W.flags[W.idx(i + a, j + b)] & (W.F_WATER | W.F_FORD));
    const alongX = br(1, 0) || br(-1, 0) ? true : br(0, 1) || br(0, -1) ? false : (wet(0, 1) + wet(0, -1)) >= (wet(1, 0) + wet(-1, 0));
    return alongX ? Math.PI / 2 : 0;
}
// the point in front of a building's door where a man stands to come and go
function doorOf(b) {
    if (!b) return [0, 0];
    const zf = b.z + b.def.d * W.CELL / 2 + 0.9;
    return [b.x + (b.kind === 'keep' ? 0 : 0), Math.min(W.HALF - 4, zf)];
}
function retireBuildingVisual(b) {
    scene.remove(b.mesh);
    releaseBuildingAssets(b.mesh);
}
function removeBuilding(b, ruined = false) {
    if (!b.alive) return;
    if (S.battle && (b.kind === 'gate' || b.kind === 'keep' || b.kind === 'tower') && Math.hypot(b.x - cam.tx, b.z - cam.tz) < 60) { slowMo(1.1); shake(0.5); }
    if(b.mobileCrew)groundGateMobile(b,true);
    if(b.roofAsset)lowerFixedWeapon(b,true);
    b.alive = false; pathVer++; if (b.def.bridge) bridgeRevision++;
    if (b.bridgeWork) b.bridgeWork.parts.delete(b.bridgeIndex);
    byId.delete(b.id); battleDecor.delete(b);
    if (b.boat) { scene.remove(b.boat.mesh); releaseBuildingAssets(b.boat.mesh); b.boat = null; }
    if (b.ship) { for (const p of b.ship.aboard || []) { p.boarded=null; p.fig.visible=true; if(p.machine)p.machine.visible=true; p.hp=0; } scene.remove(b.ship.mesh); releaseBuildingAssets(b.ship.mesh); b.ship = null; }
    for (let i = sheep.length - 1; i >= 0; i--) if (sheep[i].fold === b) sheep.splice(i, 1);
    for (const [i, j] of b.cells) W.occ[W.idx(i, j)] = -1;
    if (b.worker) { releaseWorker(b.worker); b.worker = null; }
    if (ruined) {
        b.fallT = 0; ruins.add(b);
        dust(b.x, b.y + 1, b.z, 14, 2.5);
    } else { retireBuildingVisual(b); }
    S.buildings = S.buildings.filter(o => o !== b);
    if (b.side === 0 && typeof menu !== 'undefined' && menu && !RAID) setTimeout(() => { if (!placing) fillMenu(); }, 0);
    if (b.kind === 'keep') {
        // the keep can fall and the war goes on: it is lost with the lord
        void 0;
    }
}
function storesOf(side, kind) { return S.buildings.filter(b => b.side === side && b.kind === kind && b.alive && b.rise >= 1); }
function nearestStore(side, kind, x, z) {
    let best = null, bd = 1e9;
    for (const b of storesOf(side, kind)) { const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } }
    // no armoury or granary yet: the goods go to the stockpile meanwhile, so nothing waits
    if (!best && kind !== 'stockpile') return nearestStore(side, 'stockpile', x, z);
    return best;
}

// ---------------------------------------------------------------- people
const ROLE_FIG = { peasant: 'peasant' };
function addPerson(side, role, x, z, fig = 'peasant') {
    const p = { id: S.nextId++, side, role, x, z, y: W.groundHeight(x, z), rot: Math.random() * 6, path: null, pi: 0, speed: 2.5, queue: [], act: null,
        carry: null, carryN: 0, home: null, hp: 40, maxHp: 40, dead: false, deadT: 0, troop: null, cool: 0, target: null, order: null, repath: 0, thinkT: Math.random() };
    p.fig = crowd.add(fig, x, p.y, z);
    S.people.push(p);
    return p;
}
function setFig(p, name) { crowd.swap(p.fig, name); }
// the look of a soldier follows his line's level and the armour: level 3 veterans, level 5 elite
// ---------------------------------------------------------------- troop portraits
// each kind of soldier drawn once, from the game's own figure (or engine), into a small picture for the buttons
const portraitCache = {};
let portraitRig = null;
function troopPortrait(troop) {
    const tr = TROOPS[troop]; if (!tr || !S.sides[0]) return '';
    const name = tr.model ? 'm:' + tr.model : figFor(0, troop);
    const key = name + ':' + S.sides[0].style;
    if (portraitCache[key]) return portraitCache[key];
    const P = 192;
    let R = null, f = null, m = null;
    try {
        if (!portraitRig) {
            // a small studio: warm key light from the front-left, a cool rim from behind that lights the edges,
            // a soft fill, and a sRGB target so the colours come out as they do on the field
            const sc = new THREE.Scene();
            sc.add(new THREE.HemisphereLight('#fff3dc', '#6a5a46', 1.9));
            const key = new THREE.DirectionalLight('#fff0d6', 3.4); key.position.set(-2.2, 3.6, 4); sc.add(key);
            const rim = new THREE.DirectionalLight('#cfe2ff', 2.6); rim.position.set(2.5, 2.8, -3.5); sc.add(rim);
            const fill = new THREE.DirectionalLight('#ffd9a8', 0.9); fill.position.set(3, 1, 2); sc.add(fill);
            const rt = new THREE.WebGLRenderTarget(P, P, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
            portraitRig = { sc, crowd: createCrowd(sc), cam: new THREE.PerspectiveCamera(24, 1, 0.1, 120), rt };
        }
        R = portraitRig;
        const look = new THREE.Vector3(), camP = new THREE.Vector3();
        if (tr.model) {
            m = makeBuilding(tr.model, S.sides[0].style); m.rotation.y = -0.65; R.sc.add(m);
            const bb = new THREE.Box3().setFromObject(m), sp = bb.getBoundingSphere(new THREE.Sphere());
            const d = sp.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.86;
            look.copy(sp.center); camP.set(sp.center.x, sp.center.y + d * 0.42, sp.center.z + d * 0.9);
        } else {
            f = R.crowd.add(name, 0, 0, 0); f.rot = -0.5; f.pose = 'guard'; f.walk = 0; f.size = 1; f.idle = 0;
            const h = tr.mounted ? 2.75 : 1.85, d = h * 1.1 / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
            look.set(0, h * 0.52, 0); camP.set(0, h * 0.7, d);
        }
        R.cam.position.copy(camP); R.cam.lookAt(look); R.cam.updateMatrixWorld();
        if (f) R.crowd.update(R.cam);
        const prevT = renderer.getRenderTarget(), prevFace = renderer.getActiveCubeFace(), prevMip = renderer.getActiveMipmapLevel();
        const prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled;
        const buf = new Uint8Array(P * P * 4);
        try {
            renderer.shadowMap.enabled = false;
            renderer.setRenderTarget(R.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(R.sc, R.cam);
            renderer.readRenderTargetPixels(R.rt, 0, 0, P, P, buf);
        } finally {
            renderer.shadowMap.enabled = sh;
            try { renderer.setRenderTarget(prevT, prevFace, prevMip); } finally { renderer.setClearColor(prevC, prevA); }
        }
        // the figure alone, upright
        const fig = document.createElement('canvas'); fig.width = fig.height = P;
        const fx = fig.getContext('2d'), img = fx.createImageData(P, P);
        for (let y = 0; y < P; y++) img.data.set(buf.subarray((P - 1 - y) * P * 4, (P - y) * P * 4), y * P * 4);
        fx.putImageData(img, 0, 0);
        // a painted round: dusk sky over the sand, a glow behind the man, his shadow on the ground, a gilt ring
        const c = document.createElement('canvas'); c.width = c.height = P;
        const x = c.getContext('2d'), r = P / 2;
        x.save(); x.beginPath(); x.arc(r, r, r - 3, 0, Math.PI * 2); x.clip();
        const sky = x.createLinearGradient(0, 0, 0, P);
        const ay = S.sides[0].style === 'ay';
        sky.addColorStop(0, ay ? '#6f8fae' : '#6d7f99'); sky.addColorStop(0.55, ay ? '#e7c995' : '#d9c7a4'); sky.addColorStop(0.62, '#c9a46a'); sky.addColorStop(1, '#8a6a42');
        x.fillStyle = sky; x.fillRect(0, 0, P, P);
        const glow = x.createRadialGradient(r, P * 0.45, 4, r, P * 0.45, P * 0.55);
        glow.addColorStop(0, 'rgba(255,236,190,.85)'); glow.addColorStop(1, 'rgba(255,236,190,0)');
        x.fillStyle = glow; x.fillRect(0, 0, P, P);
        x.fillStyle = 'rgba(40,26,12,.38)'; x.beginPath(); x.ellipse(r + 6, P * 0.9, P * (tr.model ? 0.4 : 0.22), P * 0.05, 0, 0, Math.PI * 2); x.fill();
        x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6; x.shadowOffsetY = 2;
        x.drawImage(fig, 0, 0);
        x.restore();
        const vig = x.createRadialGradient(r, r, r * 0.55, r, r, r);
        vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(30,18,6,.35)');
        x.fillStyle = vig; x.beginPath(); x.arc(r, r, r - 3, 0, Math.PI * 2); x.fill();
        const ring = x.createLinearGradient(0, 0, P, P); ring.addColorStop(0, '#f6dc96'); ring.addColorStop(0.5, '#a57a34'); ring.addColorStop(1, '#f0d48a');
        x.strokeStyle = ring; x.lineWidth = 5; x.beginPath(); x.arc(r, r, r - 3.5, 0, Math.PI * 2); x.stroke();
        return (portraitCache[key] = c.toDataURL('image/png'));
    } catch (e) { return (portraitCache[key] = ''); }
    finally {
        if (f && R) R.crowd.remove(f);
        if (m && R) { R.sc.remove(m); releaseBuildingAssets(m); }
    }
}
const TEST_RECRUIT_ART=new Set(['spear','archer','sword','slinger','naft','cav']);
function troopPic(t) {
    const style=S.sides[0]?.style;
    if(TEST_TROOP_ART&&!S.raid&&TEST_RECRUIT_ART.has(t)&&(style==='ay'||style==='cr'))return `<img class="pt troop-cutout" src="img/troop-review/${style}-${t}.png" alt="">`;
    const u = troopPortrait(t); return u ? `<img class="pt" src="${u}" alt="">` : `<i>${SICON[t] || (TROOPS[t].weapon ? RES[TROOPS[t].weapon].icon : '⚔️')}</i>`; }
function figFor(side, troop) {
    const base = TROOPS[troop].fig[S.sides[side].style];
    if (!/^(ay|cr)-/.test(base) || /lord/.test(base)) return base;
    const tier = Math.max(lvOf(side, troop), lvOf(side, 'armor'));
    return tier >= 5 ? base + '++' : tier >= 3 ? base + '+' : base;
}
function refit(side) { if (side === 0) for (const k in portraitCache) delete portraitCache[k]; for (const p of S.people) if (p.side === side && !p.dead && p.role === 'soldier' && TROOPS[p.troop]) { const f = figFor(side, p.troop); if (p.fig.name !== f) setFig(p, f); } }
// a castle that is upgraded shows it: banners on the keep, a gilded finial, hangings; pennants on the walls and towers
// Phones choke on draw calls: a building is dozens of small meshes, so its still parts are baked into one mesh
// per material. Parts that move or are swapped (doors, flags, arms, the upgrade dress) are named in some
// userData and stay as they are.
function mergeStatic(root, skip) {
    const keep = new Set();
    const mark = (v) => { if (v && v.isObject3D) v.traverse(o => keep.add(o)); else if (Array.isArray(v)) v.forEach(mark); else if (v && typeof v === 'object' && !v.isMaterial && !v.isBufferGeometry && !v.isTexture) for (const k of Object.keys(v)) if (v[k] && (v[k].isObject3D || Array.isArray(v[k]))) mark(v[k]); };
    root.traverse(o => { for (const k of Object.keys(o.userData)) mark(o.userData[k]); });
    if (skip) skip.traverse(o => keep.add(o));
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4();
    const groups = new Map();
    root.traverse(o => {
        if (o === root || keep.has(o) || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible) return;
        for (let p = o.parent; p && p !== root; p = p.parent) if (keep.has(p)) return;
        const geo = o.geometry; if (!geo || !geo.attributes.position || Object.keys(geo.morphAttributes).length) return;
        const names = Object.keys(geo.attributes).sort().join(',');
        const key = o.material.uuid + '|' + o.castShadow + o.receiveShadow + '|' + names + '|' + !!geo.index;
        m.multiplyMatrices(inv, o.matrixWorld);
        const c = geo.clone(); c.applyMatrix4(m);
        if (!groups.has(key)) groups.set(key, { mat: o.material, cs: o.castShadow, rs: o.receiveShadow, list: [], src: [] });
        groups.get(key).list.push(c); groups.get(key).src.push(o);
    });
    let made = 0;
    for (const gr of groups.values()) {
        if (gr.list.length < 2) { gr.list.forEach(c => c.dispose()); continue; }
        const merged = mergeGeometries(gr.list, false);
        gr.list.forEach(c => c.dispose());
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, gr.mat); mesh.castShadow = gr.cs; mesh.receiveShadow = gr.rs; mesh.userData.merged = true;
        root.add(mesh); made++;
        for (const o of gr.src) if (o.parent) o.parent.remove(o);
    }
    return made;
}
// Battle ranks only change the visible trim. Keep its roof raycasts and mesh uploads out of the dispatch step.
const battleDecor = new Set();
function refreshBattleDecor() {
    if (!battleDecor.size) return;
    const t = performance.now();
    let done = 0;
    for (const b of battleDecor) {
        battleDecor.delete(b);
        if (b.alive && b.mesh?.parent === scene && byId.get(b.id) === b) dressBuilding(b);
        if (++done >= 2 || performance.now() - t >= 3) break;
    }
}
function dropOwnedDecor(b) {
    const u = b.mesh.userData, g = u.deco;
    if (!g) return;
    b.mesh.remove(g); u.deco = null;
    const mats = new Set(), geoms = new Set();
    g.traverse(o => { if (!o.isMesh) return; if (o.geometry) geoms.add(o.geometry); if (o.material) mats.add(o.material); });
    for (const geom of geoms) geom.dispose();
    for (const mat of mats) mat.dispose();
}
function tieredCastle(side){return side===0&&(cityStreetRules()||TEST_HOME||S.raid?.computerMatch||S.raid?.testGuest===true)||side===1&&(!!S.raid?.visualLevels||S.raid?.testGuest===true);}   // Test 228: online matches use the new castle tiers on both sides
function districtModel(side,kind,lv){
    if(!(districtMode()&&side===0||tieredCastle(side))||S.sides[side]?.style!=='ay'||!['house','granary','barracks'].includes(kind))return null;
    const rank=Math.min(5,Math.max(1,Math.floor(lv)||1));
    const g=kind==='granary'?makeGranaryStock():makeReviewBuilding(kind,rank);
    if(kind==='granary')fitGranary(g,rank);
    g.userData.districtRank=rank;
    if(kind==='house')g.userData.smoke=[new THREE.Vector3(-.6,rank>=3?4.1:3.7,-.54)];
    return g;
}
function fitGranary(root,rank){
    const old=root.userData.districtStructure;
    if(old){root.remove(old);releaseBuildingAssets(old);}
    const art=makeGranary(rank);root.add(art);root.userData.districtStructure=art;
    const high=rank>=3,bays={bread:[-.97,.45,1.35,.19,.21,3,.11],meat:[-2.06,.54,1.61,.14,.24,5,.10],veg:[.05,.33,1.23,.17,.16,4,.12],fish:[.60,.38,1.61,.16,.17,3,.10]};
    for(const [kind,entries] of Object.entries(root.userData.stock||{})){
        const [x,y,z,dx,dz,cols,dy]=bays[kind];entries.forEach((o,i)=>{
            o.position.set(x+(i%cols)*dx+(high?-.30:0),y+Math.floor(i/(cols*2))*dy,z+(Math.floor(i/cols)%2)*dz);o.scale.setScalar(.44);
        });
    }
    root.userData.districtRank=rank;
}
function dressWorkshop(b){
    if(!(districtMode()||tieredCastle(b.side))||b.kind==='keep'&&b.mesh.userData.keepCitadelTier!==undefined||!WORKSHOPS.has(b.kind)||b.mesh.userData.districtRank!==undefined)return false;
    const rank=lvOf(b.side,'keep'),u=b.mesh.userData;
    if(u.districtWorkshopRank===rank)return b.kind!=='keep';
    if(u.districtWorkshop){const old=u.districtWorkshop;b.mesh.remove(old);releaseBuildingAssets(old);}
    if(u.deco&&b.kind!=='keep')dropOwnedDecor(b);
    u.districtWorkshopRank=rank;u.districtWorkshop=workshopWing(b.kind,rank,materials(),S.sides[b.side].style);
    if(u.districtWorkshop){b.mesh.add(u.districtWorkshop);warmLater(u.districtWorkshop);}
    return b.kind!=='keep';
}
function dressDistrict(b,lv){
    const old=b.mesh;
    if(old.userData.districtRank===undefined)return false;
    if(old.userData.districtRank===lv)return true;
    if(b.kind==='granary'){fitGranary(old,lv);warmLater(old);return true;}
    const newModel=districtModel(b.side,b.kind,lv);if(!newModel)return false;
    newModel.position.copy(old.position);newModel.rotation.copy(old.rotation);newModel.scale.copy(old.scale);
    try{mergeStatic(newModel);}catch{}
    scene.add(newModel); scene.remove(old); releaseBuildingAssets(old); b.mesh=newModel; warmLater(newModel);
    return true;
}
function dressFortification(b){
    if(!(districtMode()||tieredCastle(b.side))||!FORTIFICATIONS.has(b.kind))return false;
    const rank=lvOf(b.side,'walls'),u=b.mesh.userData;
    if(u.districtFortRank===rank)return true;
    if(u.districtFort){b.mesh.remove(u.districtFort);releaseBuildingAssets(u.districtFort);}
    if(u.deco)dropOwnedDecor(b);
    u.districtFortRank=rank;u.districtFort=fortificationTier(b.kind,rank,S.sides[b.side].style,materials());
    if(u.districtFort){b.mesh.add(u.districtFort);warmLater(u.districtFort);}
    return true;
}
function dressUtility(b){
    const harbor=b.kind==='shipyard'&&tieredCastle(b.side);
    if((!districtMode()&&!harbor&&!tieredCastle(b.side))||!Object.hasOwn(UTILITY_TRACK,b.kind))return false;
    const rank=lvOf(b.side,harbor?'harbor':UTILITY_TRACK[b.kind]),u=b.mesh.userData;
    if(u.districtUtilityRank===rank)return true;
    if(u.districtUtility){b.mesh.remove(u.districtUtility);releaseBuildingAssets(u.districtUtility);}
    if(u.deco)dropOwnedDecor(b);
    u.districtUtilityRank=rank;u.districtUtility=utilityTier(b.kind,rank,S.sides[b.side].style,materials());
    if(u.districtUtility){b.mesh.add(u.districtUtility);warmLater(u.districtUtility);}
    return true;
}
function dressCitadel(b){
    const root=b.mesh,u=root.userData;
    if(u.keepCitadelTier===undefined)return false;
    const tier=lvOf(b.side,'keep');if(u.keepCitadelTier===tier)return true;
    const next=makeBuilding('keep',S.sides[b.side].style,districtMode(),tier,b.side===1&&!!S.raid?.visualLevels);
    try{mergeStatic(next);}catch{}
    // Swap only model children. The building, its transform, tile IDs, HP and orders do not move.
    const newArt=next.children.slice(),oldArt=u.citadelArt||[];
    for(const art of oldArt){root.remove(art);releaseBuildingAssets(art);}
    for(const art of newArt)root.add(art);
    u.citadelArt=newArt;u.flags=next.userData.flags;u.keepCitadelTier=tier;u.heightHint=next.userData.heightHint;warmLater(root);return true;
}
function dressBuilding(b) {
    if (!b.mesh || !b.alive) return;
    if(dressCitadel(b)||dressFortification(b)||dressUtility(b))return;
    if(dressWorkshop(b))return;
    const districtTrim=districtMode();
    const mainKeep=b.kind==='keep';
    const town = !/keep|wall|gate|tower|farm|garden|moat|campfire|stockpile|sheepfold/.test(b.kind) && !b.def.line;
    const key = b.kind === 'keep' || town ? 'keep' : /wall|gate|tower/.test(b.kind) ? 'walls' : null;
    if (!key) return;
    const lv = lvOf(b.side,key);
    if(dressDistrict(b,lv))return;
    const u=b.mesh.userData;
    if (u.decoLv === lv) return;
    u.decoLv = lv;
    if (u.deco) dropOwnedDecor(b);
    if (lv <= 1) return;
    const sy = b.mesh.scale.y; b.mesh.scale.y = 1; b.mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(b.mesh); b.mesh.scale.y = sy;
    const p = b.mesh.position, top = box.max.y - p.y, hx = (box.max.x - box.min.x) / 2, hz = (box.max.z - box.min.z) / 2;
    const cx = (box.max.x + box.min.x) / 2 - p.x, cz = (box.max.z + box.min.z) / 2 - p.z;
    // the height of the roof itself (the tallest point is a turret or a flagpole): rays dropped on the middle
    // of the building, the middle value taken, so a dome or a finial sits on the roof and does not float
    let roof = top;
    {
        const rc = new THREE.Raycaster(), hits = [], parts = b.mesh.children.filter(o => o !== u.deco);
        b.mesh.scale.y = 1; b.mesh.updateMatrixWorld(true);
        for (const fx of [-0.3, 0, 0.3]) for (const fz of [-0.3, 0, 0.3]) {
            rc.set(new THREE.Vector3(p.x + cx + fx * hx, p.y + top + 5, p.z + cz + fz * hz), new THREE.Vector3(0, -1, 0));
            const h = rc.intersectObjects(parts, true)[0]; if (h) hits.push(h.point.y - p.y);
        }
        b.mesh.scale.y = sy; b.mesh.updateMatrixWorld(true);
        if (hits.length) { hits.sort((a, c) => a - c); roof = hits[Math.floor(hits.length / 2)]; }
    }
    const col = (S.sides[b.side] && S.sides[b.side].col) || (S.sides[b.side].style === 'ay' ? '#2f7a3a' : '#a82a20');
    const g = new THREE.Group(); u.deco = g; b.mesh.add(g);
    const cloth = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: '#e0b04a', metalness: 0.75, roughness: 0.3 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4a3422', roughness: 1 });
    const flag = (x, z, h, w, base = top) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 5), wood); pole.position.set(x, base + h / 2, z); g.add(pole);
        const f = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.6, 4, 1), cloth);
        const pp = f.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 3) * 0.12);
        f.position.set(x + w / 2, base + h - w * 0.32, z); g.add(f);
        if (lv >= 3 && (!districtTrim || mainKeep)) { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), gold); ball.position.set(x, base + h + 0.08, z); g.add(ball); }
    };
    if (key === 'keep' && u.reviewArt === 'keep') {
        // Keep ranks earn their usual buffs; this skin already has turrets and a dome.
        // Add pennants to real parapets, without stacking a second floating dome.
        const anchors=[[-1.83,4.62,4.39],[1.83,4.62,4.39],[-4.18,-1.98,3.31],[4.18,-1.98,3.31]];
        for (const [x,z,y] of anchors.slice(0,Math.min(4,lv-1))) flag(x,z,1.27,0.87,y);
    } else if (key === 'keep' && (!districtTrim || mainKeep)) {
        const n = Math.min(4, lv - 1);
        [[-1, -1], [1, 1], [1, -1], [-1, 1]].slice(0, n).forEach(([sx, sz]) => flag(cx + sx * (hx - 0.6), cz + sz * (hz - 0.6), 3.2, 1.6));
        if (lv >= 3 && lv < 5) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 8), gold); fin.position.set(cx, roof + 0.7, cz); g.add(fin); }
        if (lv >= 4) for (const s of [-1, 1]) {
            const hang = new THREE.Mesh(new THREE.PlaneGeometry(1.3, top * 0.45), cloth);
            hang.position.set(cx + s * hx * 0.45, top * 0.62, cz + hz + 0.06); g.add(hang);
            const trim = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.12), gold); trim.position.set(hang.position.x, top * 0.62 - top * 0.225, cz + hz + 0.07); g.add(trim);
        }
        if (lv >= 5) { const em = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 8, 18, S.sides[b.side].style === 'ay' ? Math.PI * 1.4 : Math.PI * 2), gold); em.position.set(cx, top * 0.85, cz + hz + 0.12); g.add(em); }
        // from level 3 the keep grows corner turrets, at level 5 a great dome (or spire) crowns it
        const stoneM = new THREE.MeshStandardMaterial({ color: S.sides[b.side].style === 'ay' ? '#d9c39a' : '#bdb6a8', roughness: 0.9 });
        if (lv >= 3) for (const [sx, sz] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) {
            // Upright upgrade trim must not occupy a passage the base building doesn't own.
            const ix=b.def.w*W.CELL/2-1.15, iz=b.def.d*W.CELL/2-1.15;
            const tx=THREE.MathUtils.clamp(cx+sx*(hx+.2),-ix,ix), tz=THREE.MathUtils.clamp(cz+sz*(hz+.2),-iz,iz);
            const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, top * 0.95, 10), stoneM); tw.position.set(tx, top * 0.475, tz); tw.castShadow = true; g.add(tw);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 10), lv >= 4 ? gold : new THREE.MeshStandardMaterial({ color: '#7a3a2a', roughness: 0.8 })); cap.position.set(tw.position.x, top * 0.95 + 0.8, tw.position.z); g.add(cap);
        }
        if (lv >= 5) {
            const dome = S.sides[b.side].style === 'ay' ? new THREE.Mesh(new THREE.SphereGeometry(hx * 0.45, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold) : new THREE.Mesh(new THREE.ConeGeometry(hx * 0.35, hx * 1.2, 8), gold);
            dome.position.set(cx, roof - 0.15 + (S.sides[b.side].style === 'ay' ? 0 : hx * 0.6), cz); dome.castShadow = true; g.add(dome);
            // a drum under the dome, and a gilded crescent or cross on its crown
            const drum = new THREE.Mesh(new THREE.CylinderGeometry(hx * 0.47, hx * 0.5, 0.5, 20), stoneM); drum.position.set(cx, roof + 0.05, cz); g.add(drum);
            if (S.sides[b.side].style === 'ay') { dome.position.y = roof + 0.3; const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 6), gold); fin.position.set(cx, roof + 0.3 + hx * 0.45 + 0.4, cz); g.add(fin); }
        }
    } else if (town) {
        // the town round a strong keep looks better kept: a dressed stone footing, then a pennant, then a gilded finial
        if(lv>=3){
            const hw=b.def.w*W.CELL/2,hd=b.def.d*W.CELL/2;
            const left=Math.max(-hw,cx-hx-.125),right=Math.min(hw,cx+hx+.125),near=Math.max(-hd,cz-hz-.125),far=Math.min(hd,cz+hz+.125);
            if(right>left&&far>near){const base=new THREE.Mesh(new THREE.BoxGeometry(right-left,.35,far-near),new THREE.MeshStandardMaterial({color:'#b9ab90',roughness:.95}));base.position.set((left+right)/2,.12,(near+far)/2);base.receiveShadow=true;g.add(base);}
        }
        if (lv >= 4) flag(cx + hx * 0.6, cz + hz * 0.6, 1.4, 0.7);
        if (lv >= 5 && !districtTrim) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 6), gold); fin.position.set(cx, roof + 0.3, cz); g.add(fin); }
    } else if (b.kind === 'tower' && lv >= 2) flag(cx, cz, 2.4, 1.1);
    else if (b.kind === 'gate' && lv >= 2) {
        for (const s of [-1, 1]) { const band = new THREE.Mesh(new THREE.BoxGeometry(hx * 1.6, 0.14, 0.06), new THREE.MeshStandardMaterial({ color: '#3a3a3a', metalness: 0.6, roughness: 0.5 })); band.position.set(cx, top * (0.35 + s * 0.12), cz + hz + 0.05); g.add(band); }
        if (lv >= 3) flag(cx, cz, 2.0, 1.0);
    } else if (b.kind === 'wall' && lv >= 3 && b.id % 3 === 0) flag(cx, cz, 1.6, 0.8);
}
function addSoldier(side, troop, x, z) {
    const tr = TROOPS[troop], sd = S.sides[side];
    const p = addPerson(side, 'soldier', x, z, figFor(side, troop));
    p.troop = troop; p.hp = p.maxHp = Math.round(tr.hp * hpMul(side, troop, 0.15)); p.speed = tr.speed * drillMul(side); p.post = [x, z];
    p.rot = side === 0 ? 0.6 : 3.7;
    return p;
}

// ---------------------------------------------------------------- reserves
// An army larger than this device can draw is kept as a number: the men past the field limit wait in the
// reserve (by troop), and each time the field thins one of them marches out of the barracks. The battle is
// still fought by every man; the phone only ever draws as many as it can hold. Engines never wait.
// how many foot soldiers a side keeps on the field: a phone that runs smoothly shows a fuller battle, one that
// struggles fewer (the rest wait in the reserve); a computer shows many more
let FIELD_CAP = PHONE_VIEW ? 170 : 320;
function fieldCapNow(side=0) { return PHONE_VIEW ? (PERF.lv >= 4 ? 110 : PERF.lv >= 3 ? 135 : PERF.lv >= 2 ? 155 : playerFieldMix(side) ? 185 : 180) : 320; }
const mixType = t => t !== 'lord' && !!TROOPS[t] && !TROOPS[t].siege;
const MIX_TYPES=Object.keys(TROOPS).filter(mixType);
const playerFieldMix = side => TEST_FIELD_MIX && side===0 && !S.qb && !S.raid && (!ONCASTLE || TEST_HOME);
function mixField(side, entering=null) {
    const men=S.people.filter(p=>p.side===side&&p.role==='soldier'&&!p.dead&&mixType(p.troop));
    const active=Object.create(null), demand=Object.create(null), waiting=reserveOf(side);
    for(const p of men)active[p.troop]=(active[p.troop]||0)+1;
    for(const t of MIX_TYPES)demand[t]=(active[t]||0)+(Math.max(0,Math.floor(Number(waiting[t])||0)));
    if(entering)demand[entering]++;
    const shares=fieldShares(fieldCapNow(side),demand,MIX_TYPES);
    return {men,active,waiting,shares};
}
function mixDonor(plan, taking, sd) {
    const k=sd.keep;
    if(!k?.alive || S.battle || rally?.men?.length)return null;
    const enemies=S.people.filter(o=>!o.dead&&!sameTeam(o.side,sd.id)&&(o.role==='lord'||o.role==='soldier'));
    return plan.men.find(p=>p.troop!==taking&&(plan.active[p.troop]||0)>(plan.shares[p.troop]||0)&&!p.dead&&!p.boarded&&!p.ferry&&!p.boarding&&!p.escort&&!p.civilGuard&&!p.pinned&&!p.commandMove&&!p.manualPost&&!p.held&&!p.docked&&!p.goalB&&!p.target&&!p.targetB&&!p.onWall&&!p.reserved&&!p.down&&p.hp>=p.maxHp&&Math.hypot(p.x-k.x,p.z-k.z)<43&&(!p.order||p.order==='move'&&p.post&&!p.march)&&!enemies.some(e=>Math.hypot(p.x-e.x,p.z-e.z)<15))||null;
}
function parkMixed(p, waiting) {
    waiting[p.troop]=(waiting[p.troop]||0)+1;
    pathQ.delete(p); if(boxSel)boxSel.delete(p.id);
    p.dead=true; p.remove=true; p.fig.visible=false;
}
function recruitHasMixSpot(side, troop, sd) {
    const plan=mixField(side,troop);
    if((plan.active[troop]||0)>=(plan.shares[troop]||0))return false;
    const cap=fieldCapNow(side);
    if(plan.men.length<cap)return true;
    if(plan.men.length>cap)return false;
    const other=mixDonor(plan,troop,sd);
    if(!other)return false;
    parkMixed(other,plan.waiting);return true;
}
function fieldFoot(side) { let n = 0; for (const p of S.people) if (p.side === side && p.role === 'soldier' && !p.dead && !TROOPS[p.troop].siege) n++; return n; }
function reserveOf(side) { const sd = S.sides[side]; return sd.reserve || (sd.reserve = {}); }
// Mobile siege gets a separate field budget. No production limit, and no change to ordinary Quick Battle or Online.
const SIEGE_FIELD_CAP=12;
function castleSiegeRules() { return (!PEACE||TEST_HOME||classicTraining()) && !S.qb && !S.raid; }
function fieldSiege(side) { return soldiersOf(side).reduce((n,p)=>n+(TROOPS[p.troop].siege?1:0),0); }
function waitingSiege(side) { return S.sides[side]?.siegeReserve?.length || 0; }
function siegeQueue(sd) { return sd.siegeReserve || (sd.siegeReserve=[]); }
function reserveN(side) { const r = S.sides[side]?.reserve; let n = waitingSiege(side); if (r) for (const k in r) n += r[k]; return n; }
// Display only: pull from the same finished reserves used by the top army total.
function rosterWaitingByType(side) {
    const sd = S.sides[side], by = Object.create(null);
    for (const [t,n] of Object.entries(sd?.reserve || {})) if (Object.hasOwn(TROOPS,t) && Number.isFinite(n) && n > 0) by[t]=n;
    for (const [t] of sd?.siegeReserve || []) if (TROOPS[t]?.siege) by[t]=(by[t]||0)+1;
    return by;
}
function castleSiegeSpawn(sd, t) {
    const bar=storesOf(sd.id,'barracks')[0], keep=sd.keep;
    if (!keep?.alive) return null;
    const [x,z]=bar ? doorOf(bar) : [keep.x+6,keep.z+6];
    const pass=passFor({side:sd.id,role:'soldier',troop:t,order:'move'});
    const crowdHere=S.people.filter(p=>!p.dead&&Math.hypot(p.x-x,p.z-z)<20);
    return ringFind(x,z,15,(xx,zz)=>{
        if (W.isWater(xx,zz) || (W.CFG.river && riverBank(xx,zz)!==riverBank(keep.x,keep.z))) return false;
        const [i,j]=W.cellOf(xx,zz);
        return W.inGrid(i,j) && pass(W.idx(i,j))>=0 && !crowdHere.some(p=>Math.hypot(p.x-xx,p.z-zz)<(p.machine?2.5:1.4));
    });
}
const SIEGE_MIX_TYPES=Object.keys(TROOPS).filter(t=>TROOPS[t].siege);
function siegeMixField(sd, entering=null) {
    const men=soldiersOf(sd.id).filter(p=>TROOPS[p.troop].siege), active=Object.create(null), demand=Object.create(null);
    for(const p of men)active[p.troop]=(active[p.troop]||0)+1;
    for(const t of SIEGE_MIX_TYPES)demand[t]=active[t]||0;
    for(const [t] of sd.siegeReserve||[])if(TROOPS[t]?.siege)demand[t]++;
    if(entering)demand[entering]++;
    return {men,active,shares:fieldShares(SIEGE_FIELD_CAP,demand,SIEGE_MIX_TYPES)};
}
function parkMixedSiege(p, sd) {
    siegeQueue(sd).push([p.troop,p.hp,false]);
    // The engine goes to reserve. Already-trained field escorts stay as infantry.
    for(const q of S.people)if(q.escort===p){q.escort=null;if(q.order==='escort')q.order=null;}
    pathQ.delete(p); if(boxSel)boxSel.delete(p.id);
    p.dead=true;p.remove=true;p.fig.visible=false;if(p.machine)p.machine.visible=false;
}
function recruitHasSiegeSpot(t, sd) {
    const plan=siegeMixField(sd,t);
    if((plan.active[t]||0)>=(plan.shares[t]||0))return false;
    if(plan.men.length<SIEGE_FIELD_CAP)return true;
    if(plan.men.length>SIEGE_FIELD_CAP)return false;
    const other=mixDonor(plan,t,sd);
    if(!other || S.people.some(q=>q.escort===other&&(q.boarded||q.order==='ferry')))return false;
    parkMixedSiege(other,sd);return true;
}
let siegeReserveT=0;
function siegeReserveTick(dt) {
    if (!castleSiegeRules() || S.over || !S.sides.some(sd=>sd?.siegeReserve?.length)) return;
    siegeReserveT-=dt;
    if (siegeReserveT>0) return;
    siegeReserveT=.35;
    for (const sd of S.sides) {
        const queue=sd.siegeReserve;
        if (!queue?.length || sd.lost) continue;
        const mixed=playerFieldMix(sd.id);
        let index=0,donor=null;
        if(mixed){
            const plan=siegeMixField(sd);
            if(plan.men.length>SIEGE_FIELD_CAP)continue;
            let miss=0;index=-1;
            for(let i=0;i<queue.length;i++){const t=queue[i][0],gap=(plan.shares[t]||0)-(plan.active[t]||0);if(gap>miss){miss=gap;index=i;}}
            if(index<0)continue;
            if(plan.men.length===SIEGE_FIELD_CAP){donor=mixDonor(plan,queue[index][0],sd);if(!donor||S.people.some(q=>q.escort===donor&&(q.boarded||q.order==='ferry')))continue;}
        } else if(fieldSiege(sd.id)>=SIEGE_FIELD_CAP) continue;
        const [t,hp,crew]=queue[index], pos=castleSiegeSpawn(sd,t);
        if (!pos) continue;
        if(donor)parkMixedSiege(donor,sd);
        const p=addSoldier(sd.id,t,...pos);
        if (hp!==null) p.hp=hp; // Keep exact saved condition for old equipment, even after upgrades.
        addMachine(p);
        queue.splice(index,1);
        if (crew) attachSiegeEscort(p);
        const battle=S.battle;
        if (battle?.att===sd.id && !(rally && sd.id===0)) {
            const b=battle.men.find(m=>!m.dead && m.goalB?.alive)?.goalB || S.sides[1-sd.id]?.keep;
            if (b?.alive) { p.order='attack'; p.goalB=p.targetB=b; walkTo(p,b.x,b.z); battle.men.push(p); }
        }
    }
}
let reserveT = 0, rosterNoticeBattle = null;
function reserveTickWar(dt) {
    if (!(dt > 0)) return;
    FIELD_CAP = fieldCapNow();  // A rendered frame can arrive while simulation time is stopped.
    if ((reserveT -= dt) > 0) return;
    reserveT = 0.5;
    // the war has an end: a foe with no barracks left and not one soldier, in the field or in reserve,
    // gives up his castle (no more endless back and forth once his army is truly gone)
    const foe = S.sides[1];
    if (foe && !foe.lost && !PEACE && !S.battle && S.t > 300 && !storesOf(1, 'barracks').length && !fieldFoot(1) && !reserveN(1)
        && !S.people.some(p => p.side === 1 && p.role === 'soldier' && !p.dead)) { castleFalls(1); return; }
    for (let side = 0; side < S.sides.length; side++) {
        const sd = S.sides[side], footReserve=sd?.reserve;
        if (!sd || sd.lost || !footReserve || !Object.values(footReserve).some(n=>n>0)) continue;
        const waiting=Object.values(footReserve).reduce((n,k)=>n+k,0);
        let room = fieldCapNow(side) - fieldFoot(side);
        const mixed = playerFieldMix(side);
        if (room <= 0 && (!mixed || room < 0)) {
            if (side === 0 && S.battle && rosterNoticeBattle !== S.battle && !document.hidden) {
                rosterNoticeBattle = S.battle;
                floatText(cam.tx, W.groundHeight(cam.tx, cam.tz) + 2.6, cam.tz,
                    L('selArmyWaitingBattle', menN(waiting)), 'army-arrived army-waiting-battle');
            }
            continue;
        }
        if (side === 0 && S.battle) rosterNoticeBattle = S.battle;
        const bar = storesOf(side, 'barracks')[0];
        let [dx, dz] = bar ? doorOf(bar) : [sd.keep.x + 6, sd.keep.z + 6];
        // the reserve is part of the army in the field, not reinforcements from home: when the army is out,
        // they step out at the back of its ranks (open ground, no enemy close), so they look as if they had
        // marched with it all along
        const B0 = S.battle, out = (B0 && B0.att === side ? B0.men : soldiersOf(side)).filter(o => !o.dead && !o.boarded && !TROOPS[o.troop].siege);
        const sp = armyRear(side, out, dx, dz);
        let near = false;
        if (sp) { dx = sp[0]; dz = sp[1]; near = true; }
        const r = reserveOf(side);
        let arrived = 0;
        for (let n = 0; n < (mixed ? 3 : Math.min(room, 3)); n++) {
            let t = null;
            if(mixed){
                const plan=mixField(side);
                let miss=0;
                for(const k of MIX_TYPES){const gap=(plan.shares[k]||0)-(plan.active[k]||0);if(r[k]>0&&gap>miss){t=k;miss=gap;}}
                if(!t || plan.men.length>FIELD_CAP) break;
                if(plan.men.length===FIELD_CAP){const other=mixDonor(plan,t,sd);if(!other)break;parkMixed(other,r);}
            } else for (const k in r) if (r[k] > 0 && (!t || r[k] > r[t])) t = k;
            if (!t) break;
            r[t]--; if (!r[t]) delete r[t];
            const p = addSoldier(side, t, dx + (n - 1) * 1.2, dz + (near ? 0 : 1));
            arrived++;
            const B = S.battle;
            if (B && B.att === side) {
                // his side is on the attack: the fresh man follows the assault
                const lead = B.men.find(o => !o.dead && o.goalB && o.goalB.alive);
                const goal = lead ? lead.goalB : S.sides[1 - side] && S.sides[1 - side].keep;
                if (goal && goal.alive) { p.order = 'attack'; p.goalB = goal; p.targetB = goal; walkTo(p, goal.x, goal.z); B.men.push(p); continue; }
            }
            if (near) { p.post = [dx, dz]; p.order = null; continue; }   // he stands with the army where it is
            const rr = sd.rally || [sd.keep.x + 10, sd.keep.z + 12], k2 = fieldFoot(side);
            const gx = rr[0] + (k2 % 6) * 1.3 - 3, gz = rr[1] + Math.floor(k2 / 6) % 12 * 1.3;
            p.post = [gx, gz]; p.order = 'move'; walkTo(p, gx, gz);
        }
        if (arrived && !document.hidden && Math.hypot(dx - cam.tx, dz - cam.tz) < cam.dist * 1.1) {
            markArmyArrival(side, dx, dz, arrived);
        }
    }
}

// the back of an army in the field: behind its middle, away from where it faces (its goal, or the enemy),
// on ground a man can stand on with no enemy close. null when the army is at home (by the barracks).
function armyRear(side, men, homeX, homeZ) {
    if (men.length < 3) return null;
    let cx = 0, cz = 0; for (const o of men) { cx += o.x; cz += o.z; } cx /= men.length; cz /= men.length;
    if (Math.hypot(cx - homeX, cz - homeZ) < 40) return null;
    const goal = (men.find(o => o.goalB && o.goalB.alive) || {}).goalB || (S.sides[1 - side] && S.sides[1 - side].keep);
    let fx = goal ? goal.x - cx : 0, fz = goal ? goal.z - cz : 1; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    let spread = 0; for (const o of men) spread = Math.max(spread, (o.x - cx) * -fx + (o.z - cz) * -fz);
    const pass = passFor({ side, role: 'soldier', order: 'move' });
    const foes = S.people.filter(o => !o.dead && o.side !== side && (o.role === 'soldier' || o.role === 'lord'));
    const ok = (x, z) => { const [i, j] = W.cellOf(x, z); if (!W.inGrid(i, j) || pass(W.idx(i, j)) < 0 || W.isWater(x, z)) return false; for (const e of foes) if (Math.abs(e.x - x) < 15 && Math.abs(e.z - z) < 15 && Math.hypot(e.x - x, e.z - z) < 15) return false; return true; };
    for (const back of [Math.min(spread, 20) + 4, 8, 3]) { const q = ringFind(cx - fx * back, cz - fz * back, 10, ok); if (q) return q; }
    return null;
}

// Keep a dry Move on its intended riverbank unless a unit starts across it.
function riverBank(x, z) { return W.CFG.river ? (z < W.riverZ(x) ? -1 : 1) : 0; }
function withinCastleLand(side,k,x,z){
    const d=(x-k.x)**2+(z-k.z)**2;
    if(d<=CORE_BUILD_REACH**2)return true;
    if(side!==0||!(TEST_HOME||ADVISOR_TEST)||TEST_DEFENSE||W.MAP!=='green'||d>GREEN_TEST_BUILD_REACH**2||riverBank(x,z)!==riverBank(k.x,k.z))return false;
    const foe=S.sides[1]?.keep;
    return !foe||(x-foe.x)**2+(z-foe.z)**2>=100**2;
}
const riverBanks = W.CFG.river ? new Int8Array(W.N * W.N) : null;
if (riverBanks) for (let i = 0; i < W.N; i++) {
    const river = W.riverZ(W.cellCenter(i, 0)[0]);
    for (let j = 0; j < W.N; j++) riverBanks[W.idx(i, j)] = W.cellCenter(i, j)[1] < river ? -1 : 1;
}
// the cost of stepping onto a cell for this person
function passFor(p) {
    const side = p.side, breach = p.role === 'soldier' || p.role === 'lord';
    return (k) => {
        const bank = p.order === 'move' && p.commandMove?.bank;
        const span = p.order === 'move' && p.commandMove?.span;
        const ford = p.order === 'move' && p.commandMove?.ford;
        if (ford && (W.flags[k] & (W.F_WATER | W.F_FORD)) && waterLane(k)!==ford) return -1;
        if (span && (W.flags[k] & (W.F_WATER | W.F_FORD)) && crossingSpanAt.get(k)?.key !== span) return -1;
        if (bank && riverBanks[k] !== bank) return -1;
        const f = W.flags[k];
        if (f & (W.F_WATER | W.F_EDGE)) { const bb = W.occ[k] >= 0 ? byId.get(W.occ[k]) : null; return bridgeOpen(bb) && !(f & W.F_EDGE) ? 0 : -1; }
        const bid = W.occ[k];
        if (bid >= 0) {
            const b = byId.get(bid);
            if (!b || !b.alive) return 0;
            if (b.kind === 'campfire') return 0.5;
            if (b.def.moat) return 4;
            if (b.def.bridge) return bridgeOpen(b) ? 0 : -1;
            if (b.kind === 'farm') return 0.3;
            if (b.def.gate && sameTeam(b.side, side) && b.gateMode !== 'shut') return 0;
            if (b.climb && b.climb[side] && /wall|tower/.test(b.kind)) return 2;
            if (breach && b.side !== side && p.order === 'attack') return /wall|gate/.test(b.kind) ? 14 : 30;
            return -1;
        }
        return ((f & W.F_TREE) ? 0.4 : (f & W.F_FORD ? 1 : 0)) + (bank && (f & W.F_SHORE) ? 0.65 : 0);   // a ford is open ground for the march (24 Dec 2026)
    };
}
// Paths are shared out: each step of the game may look at so many cells, and a man whose turn has not come
// waits a moment for his path (a whole army ordered to attack used to search all at once and freeze the
// game for a second). Men setting out from the same spot to the same place share one search for a while.
// Large Castle marches can choose a dry exit that doesn't squeeze through a one-tile pinch.
// The collision grid itself never changes, and a usable narrow route remains a fallback.
let trafficVer=-1;
const neckMemo=new Int8Array(W.N*W.N), trafficBase=passFor({side:0,role:'soldier',order:'move'});
function castleNeck(k){
    if(trafficVer!==pathVer){trafficVer=pathVer;neckMemo.fill(0);}
    if(neckMemo[k])return neckMemo[k]===2;
    const i=k%W.N,j=(k/W.N)|0,b=W.occ[k]>=0?byId.get(W.occ[k]):null,wet=W.flags[k]&(W.F_WATER|W.F_FORD);
    let n=false;
    if(i>0&&i<W.N-1&&j>0&&j<W.N-1&&!wet&&!(b?.def.gate||b?.def.bridge)&&trafficBase(k)>=0){
        const x=k-1,y=k+1,a=k-W.N,c=k+W.N;
        n=((W.occ[x]>=0||W.occ[y]>=0)&&trafficBase(x)<0&&trafficBase(y)<0)||
          ((W.occ[a]>=0||W.occ[c]>=0)&&trafficBase(a)<0&&trafficBase(c)<0);
    }
    neckMemo[k]=n?2:1;return n;
}
const wideRoadPass=base=>k=>castleNeck(k)?-1:base(k);
function moveRoadPass(p){return p.commandMove?.wide?(p._widePass||=(wideRoadPass(passFor(p)))):passFor(p);}
function broadCastleRoad(field,base,men,cx,cz){
    if(!field)return null;
    // Sample representatives from across the roster, not only the first few men standing side by side.
    const stride=Math.max(1,Math.floor(men.length/12));let pinch=false;
    for(let i=0;i<men.length&&!pinch;i+=stride){const p=men[i],r=W.fieldRoad(field,p.x,p.z,base);pinch=!!r?.reached&&r.cells.some(castleNeck);}
    if(!pinch)return null;
    const dry=wideRoadPass(base),alt=W.distField(cx,cz,dry,44000);
    for(const p of men){const k=W.idx(...W.cellOf(p.x,p.z));if(base(k)>=0&&Number.isFinite(field.D[k])&&(!Number.isFinite(alt.D[k])||alt.D[k]>field.D[k]*1.65+10))return null;}
    return {alt,dry};
}
const PATH_BUDGET = 7000;
let pathBudget = PATH_BUDGET, pathVer = 0;
const pathQ = new Set(), pathCache = new Map();
function pathKey(p, x, z) {
    const [si, sj] = W.cellOf(p.x, p.z), [ti, tj] = W.cellOf(x, z);
    const sh = Math.abs(ti - si) + Math.abs(tj - sj) > 40 ? 3 : 1;   // far off: men from the same quarter share a route
    return (p.commandMove?.wide?'w|':'')+p.side + '|' + (p.commandMove?.bank || 0) + '|' + (p.commandMove?.span || p.commandMove?.ford || '') + '|' + (p.order === 'attack' ? 'a' : p.role === 'soldier' || p.role === 'lord' ? 's' : 'w') + '|' + (si >> sh) + ',' + (sj >> sh) + '|' + ti + ',' + tj;
}
function castleDryCommand(p,x,z){
    return TEST_FIELD_MIX&&!S.qb&&!S.raid&&p.order==='move'&&!!p.commandMove&&
        !p.commandMove.span&&(!W.CFG.river||riverBank(x,z)===riverBank(p.x,p.z));
}
function setPath(p, r, x, z) {
    p.path = r.pts.slice(); p.pi = 0; p.pathCells = r.cells; p.dryCentering=false;
    if (!p.path.length) p.path = p.commandMove && p.order === 'move' && !r.reached ? [] : [[x, z]];
    const roadCost=p.commandMove?.g.fordSearch?Infinity:1;
    if(p.path.length&&(castleDryCommand(p,x,z)||p.commandMove?.g.fordSearch)&&!moveGridClear(p,p.x,p.z,...p.path[0],roadCost)){
        // A road solved from the centre of a tile can clip the wall corner
        // when the soldier was nudged to the very edge of that tile.
        const cell=W.cellOf(p.x,p.z),at=W.cellCenter(...cell),first=p.path[0];
        if(moveGridClear(p,...at,...first,roadCost)&&Math.hypot(at[0]-p.x,at[1]-p.z)>.08){
            p.path.unshift(at);p.pathCells=[W.idx(...cell),...r.cells];
            p.dryCentering=true;p.smoothT=.5;
        }
    }
}
// a road already found by one of his comrades to the same place: he walks straight to the nearest point of it
// he can reach, and follows it from there. A whole army ordered at once used to search one road per man, so
// most of them stood waiting their turn (orders seemed to need two or three taps, half the army stayed)
const routes = new Map();
function routeKey(p, x, z, di = 0, dj = 0) { const [ti, tj] = W.cellOf(x, z); return (p.commandMove?.wide?'w|':'')+p.side + '|' + (p.commandMove?.bank || 0) + '|' + (p.commandMove?.span || p.commandMove?.ford || '') + '|' + (p.order === 'attack' ? 'a' : p.role === 'soldier' || p.role === 'lord' ? 's' : 'w') + '|' + ((ti >> 2) + di) + ',' + ((tj >> 2) + dj); }   // goals within a few metres share
function borrowRoute(p, x, z) {
    const list = [];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const l = routes.get(routeKey(p, x, z, di, dj)); if (l) list.push(...l); }
    for (const R of list) {
        if (R.ver !== pathVer || S.t - R.t > 6 || !R.r.pts.length) continue;
        const pts = R.r.pts; let bk = -1, bd = 900;
        for (let k = 0; k < pts.length; k++) { const dx = pts[k][0] - p.x, dz = pts[k][1] - p.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bk = k; } }
        if (bk < 0 || !(castleDryCommand(p,x,z)?moveGridClear(p,p.x,p.z,...pts[bk],1):lineClear(p, pts[bk][0], pts[bk][1]))) continue;
        const out = { pts: pts.slice(bk), cells: R.r.cells.slice(bk), reached: R.r.reached };
        // the road ends near his own place in the ranks: the last steps go to it
        const e = out.pts[out.pts.length - 1];
        if (Math.hypot(e[0] - x, e[1] - z) > 0.8) {
            if (!lineClear({ x: e[0], z: e[1], side: p.side, role: p.role, order: p.order, troop: p.troop, commandMove:p.commandMove?.wide?p.commandMove:null }, x, z)) continue;
            const [ci, cj] = W.cellOf(x, z); out.pts.push([x, z]); out.cells.push(W.idx(ci, cj));
        }
        return out;
    }
    return null;
}
function keepRoute(p, x, z, r) {
    if (!r.pts.length) return;
    const k = routeKey(p, x, z); let list = routes.get(k);
    if (!list) { list = []; routes.set(k, list); if (routes.size > 300) routes.delete(routes.keys().next().value); }
    list.unshift({ r, t: S.t, ver: pathVer }); if (list.length > 6) list.length = 6;
}
// his road from the army's road map, ending at his own place in the ranks when that is a clear step away
function fieldRoad(p, F, pass, x, z) {
    const r = W.fieldRoad(F, p.x, p.z, pass);
    if (!r || !r.reached) return null;
    if (!r.pts.length) { r.pts.push([x, z]); const [ci, cj] = W.cellOf(x, z); r.cells.push(W.idx(ci, cj)); return r; }
    const e = r.pts[r.pts.length - 1];
    if (Math.hypot(e[0] - x, e[1] - z) > 0.8 && lineClear({ x: e[0], z: e[1], side: p.side, role: p.role, order: p.order, troop: p.troop, commandMove:p.commandMove?.wide?p.commandMove:null }, x, z)) { const [ci, cj] = W.cellOf(x, z); r.pts.push([x, z]); r.cells.push(W.idx(ci, cj)); }
    else if (Math.hypot(e[0] - x, e[1] - z) <= 0.8) r.pts[r.pts.length - 1] = [x, z];
    return r;
}
function walkTo(p, x, z, force = false) {
    // After a rejected road near a wet corner, a path reused from a neighboring
    // cell can replay the very corner that failed. Let the bounded retry start
    // with this unit's real cell instead of handing it the same borrowed road.
    const freshFord=force&&p.order==='move'&&!p.target&&p.commandMove?.g.fordSearch&&!p.commandMove.span&&p.commandMove.attempts>=2;
    const key = pathKey(p, x, z), hit = pathCache.get(key);
    if (!freshFord && hit && hit.ver === pathVer && S.t - hit.t < 4 && (hit.r.reached || !p.commandMove || p.commandMove.attempts < 2) &&
        (!castleDryCommand(p,x,z)||!hit.r.pts.length||moveGridClear(p,...W.cellCenter(...W.cellOf(p.x,p.z)),...hit.r.pts[0],1))) { setPath(p, hit.r, x, z); p.pathWait = null; pathQ.delete(p); return hit.r.reached; }
    if (!freshFord && (p.role === 'soldier' || p.role === 'lord')) { const br = borrowRoute(p, x, z); if (br && (br.reached || !p.commandMove)) { setPath(p, br, x, z); p.pathWait = null; pathQ.delete(p); return br.reached; } }
    if (!force && pathBudget <= 0 && p.role === 'soldier') {
        // no effort left this step: he stands and his path comes in a later step
        p.path = [[p.x, p.z]]; p.pi = 0; p.pathCells = null; p.pathWait = [x, z]; pathQ.add(p);
        return true;
    }
    // soldiers search greedier (a near-best road found with far less effort): an army of them otherwise
    // searched the whole map each time it was ordered against a walled castle
    const sol = p.role === 'soldier' || p.role === 'lord';
    const pass=moveRoadPass(p);
    let r;
    if(freshFord&&p.commandMove.attempts>=3){
        // A shore pocket can exhaust a forward search aimed over water. On the final
        // attempt search backward from the exact dry slot, without loosening the route.
        const F=W.distField(x,z,pass,44000,true);
        r=W.fieldRoad(F,p.x,p.z,pass);
        pathBudget-=F.seen;
        if(r?.reached&&r.pts.length)r.pts[r.pts.length-1]=[x,z];
    }else{
        r=W.findPath(p.x,p.z,x,z,pass,freshFord?22000:sol?14000:42000,freshFord?1.45:sol?2.2:1.05);
        pathBudget-=W.pathNodes;
    }
    if(!r||(!r.reached&&p.commandMove?.g.fordSearch))r={pts:[],cells:[],reached:false};
    pathCache.set(key, { r, t: S.t, ver: pathVer });
    if (sol) keepRoute(p, x, z, r);
    if (pathCache.size > 600) { const old = pathCache.keys().next().value; pathCache.delete(old); }
    setPath(p, r, x, z); p.pathWait = null; pathQ.delete(p);
    return r.reached;
}
// can he walk straight from where he stands to (x, z)? water, buildings and walls in the way say no
function lineClear(p, x, z) {
    const pass = moveRoadPass(p), d = Math.hypot(x - p.x, z - p.z), n = Math.ceil(d / (W.CELL * 0.7));
    for (let s = 1; s < n; s++) {
        const [i, j] = W.cellOf(p.x + (x - p.x) * s / n, p.z + (z - p.z) * s / n);
        if (!W.inGrid(i, j)) return false;
        const c = pass(W.idx(i, j));
        if (c < 0 || c >= 2) return false;
    }
    return true;
}
let pathFrame = true;
function pathTick() {
    if (!pathFrame) return;   // the paths get one share of work per drawn frame, however many steps that frame runs
    pathFrame = false;
    pathBudget = PERF.lv >= 2 ? PATH_BUDGET * 0.6 : PERF.lv === 1 ? PATH_BUDGET * 0.8 : PATH_BUDGET;
    for (const p of pathQ) {
        if (pathBudget <= 0) break;
        pathQ.delete(p);
        if (p.dead || !p.pathWait) continue;
        const [x, z] = p.pathWait;
        walkTo(p, x, z, true);
    }
}
// a queue of small steps is how every working man is run: walk here, work so long, call this
const A = {
    walk: (x, z) => ({ do: 'walk', x, z }),
    work: (t, pose = 'work', fx = null, fz = null) => ({ do: 'work', t, pose, fx, fz }),
    call: (f) => ({ do: 'call', f }),
    until: (f, note) => ({ do: 'until', f, note })
};
function stepPerson(p, dt) {
    if (!p.act) {
        p.act = p.queue.shift() || null;
        if (!p.act) return false;
        if (p.act.do === 'walk') walkTo(p, p.act.x, p.act.z);
        if (p.act.do === 'work' && (!p.act.paidSiege || p.act.left===undefined)) p.act.left = p.act.t;
    }
    const a = p.act;
    if (a.do === 'walk') {
        if (moveAlong(p, dt)) { p.act = null; p.fig.walk = 0; }
    } else if (a.do === 'work') {
        p.fig.pose = a.pose; p.fig.walk = 0;
        p.fig.workT += dt;
        if (a.fx !== null) faceTo(p, a.fx, a.fz, dt);
        a.left -= dt * crewMul(p);
        if (a.pose === 'work' && Math.floor((a.left + dt) * 1.75) !== Math.floor(a.left * 1.75)) workSound(p);
        if (a.left <= 0) { p.act = null; p.fig.pose = 'stand'; }
    } else if (a.do === 'call') {
        p.act = null;
        const ok = a.f(p);
        if (ok === false) { p.queue.length = 0; }
    } else if (a.do === 'until') {
        p.fig.pose = 'stand'; p.fig.walk = 0;
        a.wait = (a.wait || 0) - dt;
        if (a.wait <= 0) {
            a.wait = 0.8;
            if (a.f(p)) p.act = null; else if (p.home) p.home.note = a.note || '';
        }
    }
    return true;
}
function faceTo(p, x, z, dt) {
    const want = Math.atan2(x - p.x, z - p.z);
    const d = Math.atan2(Math.sin(want - p.rot), Math.cos(want - p.rot));
    p.rot += d * Math.min(1, dt * 8);
}
// Walk each crossed cell, including turns at corners that a coarse sampler can miss.
function moveGridClear(p, x0, z0, x1, z1, maxCost = Infinity, waterOnly = false) {
    const [gi, gj] = W.cellOf(x1, z1);
    let [i, j] = W.cellOf(x0, z0);
    if (i === gi && j === gj) return true;
    const dx = x1 - x0, dz = z1 - z0, ix = Math.sign(dx), iz = Math.sign(dz);
    const [cx, cz] = W.cellCenter(i, j), rx = dx ? W.CELL / Math.abs(dx) : Infinity,
        rz = dz ? W.CELL / Math.abs(dz) : Infinity;
    let tx = dx ? (cx + ix * W.CELL / 2 - x0) / dx : Infinity,
        tz = dz ? (cz + iz * W.CELL / 2 - z0) / dz : Infinity;
    const pass = maxCost===1&&p.commandMove?.wide?moveRoadPass(p):p._pass || (p._pass = passFor(p));
    const ok = (a, b) => { if (!W.inGrid(a, b)) return false; const k = W.idx(a, b); if (waterOnly) return safeWaterCell(k); const c = pass(k); return c >= 0 && c <= maxCost; };
    for (let n = 0; n < W.N * 2; n++) {
        if (i === gi) tx = Infinity;
        if (j === gj) tz = Infinity;
        if (Math.abs(tx - tz) < 1e-8) {
            if (!ok(i + ix, j) || !ok(i, j + iz)) return false;
            i += ix; j += iz; tx += rx; tz += rz;
        } else if (tx < tz) { i += ix; tx += rx; }
        else { j += iz; tz += rz; }
        if (!ok(i, j)) return false;
        if (i === gi && j === gj) return true;
    }
    return false;
}
// a straight line between two points crosses only open ground
function clearWay(p, x0, z0, x1, z1) {
    if (p.commandMove) return moveGridClear(p, x0, z0, x1, z1, 1);
    const pass = p._pass || (p._pass = passFor(p));
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.8);
    for (let i = 1; i < n; i++) {
        const [ci, cj] = W.cellOf(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n);
        if (!W.inGrid(ci, cj)) return false;
        const c = pass(W.idx(ci, cj));
        if (c < 0 || c > 1) return false;
    }
    return true;
}
// a cell this man may not simply walk into: water, a building, or the enemy's wall until it is broken
function solidFor(p, x, z) {
    const [i, j] = W.cellOf(x, z);
    if (!W.inGrid(i, j)) return true;
    const k = W.idx(i, j), bid = W.occ[k];
    if (bid < 0) return false;
    const b = byId.get(bid);
    if (!b || !b.alive || !/wall|gate|tower/.test(b.kind)) return false;
    if (b.climb && b.climb[p.side]) return false;
    return !(b.def.gate && sameTeam(b.side, p.side) && b.gateMode !== 'shut');
}
function moveAlong(p, dt) {
    if (!p.path || p.pi >= p.path.length) return true;
    const boarding = p.order === 'ferry' && localFerry();
    // skip the next corner when the one after it can be reached in a straight line
    if (!p.dryCentering && p.pi + 1 < p.path.length && !(p._lane >= 0 && (p.commandMove || castleAssaultQueue(p,p._waterKey))) && (p.smoothT = (p.smoothT || 0) - dt) <= 0) {
        p.smoothT = 0.25;
        const [nx, nz] = p.path[p.pi + 1];
        if (Math.hypot(nx - p.x, nz - p.z) < 14 && (boarding
            ? moveGridClear(p,p.x,p.z,nx,nz,Infinity,true) && moveGridClear(p,p.x,p.z,nx,nz,1)
            : clearWay(p,p.x,p.z,nx,nz))) p.pi++;
    }
    const [tx, tz] = p.path[p.pi];
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    const ck = W.idx(...W.cellOf(p.x, p.z)), cb = W.occ[ck] >= 0 ? byId.get(W.occ[ck]) : null;
    let step = p.speed * dt * (W.flags[ck] & W.F_FORD ? 0.6 : 1) * (cb && cb.def.moat ? 0.35 : 1);
    if (p.march) { step = marchStep(p, step, dt); if (p.march.g.mode !== 'move' && Math.hypot(p.x - p.march.g.x, p.z - p.march.g.z) < 12) p.march = null; }
    const approach = p.crossingStage;
    const stageGap = approach && Math.hypot(p.x-approach.x,p.z-approach.z)-approach.gap;
    if (p.crossingWait && !(stageGap > .08) && !p.target && (p.order === 'move' || p.order === 'attack')) {
        // Keep the original heading while queued. Looking at a nearby waypoint
        // after every little sideways push makes an engine appear to spin.
        p.fig.walk = 0; p.fig.pose = 'stand'; return false;
    }
    if (p.crossingWait && approach) step=Math.min(step,Math.max(0,stageGap));
    if (p.laneBrake && (p.march?.g.mode === 'move'||castleAssaultQueue(p,p._waterKey))) step *= 0.38;
    const nx = d <= step ? tx : p.x + dx / d * step, nz = d <= step ? tz : p.z + dz / d * step;
    if (p.side === 0 && !p.commandMove?.bank && !p.target && (p.order === 'move' || p.order === 'attack')) {
        const nextK = W.idx(...W.cellOf(nx,nz));
        if (nextK !== ck) {
            const lane = waterLane(nextK);
            const mark = p.crossingMark;
            if (lane && lane !== waterLane(ck) && (!mark || mark.key!==lane || !mark.pass || mark.out)) {
                p._entryK=nextK; p.fig.walk=0; p.fig.pose='stand'; return false;
            }
            if (lane) p._entryK=-1;
        }
    }
    if (p.commandMove && p.order === 'move' && !p.target && !moveGridClear(p, p.x, p.z, nx, nz)) {
        const [cx, cz] = W.cellCenter(...W.cellOf(p.x, p.z));
        if (p.commandMove.turnCell !== ck && Math.hypot(cx-p.x, cz-p.z) > 0.12) {
            p.commandMove.turnCell = ck;
            p.path = [[cx, cz], ...p.path.slice(p.pi)];
            p.pathCells = [ck, ...(p.pathCells || []).slice(p.pi)]; p.pi = 0; p.smoothT = 0.7;
        } else if (p.commandMove.attempts < 3) queueCommandPath(p);
        else { p.path = []; p.pi = 0; }
        p.fig.walk = 0; return false;
    }
    // Active combat, patrol and other ground paths respect water as well. Do not
    // change their targets or cap their ordinary wall/terrain costs.
    if ((p.role === 'soldier' || p.role === 'lord') && !p.boarded && !p.onWall && !p.climb && (p.order !== 'ferry' || localFerry()) &&
        !moveGridClear(p, p.x, p.z, nx, nz, Infinity, true)) {
        p.fig.walk = 0;
        if (p.repath <= 0 || !p.pathCells) {
            const goal = p.target ? [p.target.x, p.target.z] : p.path.at(-1);
            walkTo(p, ...goal); p.repath = 1.5;
        }
        return false;
    }
    // never through a wall: a short cut that runs into one becomes a proper path (through the gate or the breach)
    if ((p.role === 'soldier' || p.role === 'lord') && !p.climb && (W.cellOf(nx, nz)[0] !== W.cellOf(p.x, p.z)[0] || W.cellOf(nx, nz)[1] !== W.cellOf(p.x, p.z)[1]) && solidFor(p, nx, nz) && !solidFor(p, p.x, p.z)) {
        const cellOnPath = p.pathCells && p.pathCells[p.pi] === W.idx(...W.cellOf(nx, nz));
        if (!cellOnPath) { if ((p.repath || 0) <= 0) { const last = p.commandMove && !p.target && p.order === 'move' ? p.commandMove.to : p.path[p.path.length - 1]; walkTo(p, last[0], last[1]); p.repath = 1; } p.fig.walk = 0; return false; }
        p.fig.walk = 0; return false;   // the wall on the path: he stands and breaks it (soldierTick does the striking)
    }
    const oldX=p.x,oldZ=p.z;
    const lastStep = p.pi === p.path.length - 1;
    if (d <= step || (!boarding && lastStep && d < 0.9 && (p.role === 'soldier' || p.role === 'lord'))) { if (d <= step) { p.x = tx; p.z = tz; } p.pi++;p.dryCentering=false; }
    else { p.x = nx; p.z = nz; }
    p.y = W.groundHeight(p.x, p.z);
    if (p.y < W.WATER_Y) p.y = W.WATER_Y - 0.35;   // wading the ford
    // on a bridge: up on its deck
    { const [ci, cj] = W.cellOf(p.x, p.z), ob = W.inGrid(ci, cj) ? byId.get(W.occ[W.idx(ci, cj)]) : null; if (bridgeOpen(ob)) p.y = ob.y + 0.42; }
    // over a wall by a ladder or a siege tower: up on the wall walk
    { const [ci, cj] = W.cellOf(p.x, p.z), ob = W.inGrid(ci, cj) ? byId.get(W.occ[W.idx(ci, cj)]) : null; if (ob && ob.climb && ob.climb[p.side] && WALL_TOP[ob.kind]) p.y = ob.y + WALL_TOP[ob.kind]; }
    faceTo(p, tx, tz, dt);
    p.fig.walk = 1;
    if(p.troop==='cav'){
        const travelled=Math.hypot(p.x-oldX,p.z-oldZ),speed=dt>0?travelled/dt:0;
        const confined=!!(W.flags[ck]&(W.F_WATER|W.F_FORD)) || !!(cb?.def.bridge||cb?.def.gate||cb?.def.moat) || boarding || p.crossingWait;
        p.fig.mountRun=!confined&&speed>(p.fig.mountRun?3.50:3.95);
        p.fig.phase+=travelled/0.95*Math.PI;
    }else p.fig.phase += step / 0.95 * Math.PI;
    if (p.fig.pose !== 'stand') p.fig.pose = 'stand';
    return p.pi >= p.path.length;
}

// ---------------------------------------------------------------- jobs
function releaseWorker(p) {
    p.role = 'peasant'; p.home = null; p.queue.length = 0; p.act = null; p.carry = null;
    setFig(p, 'peasant');
    if (p.claim) { p.claim.claimed = null; p.claim = null; }
}
function assignWorkers(side) {
    const sd = S.sides[side];
    const wanting = S.buildings.filter(b => b.side === side && b.alive && b.rise >= 1 && b.def.job && !b.worker);
    if (!wanting.length) return;
    const idle = S.people.filter(p => p.side === side && p.role === 'peasant' && !p.dead && !p.reserved);
    // a new workshop of his never stands empty for want of hands: a villager comes for it
    if (side === 0 && !S.qb && idle.length < wanting.length) {
        const fire = sd.fire || sd.keep || W.SEATS[0];
        for (let n = idle.length; n < Math.min(wanting.length, idle.length + 2); n++) idle.push(addPerson(0, 'peasant', fire.x + (Math.random() - 0.5) * 3, fire.z + (Math.random() - 0.5) * 3));
    }
    for (const b of wanting) {
        if (!idle.length) { b.note = L('nNoWorker'); continue; }
        idle.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
        const p = idle.shift();
        p.role = 'worker'; p.home = b; b.worker = p; b.note = L('nComing');
        p.queue.length = 0; p.act = null;
        const [dx, dz] = doorOf(b);
        p.queue.push(A.walk(dx, dz), A.call(() => { setFig(p, b.def.job); b.note = ''; }));
    }
    void sd;
}
function storeTrip(p, res, n, kindOverride) {
    // carry n of res to the nearest store that keeps it; wait at the door when there is none
    const side = p.side, sk = kindOverride || STORE_OF[res];
    n = Math.round(n * crewMul(p));   // more of a kind of workshop: each brings more as well as working faster
    let store = null;
    p.queue.push(A.until(() => { store = nearestStore(side, sk, p.x, p.z); return !!store; }, L('nNoStore', bn(sk))));
    p.queue.push(A.call(() => { if (!store || !store.alive) store = nearestStore(side, sk, p.x, p.z); if (!store) return false; const [dx, dz] = doorOf(store); p.queue.unshift(A.walk(dx, dz)); }));
    p.queue.push(A.call(() => {
        if (!store || !store.alive) return;
        S.sides[side].res[res] += n; p.carry = null;
        if (side === 0) floatText(store.x, store.y + 4, `+${n} ${rn(res)}`);
    }));
}
function fetchTrip(p, inp) {
    // go to the store that keeps the input and take it, waiting while there is none
    const side = p.side, [[res, n]] = Object.entries(inp);
    const sk = STORE_OF[res];
    let store = null;
    p.queue.push(A.until(() => { store = nearestStore(side, sk, p.x, p.z); return !!store; }, L('nNoStore', bn(sk))));
    p.queue.push(A.call(() => { if (!store || !store.alive) store = nearestStore(side, sk, p.x, p.z); if (!store) return false; const [dx, dz] = doorOf(store); p.queue.unshift(A.walk(dx, dz)); }));
    p.queue.push(A.until(() => {
        if (S.sides[side].res[res] - lessonReserved(side,res) >= n) { S.sides[side].res[res] -= n; p.carry = res === 'wheat' ? 'wheat' : res; return true; }
        return false;
    }, L('nWaitFor', rn(res))));
}
function planJob(p) {
    const b = p.home;
    if (!b || !b.alive) { releaseWorker(p); return; }
    const k = b.kind, def = b.def;
    const [hx, hz] = doorOf(b);
    b.note = '';
    if (k === 'woodcutter') {
        const t = nearestTree(b.x, b.z, 48);
        if (!t) { b.note = L('nNoTrees'); p.queue.push(A.walk(hx, hz), A.work(3, 'stand')); return; }
        t.claimed = p; p.claim = t;
        const a = Math.atan2(p.x - t.x, p.z - t.z);
        p.queue.push(A.walk(t.x + Math.sin(a) * 1.1, t.z + Math.cos(a) * 1.1), A.work(7, 'work', t.x, t.z),
            A.call(() => { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; t.claimed = null; p.claim = null; p.carry = 'wood'; thud(t.x, t.z); }),
            A.walk(hx, hz), A.work(2.5, 'work', b.x, b.z), A.call(() => { p.carry = 'wood'; }));
        storeTrip(p, 'wood', 6);
        return;
    }
    if (k === 'claypit' || k === 'mine') {
        const a = Math.random() * 6.28;
        const sx = b.x + Math.cos(a) * 1.2, sz = b.z + Math.sin(a) * 1.2;
        p.queue.push(A.walk(sx, sz), A.work(k === 'mine' ? 9 : 7, 'work', b.x, b.z), A.call(() => { p.carry = def.out === 'clay' ? 'clay' : 'iron'; }));
        storeTrip(p, def.out, k === 'mine' ? 2 : 3);
        return;
    }
    if (k === 'garden') {
        if (b.grow < 1) {
            // weed and water between the rows while the plants come on
            for (const [ox, oz] of [[-2, -2], [0.2, -1.2], [2, 0.4], [-1, 1.6]]) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(3, 'work', b.x + ox, b.z + oz + 1));
            return;
        }
        // the harvest: pick along the rows into the basket
        for (const [ox, oz] of [[-2, -1.6], [0, 0], [2, 1.6]]) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(2.2, 'work', b.x + ox, b.z + oz + 0.6));
        p.queue.push(A.call(() => { b.grow = 0; p.carry = 'veg'; }));
        storeTrip(p, 'veg', 6);
        return;
    }
    if (k === 'farm') {
        if (b.grow < 1) {
            // tend the field: walk the rows with the hoe while the wheat comes up
            const pts = [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.4], [-2.6, 2.4]];
            for (const [ox, oz] of pts) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(3.5, 'work', b.x + ox, b.z + oz + 1));
            return;
        }
        p.queue.push(A.walk(b.x, b.z + 1), A.work(6, 'work', b.x, b.z), A.call(() => { b.grow = 0; p.carry = 'wheat'; }));
        storeTrip(p, 'wheat', 6);
        return;
    }
    if (k === 'hunter') {
        const d = nearestDeer(b.x, b.z, 70);
        if (!d) { b.note = L('nNoGame'); p.queue.push(A.walk(hx, hz), A.work(4, 'stand')); return; }
        d.hunted = p;
        p.queue.push(A.call(() => {
            const a = Math.atan2(p.x - d.x, p.z - d.z);
            p.queue.unshift(A.walk(d.x + Math.sin(a) * 9, d.z + Math.cos(a) * 9));
        }), A.call(() => { p.queue.unshift(A.work(1.6, 'aim', d.x, d.z)); }),
        A.call(() => { shoot(p, null, d); }), A.work(0.9, 'aim', d.x, d.z),
        A.call(() => { p.queue.unshift(A.walk(d.x + 0.9, d.z)); }), A.work(3, 'work', d.x, d.z),
        A.call(() => { d.gone = true; d.dead = true; p.carry = 'meat'; }));
        storeTrip(p, 'meat', 5);
        return;
    }
    if (k === 'dock') {
        // he waits on the jetty while the boat is out, then carries the catch home
        p.queue.push(A.walk(hx, hz), A.until(() => b.boat && b.boat.catch > 0, L('nBoatOut')), A.call(() => { b.boat.catch = 0; p.carry = 'fish'; }));
        storeTrip(p, 'fish', 8);
        return;
    }
    if (k === 'sheepfold') {
        if (b.grow < 1) { for (const [ox, oz] of [[-2, 1], [2, 0], [0, -1.5]]) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(4, 'stand', b.x, b.z)); return; }
        p.queue.push(A.walk(b.x + 1.5, b.z + 1), A.work(4, 'work', b.x, b.z), A.call(() => { b.grow = 0; p.carry = 'meat'; }));
        storeTrip(p, 'meat', 5);
        return;
    }
    if (k === 'fisher') {
        const spot=b.fishSpot||(b.fishSpot=TRAIN&&!ADVISOR_TEST?fisherCastleShore(b,autoPerimeterJournal?.edge?sealedInterior(autoPerimeterJournal.edge,W.N):null)||shoreSpot(b):shoreSpot(b));
        if (!spot) { b.note = L('nNoWater'); return; }
        p.queue.push(A.walk(spot[0], spot[1]), A.work(11, 'fish', spot[2], spot[3]), A.call(() => { p.carry = 'fish'; }));
        storeTrip(p, 'fish', 3);
        return;
    }
    if (def.inp) {
        fetchTrip(p, def.inp);
        p.queue.push(A.walk(hx, hz), A.call(() => { b.busy = def.time * workMul(b.side); p.carry = null; }), A.work(def.time * workMul(b.side), 'work', b.x, b.z),
            A.call(() => { p.carry = def.out; }));
        storeTrip(p, def.out, def.outN);
        return;
    }
}
function nearestTree(x, z, r) {
    // trees he marked for cutting come first, wherever they are on his side of the map
    let mk = null, md = 90;
    for (const t of W.trees) if (t.mark && t.alive && !t.claimed) { const d = Math.hypot(t.x - x, t.z - z); if (d < md) { md = d; mk = t; } }
    if (mk) return mk;
    let best = null, bd = r;
    for (const t of W.trees) {
        if (!t.alive || t.claimed) continue;
        const d = Math.hypot(t.x - x, t.z - z);
        if (d < bd) { bd = d; best = t; }
    }
    return best;
}
function nearestDeer(x, z, r) {
    let best = null, bd = r;
    for (const d of S.deer) {
        if (d.dead || d.hunted) continue;
        const dd = Math.hypot(d.x - x, d.z - z);
        if (dd < bd) { bd = dd; best = d; }
    }
    return best;
}
function shoreSpot(b,allow=()=>true,waterOK=()=>true) {
    let best = null, bd = 1e9;
    const [ci, cj] = W.cellOf(b.x, b.z);
    for (let j = cj - 8; j <= cj + 8; j++) for (let i = ci - 8; i <= ci + 8; i++) {
        if (!W.inGrid(i, j)) continue;
        const k = W.idx(i, j);
        if (!(W.flags[k] & W.F_SHORE) || W.occ[k] >= 0 || !allow(i,j)) continue;
        const [x, z] = W.cellCenter(i, j);
        const d = Math.hypot(x - b.x, z - b.z);
        if (d < bd) {
            // face the open water next to it
            for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (W.inGrid(i + a, j + c) && (W.flags[W.idx(i + a, j + c)] & W.F_WATER) && waterOK(i+a,j+c)) {
                const [wx, wz] = W.cellCenter(i + a, j + c);
                best = [x, z, wx, wz]; bd = d;
            }
        }
    }
    return best;
}

// Fishing spots are on the castle's own pond, not the navigable river intended for transport.
function fisherCastleShore(b,inside=null,canStand=()=>true){
    if(inside&&!inside.size)return null;
    const pond=W.PONDS.filter(p=>{const ij=W.cellOf(p.x,p.z);return (!inside||inside.has(W.idx(...ij)))&&!onBigWater(p.x,p.z)&&W.isWater(p.x,p.z);});
    if(!pond.length)return null;
    const wet=new Set(),queue=[],add=(i,j)=>{if(!W.inGrid(i,j))return;const k=W.idx(i,j);if(wet.has(k)||inside&&!inside.has(k)||!(W.flags[k]&W.F_WATER)||bigWater()[k])return;wet.add(k);queue.push([i,j]);};
    for(const p of pond)add(...W.cellOf(p.x,p.z));
    for(let n=0;n<queue.length;n++){const [i,j]=queue[n];add(i-1,j);add(i+1,j);add(i,j-1);add(i,j+1);}
    return shoreSpot(b,(i,j)=>(!inside||inside.has(W.idx(i,j)))&&canStand(i,j),(i,j)=>wet.has(W.idx(i,j)));
}

// ---------------------------------------------------------------- deer
function placeBoatHome(b) {
    // the boat's mooring: the first deep water off the end of the jetty
    const a = b.mesh.rotation.y - Math.PI;
    for (let r = 3; r < 14; r += 0.5) { const px = b.x + Math.sin(a) * r, pz = b.z + Math.cos(a) * r; if (W.groundHeight(px, pz) < W.WATER_Y - 0.4) { b.boat.home = [px, pz]; break; } }
    if (!b.boat.home) b.boat.home = [b.x, b.z];
    b.boat.x = b.boat.home[0]; b.boat.z = b.boat.home[1];
}
// ---- the transport ship: the men chosen board at the shipyard, it sails a way through the water, they land on the far shore
// the ship's berth is on the big water (the river or the sea), never in a pond that happens to be nearer
function onBigWater(x, z) { const [i, j] = W.cellOf(x, z); return W.inGrid(i, j) && !!bigWater()[W.idx(i, j)]; }
// A shipyard is a floating slipway, not a dry building with a boat spawned elsewhere.
// The complete 3x3 footprint is open water. A dry bank within walk-up distance,
// a berth clear of the footprint, and a straight launch channel are mandatory.
const HARBOR_REACH=100;
const harborDirs=[[1,0],[-1,0],[0,1],[0,-1]];
let harborTick=-1,harborCache=new Map(),harborLand=new Map(),yardSuggestion=null;
function harborWet(i,j,depth=.45){
    if(!W.inGrid(i,j))return false;
    const f=W.flags[W.idx(i,j)];
    return !!(f&W.F_WATER)&&!(f&(W.F_EDGE|W.F_FORD))&&W.groundHeight(...W.cellCenter(i,j))<=W.WATER_Y-depth;
}
function harborClear(a,b,side,ignore=null,width=.78){
    const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*2)),len=Math.hypot(dx,dz)||1;
    for(let k=0;k<=n;k++)for(const r of [0,-width,width]){
        const x=a[0]+dx*k/n-dz*r/len,z=a[1]+dz*k/n+dx*r/len;
        const [i,j]=W.cellOf(x,z),occ=W.occ[W.idx(i,j)];
        if(!harborWet(i,j,.29)||W.groundHeight(x,z)>W.WATER_Y-.28||occ>=0&&occ!==ignore)return false;
    }
    return true;
}
function harborWalkingGrid(side,keep,pass){
    if(harborLand.has(side))return harborLand.get(side);
    const n=W.N,seen=new Uint8Array(n*n),queue=new Int32Array(n*n),[si,sj]=W.cellOf(...doorOf(keep));
    let from=0,to=0;const add=(i,j)=>{if(!W.inGrid(i,j)||Math.abs(i-si)>69||Math.abs(j-sj)>69)return;const k=W.idx(i,j);if(seen[k]||pass(k)<0)return;seen[k]=1;queue[to++]=k;};
    add(si,sj);
    while(from<to){const k=queue[from++],i=k%n,j=(k/n)|0;add(i-1,j);add(i+1,j);add(i,j-1);add(i,j+1);}
    harborLand.set(side,seen);return seen;
}
function harborPlot(side,i,j,ignore=null,onlyGeometry=false){
    if(harborTick!==pathVer){harborTick=pathVer;harborCache.clear();harborLand.clear();yardSuggestion=null;}
    const key=`${side}/${i}/${j}/${ignore??''}/${+onlyGeometry}`;
    if(harborCache.has(key))return harborCache.get(key);
    const get=()=>{
        const d=DEF.shipyard,here=footprintCells(i,j,d.w,d.d),center=centreOf(i,j,d.w,d.d);
        if(here.some(([a,b])=>!harborWet(a,b)||W.occ[W.idx(a,b)]>=0&&W.occ[W.idx(a,b)]!==ignore))return null;
        if(!bigWater()[W.idx(i+1,j+1)])return null;
        const keep=S.sides[side]?.keep,kb=keep?riverBank(keep.x,keep.z):0,pass=passFor({side,role:'soldier',order:'move'});
        const target=(a,b)=>W.inGrid(a,b)&&!((W.flags[W.idx(a,b)])&(W.F_EDGE|W.F_TREE|W.F_FORD|W.F_WATER))&&W.occ[W.idx(a,b)]<0&&(onlyGeometry||pass(W.idx(a,b))>=0);
        const banks=[];
        for(const [dx,dz] of harborDirs)for(let off=-1;off<=1;off++)for(let t=2;t<=4;t++){
            const a=i+1+dx*t+dz*off,b=j+1+dz*t-dx*off;
            if(!target(a,b))continue;
            const shore=W.cellCenter(a,b);
            if(!onlyGeometry&&keep&&(kb&&riverBank(...shore)!==kb||Math.hypot(shore[0]-keep.x,shore[1]-keep.z)>HARBOR_REACH))continue;
            if(!onlyGeometry&&S.sides.some(sd=>sd.id!==side&&sd.keep?.alive&&!sameTeam(side,sd.id)&&Math.hypot(shore[0]-sd.keep.x,shore[1]-sd.keep.z)<42))continue;
            // The access pier must reach this bank directly, not bridge another island or wall.
            let clear=true;for(let e=2;e<t;e++){const u=i+1+dx*e+dz*off,v=j+1+dz*e-dx*off;if(!harborWet(u,v,.1)||W.occ[W.idx(u,v)]>=0){clear=false;break;}}
            if(clear)banks.push({a,b,shore,dx,dz,t});break;
        }
        if(!banks.length)return null;
        const lanes=[];
        for(const [dx,dz] of harborDirs){
            const mooring=[center[0]+dx*5,center[1]+dz*5],exit=[center[0]+dx*11,center[1]+dz*11];
            if(harborClear(center,exit,side,ignore))lanes.push({mooring,exit,dx,dz});
        }
        for(const bank of banks.sort((a,b)=>a.t-b.t)){
            if(!onlyGeometry&&keep&&!harborWalkingGrid(side,keep,pass)[W.idx(bank.a,bank.b)])continue;
            const lane=lanes.find(l=>bank.dx*l.dx+bank.dz*l.dz<=0);
            if(lane)return {shore:[bank.a,bank.b],water:W.cellOf(...lane.mooring),mooring:lane.mooring,exit:lane.exit};
        }
        return null;
    };
    const value=get();harborCache.set(key,value);return value;
}
function findHarborPlot(){
    const keep=S.sides[0]?.keep;if(!keep?.alive)return null;
    if(harborTick!==pathVer){harborTick=pathVer;harborCache.clear();harborLand.clear();yardSuggestion=null;}
    if(yardSuggestion?.keep===keep)return yardSuggestion.point;
    const [i0,j0]=W.cellOf(keep.x,keep.z),r=Math.ceil(HARBOR_REACH/W.CELL)+5,options=[];
    for(let j=Math.max(1,j0-r);j<=Math.min(W.N-4,j0+r);j++)for(let i=Math.max(1,i0-r);i<=Math.min(W.N-4,i0+r);i++)if(harborWet(i+1,j+1))options.push([i,j,(i-i0)**2+(j-j0)**2]);
    options.sort((a,b)=>a[2]-b[2]);
    let point=null;
    for(const [i,j] of options){
        const access=harborPlot(0,i,j);
        if(!access||playerPlaceProblem('shipyard',i,j)||!keepNearbyTroopLanes('shipyard',i,j))continue;
        point=[i,j,...centreOf(i,j,DEF.shipyard.w,DEF.shipyard.d),access];break;
    }
    yardSuggestion={keep,point};return point;
}
function prepareHarbor(x,z,access){
    const bounds=W.gradeHarborBed([x,z],access.exit);
    W.refreshTerrain(terrain,...bounds);
    water.userData.refreshDepth(...bounds);
}
function fitHarborPier(mesh,x,z,access){
    mesh.children.find(c=>c.name==='walk-up-pier')?.removeFromParent();
    const [a,b]=W.cellCenter(...access.shore),dx=a-x,dz=b-z,len=Math.hypot(dx,dz),pier=new THREE.Group();
    pier.name='walk-up-pier';pier.rotation.y=Math.atan2(dx,dz);
    const plank=new THREE.MeshStandardMaterial({color:'#8a623d',roughness:.94});
    for(let d=2.7;d<len;d+=.42){
        const p=new THREE.Mesh(new THREE.BoxGeometry(1.7,.14,.43),plank);
        p.position.set(0,Math.max(0,(d-3)/Math.max(1,len-3))*.28,d);p.receiveShadow=true;pier.add(p);
    }
    mesh.add(pier);
}
function berthHeading(x,z,ignore){
    for(const [dx,dz] of harborDirs){
        const a=[x-dx*4,z-dz*4],b=[x+dx*4,z+dz*4],end=[x+dx*10,z+dz*10];
        if(onBigWater(x,z)&&harborClear(a,b,0,ignore,1.5)&&harborClear(b,end,0,ignore,1.15))return Math.atan2(dx,dz);
    }
    return null;
}
function placeShipHome(b) {
    const sh=b.ship;
    if(b.harbor){
        const [x,z]=b.harbor.mooring,[a,c]=b.harbor.exit;
        sh.home=b.harbor.mooring.slice();sh.mesh.rotation.y=Math.atan2(a-x,c-z);
    }else{
        let heading=null;
        const point=ringFind(b.x,b.z,26,(x,z)=>{heading=berthHeading(x,z,b.id);return heading!==null;});
        sh.home=point||[b.x,b.z];
        sh.noBerth=!point;
        if(point)sh.mesh.rotation.y=heading;
    }
    if(b.harbor)sh.noBerth=false;
    sh.recoveredAfloat=false;sh.mesh.visible=!sh.noBerth;
    [sh.x,sh.z]=sh.home;
}
const deep = (x, z) => W.groundHeight(x, z) < W.WATER_Y - 0.12;   // any real water floats the boat; rivers here are shallow
function ringFind(x, z, rMax, test) { for (let r = 0.5; r <= rMax; r += 0.75) for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (test(px, pz)) return [px, pz]; } return null; }
// the ship's way over the water: searched on the land's own cells, so every channel that joins the water
// (the same that makes it "big water") is a way through, however narrow or shallow; when the goal cannot be
// reached it goes as near to it as this water allows
const wetCell = (i, j) => W.inGrid(i, j) && !!(W.flags[W.idx(i, j)] & (W.F_WATER | W.F_FORD));
function waterPath(x0, z0, x1, z1, navigable=false) {
    const wet=(i,j)=>wetCell(i,j)&&(!navigable||W.groundHeight(...W.cellCenter(i,j))<W.WATER_Y-.12);
    const N = W.N, prev = new Int32Array(N * N).fill(-2), q = new Int32Array(N * N);
    const near = (x, z) => { const [ci, cj] = W.cellOf(x, z); if (wet(ci, cj)) return [ci, cj]; for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (const [i, j] of [[ci + a, cj - r], [ci + a, cj + r], [ci - r, cj + a], [ci + r, cj + a]]) if (wet(i, j)) return [i, j]; return null; };
    const s0 = near(x0, z0); if (!s0) return null;
    const [gi, gj] = W.cellOf(x1, z1);
    let h = 0, t = 0; const sk = W.idx(s0[0], s0[1]); q[t++] = sk; prev[sk] = -1;
    let best = sk, bestD = 1e9, hit = -1;
    while (h < t) {
        const c = q[h++], i = c % N, j = (c / N) | 0;
        const d = Math.abs(i - gi) + Math.abs(j - gj);
        if (d < bestD) { bestD = d; best = c; }
        if (d <= 1) { hit = c; break; }
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            if (!di && !dj) continue; const ni = i + di, nj = j + dj;
            if (!wet(ni, nj) || (di && dj && !(wet(i + di, j) && wet(i, j + dj)))) continue;
            const k = W.idx(ni, nj); if (prev[k] !== -2) continue;
            prev[k] = c; q[t++] = k;
        }
    }
    const end = hit >= 0 ? hit : best;
    if (end === sk && hit < 0) return null;
    const pts = []; let k = end; while (k >= 0) { pts.push(W.cellCenter(k % N, (k / N) | 0)); k = prev[k]; }
    pts.reverse(); pts.unshift([x0, z0]);
    if (hit >= 0 && W.isWater(x1, z1)) pts.push([x1, z1]);
    // straighten: from each point, on to the farthest one in a clear line over water
    const clear = (a, b2) => { const n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1])); for (let s2 = 1; s2 < n; s2++) { const [ci, cj] = W.cellOf(a[0] + (b2[0] - a[0]) * s2 / n, a[1] + (b2[1] - a[1]) * s2 / n); if (!wet(ci,cj)||navigable&&W.groundHeight(a[0]+(b2[0]-a[0])*s2/n,a[1]+(b2[1]-a[1])*s2/n)>=W.WATER_Y-.12)return false; } return true; };
    const out = [pts[0]]; let a2 = 0;
    while (a2 < pts.length - 1) { let b2 = Math.min(pts.length - 1, a2 + 60); while (b2 > a2 + 1 && !clear(pts[a2], pts[b2])) b2--; out.push(pts[b2]); a2 = b2; }
    if (out.length < 2) return null;
    if (hit < 0) out.partial = true;
    return out;
}
let ferryPick = false, shipSteer = null;
const localFerry = () => (!S.raid||S.raid.fullHome) && !S.qb && !RESERVE_ONLY;
// ---- the troop ship: it loads at its yard, then he sends it anywhere on the water
// (a tap on water: it sails there and waits; a tap on land: it sails to the nearest beach and lands them),
// he can land one kind of soldier at a time, and send it home. A tap on the ship or the yard opens its panel.
function shipOf(yard) { return yard && yard.ship; }
// A troop is cargo only while its live unit points back to this specific ship.
function liveShipCargo(sh){return [...new Set((sh?.aboard||[]).filter(p=>p&&!p.dead&&p.boarded===sh))];}

function boardPoint(sh) {
    const free = (a, b) => { if (W.isWater(a, b)) return false; const [i, j] = W.cellOf(a, b); return W.occ[W.idx(i, j)] < 0; };
    return ringFind(sh.x, sh.z, 18, free);
}
function shoreNear(x, z, r = 10) { return ringFind(x, z, r, (a, b) => !W.isWater(a, b) && !solidAt(a, b)); }
function solidAt(x, z) { const [i, j] = W.cellOf(x, z); if (!W.inGrid(i, j)) return true; const id = W.occ[W.idx(i, j)]; const ob = id >= 0 ? byId.get(id) : null; return !!(ob && ob.alive && /wall|tower|keep/.test(ob.kind)); }
// Strict dry landing for a specific shore. Hull/cargo are game state, not path arrays.
function ferryTile(x,z,bank=0) {
    const [i,j]=W.cellOf(x,z);
    if (!W.inGrid(i,j) || (bank && riverBank(x,z)!==bank) || W.isWater(x,z)) return false;
    const k=W.idx(i,j);
    return !(W.flags[k] & (W.F_EDGE|W.F_WATER|W.F_FORD)) && W.occ[k]<0;
}
function ferryDryNear(x,z,r,bank=0) {
    if (ferryTile(x,z,bank)) return [x,z];
    return ringFind(x,z,r,(a,b)=>ferryTile(a,b,bank));
}
// A point next to the hull can be dry but walled off. Find the useful dry
// component first, then choose a clear staging tile rather than that isolated point.
function ferryBoardingShore(yard,men,avoid=null){
    const sh=yard.ship,bank=riverBank(...(yard.harbor?W.cellCenter(...yard.harbor.shore):[yard.x,yard.z])),[oi,oj]=W.cellOf(sh.x,sh.z);
    const span=Math.ceil(34/W.CELL), loI=Math.max(1,oi-span),loJ=Math.max(1,oj-span),hiI=Math.min(W.N-2,oi+span),hiJ=Math.min(W.N-2,oj+span);
    const width=hiI-loI+1, depth=hiJ-loJ+1;
    if(width<1||depth<1)return null;
    const size=width*depth, allowed=new Uint8Array(size), ids=new Int16Array(size), queue=new Int32Array(size), points=[];
    const tile=(i,j)=>(j-loJ)*width+i-loI, inside=(i,j)=>i>=loI&&i<=hiI&&j>=loJ&&j<=hiJ;
    const walk=passFor({side:yard.side,role:'soldier',order:'ferry'});
    for(let j=loJ;j<=hiJ;j++)for(let i=loI;i<=hiI;i++){
        const k=W.idx(i,j),[x,z]=W.cellCenter(i,j),local=tile(i,j),dist=Math.hypot(x-sh.x,z-sh.z);
        if((bank&&riverBank(x,z)!==bank)||W.isWater(x,z)||W.flags[k]&(W.F_EDGE|W.F_WATER|W.F_FORD)||walk(k)>1||walk(k)<0)continue;
        allowed[local]=1;
        if(dist<=18&&W.occ[k]<0&&!(W.flags[k]&W.F_TREE)&&(!avoid||Math.hypot(x-avoid[0],z-avoid[1])>=W.CELL*.6))points.push([local,x,z,dist]);
    }
    if(!points.length)return null;
    const neighbors=k=>[k%width>0?k-1:-1,k%width+1<width?k+1:-1,k>=width?k-width:-1,k+width<size?k+width:-1];
    const comps=[null];
    for(const [start] of points){
        if(ids[start])continue;
        const id=comps.length, comp={n:0,edge:false,crew:0};comps.push(comp);
        let head=0,tail=1;queue[0]=start;ids[start]=id;
        while(head<tail){
            const k=queue[head++],x=k%width,y=(k/width)|0;
            if(!x||!y||x===width-1||y===depth-1)comp.edge=true;
            for(const n of neighbors(k))if(n>=0&&allowed[n]&&!ids[n]){ids[n]=id;queue[tail++]=n;}
        }
        comp.n=tail;
    }
    for(const p of men){
        if(p.dead||p.boarded)continue;const [i,j]=W.cellOf(p.x,p.z);
        if(inside(i,j)){const id=ids[tile(i,j)];if(id)comps[id].crew++;}
    }
    let result=null,best=-Infinity;
    for(const [k,x,z,dist] of points){
        const c=comps[ids[k]], vents=neighbors(k).filter(n=>n>=0&&allowed[n]).length;
        if(c.n<3||vents===0)continue;
        const score=Math.min(c.crew,24)*3+Math.min(c.n,70)*.6+(c.edge?8:0)+vents*1.65-dist*.9-Math.hypot(x-yard.x,z-yard.z)*.12;
        if(score>best){best=score;result=[x,z];}
    }
    return result;
}
function ferryClearUnit(p) {
    p.commandMove=null; p.manualPost=false; p.march=null; p.crossingMark=null; p.crossingWait=false;
    p._entryK=-1; p.target=null; p.goalB=null; p.targetB=null; p.siegeB=null;
    p.path=null; p.pathCells=null; p.pathWait=null; p.pi=0; pathQ.delete(p);
}
function ferryApproach(p,bp) {
    leaveWall(p);
    if (p.docked) { if (p.docked.climb) delete p.docked.climb[p.side]; p.docked=null; pathVer++; }
    ferryClearUnit(p);
    p.order='ferry'; p.held=true;
    walkTo(p,...bp);
}
function ferryCarry(p,sh) {
    ferryClearUnit(p);
    p.boarded=sh; p.order='ferry'; p.fig.visible=false; p.held=true;
    if (p.machine) p.machine.visible=false;
    p.x=sh.x; p.z=sh.z;
    if (!sh.aboard.includes(p)) sh.aboard.push(p);
}
function ferrySetAshore(p,x,z) {
    ferryClearUnit(p);
    p.x=x;p.z=z;p.y=W.groundHeight(x,z);p.boarded=null;p.order=null;p.held=true;
    p.post=[x,z];p.fig.visible=true;if(p.machine){p.machine.visible=true;p.ferryLanding=true;}
}
function loadShip(yard, men) {
    const sh = shipOf(yard); if (!sh) return;
    if(sh.noBerth){toast(L('ferryNoShore'),true);return;}
    if (sh.state === 'sail') { toast(L('ferryBusy'), true); return; }
    const safe=localFerry();
    const all = [...new Set(men)].filter(p => !p.civilGuard && !p.gateMount && (safe || !TROOPS[p.troop].siege) && p.role === 'soldier' && !p.dead && !p.boarded && (!safe || p.side===yard.side));
    const bp=safe?ferryBoardingShore(yard,all):boardPoint(sh);
    if (!bp || !all.length) { toast(L(all.length ? 'ferryNoShore' : 'aNone'), true); return; }
    sh.aboard = sh.aboard || [];
    if (safe && sh.loading) for (const p of sh.loading.men) if (!p.boarded && p.order==='ferry' && !all.includes(p)) {
        ferryClearUnit(p); p.order=null; p.held=true;
    }
    if (safe) sh.safeShore=bp.slice();
    sh.landingReport=null;sh.loading = { men: all, bp, t: 0 };
    sh.state = 'load';
    for (const p of all) if (safe) ferryApproach(p,bp);
    else { leaveWall(p); p.order = 'ferry'; p.held = true; p.march = null; walkTo(p, bp[0], bp[1]); }
    toast(L('shipLoading', menN(all.length)));
}
function sailShip(yard, x, z, unload, then, silent=false) {
    const sh = shipOf(yard); if (!sh) return false;
    let wx = x, wz = z, land = null;
    const safe=localFerry(), show=(k,bad=false)=>{if(!silent)toast(L(k),bad);};
    if(sh.noBerth&&(!sh.recoveredAfloat||then==='home')){show('ferryNoWay',true);return false;}
    if (!W.isWater(x, z)) {
        // to land: the nearest water next to that shore, and the beach where they step off
        const wl = ringFind(x,z,30,(a,b)=>deep(a,b)&&(!safe||onBigWater(a,b)));
        if (!wl) { show('ferryNoShore',true); return false; }
        wx=wl[0]; wz=wl[1];
        land=safe ? ferryDryNear(wx,wz,16,riverBank(x,z)) : shoreNear(wx,wz,8)||[x,z];
        if (safe && unload && !land) { show('shipNoBeach',true); return false; }
    } else if (!deep(x, z)) { const wl = ringFind(x, z, 8, deep); if (wl) { wx = wl[0]; wz = wl[1]; } }
    const path = waterPath(sh.x, sh.z, wx, wz,!!yard.harbor||sh.noBerth||!!yard.ship?.home&&localFerry());
    if (!path) { show('ferryNoWay',true); return false; }
    if (safe && unload && land && Math.hypot(path.at(-1)[0]-land[0],path.at(-1)[1]-land[1])>19) { show('shipNoBeach',true); return false; }
    sh.way = path; sh.wi = 1; sh.state = 'sail';
    sh.dest = { x, z, land, unload: unload && !!land, then: then || null };
    if (!silent && !W.isWater(x,z)) marker(x,z,'#6fb7e0');
    show(path.partial ? 'shipPartial' : 'shipSails', !!path.partial);
    return true;
}
function steerShip(yard, x, z) {
    const sh = shipOf(yard); if (!sh) return;
    if (!sailShip(yard, x, z, true)) shipSteer = yard;
}
// men step off: all, or only one kind; they need a beach close by
function stopLoading(yard) {
    const sh = shipOf(yard); if (!sh || sh.state !== 'load' || !sh.loading) return;
    for (const p of sh.loading.men) if (!p.boarded && (!localFerry() || p.order==='ferry')) {
        if (localFerry()) ferryClearUnit(p);
        p.order=null; p.held=localFerry(); p.path=null;
    }
    sh.loading = null; sh.state = 'dock';
    if (sh.aboard.length) { shipSteer = yard; toast(L('shipReady'), true); }
}
function landFerryCargo(yard,troop,goto,anyway) {
    const sh=yard.ship;
    // Stop/cancel only after a legal beach is known, so a bad click at sea cannot overwrite a valid trip.
    const requested=Array.isArray(goto)?goto:null;
    const desired=sh.dest?.land, bank=requested?riverBank(...requested):desired?riverBank(...desired):0;
    let land=desired && Math.hypot(desired[0]-sh.x,desired[1]-sh.z)<=19 && ferryTile(...desired,bank) ? desired : ferryDryNear(sh.x,sh.z,17,bank);
    if (!land && anyway && Math.hypot(sh.x-sh.home[0],sh.z-sh.home[1])<15) land=ferryDryNear(yard.x,yard.z,18,riverBank(yard.x,yard.z));
    if (!land) { toast(L('shipNoBeach'),true); return 0; }
    if (sh.state==='load') stopLoading(yard);
    sh.state='dock'; sh.dest=null;
    const off=liveShipCargo(sh).filter(p=>!troop||p.troop===troop);
    const used=new Set(), placed=[], heavySlots=[];
    const coast=S.people.filter(p=>!p.dead&&!p.boarded&&Math.hypot(p.x-land[0],p.z-land[1])<20);
    const occ=new Set(coast.map(p=>W.idx(...W.cellOf(p.x,p.z))));
    for(const p of coast) if(p.machine)heavySlots.push([p.x,p.z]);
    let candidate=0; const slide=machine=>{
        for (;candidate<780;candidate++) {
            const n=candidate, a=n*2.39996323, r=Math.sqrt(n)*.73;
            const x=land[0]+Math.cos(a)*r,z=land[1]+Math.sin(a)*r;
            if (Math.hypot(x-sh.x,z-sh.z)>19 || !ferryTile(x,z,bank||riverBank(...land))) continue;
            const k=W.idx(...W.cellOf(x,z));
            if (used.has(k)||occ.has(k)||heavySlots.some(([a,b])=>Math.hypot(x-a,z-b)<(machine?2.5:1.4))) continue;
            used.add(k); if(machine)heavySlots.push([x,z]); candidate++; return [x,z];
        }
        return null;
    };
    for (const p of off) { const pos=slide(!!p.machine); if (!pos) break; ferrySetAshore(p,...pos); placed.push(p); }
    sh.aboard=liveShipCargo(sh);
    if (placed.length) {
        sh.safeShore=land.slice();
        if (requested) order(0,'move',...requested,null,placed);
        toast(L('ferryLand',menN(placed.length)));
    }
    if (placed.length<off.length) toast(L('shipLandingWait'),true);
    return placed.length;
}
function unloadShip(yard, troop, goto, anyway = false) {
    const sh=shipOf(yard);if(!sh)return 0;
    sh.aboard=liveShipCargo(sh);
    if(!sh.aboard.length){if(openInfo===yard)refreshShipPanel(yard);return 0;}
    if(localFerry()){
        const before=sh.aboard.filter(p=>!troop||p.troop===troop).length;
        const landed=landFerryCargo(yard,troop,goto,anyway);
        sh.landingReport={landed,blocked:landed<before,at:performance.now()};
        if(openInfo===yard)refreshShipPanel(yard);
        return landed;
    }
    if (sh.state === 'load') stopLoading(yard);
    if (sh.state === 'sail') { sh.state = 'dock'; sh.dest = null; }
    let land = (sh.dest && sh.dest.land && Math.hypot(sh.dest.land[0] - sh.x, sh.dest.land[1] - sh.z) < 25 ? sh.dest.land : null) || shoreNear(sh.x, sh.z, 16);
    if (!land && Math.hypot(sh.x - sh.home[0], sh.z - sh.home[1]) < 15) land = boardPoint(sh) || shoreNear(yard.x, yard.z, 20);
    if (!land && anyway) land = shoreNear(yard.x, yard.z, 24) || [yard.x, yard.z + 4];   // an order for them: they come back by the yard
    if (!land) { toast(L('shipNoBeach'), true); return 0; }
    const off=liveShipCargo(sh).filter(p=>!troop||p.troop===troop);
    off.forEach((p, i) => { const a = i * 2.4, r = 1 + Math.sqrt(i) * 0.9; p.x = land[0] + Math.cos(a) * r; p.z = land[1] + Math.sin(a) * r; p.y = W.groundHeight(p.x, p.z); p.boarded = null; p.fig.visible = true; p.order = null; p.path = null; });
    sh.aboard=liveShipCargo(sh);
    sh.landingReport={landed:off.length,blocked:false,at:performance.now()};
    if(openInfo===yard)refreshShipPanel(yard);
    if (off.length) { if (goto) order(0, 'move', goto[0], goto[1], null, off); toast(L('ferryLand', menN(off.length))); }
    return off.length;
}
function startFerry(men, x, z) {
    // the army's ⛵ order in one go: load at the nearest yard, sail, land them where he tapped, come home
    const yard = S.buildings.filter(b => b.side === 0 && b.alive && b.ship && !b.ship.noBerth && b.rise >= 1).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!yard) { toast(L('ferryNoYard'), true); return; }
    if (W.isWater(x, z)) { toast(L('ferryPickLand'), true); return; }
    const sh = yard.ship;
    if (sh.state === 'sail' || sh.state === 'load') { toast(L('ferryBusy'), true); return; }
    loadShip(yard, men);
    if (sh.loading) sh.loading.auto = { x, z };
}
function ferryTick(dt) {
    for (const b of S.buildings) {
        const sh = b.ship; if (!sh) continue;
        sh.mesh.visible=!sh.noBerth||sh.recoveredAfloat;
        if(!sh.mesh.visible)continue;
        const m = sh.mesh, oldCount = sh.aboard?.length || 0, oldState = sh.state;
        sh.aboard=liveShipCargo(sh);
        if (sh.state === 'load' && sh.loading) {
            const ld = sh.loading; ld.t += dt;
            ld.men = ld.men.filter(p => !p.dead && p.order === 'ferry');
            if (localFerry()) {
                const [bx,bz]=ld.bp, bank=riverBank(bx,bz);
                if (ferryTile(bx,bz,bank)) for (const p of ld.men) {
                    if (p.boarded || riverBank(p.x,p.z)!==bank || Math.hypot(p.x-bx,p.z-bz)>=6 ||
                        !moveGridClear(p,p.x,p.z,bx,bz,Infinity,true) || !moveGridClear(p,p.x,p.z,bx,bz,1)) continue;
                    if (!W.isWater(p.x,p.z)) ferryCarry(p,sh);
                    else if (dt>0 && !p.pathWait && (!p.path || p.pi>=p.path.length)) {
                        // A loaded old checkpoint can have a unit stopped on the damp edge of a dry cell.
                        // Walk the final clear steps, never board from water or move through an obstacle.
                        p.path=[[bx,bz]];p.pathCells=[W.idx(...W.cellOf(bx,bz))];p.pi=0;
                    }
                }
            } else for (const p of ld.men) if (!p.boarded && (Math.hypot(p.x - ld.bp[0], p.z - ld.bp[1]) < 10 || (!(p.path && p.pi < p.path.length) && Math.hypot(p.x - ld.bp[0], p.z - ld.bp[1]) < 18))) { p.boarded = sh; p.fig.visible = false; sh.aboard.push(p); }
            const waiting = ld.men.filter(p => !p.boarded);
            if(localFerry()&&dt>0&&waiting.length){
                if(sh.aboard.length!==oldCount)ld.lastProgress=ld.t;
                const bank=riverBank(b.x,b.z), valid=ferryTile(...ld.bp,bank);
                if((!valid||ld.t-(ld.lastProgress||0)>9)&&ld.t>=(ld.retryAt||0)&&(ld.reroutes||0)<2){
                    ld.retryAt=ld.t+9;
                    const stopped=waiting.filter(p=>!p.pathWait&&(!p.path||p.pi>=p.path.length));
                    const near=waiting.filter(p=>Math.hypot(p.x-ld.bp[0],p.z-ld.bp[1])<14);
                    if(!valid||Math.max(stopped.length,near.length)>=Math.min(waiting.length,Math.max(3,Math.ceil(waiting.length*.5)))){
                        const next=ferryBoardingShore(b,waiting,ld.bp);
                        if(next){ld.reroutes=(ld.reroutes||0)+1;ld.bp=next;sh.safeShore=next.slice();
                            for(const p of waiting)ferryApproach(p,next);}
                    }
                }
            }
            if (!waiting.length || ld.t > 45) {
                for (const p of waiting) { if (localFerry()) ferryClearUnit(p); p.order=null; p.held=localFerry(); }
                sh.loading = null;
                sh.state = 'dock';
                if (!(ld.auto && sh.aboard.length && sailShip(b, ld.auto.x, ld.auto.z, true, 'home')) && sh.aboard.length) { shipSteer = b; toast(L('shipReady'), true); }
                if (waiting.length && localFerry()) toast(L('shipBoardWait'),true);
            }
        } else if (sh.state === 'sail') {
            const w = sh.way[sh.wi]; const dx = w[0] - sh.x, dz = w[1] - sh.z, d = Math.hypot(dx, dz), stp = 6 * dt;
            if (d <= stp) { sh.x = w[0]; sh.z = w[1]; sh.wi++; }
            else { sh.x += dx / d * stp; sh.z += dz / d * stp; const want = Math.atan2(dx, dz); m.rotation.y += Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)) * Math.min(1, dt * 2); }
            if (sh.wi >= sh.way.length) {
                sh.state = 'dock';
                const ds = sh.dest || {};
                if (ds.unload) unloadShip(b, null, [ds.x, ds.z]);
                if (ds.then === 'home' && (!localFerry() || !sh.aboard.length)) { sh.dest=null; sailShip(b,sh.home[0],sh.home[1],false); }
            }
        }
        for (const p of sh.aboard) { p.x = sh.x; p.z = sh.z; }
        const going = sh.state === 'sail';
        sh.sailK = (sh.sailK || 0) + ((going ? 1 : 0) - (sh.sailK || 0)) * Math.min(1, dt * 1.2);
        if (m.userData.setSail) { m.userData.setSail(sh.sailK); m.userData.row(S.t, going); }
        m.position.set(sh.x, W.WATER_Y - 0.15 + Math.sin(S.t * 0.9 + b.id) * 0.08, sh.z);
        m.rotation.z = Math.sin(S.t * 0.7 + b.id) * (going ? 0.05 : 0.025);
        m.rotation.x=Math.sin(S.t*.55+b.id*.3)*(going?.022:.013);m.userData.wake?.(dt,going,S.t);
        if (openInfo===b && (oldCount!==sh.aboard.length || oldState!==sh.state)) refreshShipPanel(b);
    }
}
function waterLine(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.5);
    for (let i = 1; i <= n; i++) if (W.groundHeight(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) > W.WATER_Y - 0.1) return false;
    return true;
}
function boatsTick(dt) {
    for (const b of S.buildings) {
        const bt = b.boat; if (!bt) continue;
        const m = bt.mesh;
        if (bt.state === 'home') {
            if (b.worker && b.rise >= 1 && bt.catch === 0 && (bt.t -= dt) <= 0) {
                // look for open water a way off that can be reached in a straight run
                for (let k = 0; k < 30; k++) {
                    const a = Math.random() * 6.283, r = 12 + Math.random() * 30, tx = bt.home[0] + Math.cos(a) * r, tz = bt.home[1] + Math.sin(a) * r;
                    if (W.groundHeight(tx, tz) < W.WATER_Y - 0.6 && waterLine(bt.home[0], bt.home[1], tx, tz)) { bt.target = [tx, tz]; bt.state = 'out'; break; }
                }
                bt.t = 3;
            }
        } else if (bt.state === 'out' || bt.state === 'back') {
            const [tx, tz] = bt.state === 'out' ? bt.target : bt.home;
            const dx = tx - bt.x, dz = tz - bt.z, d = Math.hypot(dx, dz), st = 2.6 * dt;
            if (d <= st) { bt.x = tx; bt.z = tz; if (bt.state === 'out') { bt.state = 'fishing'; bt.t = 14; } else { bt.state = 'home'; bt.catch = 8; bt.t = 6; } }
            else { bt.x += dx / d * st; bt.z += dz / d * st; const want = Math.atan2(dx, dz); m.rotation.y += Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)) * Math.min(1, dt * 2); }
        } else if (bt.state === 'fishing') {
            bt.t -= dt;
            m.rotation.y += dt * 0.15;
            if (Math.random() < dt * 0.6) puff(bt.x + (Math.random() - 0.5) * 2, W.WATER_Y + 0.2, bt.z + (Math.random() - 0.5) * 2, 0.5, 0.8, 0.4, 0);
            if (bt.t <= 0) bt.state = 'back';
        }
        // rowing out and back; at the fishing ground the oars rest and the net is cast and hauled in
        const u = m.userData, moving = bt.state === 'out' || bt.state === 'back';
        if (u.oars) u.oars.forEach((o, k) => { const r = moving ? clock * 3.2 : 0; o.rotation.x = Math.sin(r) * 0.55; o.rotation.z = (k ? -1 : 1) * (moving ? 0.15 + Math.cos(r) * 0.18 : 0.35); });
        if (u.net) {
            if (bt.state === 'fishing') { const c = (clock * 0.35 + b.id) % 1, out = c < 0.25 ? c / 0.25 : c < 0.75 ? 1 : 1 - (c - 0.75) / 0.25; u.net.position.set(1.0 + out * 1.4, 0.45 - out * 0.55, -0.3); u.net.scale.set(1 + out * 2.2, 0.4 - out * 0.3, 1 + out * 2.2); if (c > 0.24 && c < 0.27 && Math.random() < 0.5) puff(bt.x + 2, W.WATER_Y + 0.1, bt.z, 0.6, 0.8, 0.5, 0); }
            else { u.net.position.set(0, 0.45, -0.3); u.net.scale.set(1, 0.4, 1); }
        }
        m.position.set(bt.x, W.WATER_Y - 0.12 + Math.sin(clock * 1.6 + b.id) * 0.05, bt.z);
        m.rotation.z = Math.sin(clock * 1.3 + b.id) * 0.04;
        if (m.userData.sail) m.userData.sail.visible = bt.state === 'out' || bt.state === 'back';
        m.userData.wake?.(dt,bt.state==='out'||bt.state==='back',clock);
    }
}
// flocks and caravans of camels in the dry country, and by the Ayyubid keep
function spawnAnimals() {
    const spots = [[-140, 60], [140, -60], [-60, -140], [60, 140], [-150, -130]];
    for (const [hx, hz] of spots) {
        if (W.isWater(hx, hz)) continue;
        for (let i = 0; i < 4; i++) camels.push({ hx, hz, x: hx + (Math.random() - 0.5) * 8, z: hz + (Math.random() - 0.5) * 8, y: 0, rot: Math.random() * 6, tx: hx, tz: hz, t: Math.random() * 5, walk: 0, phase: 0, range: 12, speed: 0.9, size: 0.95 + Math.random() * 0.1 });
    }
    for (const sd of S.sides) if (sd && sd.style === 'ay' && sd.keep) {
        const hx = sd.keep.x + (sd.id === 0 ? -16 : 16), hz = sd.keep.z + (sd.id === 0 ? -8 : 8);
        for (let i = 0; i < 3; i++) camels.push({ hx, hz, x: hx + i * 2.4, z: hz, y: 0, rot: 1, tx: hx, tz: hz, t: 9, walk: 0, phase: 0, range: 3, speed: 0.6, size: 1 });
    }
}
// ---------------------------------------------------------------- caravans
// with a caravanserai built, every while a trader comes in from the edge of the land leading three
// camels loaded with goods. The enemy sometimes rides out to rob it: guard the road, or lose the load.
const GOODS = [{ wood: 40 }, { iron: 8 }, { bricks: 30 }, { bread: 30 }, { veg: 20 }, { meat: 20 }, { horse: 3 }, { clay: 24 }];
const caravans = [];
function caravanTick(dt) {
    if (S.qb || !S.sides[0]) return;
    const khan = S.buildings.find(b => b.side === 0 && b.kind === 'khan' && b.alive && b.rise >= 1);
    if (khan && (S.caravanT = (S.caravanT === undefined ? 40 : S.caravanT) - dt) <= 0) { S.caravanT = 100 + Math.random() * 40; sendCaravan(khan); }
    for (let i = caravans.length - 1; i >= 0; i--) {
        const c = caravans[i], p = c.p;
        // the camels walk in a line behind the trader
        c.camels.forEach((a, k) => {
            const ox = Math.sin(p.rot) * (2.6 + k * 2.4), oz = Math.cos(p.rot) * (2.6 + k * 2.4);
            a.tx = p.x - ox; a.tz = p.z - oz; a.hx = a.tx; a.hz = a.tz; a.t = 99; a.speed = 3.2;
        });
        if (p.dead && !c.done) {
            c.done = true;
            toast(L('carRobbed'), true);
            for (const a of c.camels) a.gone = true;
        }
        if (c.done) { for (const a of c.camels) { const j = camels.indexOf(a); if (j >= 0) camels.splice(j, 1); } caravans.splice(i, 1); }
    }
}
function sendCaravan(khan) {
    const s0 = seatOf(0), s1 = seatOf(1);
    let dx = s0.x - s1.x, dz = s0.z - s1.z; const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
    let x = s0.x + dx * 200, z = s0.z + dz * 200;
    const E = W.HALF - 20; x = Math.max(-E, Math.min(E, x)); z = Math.max(-E, Math.min(E, z));
    for (let t = 0; t < 40 && W.isWater(x, z); t++) { x += (Math.random() - 0.5) * 10; z += (Math.random() - 0.5) * 10; }
    const p = addPerson(0, 'trader', x, z, 'peasant');
    p.speed = 2.6; p.hp = p.maxHp = 60;
    const [kx, kz] = doorOf(khan);
    walkTo(p, kx, kz);
    const goods = {}; for (let k = 0; k < 2; k++) Object.assign(goods, GOODS[Math.random() * GOODS.length | 0]);
    const c = { p, khan, goods, camels: [], done: false };
    for (let k = 0; k < 3; k++) { const a = { hx: x, hz: z, x: x - 2 * (k + 1), z, y: 0, rot: 0, tx: x, tz: z, t: 99, walk: 0, phase: 0, range: 0, speed: 3.2, size: 1, load: true }; camels.push(a); c.camels.push(a); }
    caravans.push(c);
    toast(L('carComing', costText(goods)));
    // the enemy may ride out to rob it
    const sd1 = S.sides[1];
    if (sd1 && Math.random() < 0.35) {
        const raiders = soldiersOf(1).filter(r => !r.order && !TROOPS[r.troop].siege).slice(0, 4);
        if (raiders.length) {
            const mx = x + (kx - x) * 0.55, mz = z + (kz - z) * 0.55;
            for (const r of raiders) { r.order = 'move'; r.post = null; walkTo(r, mx + (Math.random() - 0.5) * 4, mz + (Math.random() - 0.5) * 4); }
            setTimeout(() => toast(L('carRaid', menN(raiders.length)), true), 3000);
        }
    }
}
function traderTick(p, dt) {
    const c = caravans.find(c => c.p === p);
    if (p.path && p.pi < p.path.length) { moveAlong(p, dt); p.fig.walk = 1; return; }
    p.fig.walk = 0;
    if (!c || c.done) { p.dead = true; p.gone = true; p.deadT = 13; return; }
    if (!c.khan.alive) { c.done = true; p.dead = true; p.gone = true; p.deadT = 13; return; }
    // at the khan: the goods go to the stores
    const sd = S.sides[0];
    for (const [k, v] of Object.entries(c.goods)) sd.res[k] = (sd.res[k] || 0) + v;
    toast('🐪 ' + L('carIn', costText(c.goods)));
    dust(c.khan.x, c.khan.y + 1, c.khan.z, 4, 1.5);
    c.done = true; p.dead = true; p.gone = true; p.deadT = 13;
    refreshBar();
}
function spawnDeer() {
    if (!camels.length) spawnAnimals();
    const herds = [[-74, 14], [-8, 70], [-80, -14], [74, -14], [8, -70], [80, 14], [-2, 40], [2, -40], [-130, -40], [130, 40], [-60, 125], [60, -125]];
    for (const [hx, hz] of herds) for (let i = 0; i < 4; i++) {
        const x = hx + (Math.random() - 0.5) * 8, z = hz + (Math.random() - 0.5) * 8;
        if (W.isWater(x, z)) continue;
        S.deer.push({ x, z, y: W.groundHeight(x, z), rot: Math.random() * 6, hx, hz, tx: x, tz: z, walk: 0, phase: 0, t: Math.random() * 5, dead: false, gone: false, hunted: null });
    }
}
function tickDeer(dt) {
    for (const d of S.deer) {
        if (d.dead) continue;
        d.t -= dt;
        // startled: anyone walking close sends the deer bounding away, then they settle again
        d.look = (d.look || Math.random() * 0.6) - dt;
        if (d.look <= 0 && !d.hunted) {
            d.look = 0.6;
            let near = null, nd = 7;
            for (const p of S.people) { if (p.dead) continue; const k = Math.abs(p.x - d.x) + Math.abs(p.z - d.z); if (k < nd) { nd = k; near = p; } }
            if (near) {
                const ax = d.x - near.x, az = d.z - near.z, al = Math.hypot(ax, az) || 1;
                const tx = d.x + ax / al * 14, tz = d.z + az / al * 14;
                if (!W.isWater(tx, tz) && Math.abs(tx) < W.HALF - 18 && Math.abs(tz) < W.HALF - 18) { d.tx = tx; d.tz = tz; d.flee = 2.5; d.t = 5; }
            }
        }
        if (d.flee > 0) d.flee -= dt;
        if (d.t <= 0) {
            d.t = 3 + Math.random() * 6;
            const a = Math.random() * 6.28, r = Math.random() * 10;
            const tx = d.hx + Math.cos(a) * r, tz = d.hz + Math.sin(a) * r;
            if (!W.isWater(tx, tz)) { d.tx = tx; d.tz = tz; }
        }
        const dx = d.tx - d.x, dz = d.tz - d.z, dd = Math.hypot(dx, dz);
        if (dd > 0.3) {
            const s = Math.min(dd, (d.flee > 0 ? 5.5 : 1.2) * dt);
            d.x += dx / dd * s; d.z += dz / dd * s; d.walk = 1; d.phase += s * (d.flee > 0 ? 2.2 : 3.5);
            if (d.flee <= 0 && dd < 4 && Math.hypot(d.x - d.hx, d.z - d.hz) > 16) { d.hx = d.x; d.hz = d.z; }
            d.rot = Math.atan2(dx, dz);
        } else d.walk = 0;
        d.y = W.groundHeight(d.x, d.z);
    }
    // a herd that has been hunted out slowly comes back
    if (Math.random() < dt * 0.02) {
        const gone = S.deer.filter(d => d.gone);
        if (gone.length) { const d = gone[0]; Object.assign(d, { dead: false, gone: false, hunted: null, x: d.hx, z: d.hz }); }
    }
}

// ---------------------------------------------------------------- arrows
const arrowGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.8, 4); arrowGeo.rotateX(Math.PI / 2);
const arrowMesh = new THREE.InstancedMesh(arrowGeo, new THREE.MeshStandardMaterial({ color: '#5a4630' }), 300);
arrowMesh.count = 0; arrowMesh.frustumCulled = false; scene.add(arrowMesh);
const stoneMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: '#7e786c', roughness: 1, flatShading: true }), 40);
stoneMesh.count = 0; stoneMesh.frustumCulled = false; stoneMesh.castShadow = true; scene.add(stoneMesh);
const fireMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: '#ffa030' }), 40);
fireMesh.count = 0; fireMesh.frustumCulled = false; scene.add(fireMesh);
const boltGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.0, 5); boltGeo.rotateX(Math.PI / 2);
const boltMesh = new THREE.InstancedMesh(boltGeo, new THREE.MeshStandardMaterial({ color: '#4a3622' }), 40);
boltMesh.count = 0; boltMesh.frustumCulled = false; scene.add(boltMesh);
function fireLands(a) {
    for (let i = 0; i < 6; i++) puff(a.tx + (Math.random() - 0.5) * 2, (a.ty || 0) + 0.4, a.tz + (Math.random() - 0.5) * 2, 1.4, 2.5, 1.4, 1);
    if (actx) SND.crackle(a.tx, a.tz, 10);
    if (a.targetB && a.targetB.alive) hurt(a.targetB, a.dmg * 1.5, a.side, a.from);
    for (const o of S.people) if (!o.dead && o.side !== a.side && !o.down && Math.hypot(o.x - a.tx, o.z - a.tz) < 2.4) { hurt(o, a.dmg * 0.6, a.side, a.from); o.burn = 4; o.burnBy = a.side; }
}
function stoneLands(a) {
    if (a.targetB && a.targetB.alive) hurt(a.targetB, a.dmg, a.side, a.from);
    dust(a.tx, (a.ty || 0) + 0.3, a.tz, 16, 3);
    if (actx) fx('crash', a.tx, a.tz, 0.9, () => SND.crash(a.tx, a.tz));
    if (Math.hypot(a.tx - cam.tx, a.tz - cam.tz) < 30) shake(0.35);
    for (const o of S.people) if (!o.dead && o.side !== a.side && !o.down && Math.hypot(o.x - a.tx, o.z - a.tz) < 3.2) hurt(o, a.dmg * (1 - Math.hypot(o.x - a.tx, o.z - a.tz) / 4.5), a.side, a.from);
}
function shoot(from, target, deer = null, fromY = 1.5, dmg = null) {
    const tx = deer ? deer.x : target.x, tz = deer ? deer.z : target.z;
    const d = Math.hypot(tx - from.x, tz - from.z);
    S.arrows.push({ from, x0: from.x, y0: (from.y || 0) + fromY, z0: from.z, target, deer, tx, tz, ty: (deer ? deer.y + 0.9 : (target.y || 0) + 1.1),
        t: 0, dur: Math.max(0.35, d / 26), arc: d * 0.12, side: from.side, dmg: dmg ?? (from.troop ? TROOPS[from.troop].dmg : 8) });
    snd('arrow', from.x, from.z);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 0, 1);
function tickArrows(dt) {
    let n = 0, ns = 0, nb = 0, nf = 0;
    S.arrows = S.arrows.filter(a => {
        a.t += dt;
        if (a.t < 0) return true;   // the stone is still in the cup while the arm swings
        const k = Math.min(1, a.t / a.dur);
        if (a.target && !a.target.dead) { a.tx = a.target.x; a.tz = a.target.z; }
        const x = a.x0 + (a.tx - a.x0) * k, z = a.z0 + (a.tz - a.z0) * k, y = a.y0 + (a.ty - a.y0) * k + Math.sin(k * Math.PI) * a.arc;
        const k2 = Math.min(1, k + 0.02);
        _v2.set(a.x0 + (a.tx - a.x0) * k2 - x, a.y0 + (a.ty - a.y0) * k2 + Math.sin(k2 * Math.PI) * a.arc - y, a.z0 + (a.tz - a.z0) * k2 - z).normalize();
        _q.setFromUnitVectors(_up, _v2);
        if (a.heavy === 'fire') { if (nf < 40) { _m.compose(_v.set(x, y, z), _q.identity(), _s.set(0.6, 0.6, 0.6)); fireMesh.setMatrixAt(nf++, _m); _s.set(1, 1, 1); if (Math.random() < 0.4) puff(x, y, z, 0.5, 0.8, 0.3, 1); } }
        else if (a.heavy === 'pebble') { if (ns < 40) { _m.compose(_v.set(x, y, z), _q.identity(), _s.set(0.25, 0.25, 0.25)); stoneMesh.setMatrixAt(ns++, _m); _s.set(1, 1, 1); } }
        else if (a.heavy === 'stone') { if (ns < 40) { _q.setFromAxisAngle(_v2.set(1, 0.3, 0).normalize(), a.t * 8); _m.compose(_v.set(x, y, z), _q, _s); stoneMesh.setMatrixAt(ns++, _m); } }
        else if (a.heavy === 'bolt') { if (nb < 40) { _m.compose(_v.set(x, y, z), _q, _s); boltMesh.setMatrixAt(nb++, _m); } }
        else if (n < 300) { _m.compose(_v.set(x, y, z), _q, _s); arrowMesh.setMatrixAt(n++, _m); }
        if (k >= 1) {
            if (a.heavy === 'stone') { stoneLands(a); return false; }
            if (a.heavy === 'fire') { fireLands(a); return false; }
            if (a.deer) { a.deer.dead = true; }
            else if (a.target && !a.target.dead && a.target.hp !== undefined) hurt(a.target, a.dmg, a.side, a.from);
            return false;
        }
        return true;
    });
    arrowMesh.count = n; arrowMesh.instanceMatrix.needsUpdate = true;
    stoneMesh.count = ns; stoneMesh.instanceMatrix.needsUpdate = true;
    fireMesh.count = nf; fireMesh.instanceMatrix.needsUpdate = true;
    boltMesh.count = nb; boltMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- smoke and dust
const SMOKE_MAX = 700;
const smokeGeo = new THREE.BufferGeometry();
const sPos = new Float32Array(SMOKE_MAX * 3), sSize = new Float32Array(SMOKE_MAX), sAlpha = new Float32Array(SMOKE_MAX), sTint = new Float32Array(SMOKE_MAX);
smokeGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sAlpha, 1));
smokeGeo.setAttribute('aTint', new THREE.BufferAttribute(sTint, 1));
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const smokeMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: puffTex }, uH: { value: innerHeight } },
    vertexShader: `attribute float aSize; attribute float aAlpha; attribute float aTint; varying float vA; varying float vT;
        uniform float uH; void main(){ vA=aAlpha; vT=aTint; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=aSize*uH/max(0.001,-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uTex; varying float vA; varying float vT; void main(){ vec4 t=texture2D(uTex,gl_PointCoord); if(t.a*vA<0.004) discard; vec3 c=mix(vec3(0.55,0.52,0.48),vec3(0.78,0.68,0.52),vT); gl_FragColor=vec4(c,t.a*vA); }`,
    transparent: true, depthWrite: false
});
const smokePts = new THREE.Points(smokeGeo, smokeMat); smokePts.frustumCulled = false; smokePts.renderOrder = 4; scene.add(smokePts);
const puffs = [];
function puff(x, y, z, size, life, vy, tint = 0, vx = 0, vz = 0) {
    if (puffs.length >= SMOKE_MAX) puffs.shift();
    puffs.push({ x, y, z, size, life, age: 0, vy, vx, vz, tint });
}
function dust(x, y, z, n, s) { for (let i = 0; i < n; i++) puff(x + (Math.random() - 0.5) * s * 2, y + Math.random() * s * 0.5, z + (Math.random() - 0.5) * s * 2, 0.9 + Math.random() * 1.2, 1.8, 0.35, 1, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8); }
function tickSmoke(dt) {
    let n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        if (p.age >= p.life) { puffs.splice(i, 1); continue; }
        p.x += (p.vx + 0.35) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (const p of puffs) {
        const k = p.age / p.life;
        sPos[n * 3] = p.x; sPos[n * 3 + 1] = p.y; sPos[n * 3 + 2] = p.z;
        sSize[n] = p.size * (0.5 + k * 1.4); sAlpha[n] = Math.sin(Math.min(1, k * 3) * Math.PI / 2) * (1 - k) * (p.tint > 0.5 ? 0.32 : 0.42); sTint[n] = p.tint;
        n++;
    }
    smokeGeo.setDrawRange(0, n);
    for (const a of ['position', 'aSize', 'aAlpha', 'aTint']) smokeGeo.attributes[a].needsUpdate = true;
}

// ---------------------------------------------------------------- floating text
const labels = $('labels');
const floaters = [];
function markArmyArrival(side, x, z, count) {
    const sd = S.sides[side], label = side === 0 ? 'armyArrived' : 'enemyArmyArrived';
    const last = floaters.find(f => f.armySide === side);
    if (last && last.side === sd && last.t < 0.85 && Math.hypot(x - last.x, z - last.z) < 6) {
        last.arrivals += count;
        last.el.textContent = L(label, menN(last.arrivals));
        return;
    }
    if (last) { last.el.remove(); floaters.splice(floaters.indexOf(last), 1); }
    floatText(x, W.groundHeight(x, z) + 2.6, z, L(label, menN(count)), side === 0 ? 'army-arrived' : 'army-arrived enemy-arrived');
    Object.assign(floaters[floaters.length - 1], { side: sd, armySide: side, arrivals: count });
}

function floatText(x, y, z, text, cls = '') {
    if (floaters.length > 12) { const o = floaters.shift(); o.el.remove(); }
    const el = document.createElement('span'); el.textContent = text; if (cls) el.className = cls;
    labels.appendChild(el);
    floaters.push({ el, x, y, z, t: 0 });
}
function tickFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.t += dt;
        if (f.t > 1.8 || (f.side && f.side !== S.sides[f.armySide])) { f.el.remove(); floaters.splice(i, 1); continue; }
        _v.set(f.x, f.y + f.t * 1.2, f.z).project(camera);
        if (_v.z > 1) { f.el.style.opacity = 0; continue; }
        f.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth}px, ${(-_v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
        f.el.style.opacity = String(Math.min(1, (1.8 - f.t) * 2));
    }
}

// ---------------------------------------------------------------- sound
let actx = null; const sfxBuf = {};
function audio() {
    if (actx) return actx;
    try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        const load = (name, file) => fetch('sfx/' + file).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(buf => { (sfxBuf[name] = sfxBuf[name] || []).push(buf); }).catch(() => {});
        for (let i = 1; i <= 3; i++) load('arrow', `arrow_flight_0${i}.ogg`);
        for (let i = 1; i <= 6; i++) load('clash', `clash_${i}.ogg`);
        for (let i = 1; i <= 3; i++) load('sword', `sword_attack_${i}.ogg`);
        // recorded sounds (CC0, see the licence files in sfx/): where one is missing the made-up one plays
        load('chop', 'chop_1.ogg');
        for (let i = 1; i <= 3; i++) { load('creak', `creak_${i}.ogg`); load('anvil', `anvil_${i}.ogg`); load('draw', `draw_${i}.ogg`); load('crash', `crash_${i}.ogg`); }
        for (let i = 1; i <= 6; i++) load('step', `step_${i}.ogg`);
        for (let i = 1; i <= 2; i++) load('whoosh', `whoosh_${i}.ogg`);
        load('ratchet', 'ratchet_1.ogg');
        SND.start(actx);
    } catch (e) { actx = null; }
    return actx;
}
let muted = false;
const victoryAudio = makeVictoryAudio({muted:()=>muted||appBackgrounded});
const unitVoice=troopVoice({muted:()=>muted,permitted:()=>PRIVATE_TEST_APP&&LANG==='ar'&&!appBackgrounded&&!S.paused&&!cine&&!campaignIntro&&!S.qb?.storyPending&&!adHold});
function acknowledgeTroop(n){if(n>0)unitVoice.say();}
// A faction is not inferred from “player” or “enemy”: some modes let players choose sides.
function playFactionVictory(winner){
    const style=typeof winner==='string'?winner:S.sides[winner]?.style;
    if(style==='ay')victoryAudio.play();
    // Crusader recordings are staged separately once the user returns the selected Flow clip.
}
// each kind of sound waits a little before it plays again, so a battle is a rhythm and not a rattle
const SND_GAP = { clash: 0.45, sword: 0.5, arrow: 0.3, anvil: 1.4, chop: 0.5, step: 0.18, crash: 0.25, creak: 1.5, draw: 0.6, whoosh: 0.4, ratchet: 0.8 };
const sndLast = {};
function snd(name, x, z, gain = 0.5) {
    if (muted || !actx || !sfxBuf[name]) return;
    const d = Math.hypot(x - cam.tx, z - cam.tz);
    if (d > 55) return;
    const now = actx.currentTime;
    if (now - (sndLast[name] || -9) < (SND_GAP[name] || 0.15)) return;
    sndLast[name] = now;
    const list = sfxBuf[name];
    const src = actx.createBufferSource(); src.buffer = list[(Math.random() * list.length) | 0];
    const g = actx.createGain(); g.gain.value = gain * Math.pow(Math.max(0, 1 - d / 55), 1.4) * Math.min(1, 40 / Math.max(25, cam.dist)) * 0.4;
    src.playbackRate.value = 0.9 + Math.random() * 0.18;
    // far away: dull and soft, as a sound across a field really is
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200 - Math.min(1, (d + cam.dist * 0.4) / 70) * 4300;
    src.connect(lp).connect(g).connect(SND.bus || actx.destination); src.start();
}
// a recorded sound when there is one, the made-up one when not
function fx(name, x, z, gain, made) { if (sfxBuf[name]) snd(name, x, z, gain); else if (made) made(); }
// a chop or a hammer blow: a short knock made on the spot
function workSound(p) {
    if (!actx) return;
    const k = p.home ? p.home.kind : '';
    if (k === 'smith') fx('anvil', p.x, p.z, 0.5, () => SND.anvil(p.x, p.z));
    else if (k === 'mine') fx('chop', p.x, p.z, 0.35, () => SND.knock(p.x, p.z, true));
    else if (k === 'farm') SND.swish(p.x, p.z);
    else if (k === 'bakery') SND.thump(p.x, p.z);
    else if (k === 'woodcutter') fx('chop', p.x, p.z, 0.6, () => SND.knock(p.x, p.z, false));
    else fx('chop', p.x, p.z, 0.3, () => SND.knock(p.x, p.z, false));
}
// ---- the sounds of the place: what is near the camera is heard, the rest is not
let soundT = 0;
function soundTick(dt) {
    SND.listen(cam.tx, cam.tz, cam.yaw, cam.dist);
    soundT -= dt;
    if (soundT > 0 || !actx || !S.sides[0]) return;
    soundT = 0.25;
    const ch = p => Math.random() < p * 0.12;
    for (const b of S.buildings) {
        if (!b.alive || b.rise < 1) continue;
        if (Math.abs(b.x - cam.tx) > 50 || Math.abs(b.z - cam.tz) > 50) continue;
        const busy = b.busy > 0;
        switch (b.kind) {
            case 'kiln': if (busy && ch(0.8)) SND.crackle(b.x, b.z, 8); break;
            case 'bakery': if (busy && ch(0.5)) SND.crackle(b.x, b.z, 5); break;
            case 'smith': if (busy && ch(0.2)) fx('anvil', b.x, b.z, 0.25, () => SND.anvil(b.x, b.z)); break;
            case 'spearmaker': case 'bowyer': if (busy && ch(0.3)) fx('chop', b.x, b.z, 0.3, () => SND.knock(b.x, b.z)); break;
            case 'mill': if (busy && ch(0.45)) fx('creak', b.x, b.z, 0.5, () => SND.creak(b.x, b.z)); break;
            case 'campfire': if (ch(0.6)) SND.crackle(b.x, b.z, 4); break;
            case 'keep': case 'barracks': if (ch(0.06)) SND.hooves(b.x + 4, b.z + 4); break;
            case 'fisher': if (b.worker && ch(0.2)) SND.splash(b.x, b.z + 4); break;
        }
    }
    // marching feet
    const marching = S.people.filter(p => !p.dead && p.role === 'soldier' && p.fig.walk > 0.5 && Math.abs(p.x - cam.tx) < 30 && Math.abs(p.z - cam.tz) < 30);
    if (marching.length && ch(Math.min(5, marching.length * 0.6))) { const p = marching[Math.random() * marching.length | 0]; snd('step', p.x, p.z, 0.35); }
    // the fight: men shout, the hurt groan, horses take fright
    const fighting = S.people.filter(p => !p.dead && (p.role === 'soldier' || p.role === 'lord') && p.target && !p.target.dead && Math.abs(p.x - cam.tx) < 50 && Math.abs(p.z - cam.tz) < 50);
    if (fighting.length) {
        if (ch(Math.min(1.5, fighting.length * 0.08))) { const p = fighting[Math.random() * fighting.length | 0]; snd(Math.random() < 0.5 ? 'clash' : 'sword', p.x, p.z, 0.22); }
    }
    // the beds: the shore, the trees and the far battle, from what lies round the middle of the view
    let wat = 0, tr = 0;
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, r = 6 + (k % 4) * 7, x = cam.tx + Math.cos(a) * r, z = cam.tz + Math.sin(a) * r; if (W.isWater(x, z)) wat++; }
    for (const t of W.trees) if (t.alive && Math.abs(t.x - cam.tx) < 22 && Math.abs(t.z - cam.tz) < 22) { tr++; if (tr > 30) break; }
    const near = Math.max(0, 1 - (cam.dist - 20) / 120);
    const coast = wat > 0 && wat < 16 ? 1 : wat ? 0.4 : 0;
    SND.ambience(coast * near, Math.min(1, tr / 20) * near, Math.min(1, fighting.length / 25) * Math.max(0.35, near));
    if (cam.dist < 70 && ch(0.12)) { const t = W.trees[Math.random() * W.trees.length | 0]; if (t && t.alive && Math.abs(t.x - cam.tx) < 30 && Math.abs(t.z - cam.tz) < 30) SND.bird(t.x, t.z); }
}
function thud(x, z) { snd('clash', x, z, 0.0); }

// ---------------------------------------------------------------- combat
function hurt(target, dmg, bySide, from = null) {
    if (target.dead || !target.alive && target.kind) return;
    // man against man the fight lasts longer (blows land at two thirds), so he has time to see it and join it
    const pace = !target.kind && (target.role === 'soldier' || target.role === 'lord') ? 0.65 : 1;
    const draft=S.battle?.pending?S.battle:null;
    const assaultContact=!draft||(bySide===draft.att?draft.men.includes(from):draft.men.includes(target));
    if (assaultContact && S.battle && !probeContactBattles.has(S.battle) && dmg > 0 && (bySide === 0 || bySide === 1) && bySide !== target.side && (target.kind || target.role === 'soldier' || target.role === 'lord')) {
        if(S.battle.pending)announceBattle(S.battle);
        probeContactBattles.add(S.battle);
        contactWall=performance.now();
        renderProbe('CONTACT', [performance.now(), S.t, S.battle.n, S.battle.att, bySide, target.kind ? 1 : 0, target.x, target.z, cam.tx, cam.tz, cam.dist]);
    }
    target.hp -= target.kind ? dmg : dmg * pace * buffArmor(target) * (target.role === 'soldier' ? armorMul(target.side) / (isFoe(target.side) ? D().hp : 1) : 1);
    if (!target.kind && S.battle && !S.battle.clashed && target.role === 'soldier' && Math.hypot(target.x - cam.tx, target.z - cam.tz) < 45) { S.battle.clashed = true; slowMo(1.3); shake(0.25); }
    if (!target.kind && target.fig && dmg > 0) target.fig.hitT = 0.35;   // he staggers under the blow
    if (target.kind) {   // a building
        if (Math.random() < 0.3) dust(target.x, target.y + 2, target.z, 2, 1.5);
        if (target.side === 0 && S.t - (S.lastAttackNote || -99) > 20) { S.lastAttackNote = S.t; toast(L('tUnderAttack'), true); }
        if (target.hp <= 0) {
            if (target.kind === 'keep' && !S.qb && S.sides[target.side]?.keep===target) {
                if(target.side===1&&groundCastleAssault()){target.hp=1;return;}
                castleFalls(target.side);return;
            }
            if (/wall|gate|tower/.test(target.kind)) removeBuilding(target, true);
            else target.hp = 1;   // sacked and burning, but standing: it mends after the battle
        }
        return;
    }
    if (target.hp <= 0 && target.role === 'lord') { lordDown(target); return; }
    if (target.hp <= 0) kill(target,LEGACY_TEST_TROOP_ART&&!S.raid&&dmg>0&&target.role==='soldier'&&!target.boarded&&bySide!==target.side&&(bySide===0||bySide===1));
    else if (target.role === 'peasant' || target.role === 'worker') { /* he runs for the fire */ }
    void bySide;
}
// a lord is never killed: struck down, he is carried back to his keep, and his side loses the battle
function lordDown(p) {
    if (p.down) return;
    p.down = true; p.downAt = S.t; p.hp = 1; p.target = null; p.targetB = null; p.order = null;
    const k = S.sides[p.side].keep;
    walkTo(p, k.x + 2, k.z + 8 * (p.side === 0 ? 1 : -1));
    if (p.side === 0) toast(L('lordDown'), true);
}
function kill(p, visualCombatDeath = false) {
    if (p.dead) return;
    if(p.gateMount?.gate){p.gateMount.gate.mobileCrew=null;p.gateMount=null;p.onWall=null;}
    if(visualCombatDeath)p.visualCombatDeath=true;
    if (S.battle && p.side === 1 && (p.role === 'soldier')) {
        S.battle.kills++;
        const k = S.battle.kills;
        if (k === 1 || k === 5 || k === 10 || k % 10 === 0) floatBig(L('killN', menN(k)));
    }
    p.dead = true; p.deadT = 0; p.queue.length = 0; p.act = null; p.carry = null;
    if ((p.role === 'soldier' || p.role === 'lord') && Math.abs(p.x - cam.tx) < 60 && Math.abs(p.z - cam.tz) < 60) dust(p.x, (p.y || 0) + 0.2, p.z, 2, 0.5);
    if (p.machine && (STORY || castleSiegeRules() || S.qb?.reserve)) {
        // The replaced wreck must not keep consuming rendering slots. Keep the usual fallen figure.
        scene.remove(p.machine); releaseBuildingAssets(p.machine); p.machine=null;
    }
    p.fig.walk = 0; p.fig.pose = 'stand';
    if (p.home) { p.home.worker = null; p.home = null; }
    if (p.claim) { p.claim.claimed = null; p.claim = null; }
    if (p.role === 'lord') defeat(p.side);
    snd('clash', p.x, p.z, 0.4);
}
// sides on one team do not fight; with no teams set every side is on its own
function sameTeam(a, b) { if (a === b) return true; const A = S.sides[a], B = S.sides[b]; return !!(A && B && A.team !== undefined && A.team === B.team); }
function enemiesOf(side) { return S.people.filter(o => !o.dead && !sameTeam(o.side, side)); }
// ---------------------------------------------------------------- siege: rams, ladders, towers
// the ram goes for the gate (or a wall, or any building) and batters it; ladders and the tower go to
// the nearest stretch of wall, and once set against it the side's men climb over there
function breachTarget(p, tr) {
    let best = null, bd = 1e9;
    for (const b of S.buildings) {
        if (!b.alive || b.hp <= 1 || sameTeam(b.side, p.side) || b.kind === 'campfire' || b.def.moat) continue;
        let d = Math.hypot(b.x - p.x, b.z - p.z);
        if (tr.breach === 'ram') { if (b.def.gate) d -= 30; else if (/wall|tower/.test(b.kind)) d -= 8; }
        else { if (!/wall|tower/.test(b.kind) || b.def.gate || (b.climb && b.climb[p.side])) continue; }
        if (d < bd) { bd = d; best = b; }
    }
    return best;
}
function breachTick(p, dt, tr, foes) {
    p.cool -= dt; p.repath -= dt;
    if (p.docked) {
        if (!p.docked.alive) { p.docked = null; return true; }
        p.fig.walk = 0; p.fig.pose = 'stand';
        if (tr.breach === 'tower' && p.cool <= 0) {
            let t = null, td = tr.range;
            for (const o of foes) { if (o.down) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < td) { td = d; t = o; } }
            if (t) { p.cool = tr.cd; p.fireT = 1; p.aimRot = Math.atan2(t.x - p.x, t.z - p.z); fireHeavy(p, t, 'volley', dmgOf(p), false); }
        }
        return true;
    }
    let b = p.siegeB;
    if (!b || !b.alive || b.hp <= 1 || (tr.breach !== 'ram' && b.climb && b.climb[p.side])) b = null;
    // A siege tower without walls to climb still needs the normal infantry/archer target scan.
    if (!b && (p.breachScanT = (p.breachScanT || 0) - dt) <= 0) { p.breachScanT = 1.2; b = p.siegeB = breachTarget(p, tr); if (b) { walkTo(p, b.x, b.z); p.repath = 5; } }
    if (!b) {
        if (tr.breach === 'tower') return false;     // nothing to climb: the tower fights as an archer platform
        if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; }
        return true;
    }
    const reach = Math.max(b.def.w, b.def.d) * W.CELL / 2 + 2.8, d = Math.hypot(b.x - p.x, b.z - p.z);
    if (d <= reach && !assaultNeedsDryExit(p,b)) {
        faceTo(p, b.x, b.z, dt); p.fig.walk = 0;
        if (tr.breach === 'ram') {
            p.fig.pose = 'work'; p.fig.workT += dt;
            if (p.cool <= 0) {
                p.cool = tr.cd; p.ramT = 1;
                hurt(b, tr.bdmg * hpMul(p.side, p.troop, 0.15) * buffDmg(p), p.side, p);
                dust(b.x, b.y + 1, b.z, 3, 1.5);
                fx('crash', b.x, b.z, 0.3, () => SND.crash(b.x, b.z));
            }
        } else {
            b.climb = b.climb || {}; b.climb[p.side] = true; p.docked = b;
            if (STORY) pathVer++;
            // everyone on this side who is attacking looks for the new way over
            for (const o of S.people) if (o.side === p.side && !o.dead && o.order === 'attack') o.repath = 0;
            if (b.side === 0) toast(L(tr.breach === 'tower' ? 'tTowerOn' : 'tLadderOn'), true);
            else if (p.side === 0) toast(L(tr.breach === 'tower' ? 'tTowerOk' : 'tLadderOk'));
        }
        return true;
    }
    if (!p.path || p.pi >= p.path.length || p.repath <= 0) { walkTo(p, b.x, b.z); p.repath = 5; }
    moveAlong(p, dt);
    return true;
}
// a blow starts the swing the figure plays: a thrust for spear and lance, a cut for sword and dagger
function swing(p) { if((LEGACY_TEST_TROOP_ART||HOME_TEST_TROOP_ART&&!homeArtFallback&&troopArtState==='ready')&&p.troop==='cav'&&!S.raid)p.visualLanceStrikeAt=S.t; p.fig.swingT = 0; p.fig.thrust = p.troop === 'spear' || p.troop === 'cav'; }
const CONTACT_CELL=4;
function buildMeleeContacts(people){
    const byCell=new Map();
    for(const p of people){
        if(p.dead||p.down||p.boarded||p.onWall||p.climb||p.docked||p.reserved||(p.role!=='soldier'&&p.role!=='lord'))continue;
        const k=Math.floor(p.x/CONTACT_CELL)*4096+Math.floor(p.z/CONTACT_CELL),list=byCell.get(k);
        if(list)list.push(p);else byCell.set(k,[p]);
    }
    return byCell;
}
function movingMeleeContact(p,tr,dt,grid){
    if(!grid||tr.ranged||tr.siege||tr.breach||p.onWall||p.climb||p.docked||p.civilGuard||p.crossingWait||p._waterNow||
       (p.order!=='move'&&p.order!=='attack')||!p.path||p.pi>=p.path.length)return null;
    const radius=Math.min(3.9,tr.range+.6+Math.min(.14,dt)*p.speed);
    let best=null,bd=radius*radius;
    const x=Math.floor(p.x/CONTACT_CELL),z=Math.floor(p.z/CONTACT_CELL),bank=p.commandMove?.bank;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const o of grid.get((x+i)*4096+z+j)||[]){
        if(sameTeam(o.side,p.side)||o.dead||o.down||o.boarded||o.onWall||o.climb||o.docked||o.reserved)continue;
        if(bank&&riverBank(o.x,o.z)!==bank)continue;
        const d=(o.x-p.x)**2+(o.z-p.z)**2;
        if(d>=bd||solidFor(p,o.x,o.z)||!moveGridClear(p,p.x,p.z,o.x,o.z,Infinity,true))continue;
        best=o;bd=d;
    }
    return best;
}
function soldierTick(p, dt, foes, contacts=null) {
    if(p.gateMount){gateMobileFire(p,dt,foes);return;}
    const tr = TROOPS[p.troop];
    const courtMarch=p.side===0&&p.order==='attack'&&S.battle?.att===0&&S.battle.claim?.active;
    const courtTarget=o=>!courtMarch||o?.role==='soldier'||o?.role==='lord';
    if(p.target&&!courtTarget(p.target)){p.target=null;p.thinkT=0;}
    const guardHome = p.civilGuard ? S.sides[p.side].keep : null;
    const guardLocal = guardHome && Math.hypot(p.x-guardHome.x,p.z-guardHome.z) <= CIVIL_GUARD_RADIUS+4;
    if (guardHome && p.target && !civilGuardFoe(p.target,guardHome,guardLocal)) {
        p.target=null; p.thinkT=0; clearGuardRoad(p);
    }
    if (p.boarded) { p.fig.walk = 0; return; }                         // aboard the ship: carried, not fighting
    if (p.order === 'ferry') { p.repath-=dt; if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; } return; }
    if (p.down) { if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; } return; }
    if (p.cheerT > 0) { p.cheerT -= dt; p.fig.walk = 0; p.fig.pose = 'cheer'; return; }   // the joy of the victory
    if (p.castleGuard && tr.ranged && guardTowerTick(p,dt,foes)) return;
    if (wallTick(p, dt)) return;
    if (tr.breach) {
        if ((p.order === 'attack' || p.docked) && breachTick(p, dt, tr, foes)) return;
        if (tr.breach !== 'tower') {
            if (p.path && p.pi < p.path.length) moveAlong(p, dt);
            else { if (p.order === 'move' && p.commandMove && !p.pathWait) settleGroundMove(p); p.fig.walk = 0; p.fig.pose = 'stand'; }
            return;
        }
    }
    if (p.routT > 0) {   // routed: he runs for home and turns on no one until he is there
        p.routT -= dt; p.target = null;
        if (p.path && p.pi < p.path.length) { moveAlong(p, dt * 1.15); p.fig.pose = 'stand'; return; }
        p.routT = 0;
    }
    const dm = dmgOf(p);
    p.cool -= dt; p.thinkT -= dt; p.repath -= dt;
    // A marching melee unit can't wait a full broad scan interval or use the remote
    // destination as a guard's post when a reachable opposing fighter is already in its path.
    const contact=movingMeleeContact(p,tr,dt,contacts);
    if(contact){
        if(p.order==='move'&&!p.commandMove&&!p.contactMoveResume&&Array.isArray(p.post))p.contactMoveResume=p.post.slice();
        p.target=contact;p.targetB=null;
    } else if (p.thinkT <= 0) {
        p.thinkT = 0.5 + Math.random() * 0.3;
        const sight = (p.onWall ? (tr.ranged ? 26 : 3) : tr.siege ? tr.range : p.order === 'attack' ? 22 : (tr.ranged ? 20 : 14)) * (tr.ranged && !tr.siege ? viewK() : 1);
        let best = null, bd = sight;
        const px=p.x, pz=p.z;
        for (let i=0;i<foes.length;i++) {
            const o=foes[i], dx=o.x-px;
            if(!courtTarget(o))continue;
            if (p.commandMove?.bank && riverBank(o.x, o.z) !== p.commandMove.bank) continue;
            if(dx>bd || dx< -bd || (guardHome && !civilGuardFoe(o,guardHome,guardLocal))) continue;
            const dz=o.z-pz;
            if(dz>bd || dz< -bd || o.down || (o.onWall && !tr.ranged)) continue;
            const penalty = o.role === 'soldier' || o.role === 'lord' ? 0 : 6;
            const radius=bd-penalty;
            if(radius<=0 || dx*dx+dz*dz > radius*radius+1e-7) continue;
            // Keep the original hypot and strict comparison at the decision boundary and for ties.
            const d=Math.hypot(dx,dz)+penalty;
            if(d<bd){bd=d;best=o;}
        }
        // a guard does not chase a man across the map: only those near his post
        if (best && p.order !== 'attack' && p.post && Math.hypot(best.x - p.post[0], best.z - p.post[1]) > 30) best = null;
        // men at home go out to meet anyone who comes near the castle
        if (!best && !p.commandMove && p.order !== 'attack' && p.role === 'soldier') {
            const rl = S.sides[p.side].rally, home = S.qb && rl ? { x: rl[0], z: rl[1] } : seatOf(p.side) || { x: p.x, z: p.z };
            let bd2 = 1e9;
            for (let i=0;i<foes.length;i++) {
                const o=foes[i], hx=o.x-home.x;
                if(hx>42 || hx< -42 || (guardHome && !civilGuardFoe(o,guardHome,guardLocal))) continue;
                const hz=o.z-home.z;
                if(hz>42 || hz< -42 || (o.role !== 'soldier' && o.role !== 'lord')) continue;
                const h2=hx*hx+hz*hz;
                if(h2>1764+1e-7 || (h2>1764-1e-7 && Math.hypot(hx,hz)>42)) continue;
                const dx=o.x-px, dz=o.z-pz;
                if(dx>bd2 || dx< -bd2 || dz>bd2 || dz< -bd2 || dx*dx+dz*dz>bd2*bd2+1e-7) continue;
                const d=Math.hypot(dx,dz);
                if(d<bd2){bd2=d;best=o;}
            }
        }
        if(guardHome&&p.target&&!best)clearGuardRoad(p);
        p.target = best;
        if (!best && p.order === 'attack') {
            // the enemy's buildings, the keep last
            const t = p.goalB && p.goalB.alive ? p.goalB : null;
            p.targetB = t;
        } else p.targetB = null;
    }
    const t = p.target && !p.target.dead && !p.target.down ? p.target : null;
    if (t) {
        if (p.order === 'move' && p.commandMove) p.commandMove.interrupted = true;
        const d = Math.hypot(t.x - p.x, t.z - p.z);
        // a little slack on the reach, so two men who meet strike instead of shuffling round each other
        // each weapon fights at its own length: the spearman holds the foe at the point of his spear, the
        // swordsman closes in to blade's reach, the rider strikes from the saddle
        const reach = (p.onWall ? (tr.ranged ? tr.range + 8 : 2.8) : tr.range + (tr.ranged ? (!tr.siege && hillGain(p, t) ? 3 : 0) : 0.25)) * (tr.ranged && !tr.siege ? viewK() : 1);
        if (p.onWall && d > reach) { p.fig.walk = 0; p.fig.pose = 'guard'; faceTo(p, t.x, t.z, dt); return; }
        // getting no nearer (others in the way)? take another foe, or hold and wait for a gap
        if (d > reach && !tr.ranged) {
            p.chaseT = (p.chaseT || 0) + dt;
            if (p.chaseT > 1.2) {
                if (p.chaseD !== undefined && p.chaseD - d < 0.35 && d < 9) {
                    let alt = null, ad = 9;
                    for (const o of foes) {
                        if (o === t || o.down || o.dead || !courtTarget(o) || (guardHome && !civilGuardFoe(o,guardHome,guardLocal)) || (p.commandMove?.bank && riverBank(o.x, o.z) !== p.commandMove.bank)) continue;
                        const dx = o.x - p.x, dz = o.z - p.z;
                        if (Math.abs(dx) > ad || Math.abs(dz) > ad) continue;
                        const od = Math.hypot(dx, dz);
                        if (od < ad) { ad = od; alt = o; }
                    }
                    if (alt) { p.target = alt; p.thinkT = 1.5; }
                    else { p.holdT = 1.2; }
                }
                p.chaseT = 0; p.chaseD = d;
            }
            if (p.holdT > 0) { p.holdT -= dt; p.fig.walk = 0; p.fig.pose = 'guard'; faceTo(p, t.x, t.z, dt); return; }
        } else { p.chaseT = 0; p.chaseD = undefined; }
        if (d > reach) {
            if (d < 7 || !p.path || p.repath <= 0) {
                // open ground between them: straight at him, no search needed
                if (d < 34 && lineClear(p, t.x, t.z) && moveGridClear(p, p.x, p.z, t.x, t.z, Infinity, true)) { p.path = [[t.x, t.z]]; p.pi = 0; p.pathCells = null; p.repath = 0.4; }
                else { walkTo(p, t.x, t.z); p.repath = 1.4 + Math.random() * 0.6; }
            }
            moveAlong(p, dt);
            p.fig.pose = 'stand';
            if (tr.mounted) p.runUp = (p.runUp || 0) + dt;
        } else {
            if (tr.mounted && (p.runUp || 0) > 0 && p.cool > 0.3) p.runUp = Math.max(0, p.runUp - dt * 2);
            p.fig.walk = 0; faceTo(p, t.x, t.z, dt);
            p.fig.pose = tr.ranged ? 'aim' : 'strike'; p.fig.workT += dt;
            // the blow lands only when he faces the man he strikes at; a melee man too close steps back to his reach
            const want = Math.atan2(t.x - p.x, t.z - p.z), off = Math.abs(Math.atan2(Math.sin(want - p.rot), Math.cos(want - p.rot)));
            if (!tr.ranged && !tr.siege && d < tr.range * 0.55 && !p.onWall) {
                const x = p.x - Math.sin(want)*dt*1.2, z = p.z - Math.cos(want)*dt*1.2;
                if (dryPush(p, x, z)) { p.x = x; p.z = z; }
            }
            if (p.cool <= 0 && off < 0.45) {
                p.cool = tr.cd * (0.85 + Math.random() * 0.3);
                if (tr.heavy) { if (d >= (tr.minR || 0)) { p.fireT = 1; p.aimRot = Math.atan2(t.x - p.x, t.z - p.z); fireHeavy(p, t, tr.heavy, dm); } }
                else if (tr.shot === 'pebble') { const c = combatMul(p, t, true); shoot(p, t, null, 1.5, dm * c.k); S.arrows[S.arrows.length - 1].heavy = 'pebble'; combatMark(p, t, c.tag); }
                else if (tr.ranged) { const c = combatMul(p, t, true); shoot(p, t, null, 1.5, dm * c.k); combatMark(p, t, c.tag); }
                else {
                    const c = combatMul(p, t, false);
                    swing(p); hurt(t, dm * c.k * (0.8 + Math.random() * 0.4), p.side, p); snd(Math.random() < 0.5 ? 'clash' : 'sword', p.x, p.z, 0.35);
                    if (c.tag === 'charge' && !t.dead) {   // the horse throws him back
                        const a = Math.atan2(t.x - p.x, t.z - p.z), x = t.x + Math.sin(a) * 1.4, z = t.z + Math.cos(a) * 1.4;
                        if (dryPush(t, x, z)) { t.x = x; t.z = z; }
                        if (t.fig) t.fig.hitT = 0.6;
                    }
                    combatMark(p, t, c.tag); p.runUp = 0;
                }
            }
        }
        return;
    }
    if (guardHome) {
        if (p.onWall) { p.fig.walk=0; p.fig.pose='guard'; return; }
        if (p.path && p.pi < p.path.length) { moveAlong(p,dt*(guardLocal ? .68 : 1)); p.fig.pose='stand'; return; }
        if(!p.pathWait && S.t >= (p.guardNext||0)) civilGuardNext(p);
        p.fig.walk=0; p.fig.pose='guard'; return;
    }
    // Resume the original ground move after a local engagement, rather than chasing the last foe's route.
    if(p.contactMoveResume){const at=p.contactMoveResume;p.contactMoveResume=null;
        if(p.order==='move'&&!p.commandMove){p.target=null;walkTo(p,at[0],at[1]);}
    }
    // no man to fight: march, or break what is in the way, or stand
    if (p.order === 'patrol') {
        if (p.path && p.pi < p.path.length) { moveAlong(p, dt * 0.55); p.fig.pose = 'stand'; return; }   // a steady marching pace
        patrolNext(p); p.fig.walk = 0; p.fig.pose = 'guard'; return;
    }
    if (p.order !== 'move') p.commandMove = null;
    if (p.order === 'attack' || p.order === 'move') {
        if (p.commandMove?.interrupted) queueCommandPath(p);
        // the wall or gate on the next step of the path is the target now
        if (p.path && p.pi < p.path.length && p.pathCells) {
            const k = p.pathCells[p.pi];
            const bid = k !== undefined ? W.occ[k] : -1;
            const b = bid >= 0 ? byId.get(bid) : null;
            if (b && b.alive && !b.def.moat && !b.def.bridge && b.side !== p.side && !(b.def.gate && b.side === p.side) && !(STORY && !tr.siege && b.climb?.[p.side] && WALL_TOP[b.kind])) {
                const [cx, cz] = W.cellCenter(k % W.N, (k / W.N) | 0);
                const d = Math.hypot(cx - p.x, cz - p.z);
                if (d < 3.3) {
                    p.fig.walk = 0; faceTo(p, cx, cz, dt); p.fig.pose = 'strike'; p.fig.workT += dt;
                    if (p.cool <= 0) { p.cool = tr.cd; if (tr.heavy) { p.fireT = 1; fireHeavy(p, b, tr.heavy, dm * 2.5, true); } else { swing(p); hurt(b, dm * (tr.ranged ? 0.3 : 1), p.side); } if (Math.random() < 0.4) snd('clash', p.x, p.z, 0.25); }
                    return;
                }
            }
        }
        if (p.targetB && p.targetB.alive && p.targetB.hp > 1) {
            const b = p.targetB;
            const hw = b.def.w * W.CELL / 2 + (tr.ranged ? tr.range - 2 : 1.2), hd = b.def.d * W.CELL / 2 + (tr.ranged ? tr.range - 2 : 1.2);
            if (Math.abs(p.x - b.x) <= hw && Math.abs(p.z - b.z) <= hd && !assaultNeedsDryExit(p,b)) {
                p.fig.walk = 0; faceTo(p, b.x, b.z, dt); p.fig.pose = tr.ranged ? 'aim' : 'strike'; p.fig.workT += dt;
                if (p.cool <= 0) { p.cool = tr.cd; if (tr.heavy) { p.fireT = 1; p.aimRot = Math.atan2(b.x - p.x, b.z - p.z); fireHeavy(p, b, tr.heavy, dm * 2.5, true); } else if (tr.ranged) shoot(p, b, null, 1.5, dm * 0.5); else { swing(p); hurt(b, dm, p.side, p); } }
                return;
            }
            if (!p.path || p.pi >= p.path.length || p.repath <= 0) { walkTo(p, b.x, b.z); p.repath = 4; }
        }
        if (p.path && p.pi < p.path.length) { moveAlong(p, dt); return; }
        // still waiting for his road to be found: he keeps his order (losing it here made him "idle", the
        // patrol took him, and part of an army ordered at once never went)
        if (p.pathWait) return;
        if (p.order === 'move') {
            settleGroundMove(p);
        }
        else if (p.order === 'attack' && !(p.targetB && p.targetB.alive && p.targetB.hp > 1)) {
            if(S.battle?.claim?.slots.has(p)){p.fig.walk=0;p.fig.pose='guard';return;}
            const nb = nextTargetB(p);
            if (nb) { p.goalB = nb; p.targetB = nb; walkTo(p, nb.x, nb.z); }
            else p.order = null;
        }
    }
    if (p.onWall && wallPace(p, dt)) return;
    p.fig.walk = 0; p.fig.pose = 'guard';
}
function settleGroundMove(p) {
    const cmd = p.commandMove;
    if (cmd && Math.hypot(p.x - cmd.to[0], p.z - cmd.to[1]) > 1.1) {
        if (cmd.attempts < 3) { if (S.t >= cmd.after) queueCommandPath(p); return; }
        if (!cmd.g.failureSaid && !cmd.g.marchLeg) { cmd.g.failureSaid = true; toast(L(ONCASTLE||S.raid?'armyMoveBlocked':'armyMoveRouteFailed'),true); }   // a man short of his slot on a march leg simply joins the next leg
    }
    p.commandMove = null; p.march = null; p.laneBrake = false; p.crossingWait = false;
    p.order = null; p.post = [p.x, p.z]; p.idleT = 0;
}
// ---------------------------------------------------------------- the watch
// men with nothing to do keep watch: archers pace the wall-walk, the rest march round the castle in small
// columns. Any order of his ends it; an enemy near is fought, then the round goes on.
function patrolRing(side=0) {
    // inside his walls, a few steps in from them; round the keep when there are no walls yet
    const k = S.sides[side].keep; let R = 0;
    for (const b of S.buildings) if (b.side === side && b.alive && (b.kind === 'wall' || b.kind === 'gate' || b.kind === 'tower')) R = Math.max(R, Math.hypot(b.x - k.x, b.z - k.z));
    return R ? Math.max(11, Math.min(R - 5, 50)) : 18;
}
function patrolNext(p) {
    const k = S.sides[0].keep, pt = p.patrol; if (!k || !pt) { p.order = null; return; }
    pt.wp = (pt.wp + pt.dir + 12) % 12;
    const R = patrolRing() + pt.side, a = pt.wp / 12 * Math.PI * 2 - pt.back * 0.035 * pt.dir;
    let x = k.x + Math.cos(a) * R, z = k.z + Math.sin(a) * R;
    if (W.isWater(x, z)) { x = k.x + Math.cos(a) * (R - 8); z = k.z + Math.sin(a) * (R - 8); }
    walkTo(p, x, z);
}
// ---------------------------------------------------------------- the steady output
// besides what the workers carry, every manned workshop adds its goods straight to the store at a steady
// rate, so each extra woodcutter, pit or forge shows at once in the numbers up top (raw goods faster,
// made goods slower and only while their material is there)
let prodT = 0;
function prodTick(dt) {
    prodT -= dt; if (prodT > 0) return; prodT = 4;
    const sd = S.sides[0]; if (!sd || S.qb) return;
    for (const b of S.buildings) {
        if (b.side !== 0 || !b.alive || b.rise < 1 || !b.worker || !b.def.out) continue;
        const out = b.def.out, inp = b.def.inp ? Object.entries(b.def.inp)[0] : null;
        const rate = (inp ? 0.45 : 1) * (b.kind === 'mine' ? 0.6 : 1);
        b.prodAcc = (b.prodAcc || 0) + rate;
        while (b.prodAcc >= 1) {
            if (inp && (sd.res[inp[0]] || 0) < inp[1]) { b.prodAcc = 0.99; break; }
            if (inp) sd.res[inp[0]] -= inp[1];
            sd.res[out] = (sd.res[out] || 0) + 1; b.prodAcc -= 1;
        }
    }
}
let patrolT = 0;
function patrolTick(dt) {
    patrolT -= dt; if (patrolT > 0) return; patrolT = 3;
    const sd = S.sides[0]; if (!sd || !sd.keep || S.qb || S.raid || coachOn || S.battle) return;
    const idle = [];
    for (const p of soldiersOf(0)) {
        const tr = TROOPS[p.troop];
        const free = !p.civilGuard && !p.order && !p.held && !p.manualPost && !p.onWall && !p.climb && !p.pinned && !p.boarded && !p.escort && !tr.siege && !tr.breach && !(p.path && p.pi < p.path.length) && !(armySel && chosenMen().includes(p));
        p.idleT = free ? (p.idleT || 0) + 3 : 0;
        if (free && p.idleT >= 3) idle.push(p);
    }
    if (!idle.length) return;
    // archers up onto the walls, where they walk the wall-walk
    const walls = S.buildings.some(b => b.side === 0 && b.alive && b.kind === 'wall');
    const archers = walls && !castleGuardMode() ? idle.filter(p => TROOPS[p.troop].ranged) : [];
    if (archers.length) { manWalls(archers); for (const p of archers) p.idleT = 0; }
    // the rest in columns of four, each column on its own stretch of the round, every other one the other way
    const foot = idle.filter(p => !archers.includes(p) && !p.climb && !p.onWall);
    const cols = Math.ceil(foot.length / 4), taken = S.people.filter(o => o.order === 'patrol' && !o.dead).length;
    for (let c = 0; c < cols; c++) {
        const g = Math.floor(taken / 4) + c, start = (g * 5) % 12, dir = g % 2 ? -1 : 1;
        foot.slice(c * 4, c * 4 + 4).forEach((p, n) => {
            p.order = 'patrol'; p.post = null; p.idleT = 0;
            p.patrol = { wp: start, dir, back: n, side: (n % 2) * 1.2 };
            patrolNext(p);
        });
    }
}
// an archer on the wall-walk steps along to the next piece of wall now and then, in peace time
function wallPace(p, dt) {
    if (S.battle || p.target) { p.paceTo = null; return false; }
    if (p.paceTo) {
        const b = p.paceTo, d = Math.hypot(b.x - p.x, b.z - p.z);
        if (!b.alive) { p.paceTo = null; return false; }
        if (d < 0.15) { p.onWall = b; p.paceTo = null; p.post = [p.x, p.z]; return false; }
        const st = Math.min(d, dt * 1.1);
        p.x += (b.x - p.x) / d * st; p.z += (b.z - p.z) / d * st;
        p.fig.walk = 0.55; p.fig.phase += dt * 6; p.fig.pose = 'stand'; faceTo(p, b.x, b.z, dt);
        return true;
    }
    p.paceT = (p.paceT === undefined ? 3 + Math.random() * 6 : p.paceT) - dt;
    if (p.paceT > 0 || p.onWall.kind !== 'wall') return false;
    p.paceT = 5 + Math.random() * 7;
    const here = p.onWall, busy = new Set(S.people.filter(o => o !== p && !o.dead && (o.onWall || o.paceTo)).map(o => o.paceTo || o.onWall));
    const nbs = S.buildings.filter(b => b.side === 0 && b.alive && b.kind === 'wall' && b !== here && !busy.has(b) && Math.hypot(b.x - here.x, b.z - here.z) < W.CELL * 1.6);
    if (!nbs.length) return false;
    p.paceTo = nbs[Math.floor(Math.random() * nbs.length)];
    return true;
}
function nextTargetB(p) {
    // what an attacking army goes for: towers and the keep first, then anything of the enemy's
    let best = null, bd = 1e9;
    for (const b of S.buildings) {
        if (sameTeam(b.side, p.side) || !b.alive || b.hp <= 1 || b.kind === 'campfire' || b.kind === 'wall' || b.def.moat || b.def.bridge) continue;
        let d = Math.hypot(b.x - p.x, b.z - p.z);
        if (b.kind === 'keep') d -= 25;
        if (d < bd) { bd = d; best = b; }
    }
    return best;
}
function towerTick(b, dt, foesBySide) {
    if(b.kind==='keep'&&b.side===1&&b.hp<=1&&groundCastleAssault())return;
    b.cool = (b.cool || 0) - dt;
    if (b.cool > 0 || b.rise < 1) return;
    let best = null, bd = b.def.range;
    for (const o of foesBySide[b.side]) { if (o.down) continue; const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd) { bd = d; best = o; } }
    if (best) { b.cool = b.def.cd; shoot({ x: b.x, z: b.z, y: b.y, side: b.side }, best, null, 8, b.def.dmg * hpMul(b.side, b.kind === 'keep' ? 'keep' : 'walls', 0.2)); }
}

// the mangonel throws a stone into the thick of them; the ballista sends a great bolt at one man
// the gate: «auto» lifts the portcullis for its own men and drops it when the enemy is near, «open» keeps
// it up, «shut» keeps it down for everyone
function gateTick(b, dt, foesBySide) {
    const port = b.mesh.userData.port; if (!port || !b.alive) return;
    let want = 0;
    if (b.gateMode === 'open') want = 1;
    else if (b.gateMode !== 'shut') {
        const foeNear = foesBySide[b.side].some(o => !o.down && Math.abs(o.x - b.x) < 10 && Math.abs(o.z - b.z) < 10);
        const ownNear = !foeNear && S.people.some(o => o.side === b.side && !o.dead && Math.abs(o.x - b.x) < 5 && Math.abs(o.z - b.z) < 5);
        want = ownNear ? 1 : 0;
    }
    b.gateK = (b.gateK || 0) + (want - (b.gateK || 0)) * Math.min(1, dt * 1.6);
    port.position.y = b.gateK * 3.4;
    if (b.mesh.userData.doors) b.mesh.userData.doors.visible = b.gateK < 0.6;
}
const GATE_ENGINES = ['mangonel', 'ballista', 'springald'].filter(k => DEF[k] && DEF[k].heavy);
// Private gameplay prototype: the original mobile siege unit and mesh, never a bought gate mount.
const GATE_MOBILE_TYPES=new Set(['mangonel','springald','ballista']);
const gateTransferMode=()=>PRIVATE_TEST_APP&&cityStreetRules()&&!TEST_DEFENSE;
function gateTransferLive(b){return gateTransferMode()&&['gate','wall'].includes(b?.kind)&&b.side===0&&b.alive&&b.rise>=1&&byId.get(b.id)===b;}
function gateTransferUnit(p){return p?.side===0&&p.role==='soldier'&&GATE_MOBILE_TYPES.has(p.troop)&&p.machine&&!p.dead&&!p.down&&!p.gateMount&&!p.onWall&&!p.climb&&!p.boarded&&!p.boarding&&!p.docked&&!p.escort&&!p.reserved&&!p.pinned&&!p.civilGuard&&!p.commandMove&&!p.march&&!p.target&&!p.targetB&&!p.goalB&&(!p.order||p.order==='move'&&p.held)&&!p.pathWait&&!(p.path&&p.pi<p.path.length);}
function gateShoulders(b,p,allow=(x,z)=>true){
    const keep=S.sides[0]?.keep;if(!keep?.alive)return [];
    const normalX=Math.abs(Math.sin(b.mesh.rotation.y))>.7,sameBank=riverBank(b.x,b.z),out=[],station=b.kind==='wall';
    // The gate tunnel follows local z. These lateral ground cells are never the tunnel's approach tiles.
    for(const side of [-1,1]) for(let dist=1;dist<=4;dist++) for(let f=0;f<(station?1:2);f++){
        const i=normalX?b.i0+f:side<0?b.i0-dist:b.i0+b.def.w-1+dist;
        const j=normalX?(side<0?b.j0-dist:b.j0+b.def.d-1+dist):b.j0+f;
        if(!W.inGrid(i,j))continue;
        const k=W.idx(i,j),[x,z]=W.cellCenter(i,j);
        if(W.occ[k]>=0||W.flags[k]&(W.F_WATER|W.F_FORD|W.F_EDGE|W.F_TREE)||W.CFG.river&&riverBank(x,z)!==sameBank||!allow(x,z))continue;
        if(S.people.some(o=>o!==p&&!o.dead&&!o.boarded&&!o.onWall&&Math.hypot(x-o.x,z-o.z)<(o.machine?2.7:1.2)))continue;
        // A free square in an enclosed pocket is not a valid way out.
        const start=W.idx(...W.cellOf(x,z)),to=doorOf(keep),base=passFor({side:0,role:'soldier',order:'move'});
        if(base(start)<0||base(W.idx(...W.cellOf(...to)))<0||!W.findPath(x,z,...to,base).reached)continue;
        out.push([x,z]);
    }
    const x=p?.gateMount?.ground[0]??p?.x??b.x,z=p?.gateMount?.ground[1]??p?.z??b.z;
    return out.sort((a,c)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(c[0]-x,c[1]-z));
}
function gateMobileAvailable(b,p=null){
    if(!gateTransferLive(b)||b.engine||b.mobileCrew||S.people.some(o=>!o.dead&&(o.onWall===b||o.climb===b||o.guardFooting?.b===b||o.guardRoofMove?.b===b)))return null;
    const units=p?[p]:S.people;
    for(const o of units.filter(gateTransferUnit).sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z))){
        if(Math.hypot(o.x-b.x,o.z-b.z)>7.5)continue;
        const place=gateShoulders(b,o,(x,z)=>Math.hypot(x-o.x,z-o.z)<=1.5)[0];
        if(place)return {p:o,place};
    }
    return null;
}
const mountedDeck=b=>b.y+(b.kind==='wall'?4.5:6.45);
function positionGateMobile(p){
    const b=p.gateMount?.gate;if(!b||!p.machine)return;
    const s=Math.sin(b.mesh.rotation.y),c=Math.cos(b.mesh.rotation.y);
    const wall=b.kind==='wall',space=wall?.65:1;
    p.x=b.x+(-1.24*c+.85*s)*space;p.z=b.z+(1.24*s+.85*c)*space;p.y=mountedDeck(b);
    p.fig.walk=0;p.fig.pose='stand';p.machine.scale.setScalar(wall?.48:.71);p.machine.position.set(b.x+.32*c*space,p.y,b.z-.32*s*space);
    p.machine.rotation.y=(p.aimRot??b.mesh.rotation.y)+(TROOPS[p.troop].heavy==='stone'?Math.PI:0);
}
function putGateMobile(b,p,ground){
    clearGuardRoad(p);p.order=null;p.target=p.targetB=p.goalB=null;p.fig.walk=0;
    p.gateMount={gate:b,ground,previousScale:p.machine.scale.x};p.onWall=b;b.mobileCrew=p;positionGateMobile(p);
}
function loadGateMobile(b,p=null){const match=gateMobileAvailable(b,p);if(!match)return false;putGateMobile(b,match.p,match.place);return true;}
function groundGateMobile(b,emergency=false){
    const p=b.mobileCrew;if(!p||p.gateMount?.gate!==b)return false;
    const safe=gateShoulders(b,p)[0];
    if(!safe&&!emergency)return false;
    b.mobileCrew=null;const scale=p.gateMount.previousScale;p.gateMount=null;p.onWall=null;
    if(!safe){kill(p,true);return false;}
    [p.x,p.z]=safe;p.y=W.groundHeight(...safe);p.post=safe.slice();p.held=true;p.order=null;
    p.machine.scale.setScalar(scale);p.machine.position.set(p.x,p.y,p.z);clearGuardRoad(p);
    return true;
}
function gateMobileFire(p,dt,foes){
    const b=p.gateMount.gate,tr=TROOPS[p.troop];p.cool-=dt;positionGateMobile(p);
    if(p.cool>0||!b.alive||p.dead)return;
    let nearest=null,dist=tr.range;
    for(const e of foes){const r=Math.hypot(e.x-b.x,e.z-b.z);if(!e.dead&&!e.down&&r>=tr.minR&&r<dist){dist=r;nearest=e;}}
    if(nearest){p.cool=tr.cd;p.fireT=1;p.aimRot=Math.atan2(nearest.x-b.x,nearest.z-b.z);fireHeavy({x:b.x,y:mountedDeck(b),z:b.z,side:p.side},nearest,tr.heavy,dmgOf(p));}
}
const FIXED_ROOF_TYPES=new Set(['ballista','mangonel']);
function fixedRoofCandidates(host){
 if(!gateTransferLive(host)||host.engine||host.mobileCrew||S.people.some(p=>!p.dead&&(p.onWall===host||p.climb===host||p.guardRoofMove?.b===host)))return [];
 const pass=passFor({side:0,role:'soldier',order:'move'});
 return S.buildings.filter(b=>b.side===host.side&&b.alive&&b.rise>=1&&FIXED_ROOF_TYPES.has(b.kind)&&!b.wallUp&&!b.roofAsset&&!b.worker&&Math.hypot(b.x-host.x,b.z-host.z)<=15&&(!W.CFG.river||riverBank(b.x,b.z)===riverBank(host.x,host.z))&&gateShoulders(host,null).some(p=>{
  const from=doorOf(b);return pass(W.idx(...W.cellOf(...from)))>=0&&W.findPath(...from,...p,pass).reached;
 })).sort((a,b)=>Math.hypot(a.x-host.x,a.z-host.z)-Math.hypot(b.x-host.x,b.z-host.z));
}
function raiseFixedWeapon(host,source){
 if(!source||!fixedRoofCandidates(host).includes(source))return false;
 host.roofAsset={kind:source.kind,base:[source.i0,source.j0],hp:source.hp};
 mountEngine(host,source.kind);removeBuilding(source);savePlayerIntentSoon();return true;
}
function lowerFixedWeapon(host,fall=false){
 const item=host.roofAsset;if(!item)return false;
 const safe=autoDryPreview(0,item.kind,...item.base)&&!autoOccupied({kind:item.kind,base:item.base});
 if(!safe){if(fall){host.roofAsset=null;mountEngine(host,null);}return false;}
 const grounded=addBuilding(0,item.kind,...item.base,true,{dry:true});if(!grounded)return false;
 grounded.hp=Math.min(grounded.maxHp,item.hp);host.roofAsset=null;mountEngine(host,null);savePlayerIntentSoon();return true;
}
function mountEngine(b, kind) {
    if (b.engineMesh) { b.mesh.remove(b.engineMesh); releaseBuildingAssets(b.engineMesh); b.engineMesh = null; }
    b.engine = kind || null;
    if (!kind) return;
    const m = makeBuilding(kind, S.sides[b.side].style); m.position.set(0, mountedDeck(b)-b.y, 0); m.scale.setScalar(b.kind==='wall'?.49:.85);
    b.mesh.add(m); b.engineMesh = m;
}
function heavyTick(b, dt, foesBySide) {
    b.cool = (b.cool || 0) - dt;
    if (b.cool > 0 || b.rise < 1) return;
    const ED = b.engine ? DEF[b.engine] : b.def;   // a gate with an engine on its roof fights as that engine
    const R = ED.range, minR = ED.heavy === 'stone' ? 7 : 3;
    let best = null, bs = -1;
    for (const o of foesBySide[b.side]) {
        if (o.down) continue;
        const d = Math.hypot(o.x - b.x, o.z - b.z);
        if (d > R || d < minR) continue;
        // a stone is worth most where men stand thick
        let s = 1;
        if (ED.heavy === 'stone') { for (const o2 of foesBySide[b.side]) if (Math.abs(o2.x-o.x)<3 && Math.abs(o2.z-o.z)<3) s++; }
        else s = 100 - d;
        if (s > bs) { bs = s; best = o; }
    }
    if (!best) return;
    b.cool = ED.cd;
    b.fireT = 1;
    b.aimRot = Math.atan2(best.x - b.x, best.z - b.z);
    fireHeavy({ x: b.x, y: b.engine ? mountedDeck(b)+.15 : b.y+(b.def.lift||b.lift||0), z: b.z, side: b.side }, best, ED.heavy, ED.dmg * hpMul(b.side, 'walls', 0.2));
}

// ---------------------------------------------------------------- siege engines in the field
// the engine is a model of its own that rolls in front of its crewman, who pushes it
function addMachine(p) {
    const m = makeBuilding(TROOPS[p.troop].model, S.sides[p.side].style);
    try { mergeStatic(m); } catch (e) { /* stays in its parts */ }   // an engine was ~30 separate draws; its moving parts are kept apart
    m.position.set(p.x, p.y, p.z); warmLater(m);
    scene.add(m);
    p.machine = m;
}
function markStoryMangonelHero(p){
    if(p?.troop!=='mangonel'||p.side!==0||!p.machine||p.storyMangonelHero)return;
    // A visual distinction on the existing artillery. No new abilities, stat buffs or saving.
    const mark=new THREE.Group();mark.name='story-mangonel-hero';mark.position.set(.88,1.37,.37);
    const green=new THREE.MeshStandardMaterial({color:0x286b43,side:THREE.DoubleSide,roughness:.93});
    const brass=new THREE.MeshStandardMaterial({color:0xdcb15e,roughness:.5});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.027,.035,1.57,7),brass);pole.position.y=.79;
    const flag=new THREE.Mesh(new THREE.PlaneGeometry(.72,.41),green);flag.position.set(.37,1.27,0);
    const inset=new THREE.Mesh(new THREE.PlaneGeometry(.14,.14),brass);inset.position.set(.30,1.27,.009);inset.rotation.z=Math.PI/4;
    mark.add(pole,flag,inset);p.machine.add(mark);p.storyMangonelHero=true;
}
function syncMachines(dt) {
    for (const p of S.people) {
        const m = p.machine; if (!m || (p.boarded && localFerry())) continue;
        if(p.gateMount){positionGateMobile(p);continue;}
        const fx = Math.sin(p.rot), fz = Math.cos(p.rot);
        let x=p.x+fx*1.9,z=p.z+fz*1.9;
        if(p.ferryLanding) {
            if (ferryTile(x,z,riverBank(p.x,p.z))) p.ferryLanding=false;
            else { x=p.x;z=p.z; }
        }
        const moved = Math.hypot(x - m.position.x, z - m.position.z);
        m.position.set(x, W.groundHeight(x, z), z);
        const want = (p.aimRot !== undefined && p.fig.walk < 0.5 ? p.aimRot : p.rot) + (TROOPS[p.troop].heavy === 'stone' ? Math.PI : 0);
        const dd = Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)); m.rotation.y += dd * Math.min(1, dt * 3);
        const u = m.userData;
        if (u.wheels) for (const w of u.wheels) w.rotation.x += moved / 0.42;
        if (u.arm) { p.fireT = Math.max(0, (p.fireT || 0) - dt * 0.7); const f = p.fireT; u.arm.rotation.x = f > 0.75 ? -0.55 + (1 - f) * 4 * 1.75 : -0.55 + f / 0.75 * 1.75; u.ammo.visible = !(f > 0.1 && f < 0.95); }
        else if (u.ammo) { p.fireT = Math.max(0, (p.fireT || 0) - dt); u.ammo.visible = p.fireT < 0.5; }
        if (u.log) { p.ramT = Math.max(0, (p.ramT || 0) - dt * 1.6); u.log.position.z = p.ramT > 0 ? Math.sin((1 - p.ramT) * Math.PI * 2) * 0.7 : 0; }
        if (u.ladder) u.ladder.rotation.x += ((p.docked ? -1.2 : 0) - u.ladder.rotation.x) * Math.min(1, dt * 3);
        if (u.bridge) u.bridge.rotation.x += ((p.docked ? 1.45 : 0) - u.bridge.rotation.x) * Math.min(1, dt * 2);
        if (p.dead) { m.rotation.z = Math.min(0.5, (p.deadT || 0) * 0.5); }
    }
}
// a stone, a great bolt or a flight of arrows, from a platform or a cart
function fireHeavy(from, target, kind, dmg, isB = false) {
    const tx = target.x, tz = target.z, d = Math.hypot(tx - from.x, tz - from.z);
    if (kind === 'stone') {
        S.arrows.push({ from, x0: from.x, y0: (from.y || 0) + 3.2, z0: from.z, target: null, targetB: isB ? target : null, tx: tx + (isB ? 0 : (Math.random() - 0.5) * 2), tz: tz + (isB ? 0 : (Math.random() - 0.5) * 2), ty: target.y || 0,
            t: -0.45, dur: Math.max(1.2, d / 17), arc: d * 0.4 + 4, side: from.side, dmg, heavy: 'stone' });
        if (actx) { fx('ratchet', from.x, from.z, 0.5, () => SND.launch(from.x, from.z)); setTimeout(() => fx('whoosh', from.x, from.z, 0.6), 420); }
    } else if (kind === 'bolt') {
        S.arrows.push({ from, x0: from.x, y0: (from.y || 0) + 1.5, z0: from.z, target, tx, tz, ty: (target.y || 0) + 1.1, t: 0, dur: Math.max(0.25, d / 42), arc: d * 0.03, side: from.side, dmg: isB ? dmg * 0.6 : dmg, heavy: 'bolt' });
    } else if (kind === 'fire') {   // a pot of burning naphtha, thrown in an arc
        S.arrows.push({ from, x0: from.x, y0: (from.y || 0) + 1.7, z0: from.z, target: null, targetB: isB ? target : null, tx: tx + (Math.random() - 0.5) * 1.2, tz: tz + (Math.random() - 0.5) * 1.2, ty: target.y || 0,
            t: 0, dur: Math.max(0.7, d / 14), arc: d * 0.35 + 1.5, side: from.side, dmg, heavy: 'fire' });
        if (actx) fx('whoosh', from.x, from.z, 0.35);
    } else {   // a volley: a dozen arrows on the spot and round it
        for (let i = 0; i < 12; i++) {
            const ox = (Math.random() - 0.5) * 6, oz = (Math.random() - 0.5) * 6;
            const near = isB ? null : S.people.find(o => !o.dead && o.side !== from.side && Math.hypot(o.x - tx - ox, o.z - tz - oz) < 1.2);
            S.arrows.push({ from, x0: from.x + (Math.random() - 0.5) * 0.8, y0: (from.y || 0) + 1.6, z0: from.z, target: near || (i === 0 ? target : null), tx: tx + ox, tz: tz + oz, ty: (target.y || 0) + 0.4,
                t: -Math.random() * 0.15, dur: Math.max(0.5, d / 24), arc: d * 0.18, side: from.side, dmg: isB ? dmg * 0.4 : dmg });
        }
        if (actx) snd('arrow', from.x, from.z, 0.4);
    }
}

// ---------------------------------------------------------------- the walls manned
// soldiers sent up onto the walls stand on the wall-walk: archers shoot further from there, and
// men below can only reach them with arrows; spearmen up there strike whoever breaks at the wall
const WALL_TOP = { wall: 4.6, gate: 5.2, tower: 8.1 };
function manWalls(only) {
    const sd = S.sides[0], k = sd.keep;
    const spots = S.buildings.filter(b => b.side === 0 && b.alive && WALL_TOP[b.kind] && b.rise >= 1 && Math.hypot(b.x - k.x, b.z - k.z) < 75 && (!(ADVISOR_TEST&&advisorUI?.step()===2)||b.kind==='tower'));
    // room on each piece: one man on a wall stretch, two on a gate, four on a tower, minus those already there
    const room = new Map(spots.map(b => [b, b.kind === 'tower' ? 4 : b.kind === 'gate' ? 2 : 1]));
    for(const b of spots)if(b.roofAsset)room.set(b,0);
    for (const p of S.people) { const b = p.onWall || p.climb; if (b && room.has(b)) room.set(b, room.get(b) - 1); }
    // only men who shoot go up onto the walls: archers, slingers, fire throwers; horsemen and blades stay below
    const men = (only || soldiersOf(0)).filter(p => !p.civilGuard && TROOPS[p.troop].ranged && !TROOPS[p.troop].siege && !p.onWall && !p.climb && !p.dead);
    // the free places go round the castle, so the men spread along the whole wall instead of crowding one corner
    const slots = [];
    for (const [b, n] of room) for (let i = 0; i < n; i++) slots.push(b);
    slots.sort((a, c) => Math.atan2(a.z - k.z, a.x - k.x) - Math.atan2(c.z - k.z, c.x - k.x));
    const pick = [];
    if (men.length >= slots.length) pick.push(...slots);
    else for (let i = 0; i < men.length; i++) pick.push(slots[Math.floor(i * slots.length / men.length)]);
    let n = 0;
    // archers take the places that face the enemy first; everyone else the nearest place left
    const k1 = S.sides[1] && S.sides[1].keep;
    if (k1) pick.sort((a, c) => Math.hypot(a.x - k1.x, a.z - k1.z) - Math.hypot(c.x - k1.x, c.z - k1.z));
    men.sort((a, c) => (TROOPS[c.troop].ranged ? 1 : 0) - (TROOPS[a.troop].ranged ? 1 : 0));
    for (const p of men) {
        if (!pick.length) break;
        let bi = 0;
        if (!TROOPS[p.troop].ranged) { let bd = 1e9; pick.forEach((b, i) => { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; bi = i; } }); }
        const best = pick.splice(bi, 1)[0];
        p.order = null; p.climb = best; p.post = null;
        walkTo(p, best.x, best.z);
        n++;
    }
    return n;
}
function leaveWall(p) {
    if (!p.onWall && !p.climb) return;
    if (p.onWall) { const b = p.onWall; p.onWall = null; const [x, z] = doorOf(b); p.x = x; p.z = z; p.y = W.groundHeight(x, z); }
    p.climb = null;
}
function wallTick(p, dt) {
    if (p.climb) {
        const b = p.climb;
        if (!b.alive) { p.climb = null; return false; }
        if (p.pathWait) { p.fig.walk = 0; return true; }
        if (Math.hypot(b.x - p.x, b.z - p.z) < 1.3 || (!p.path || p.pi >= p.path.length)) {
            p.onWall = b; p.climb = null; p.path = null;
            const here = S.people.filter(o => o !== p && o.onWall === b).length, a = here * Math.PI / 2 + 0.6;
            const r = b.kind === 'wall' ? 0.15 : 0.95;
            p.x = b.x + Math.cos(a) * r; p.z = b.z + Math.sin(a) * r;
            p.post = [p.x, p.z];
        } else { moveAlong(p, dt); return true; }
    }
    if (p.onWall) {
        const b = p.onWall;
        if (!b.alive) { p.onWall = null; p.y = W.groundHeight(p.x, p.z); hurt(p, 15, 1 - p.side); return false; }
        p.y = b.y + WALL_TOP[b.kind];
    }
    return false;
}

// ---------------------------------------------------------------- army orders
function soldiersOf(side) { return S.people.filter(p => p.side === side && !p.dead && (p.role === 'soldier')); }
// before an assault his army gathers in one place on the way, in its ranks, and only then sets off together
let rally = null;
// Move groups own reachable, separated final spots. Do not mistake a shared path to
// the center of a formation for reaching the individual's slot.
function validMoveSlots(men, x, z, shape = formation, local = false, zone = null) {
    const bank = riverBank(x, z);
    const probe = { side: 0, role: 'soldier', order: 'move' }, pass = passFor(probe);
    const bankProbe={...probe,commandMove:{bank}};let bankPass=bank?passFor(bankProbe):pass;
    const ground = (x, z) => {
        const [i, j] = W.cellOf(x, z);
        return W.inGrid(i, j) && (!zone || zone(x,z)) && (!bank || (riverBank(x, z) === bank && riverBanks[W.idx(i, j)] === bank)) && !W.isWater(x, z) && pass(W.idx(i, j)) >= 0 && !solidFor(probe, x, z);
    };
    const anchor = ground(x, z) ? [x, z] : ringFind(x, z, 14, ground);
    if (!anchor) return null;
    const [cx, cz] = anchor, shapeSlots = shape === 'spread' ? null : formationSpots(men, cx, cz, shape);
    const needSame = !!bank && men.some(p => riverBank(p.x, p.z) === bank);
    const needCross = !bank || !needSame || men.some(p => riverBank(p.x, p.z) !== bank);
    let sameF=men.length>8&&needSame?W.distField(cx,cz,bankPass,44000):null;
    const preferred = needCross && !local ? preferredCrossing(men, cx, cz, bank) : null;
    let crossPass=preferred?spanPass(pass,preferred.key):pass;
    const fordSearch=TEST_FIELD_MIX&&!S.qb&&!S.raid&&!TRAIN&&!!bank&&!preferred&&needCross;
    let F=(men.length>8||!!preferred)&&needCross?W.distField(cx,cz,crossPass,44000,fordSearch):null;
    let ford='';
    if(fordSearch&&F&&men.length>1){
        const starts=men.filter(p=>riverBank(p.x,p.z)!==bank);
        const votes=new Map();let clean=0;
        for(const p of starts){
            const here=waterLane(W.idx(...W.cellOf(p.x,p.z)));
            const r=W.fieldRoad(F,p.x,p.z,pass);
            if(!r?.reached)continue;
            const used=new Set([here,...r.cells.map(waterLane)].filter(Boolean));
            const lane=[...used][0];if(!lane?.startsWith('ford:'))continue;
            votes.set(lane,(votes.get(lane)||0)+1);if(used.size===1)clean++;
        }
        const best=[...votes].sort((a,b)=>b[1]-a[1])[0];
        if(best){
            const single=k=>(W.flags[k]&(W.F_WATER|W.F_FORD))&&waterLane(k)!==best[0]?-1:pass(k);
            const full=best[1]===starts.length&&clean===starts.length;
            const shared=full?F:W.distField(cx,cz,single,44000,true);
            // Use the common passage only if this actual formation can reach it.
            // A unit already in another passage is not forced into illegal water.
            if(full||starts.every(p=>{const k=W.idx(...W.cellOf(p.x,p.z));return single(k)>=0&&W.fieldRoad(shared,p.x,p.z,single)?.reached;})){
                ford=best[0];crossPass=single;F=shared;
            }
        }
    }
    const wantsWide=!local&&!S.qb&&!S.raid&&men.length>8&&(!W.CFG.river||!needCross);
    const broad=wantsWide?broadCastleRoad(bank?sameF:F,bank?bankPass:crossPass,men,cx,cz):null;
    if(broad){if(bank){sameF=broad.alt;bankPass=broad.dry;}else{F=broad.alt;crossPass=broad.dry;}}
    const used = new Map(), jobs = new Map(), gap = 1.05;
    const clearFromAnchor = { ...bankProbe, x: cx, z: cz };
    const unplaced = [];
    let spill = 0;
    const spillMax = Math.min(1440, men.length * 8);
    const free = (a, b, connected = false) => {
        if (!ground(a, b)) return false;
        const u = Math.floor(a / gap), v = Math.floor(b / gap);
        for (let i = u - 1; i <= u + 1; i++) for (let j = v - 1; j <= v + 1; j++) {
            const q = used.get(i * 8192 + j);
            if (q && (q[0] - a) ** 2 + (q[1] - b) ** 2 < gap * gap) return false;
        }
        const field = sameF || F;
        return connected && field ? Number.isFinite(field.D[W.idx(...W.cellOf(a, b))]) : lineClear(clearFromAnchor, a, b);
    };
    for (let i = 0; i < men.length; i++) {
        const p = men[i], a = i * 2.39996323, r = 1.3 * Math.sqrt(i),
            point = shapeSlots?.get(p) || [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
        let q = free(...point) ? point : null;
        // A short bounded search, not another map search per soldier.
        for (let k = 1; !q && k <= 40; k++) {
            const r = 1.2 * Math.sqrt(k), a = (i + k) * 2.39996323;
            const u = point[0] + r * Math.cos(a), v = point[1] + r * Math.sin(a);
            if (free(u, v)) q = [u, v];
        }
        if (!q) { unplaced.push(p); continue; }
        used.set(Math.floor(q[0] / gap) * 8192 + Math.floor(q[1] / gap), q);
        jobs.set(p, q);
    }
    // Prefer direct access from the anchor. For ranks that hit clutter, fill spare
    // connected ground with one bounded spiral, without stretching local regroup.
    if (!local) for (const p of unplaced) {
        while (spill < spillMax) {
            const n = ++spill, r = 1.05 * Math.sqrt(n), a = n * 2.39996323;
            const u = cx + r * Math.cos(a), v = cz + r * Math.sin(a);
            if (!free(u, v, true)) continue;
            const q = [u, v];
            used.set(Math.floor(u / gap) * 8192 + Math.floor(v / gap), q);
            jobs.set(p, q); break;
        }
    }
    return { anchor, jobs, pass:crossPass, preferred,F,sameF,bank,bankPass,wide:!!broad,fordSearch,ford };
}
function groupMove(men, x, z, shape = formation, allRequired = false, zone = null) {
    if (!men.length) return 0;
    const plan = validMoveSlots(men, x, z, shape, allRequired, zone);
    if (!plan || !plan.jobs.size || (allRequired && plan.jobs.size !== men.length)) return 0;
    const [cx, cz] = plan.anchor;
    const walkers = men.filter(p => plan.jobs.has(p) && !TROOPS[p.troop].siege);
    const g = { men: walkers, avg: 0, t: -1, x: cx, z: cz, mode: 'move', failureSaid: false, partialDest:plan.jobs.size<men.length,fordSearch:plan.fordSearch };
    const v = walkers.length ? Math.min(...walkers.map(p => p.speed)) : 0;
    for (const [p, [gx, gz]] of plan.jobs) {
        p.order = 'move'; p.goalB = null; p.targetB = null; p.target = null; p.thinkT = 0;
        p.held = !S.battle; p.manualPost = true; p.post = [gx, gz];
        const bank = riverBank(p.x, p.z) === plan.bank ? plan.bank : 0;
        const F = bank ? plan.sameF : plan.F, pass = bank ? plan.bankPass : plan.pass;
        p.commandMove = { to: p.post, attempts: 0, after: 0, interrupted: false, bank, wide:plan.wide, span: !bank && plan.preferred ? plan.preferred.key : '', ford:bank?'':plan.ford, g };
        p.crossingMark = null; p.crossingWait = false; p._entryK=-1;
        p.march = !TROOPS[p.troop].siege && walkers.length > 1 ? { g, v } : null;
        const direct = (!F || Math.hypot(p.x - gx, p.z - gz) < 14) && clearWay(p, p.x, p.z, gx, gz);
        let road = direct ? { pts: [[gx, gz]], cells: [W.idx(...W.cellOf(gx, gz))] } : F && fieldRoad(p, F, plan.wide?pass:TROOPS[p.troop].siege ? passFor(p) : pass, gx, gz);
        let end = road?.pts[road.pts.length - 1];
        if (end && F && !TROOPS[p.troop].siege && Math.hypot(end[0] - gx, end[1] - gz) >= 0.85) {
            // Walk around the same obstacle on the far side of the anchor, using the existing field.
            const leg = W.fieldRoad(F, gx, gz, pass);
            if (leg?.reached) {
                for (let k = leg.cells.length - 2; k >= 0; k--) {
                    road.pts.push(leg.pts[k]); road.cells.push(leg.cells[k]);
                }
                const last = road.pts.at(-1);
                if (clearWay(p, last[0], last[1], gx, gz)) {
                    end = [gx, gz]; road.pts.push(end); road.cells.push(W.idx(...W.cellOf(gx, gz)));
                }
            }
        }
        if (end && Math.hypot(end[0] - gx, end[1] - gz) < 0.85) {
            setPath(p, road, gx, gz); p.pathWait = null; pathQ.delete(p);
        } else queueCommandPath(p);
    }
    return plan.jobs.size;
}
function queueCommandPath(p) {
    const cmd = p.commandMove;
    if (cmd.span) {
        refreshCrossingSpans();
        if (!crossingSpans.get(cmd.span)?.through || (cmd.attempts >= 2 && !p._waterNow)) cmd.span = '';
    }
    if(cmd.wide&&cmd.attempts>=1)cmd.wide=false; // dynamic block: retry so a remaining narrow legal exit isn't lost
    cmd.attempts++; cmd.after = S.t + 0.55; cmd.interrupted = false;
    p.path = null; p.pi = 0; p.pathCells = null; p.pathWait = cmd.to; pathQ.add(p);
}
function changeSelectedFormation() {
    formation = FORMS[(FORMS.indexOf(formation) + 1) % FORMS.length];
    const eligible = chosenMen().filter(p => !p.boarded && !p.onWall && !p.climb && !p.docked && !p.down && !p.target && (!p.order || p.order === 'move' || p.order === 'patrol'));
    let n = 0;
    if (!S.paused && !S.battle && !rally && !S.qb && !S.raid && eligible.length >= 2) {
        const x = eligible.reduce((a, p) => a + p.x, 0) / eligible.length, z = eligible.reduce((a, p) => a + p.z, 0) / eligible.length;
        // A local regroup should never fetch an already split army from the other side of the map.
        const near = eligible.filter(p => Math.hypot(p.x-x, p.z-z) < 32);
        if (near.length === eligible.length) n = groupMove(near, x, z, formation, true);
    }
    if (n) savePlayerIntentSoon();
    toast(L(n ? 'formApplied' : 'formNextMove', L('form_' + formation)));
    fillSelBar();
}
// 24 Dec 2026: an assault marches in ranks. The army forms its line (foot in front, archers behind, horse on the
// wings, engines at the back) and advances leg by leg along the road to the enemy, re-forming as it goes, then
// charges together from about 40 m. One leg is a plain formation move, so fords and bridges are crossed by the
// same move rules as any order; nobody runs ahead and nobody turns back to wait.
const MARCH_LEG = 30, CHARGE_FROM = 42;
function marchCentre(men) { let cx = 0, cz = 0; for (const p of men) { cx += p.x; cz += p.z; } return [cx / men.length, cz / men.length]; }
function nextLegPoint(men, targetB) {
    const [cx, cz] = marchCentre(men), left = Math.hypot(targetB.x - cx, targetB.z - cz);
    if (left <= CHARGE_FROM) return null;
    const pass = passFor({ side: men[0].side, role: 'soldier', order: 'move' });
    let tx=targetB.x,tz=targetB.z;
    if(S.raid?.fullHome){
        // A move field seeded in the middle of an intact enemy keep has no exit.
        // Route the march to dry ground on the near side; only the charge may breach.
        const ux=(cx-tx)/left,uz=(cz-tz)/left;
        const point=ringFind(tx+ux*34,tz+uz*34,12,(a,b)=>{const q=W.cellOf(a,b);return W.inGrid(...q)&&pass(W.idx(...q))>=0&&!W.isWater(a,b);});
        if(!point)return null;[tx,tz]=point;
    }
    const F = W.distField(tx, tz, pass, 44000, !!S.raid?.fullHome), road = W.fieldRoad(F, cx, cz, pass);
    const dryAt = (x, z) => { const [i, j] = W.cellOf(x, z), k = W.idx(i, j); return W.inGrid(i, j) && !(W.flags[k] & (W.F_WATER | W.F_FORD)) && !W.isWater(x, z) && pass(k) >= 0 && pass(k) <= 1; };
    let pts = road?.reached && road.pts.length ? road.pts : null;
    if (!pts&&S.raid?.fullHome)return null;
    if (!pts) { const dl = left || 1; pts = []; for (let d = 4; d < left; d += 4) pts.push([cx + (targetB.x - cx) * d / dl, cz + (targetB.z - cz) * d / dl]); }
    let px = cx, pz = cz, run = 0, pick = null;
    for (const [x, z] of pts) {
        run += Math.hypot(x - px, z - pz); px = x; pz = z;
        if (Math.hypot(targetB.x - x, targetB.z - z) <= CHARGE_FROM - 4) break;   // never form up closer than the charge line
        if (run >= MARCH_LEG && dryAt(x, z)) { pick = [x, z]; break; }           // a leg that ends in a ford runs on to the far bank
    }
    if (!pick) {   // the last leg: the dry ground about 40 m before the enemy
        for (const [x, z] of pts) if (Math.hypot(targetB.x - x, targetB.z - z) <= CHARGE_FROM && dryAt(x, z)) { pick = [x, z]; break; }
    }
    if (!pick || Math.hypot(pick[0] - cx, pick[1] - cz) < 8) return null;
    return ringFind(pick[0], pick[1], 10, dryAt) || pick;
}
function formLeg(men, x, z) {
    const foot = men.filter(p => !TROOPS[p.troop].siege);
    const v = foot.length ? Math.min(...foot.map(p => p.speed)) : 0;
    if (S.qb || S.raid&&!S.raid.fullHome) {
        const spots = formationSpots(men, x, z, 'line');
        const side = men[0].side, gpass = passFor({ side, role: 'soldier', order: 'move' }), gF = W.distField(x, z, gpass, 44000);
        const [cx, cz] = marchCentre(men);
        const g = { men: foot, avg: 0, t: -1, x, z };
        let lead = 0;
        for (const p of men.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))) {
            let [gx, gz] = spots.get(p);
            if (gpass(W.idx(...W.cellOf(gx, gz))) < 0) { const q = ringFind(gx, gz, 6, (a, b) => gpass(W.idx(...W.cellOf(a, b))) >= 0 && !W.isWater(a, b)); if (q) [gx, gz] = q; }
            p.order = 'move'; p.goalB = null; p.targetB = null; p.target = null; p.held = true; p.post = [gx, gz];
            p.march = !TROOPS[p.troop].siege && foot.length > 1 ? { g, v } : null;
            const road = fieldRoad(p, gF, gpass, gx, gz);
            if (road) { setPath(p, road, gx, gz); p.pathWait = null; pathQ.delete(p); continue; }
            let f = false; if (lead < 10 && !borrowRoute(p, gx, gz)) { f = true; lead++; } walkTo(p, gx, gz, f);
        }
        return true;
    }
    let n = groupMove(men, x, z, 'line', true);
    if (S.raid?.fullHome&&n!==men.length)return false;
    if (n !== men.length) n = groupMove(men, x, z, 'line', false);   // a crowded or wooded spot: most of the line, the rest follow
    if (n < men.length * 0.6) return false;
    for (const p of men) {
        p.held = true;
        if (p.commandMove?.g) p.commandMove.g.marchLeg = true;
        else if (!TROOPS[p.troop].siege) { p.order = 'move'; p.post = [x, z]; walkTo(p, x, z); }
    }
    return true;
}
function gatherFirst(men, targetB) {
    const foot = men.filter(p => !TROOPS[p.troop].siege);
    if (S.raid?.fullHome?!men.length:foot.length<4) return false;
    const spot = nextLegPoint(men, targetB);
    if (!spot || !formLeg(men, spot[0], spot[1])) return false;
    rally = { men: men.slice(), targetB, x: spot[0], z: spot[1], t: 0, legs: 1, slots:S.raid?.fullHome?new Map(men.map(p=>[p,p.commandMove?.to])):null };
    toast(L('aGather'));
    return true;
}
// Home-castle protection. The roster is independent of battle orders and does not add units.
const CIVIL_GUARD_RADIUS=42, CIVIL_GUARD_MAX=110; // never above the lowest existing field-foot budget
function civilGuardMode(){return !S.qb&&!S.raid&&!RESERVE_ONLY;}
function castleGuardMode(){return TEST_FIELD_MIX&&!ADVISOR_TEST&&civilGuardMode();}
function civilGuardFoe(o,home,local){
    return local&&(o.role==='soldier'||o.role==='lord')&&!o.boarded&&!o.dead&&!o.down&&
        Math.hypot(o.x-home.x,o.z-home.z)<=CIVIL_GUARD_RADIUS&&(!W.CFG.river||riverBank(o.x,o.z)===riverBank(home.x,home.z));
}
function civilGuardEligible(p,side=0){
    const tr=TROOPS[p.troop];
    return p.side===side&&p.role==='soldier'&&!p.dead&&tr&&!tr.siege&&!tr.mounted&&!p.boarded&&p.order!=='ferry'&&
        !p.escort&&!p.climb&&!p.onWall&&!p.pinned;
}
function clearGuardRoad(p){
    pathQ.delete(p); p.path=null; p.pathCells=null; p.pathWait=null; p.pi=0;
    p.crossingMark=null;p.crossingWait=false;p._entryK=-1;p.laneBrake=false;
}
function castleGuardEligible(p){
    const tr=TROOPS[p.troop];
    if(p.side!==0||p.role!=='soldier'||p.dead||p.down||p.civilGuard||!tr||tr.siege||tr.breach||p.boarded||p.boarding||p.reserved||p.escort||p.pinned||p.commandMove||p.march||p.target||p.targetB||p.goalB) return false;
    return !p.order||p.order==='patrol'||p.order==='move'&&p.held;
}
function setCivilGuard(p,on,modern=false){
    if(!on&&p.castleGuard){p.guardRoofMove=null;p.guardFooting=null;p.climb=null;}
    if(on&&modern){p.climb=null;p.paceTo=null;p.guardRoofMove=null;p.guardFooting=null;}
    if(on){
        for(const g of new Set([p.commandMove?.g,p.march?.g,rally,S.battle?.att===0?S.battle:null])) if(g?.men)g.men=g.men.filter(o=>o!==p);
    }
    clearGuardRoad(p);
    p.civilGuard=on;p.castleGuard=on&&modern; p.target=p.targetB=p.goalB=null;p.held=!on;p.manualPost=!on;
    p.commandMove=p.march=p.patrol=null;p.post=on?null:[p.x,p.z];p.order=on?'civilGuard':null;
    p.thinkT=0;p.repath=0;p.idleT=0;p.guardNext=0;p.guardStep=p.id%12;p.fig.scale=1;
}
function civilGuardNext(p){
    const k=S.sides[p.side].keep;if(!k?.alive)return;
    const top=p.castleGuard?guardWalls():null;
    const base=p.guardStep||0, ring=top?Math.min(38,top.ring):Math.min(30,patrolRing(p.side)), bank=riverBank(k.x,k.z), pass=passFor(p);
    p.guardNext=S.t+1.15;
    for(let i=0;i<12;i++){
        const n=(base+(p.id%2?i+1:11-i))%12,a=n*Math.PI/6;
        for(const r of top?[ring,ring+4,Math.max(9,ring-6)]:[ring,Math.max(9,ring-7)]){
            const x=k.x+r*Math.cos(a),z=k.z+r*Math.sin(a),[ci,cj]=W.cellOf(x,z);
            if(!W.inGrid(ci,cj)||pass(W.idx(ci,cj))<0||W.isWater(x,z)||(W.CFG.river&&riverBank(x,z)!==bank))continue;
            p.guardStep=n; walkTo(p,x,z); return;
        }
    }
}
// Castle guards share one roof graph. Only touching wall, gate and tower footprints link.
let guardWallMemo=null;
const roofH=b=>b.y+WALL_TOP[b.kind], roofCap=b=>b.kind==='tower'?4:b.kind==='gate'?2:1;
const liveRoof=b=>b?.alive&&b.side===0&&WALL_TOP[b.kind]&&b.rise>=1;
function guardWalls(){
    const keep=S.sides[0]?.keep;
    if(guardWallMemo?.keep===keep&&guardWallMemo.ver===pathVer&&S.t<guardWallMemo.next)return guardWallMemo;
    const roofs=keep?S.buildings.filter(b=>liveRoof(b)&&Math.hypot(b.x-keep.x,b.z-keep.z)<=68):[];
    const byRoof=new Map(roofs.map(b=>[b,[]])), spots=new Map(), cell=(i,j)=>j*W.N+i;
    let far=0;
    for(const b of roofs){
        far=Math.max(far,Math.hypot(b.x-keep.x,b.z-keep.z));
        for(let j=b.j0;j<b.j0+b.def.d;j++)for(let i=b.i0;i<b.i0+b.def.w;i++)spots.set(cell(i,j),b);
    }
    for(const b of roofs){
        const out=new Set(), add=(i,j)=>{if(!W.inGrid(i,j))return;const n=spots.get(cell(i,j));if(n&&n!==b)out.add(n);};
        for(let i=b.i0;i<b.i0+b.def.w;i++){add(i,b.j0-1);add(i,b.j0+b.def.d);}
        for(let j=b.j0;j<b.j0+b.def.d;j++){add(b.i0-1,j);add(b.i0+b.def.w,j);}
        byRoof.set(b,[...out]);
    }
    return guardWallMemo={keep,ver:pathVer,next:S.t+1.7,roofs,byRoof,ring:far?Math.max(12,far+3):18,frontAt:-1,front:null};
}
function guardFront(m,foes){
    if(S.t<m.frontAt)return m.front;
    let x=0,z=0,weight=0;
    for(const f of foes){
        if(f.dead||f.down||f.boarded||!['soldier','lord'].includes(f.role))continue;
        const dx=f.x-m.keep.x,dz=f.z-m.keep.z,d=Math.hypot(dx,dz);
        if(d<1||d>78)continue;
        const w=1+2*(1-d/78)+(f.order==='attack'?2:0);x+=w*dx/d;z+=w*dz/d;weight+=w;
    }
    const d=Math.hypot(x,z);m.frontAt=S.t+.85;
    return m.front=d>weight*.2&&d>0?[x/d,z/d]:null;
}
function roofSpace(b,p){
    if(b.mobileCrew||b.roofAsset)return false;
    let count=0;for(const o of S.people)if(o!==p&&!o.dead&&(o.guardRoofMove?.b===b||o.guardFooting?.b===b||o.onWall===b||o.climb===b))if(++count>=roofCap(b))return false;
    return true;
}
function roofFootings(b,p){
    const out=[],pass=passFor(p),bank=riverBank(S.sides[0].keep.x,S.sides[0].keep.z);
    const offer=(i,j)=>{
        if(!W.inGrid(i,j))return;
        const k=W.idx(i,j),[x,z]=W.cellCenter(i,j);
        if(W.occ[k]>=0||(W.flags[k]&(W.F_WATER|W.F_EDGE|W.F_FORD|W.F_TREE))||pass(k)<0||(W.CFG.river&&riverBank(x,z)!==bank))return;
        out.push({b,k,x,z});
    };
    for(let i=b.i0;i<b.i0+b.def.w;i++){offer(i,b.j0-1);offer(i,b.j0+b.def.d);}
    for(let j=b.j0;j<b.j0+b.def.d;j++){offer(b.i0-1,j);offer(b.i0+b.def.w,j);}
    return out.sort((a,c)=>((a.x-p.x)**2+(a.z-p.z)**2)-((c.x-p.x)**2+(c.z-p.z)**2));
}
function guardRoofStart(p,b,x,z,climbing=false){
    p.guardRoofMove={b,x,z,fromX:p.x,fromZ:p.z,fromY:p.y,t:0,d:Math.max(.75,Math.hypot(x-p.x,z-p.z,roofH(b)-p.y)/2.6),climbing};
}
function guardTowerTick(p,dt,foes){
    const move=p.guardRoofMove;
    if(move){
        if(!liveRoof(move.b)||(p.onWall&&!liveRoof(p.onWall))){p.guardRoofMove=null;p.guardFooting=null;if(!p.onWall)p.y=W.groundHeight(p.x,p.z);return false;}
        move.t=Math.min(1,move.t+dt/move.d);
        const t=move.t;p.x=move.fromX+(move.x-move.fromX)*t;p.z=move.fromZ+(move.z-move.fromZ)*t;
        p.y=move.fromY+(roofH(move.b)-move.fromY)*t;
        faceTo(p,move.x,move.z,dt);p.fig.walk=.6;p.fig.phase+=dt*7;p.fig.pose='stand';
        if(t===1){p.guardRoofMove=null;p.onWall=move.b;p.post=[p.x,p.z];p.guardRoofAt=S.t+1.2+(p.id%5)*.22;}
        return true;
    }
    if(p.onWall&&!liveRoof(p.onWall))return false;
    const m=guardWalls();if(!m.keep)return false;
    const front=guardFront(m,foes), lean=front&&p.id%4!==0;
    const rank=b=>lean?((b.x-m.keep.x)*front[0]+(b.z-m.keep.z)*front[1]):0;
    if(p.onWall){
        if(S.t<(p.guardRoofAt||0))return false;
        const tr=TROOPS[p.troop];
        if(p.target&&!p.target.dead&&!p.target.down&&Math.hypot(p.target.x-p.x,p.target.z-p.z)<=tr.range+7){p.guardRoofAt=S.t+.55;return false;}
        const here=p.onWall,nbs=(m.byRoof.get(here)||[]).filter(b=>liveRoof(b)&&roofSpace(b,p));
        const go=nbs.sort((a,b)=>lean?rank(b)-rank(a):Number(a===p.guardPrev)-Number(b===p.guardPrev))[0];
        if(go&&(!lean||rank(go)>=rank(here)-.15)){
            p.guardPrev=here;
            guardRoofStart(p,go,go.x,go.z);return true;
        }
        p.guardRoofAt=S.t+2.3+(p.id%5)*.28;
        const a=(p.id%4)*Math.PI/2+(p.guardTurn?Math.PI/3:0.25),r=here.kind==='tower'?1.0:.4;
        p.guardTurn=!p.guardTurn;
        guardRoofStart(p,here,here.x+Math.cos(a)*r,here.z+Math.sin(a)*r);return true;
    }
    const footing=p.guardFooting;
    if(footing){
        if(!liveRoof(footing.b)||W.occ[footing.k]>=0||(W.flags[footing.k]&(W.F_WATER|W.F_EDGE|W.F_FORD|W.F_TREE))){p.guardFooting=null;clearGuardRoad(p);return false;}
        if(p.pathWait){p.fig.walk=0;return true;}
        if(Math.hypot(p.x-footing.x,p.z-footing.z)<.75){
            clearGuardRoad(p);p.guardFooting=null;
            const a=p.id*Math.PI/2,r=footing.b.kind==='tower'?.85:0;
            guardRoofStart(p,footing.b,footing.b.x+Math.cos(a)*r,footing.b.z+Math.sin(a)*r,true);return true;
        }
        if(p.path&&p.pi<p.path.length){moveAlong(p,dt);p.fig.pose='stand';return true;}
        p.guardFailed=footing.k;p.guardFooting=null;
    }
    if(S.t<(p.guardTry||0))return false;
    p.guardTry=S.t+2.3+(p.id%5)*.4;
    const scores=b=>Math.hypot(b.x-p.x,b.z-p.z)-rank(b)*1.55-(b.kind==='tower'?3:0);
    const roofs=m.roofs.filter(b=>liveRoof(b)&&roofSpace(b,p)).sort((a,b)=>scores(a)-scores(b));
    const likely=roofs.slice(0,7).flatMap(b=>roofFootings(b,p).slice(0,3));
    const way=likely.find(f=>f.k!==p.guardFailed&&lineClear(p,f.x,f.z))||likely.find(f=>f.k!==p.guardFailed);
    if(!way){p.guardFailed=null;return false;}
    clearGuardRoad(p);p.target=null;p.guardFooting=way;
    if(!walkTo(p,way.x,way.z)){p.guardFailed=way.k;p.guardFooting=null;clearGuardRoad(p);return false;}
    return true;
}
function rallyTick(dt) {
    if (!rally) return;
    const R = rally;
    if ((R.resumeUntil || 0) > S.t) return;
    R.t += dt;
    const live = R.men.filter(p => !p.dead && !p.boarded && !p.civilGuard);
    if (!live.length || !R.targetB.alive) { rally = null; return; }
    // a man is in his place when he stands at his slot in the line, or has stopped walking
    const placed = p => S.raid?.fullHome ? (!p.commandMove&&!p.pathWait&&R.slots?.has(p)&&R.slots.get(p)&&Math.hypot(p.x-R.slots.get(p)[0],p.z-R.slots.get(p)[1])<2.4) : (p.post && Math.hypot(p.x - p.post[0], p.z - p.post[1]) < 3.5) || (!p.pathWait && !(p.path && p.pi < p.path.length));
    const there = live.filter(placed).length;
    const foot = live.filter(p => !TROOPS[p.troop].siege), slow = foot.length ? Math.min(...foot.map(p => p.speed)) : 2;
    const legTime = Math.max(14, Math.hypot(R.x - marchCentre(live)[0], R.z - marchCentre(live)[1]) / Math.max(.5, slow) * 1.6 + 10);
    // the line is formed (or enough time has passed): march on to the next leg, or charge once within reach
    if(S.raid?.fullHome&&there<live.length&&R.t>Math.max(62,legTime*2.2)){rally=null;toast(L('armyMoveBlocked'),true);return;}
    if (there >= live.length * (S.raid?.fullHome?1:.75) || !S.raid?.fullHome&&R.t>legTime) {
        const next = R.legs < 14 ? nextLegPoint(live, R.targetB) : null;
        if (next && formLeg(live, next[0], next[1])) { R.x = next[0]; R.z = next[1]; R.t = 0; R.legs++;if(S.raid?.fullHome)R.slots=new Map(live.map(p=>[p,p.commandMove?.to])); return; }
        rally = null;
        if(S.raid?.fullHome&&Math.hypot(marchCentre(live)[0]-R.targetB.x,marchCentre(live)[1]-R.targetB.z)>CHARGE_FROM+6){toast(L('armyMoveBlocked'),true);return;}
        order(0, 'attack', R.targetB.x, R.targetB.z, R.targetB, live, true); toast(L('aCharge'));
        if (!cine && !touches.size && !placing && !coachOn && !trainLock()) cineOn();   // the charge is watched from close behind the front rank
    }
}
function order(side, kind, x, z, targetB = null, list = null, gathered = false) {
    if(ADVISOR_TEST&&side===0&&kind==='attack'&&targetB?.kind==='keep')return 0;
    if(STORY_HANDOFF&&S.qb?.storyPending)return 0;
    const timed=kind==='attack' && targetB && targetB.side!==side, t0=timed?performance.now():0;
    const result=issueOrder(side, kind, x, z, targetB, list, gathered);
    if (timed) renderProbe('ATTACK', [t0, S.t, S.battle?.n || 0, side, performance.now()-t0, result ?? -1]);
    if (side===0 && (kind==='move'||kind==='attack')) savePlayerIntentSoon();
    return result;
}
function issueOrder(side, kind, x, z, targetB, list, gathered) {
    let men = list || (side === 0 ? freeMen() : soldiersOf(side));
    if (side===0 && list) men=men.filter(p=>!p.civilGuard);
    // men aboard a ship that is not under sail are put ashore first, so the order reaches the whole army
    // (they used to stay hidden on board, and only part of the army answered)
    if (side === 0) for (const b of S.buildings) if (b.ship && b.ship.aboard && b.ship.aboard.length && b.ship.state !== 'sail' && b.ship.aboard.some(p => men.includes(p))) unloadShip(b, null, null, true);
    men = men.filter(p => !p.boarded);
    for (const p of men) { p.commandMove = null; p.contactMoveResume=null; p.crossingWait = false; p.crossingMark = null; p._entryK=-1; if (side===0) p.manualPost=false; leaveWall(p); }
    if(kind==='attack'&&targetB&&targetB.side!==side&&men.length&&!S.raid?.fullHome){
        const pending=side===0&&supportsAssaultCancellation();
        if(pending&&S.battle?.pending)S.battle.men=[...new Set([...S.battle.men.filter(p=>!p.dead&&!p.boarded),...men])];
        else startBattle(side,men,pending);
    }
    if(side===0&&kind==='attack'&&S.battle?.pending&&rally){
        const reassigned=new Set(men);
        rally.men=rally.men.filter(p=>!reassigned.has(p));
        if(!rally.men.length)rally=null;
    }
    if (side===0&&kind==='attack'&&targetB&&!gathered&&!(S.battle?.pending&&rally)) {
        if(gatherFirst(men,targetB))return men.length;
        if(S.raid?.fullHome&&men.length){
            const [mx,mz]=marchCentre(men);
            if(Math.hypot(mx-targetB.x,mz-targetB.z)>CHARGE_FROM){toast(L('armyMoveBlocked'),true);return 0;}
        }
    }
    if(side===0&&kind!=='attack'){
        const draft=S.battle?.pending&&S.battle.att===0?S.battle:null;
        if(draft){
            const reassigned=new Set(men);
            draft.men=draft.men.filter(p=>!p.dead&&!p.boarded&&!reassigned.has(p));
            if(rally){rally.men=rally.men.filter(p=>!p.dead&&!p.boarded&&!reassigned.has(p));if(!rally.men.length)rally=null;}
            if(!draft.men.length)cancelPendingAssault(draft);
        }else rally=null;
    }
    if (side === 0 && kind === 'move' && !S.qb && (!S.raid||S.raid.fullHome)) {
        // Even a unit that cannot get a new slot must stop obeying the old order.
        for (const p of men) {
            p.order = null; p.goalB = null; p.targetB = null; p.target = null;
            p.path = null; p.pathCells = null; p.pi = 0; p.pathWait = null; pathQ.delete(p);
            p.post = [p.x, p.z]; p.held = true; p.march = null; p.crossingWait = false;
        }
        const recall=S.raid?.fullHome&&S.sides[0].rally[0]===x&&S.sides[0].rally[1]===z;
        const home=recall?roundHomeZone(S.sides[0]):null;
        if(recall&&!home){toast(L('armyMoveBlocked'),true);return 0;}
        const n = home?groupMove(men,...home.at,'line',false,home.zone):groupMove(men,x,z);
        if (n < men.length) toast(ONCASTLE||S.raid?L('armyMoveBlocked'):L('armyMoveNoSlots',menN(men.length-n)),true);
        return n;
    }
    const spots = side === 0 && kind === 'move' && formation !== 'spread' ? formationSpots(men, x, z) : null;
    // the men nearest the middle of the army find the road first and the rest share it; a few roads are found
    // at once even past this step's share of path work, so a big army sets off together on the first tap
    if (men.length > 8) { let cx = 0, cz = 0; for (const p of men) { cx += p.x; cz += p.z; } cx /= men.length; cz /= men.length; men = men.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)); }
    let lead = 0;
    // a big army: one road map from the goal serves every man (no man waits for his own search)
    let field = null, fpass = null;
    if (men.length > 10) {
        fpass = passFor({ side, role: 'soldier', order: kind });
        let gx0 = kind === 'attack' && targetB ? targetB.x : x, gz0 = kind === 'attack' && targetB ? targetB.z : z;
        // the map is drawn from a cell he can stand on (a goal in the water drew a map of nothing)
        if (!(kind === 'attack' && targetB)) { const ok = (a, b) => { const [ci, cj] = W.cellOf(a, b); return W.inGrid(ci, cj) && fpass(W.idx(ci, cj)) >= 0; }; if (!ok(gx0, gz0)) { const q = ringFind(gx0, gz0, 30, ok); if (q) { gx0 = q[0]; gz0 = q[1]; } } }
        field = W.distField(gx0, gz0, fpass, 44000);
    }
    men.forEach((p, i) => {
        const a = (i / Math.max(1, men.length)) * Math.PI * 2, r = 1.2 + Math.sqrt(i) * 0.9;
        const [gx, gz] = spots ? spots.get(p) : [x + Math.cos(a) * r, z + Math.sin(a) * r];
        p.order = kind; p.goalB = targetB; p.targetB = targetB; p.target = null; p.thinkT = 0;
        const tx = kind === 'attack' && targetB ? targetB.x : gx, tz = kind === 'attack' && targetB ? targetB.z : gz;
        const road = field && !TROOPS[p.troop].siege ? fieldRoad(p, field, fpass, tx, tz) : field ? fieldRoad(p, field, passFor(p), tx, tz) : null;
        if (road) { setPath(p, road, tx, tz); p.pathWait = null; pathQ.delete(p); }
        else {
            let force = false;
            if (side === 0 && lead < 10 && !borrowRoute(p, tx, tz)) { force = true; lead++; }
            walkTo(p, tx, tz, force);
        }
        p.post = [gx, gz];
    });
    // an army sent out marches as one body: at the pace of its slowest foot (engines go at their own),
    // and whoever gets ahead slows until the rest catch up; the charge itself is at full speed
    for (const p of men) p.held = side === 0 && kind === 'move' && !S.battle;
    const walkers = men.filter(p => !TROOPS[p.troop].siege);
    if (kind === 'attack' && walkers.length > 1) {   // only an assault marches as one body; a move or the way home goes at each man's pace
        const g = { men: walkers, avg: 0, t: -1, x: kind === 'attack' && targetB ? targetB.x : x, z: kind === 'attack' && targetB ? targetB.z : z };
        const v = Math.min(...walkers.map(p => p.speed));
        for (const p of walkers) p.march = { g, v };
    } else for (const p of men) p.march = null;
    return men.length;
}
function marchStep(p, step, dt) {
    const m = p.march;
    if (!m || p.target) return step;
    // Do not slow the cleared assault head to the pace of the queue behind it.
    if(castleAssaultQueue(p,p._waterKey)&&p.crossingMark?.pass)return step;
    const g = m.g;
    if (g.mode === 'move') {
        const distance = (o) => { const d = o.commandMove?.to; return d ? Math.hypot(o.x - d[0], o.z - d[1]) : 0; };
        if (S.t - g.t >= 0.18 || g.t < 0) {
            let n = 0, sum = 0; g.t = S.t;
            for (const o of g.men) if (!o.dead && o.march?.g === g && !o.pathWait) { sum += distance(o); n++; }
            g.avg = n ? sum / n : 0;
        }
        const near = distance(p), pace = Math.min(p.speed, m.v);
        return Math.min(step, pace * dt * (near > 1.5 && near < g.avg - 7 ? 0.52 : 1));
    }
    if (g.t !== S.t) {
        g.t = S.t; let n = 0, sum = 0;
        for (const o of g.men) if (!o.dead && o.march && o.march.g === g) { sum += Math.hypot(o.x - g.x, o.z - g.z); n++; }
        g.avg = n ? sum / n : 0;
    }
    let v = Math.min(p.speed, m.v);
    const mine = Math.hypot(p.x - g.x, p.z - g.z);
    if (mine < g.avg - 14) v *= 0.6;   // far ahead of the body: slow to let them close up (it was 0.3 from 5 m: half the army crawled)
    return Math.min(step, v * dt);
}
// ---- formations: the chosen men take their places when they move (the spread is the old crowd)
let formation = 'line';   // 24 Dec 2026: the army moves in ranks by default (the button still switches to the open crowd or the ring)
const FORMS = ['spread', 'line', 'ring'], FORM_IC = { spread: '✳️', line: '▤', ring: '⭕' };
function formationSpots(men, x, z, shape = formation) {
    const out = new Map(), n = men.length;
    let cx = 0, cz = 0; for (const p of men) { cx += p.x; cz += p.z; } cx /= n; cz /= n;
    let dx = x - cx, dz = z - cz; const dl = Math.hypot(dx, dz); if (dl < 0.5) { dx = 0; dz = 1; } else { dx /= dl; dz /= dl; }
    const rx = dz, rz = -dx, gap = 1.35;
    const kindOf = p => { const t = TROOPS[p.troop]; return t.siege ? 'siege' : p.troop === 'cav' ? 'cav' : t.ranged ? 'ranged' : 'melee'; };
    const by = { melee: [], ranged: [], cav: [], siege: [] }; for (const p of men) by[kindOf(p)].push(p);
    const put = (p, lat, dep) => out.set(p, [x + dx * dep + rx * lat, z + dz * dep + rz * lat]);
    if (shape === 'line') {
        // the foot in front, the archers in rows behind them, the horse on both wings, engines at the back
        const wide = Math.max(6, Math.ceil(Math.sqrt(n) * 1.6));
        const rows = (list, d0) => { list.forEach((p, i) => { const row = Math.floor(i / wide), w = Math.min(wide, list.length - row * wide); put(p, ((i % wide) - (w - 1) / 2) * gap, d0 - row * gap); }); return d0 - Math.ceil(list.length / wide) * gap; };
        let d = rows(by.melee, 0);
        d = rows(by.ranged, by.melee.length ? d - 0.8 : 0);
        const half = Math.min(wide, Math.max(by.melee.length, by.ranged.length, 1)) * gap / 2 + 2;
        by.cav.forEach((p, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); put(p, s * (half + (k % 3) * gap), -Math.floor(k / 3) * gap); });
        by.siege.forEach((p, i) => put(p, (i - (by.siege.length - 1) / 2) * 3, d - 3));
    } else {
        // a ring: the foot outside facing out, archers inside, the horse and the engines in the middle
        const ring = (list, r0) => { list.forEach((p, i) => { const a = i / Math.max(1, list.length) * Math.PI * 2; put(p, Math.cos(a) * r0, Math.sin(a) * r0); }); };
        const R1 = Math.max(3, by.melee.length * gap / (Math.PI * 2));
        ring(by.melee, R1); ring(by.ranged, Math.max(1.4, R1 - 1.8)); ring([...by.cav, ...by.siege], Math.max(0.6, R1 - 3.4));
    }
    return out;
}
function attachSiegeEscort(p) {
    let amount=0;
    for (let k=0;k<2;k++) {
        if(playerFieldMix(p.side)){
            const plan=mixField(p.side,'spear');
            const actual=plan.men.length, shares=plan.shares.spear||0, count=plan.active.spear||0;
            if(actual>=fieldCapNow(p.side)||count>=shares)break;
        }
        const q=S.people.find(o=>o.side===p.side && o.role==='peasant' && !o.dead && !o.reserved);
        if (!q) break;
        q.queue.length=0; q.act=null; q.role='soldier'; q.troop='spear';
        q.hp=q.maxHp=Math.round(TROOPS.spear.hp*hpMul(p.side,'spear',.15)); q.speed=TROOPS.spear.speed;
        setFig(q,TROOPS.spear.fig[S.sides[p.side].style]); q.escort=p; amount++;
    }
    return amount;
}
function train(side, troop) {
    const sd = S.sides[side], tr = TROOPS[troop];
    const bar = storesOf(side, 'barracks')[0];
    if (!bar) return L('tNeedBarracks');
    if (tr.cost) { if (!canAfford(side, tr.cost)) return L('tNeedCost', costText(tr.cost)); }
    else if (sd.res[tr.weapon] < 1) return L('tNoWeapon', rn(tr.weapon));
    if (tr.gold && sd.res.gold < tr.gold) return L('tNoGold');
    let idle = S.people.filter(p => p.side === side && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving);
    if (!idle.length && side === 0) {
        // no one idle: a worker leaves his job for the barracks (the job is filled again later); if there is
        // nobody at all, a volunteer comes to the barracks. Nobody is ever stuck for lack of men.
        const w = S.people.filter(p => p.side === 0 && p.role === 'worker' && !p.dead && !p.reserved)
            .sort((a, b) => Math.hypot(a.x - bar.x, a.z - bar.z) - Math.hypot(b.x - bar.x, b.z - bar.z))[0];
        if (w) { if (w.home && w.home.worker === w) { w.home.worker = null; w.home.note = L('nNoWorker'); } releaseWorker(w); idle = [w]; }
        else { const [dx, dz] = doorOf(bar); idle = [addPerson(0, 'peasant', dx + 1, dz + 1)]; }
    }
    if (!idle.length) return L('tNoPeasants2', sd.pop || 0, sd.cap || 0);
    if (tr.cost) pay(side, tr.cost); else sd.res[tr.weapon]--;
    sd.res.gold -= tr.gold || 0;
    idle.sort((a, b) => Math.hypot(a.x - bar.x, a.z - bar.z) - Math.hypot(b.x - bar.x, b.z - bar.z));
    const p = idle[0];
    queuePaidRecruit(p, troop, bar, doorOf(bar));
    if(p.paidSiege)savePlayerIntentSoon();
    return null;
}
// A Castle player's paid siege job has one actual trainee. Loading reconstructs the remaining work without calling train() again.
function paidSiegeCheckpointMode(){return !S.qb&&!S.raid&&!RESERVE_ONLY;}
function localPaidSiege(side,tr) { return side===0&&tr.siege&&paidSiegeCheckpointMode(); }
function queuePaidRecruit(p,troop,bar,at,walk=true,left=2) {
    const tr=TROOPS[troop], side=p.side, sd=S.sides[side];
    p.reserved=true; p.queue.length=0; p.act=null;
    if(localPaidSiege(side,tr)){p.path=null;p.pathCells=null;p.pathWait=null;p.pi=0;pathQ.delete(p);}
    const job={troop,bar,at,walk:walk?A.walk(...at):null,work:left>0?A.work(left,'stand'):null};
    if (localPaidSiege(side,tr)) { p.paidSiege=job; if(job.work)job.work.paidSiege=true; }
    if(job.walk)p.queue.push(job.walk);
    if(job.work)p.queue.push(job.work);
    let done=false;
    job.finish=A.call(()=>{
        if(done||p.dead||!p.reserved||(localPaidSiege(side,tr)&&p.paidSiege!==job))return false;
        if(p.hudRecruitJob===job)p.hudRecruitJob=null;
        done=true;
        const tracked=p.paidSiege===job;
        if(tracked)p.paidSiege=null;
        finishPaidRecruit(p,troop,sd);
        if(tracked)savePlayerIntentSoon();
    });
    p.queue.push(job.finish);
    if(side===0){p.hudRecruitJob=job;refreshRecruitTraining();}
}
function finishPaidRecruit(p,troop,sd) {
    const tr=TROOPS[troop], side=p.side;
    if (tr.siege && castleSiegeRules() && (playerFieldMix(side) ? !recruitHasSiegeSpot(troop,sd) : fieldSiege(side)>=SIEGE_FIELD_CAP)) {
        siegeQueue(sd).push([troop,null,true]);
        p.dead=true; p.remove=true;
        if (side===0) armyRecruited(1);
        return;
    }
    if ((!ONCASTLE||TEST_HOME) && !tr.siege && (playerFieldMix(side) ? !recruitHasMixSpot(side,troop,sd) : fieldFoot(side) >= fieldCapNow(side))) {
        const r = reserveOf(side); r[troop] = (r[troop] || 0) + 1;
        p.dead = true; p.remove = true;
        if (side === 0) armyRecruited(1);
        return;
    }
    p.reserved = false; p.role = 'soldier'; p.troop = troop; p.hp = p.maxHp = Math.round(tr.hp * hpMul(side, troop, 0.15)); p.speed = tr.speed * drillMul(side);
    setFig(p, figFor(side, troop));
    let joined = 1;
    if (tr.siege) {
        addMachine(p);
        // Two actual infantry escorts, when hands are free. While the machine waits, it does not create a crew on the field.
        joined+=attachSiegeEscort(p);
    }
    const r = sd.rally || [sd.keep.x + 10, sd.keep.z + 12];
    const n = soldiersOf(side).length;
    const gx = r[0] + (n % 6) * 1.3 - 3, gz = r[1] + Math.floor(n / 6) * 1.3;
    p.post = [gx, gz]; p.order = 'move'; walkTo(p, gx, gz);
    if (side === 0) armyRecruited(joined);
}

// ---------------------------------------------------------------- the economy clock
function economyTick(side, dt) {
    const sd = S.sides[side];
    if (sd.lost) return;
    // the treasury: a little gold every moment from the market at the keep
    // damage mends when this side is not under attack
    if (!S.battle || S.battle.att === side) for (const b of S.buildings) if (b.side === side && b.alive && b.hp < b.maxHp) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.012 * dt);
    const pop = S.people.filter(p => p.side === side && !p.dead && (p.role === 'peasant' || p.role === 'worker')).length;
    const cap = S.buildings.filter(b => b.side === side && b.alive && b.def.pop && b.rise >= 1).reduce((s, b) => s + b.def.pop + (b.kind === 'keep' ? 4 * (lvOf(side, 'keep') - 1) : 0), 0);
    sd.pop = pop; sd.cap = cap;
    sd.foodT += dt;
    if (sd.foodT >= 20) {
        sd.foodT = 0;
        // everyone eats: one ration for every four mouths, taken from whatever food there is
        let need = Math.ceil(pop / 4), kinds = 0;
        for (const f of FOODS) if (sd.res[f] > 0) kinds++;
        for (let guard = 0; need > 0 && guard < 50; guard++) {
            const have = FOODS.filter(f => sd.res[f] > 0);
            if (!have.length) break;
            const f = have[guard % have.length]; sd.res[f]--; need--;
        }
        let delta = TAX[sd.tax].pop;
        if (need > 0) { delta -= 8; if (side === 0) toast(L('tHungry'), true); }
        else delta += 1 + Math.max(0, kinds - 1) * 2;
        if (cap <= pop) delta -= 1;
        // a house of prayer gladdens the people; a feast does for a while
        delta += Math.min(2, S.buildings.filter(b => b.side === side && b.kind === 'worship' && b.alive && b.rise >= 1).length) * 2;
        if (sd.feastT > 0) delta += 3;
        sd.popularity = Math.max(0, Math.min(100, sd.popularity + delta));
        sd.res.gold += Math.round(pop * TAX[sd.tax].gold * (side === 1 ? 1.2 : 1));
    }
    // people come when the castle is liked and there is room; they leave when it is hated
    if (sd.feastT > 0) sd.feastT -= dt;
    sd.arriveT = (sd.arriveT || 0) + dt;
    sd.leaveT = (sd.leaveT || 0) + dt;
    const houses = S.buildings.filter(b => b.side === side && b.kind === 'house' && b.alive && b.rise >= 1).length;
    if (sd.arriveT > Math.max(1.2, (sd.popularity >= 70 ? 4 : 6) - houses * 0.35)) {
        sd.arriveT = 0;
        if (sd.popularity >= 25 && pop < cap) {
            const fire = sd.fire || sd.keep || W.SEATS[side];
            const EB = W.HALF - 6; const ex = Math.max(-EB, Math.min(EB, fire.x + (fire.x < 0 ? -40 : 40))), ez = Math.max(-EB, Math.min(EB, fire.z + (fire.z < 0 ? 40 : -40)));
            const p = addPerson(side, 'peasant', ex, ez);
            p.queue.push(A.walk(fire.x + (Math.random() - 0.5) * 5, fire.z + (Math.random() - 0.5) * 5));
        } else if (sd.popularity < 35 && sd.leaveT > 25) {
            sd.leaveT = 0;
            const idle = S.people.find(p => p.side === side && p.role === 'peasant' && !p.dead && !p.reserved);
            if (idle) { idle.leaving = true; idle.queue.length = 0; idle.act = null; idle.queue.push(A.walk(idle.x < 0 ? -(W.HALF - 4) : W.HALF - 4, idle.z < 0 ? -(W.HALF - 4) : W.HALF - 4), A.call(() => { idle.dead = true; idle.gone = true; })); if (side === 0) toast(L('tLeft')); }
        }
    }
    assignWorkers(side);
}
function peasantTick(p, dt) {
    if (p.queue.length || p.act) { stepPerson(p, dt); return; }
    // idle round the fire: sit, stand, wander a step
    const fire = S.sides[p.side].fire || S.sides[p.side].keep || W.SEATS[p.side];
    p.idleT = (p.idleT || 0) - dt;
    if (p.idleT <= 0) {
        p.idleT = 4 + Math.random() * 8;
        const a = Math.random() * 6.28, r = 2.6 + Math.random() * 3.5;
        p.queue.push(A.walk(fire.x + Math.cos(a) * r, fire.z + Math.sin(a) * r), A.call(() => { faceTo(p, fire.x, fire.z, 1); }));
    }
    p.fig.walk = 0;
}

// ---------------------------------------------------------------- the computer lord
// He builds from a list, each thing near his keep where the land allows it, at a pace set by
// what he can pay for. Then walls, then an army, then attacks at intervals that shorten.
const AI_PLAN = [
    ['woodcutter', -14, 6], ['woodcutter', 14, 8], ['farm', -16, -12], ['hunter', 12, -14], ['house', -8, 14], ['claypit', 0, 0],
    ['granary', 9, 0], ['kiln', -6, 18], ['farm', 18, -16], ['mill', -20, 0], ['bakery', -12, -4], ['house', 6, 16], ['fisher', 0, 0],
    ['woodcutter', -20, 14], ['armory', 0, -10], ['spearmaker', 16, 2], ['bowyer', 18, -4], ['barracks', -10, -18], ['house', -16, 18],
    ['mine', 0, 0], ['smith', 10, 12], ['house', 2, -18], ['WALLS', 0, 0], ['tower', 0, 0], ['tower', 0, 0], ['mangonel', 0, 0], ['ballista', 0, 0], ['farm', -24, -20], ['house', 22, 10],
    ['bakery', -22, 6], ['spearmaker', 20, 12], ['tower', 0, 0], ['house', -2, 22]
];
function findSpot(side, kind, nx, nz, maxR = 40) {
    const def = DEF[kind];
    const [ci, cj] = W.cellOf(nx, nz);
    for (let r = 0; r <= maxR / W.CELL; r++) {
        for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) {
            const i0 = ci + di - Math.floor(def.w / 2), j0 = cj + dj - Math.floor(def.d / 2);
            if (!placeProblem(side, kind, i0, j0)) {
                // keep a lane free in front of every door
                const [x, z] = centreOf(i0, j0, def.w, def.d);
                const [fi, fj] = W.cellOf(x, z + def.d * W.CELL / 2 + 1);
                if (W.occ[W.idx(fi, fj)] >= 0) continue;
                return [i0, j0];
            }
        }
    }
    return null;
}
function nearestFlag(x, z, flag) {
    let best = null, bd = 1e9;
    for (let j = 0; j < W.N; j++) for (let i = 0; i < W.N; i++) {
        if (!(W.flags[W.idx(i, j)] & flag)) continue;
        const [cx, cz] = W.cellCenter(i, j);
        const d = Math.hypot(cx - x, cz - z);
        if (d < bd) { bd = d; best = [cx, cz]; }
    }
    return best;
}
function aiTick(side, dt) {
    const sd = S.sides[side];
    if (sd.lost) return;
    // a small allowance so the computer keeps pace on its own ground
    sd.res.wood += dt * 0.12; sd.res.gold += dt * 0.25; sd.res.bricks += dt * 0.05;
    sd.buildT -= dt;
    if (sd.buildT <= 0 && sd.plan < AI_PLAN.length) {
        sd.buildT = 9;
        const [kind, dx, dz] = AI_PLAN[sd.plan];
        const k = sd.keep;
        if (kind === 'WALLS') { aiWalls(side); sd.plan++; }
        else if (canAfford(side, DEF[kind].cost)) {
            let nx = k.x + dx * (side === 1 ? 1 : -1), nz = k.z + dz * (side === 1 ? 1 : -1);
            if (DEF[kind].need === 'clay') [nx, nz] = nearestFlag(k.x, k.z, W.F_CLAY) || [nx, nz];
            if (DEF[kind].need === 'iron') [nx, nz] = nearestFlag(k.x, k.z, W.F_IRON) || [nx, nz];
            if (DEF[kind].need === 'shore') [nx, nz] = nearestFlag(k.x, k.z, W.F_SHORE) || [nx, nz];
            if (/tower|mangonel|ballista/.test(kind)) { const ring = sd.ring || []; const pick = ring[(sd.towerN = (sd.towerN || 0) + 1) * 7 % Math.max(1, ring.length)]; if (pick) [nx, nz] = pick; }
            const spot = findSpot(side, kind, nx, nz, /tower|mangonel|ballista/.test(kind) ? 10 : 40);
            if (spot) { pay(side, DEF[kind].cost); addBuilding(side, kind, spot[0], spot[1]); }
            sd.plan++;
        }
    }
    // the army: train whenever there are arms, gold and hands
    sd.armyT -= dt;
    if (sd.armyT <= 0) {
        sd.armyT = 6;
        // a trickle of arms on top of his own workshops, growing with the game
        const m = S.t / 60;
        const A = D().arms;
        if (m > 3) { sd.res.spear += (0.22 + m * 0.012) * A; sd.res.bow += (0.14 + m * 0.008) * A; if (m > 9) sd.res.sword += (0.08 + m * 0.006) * A; }
        const cap = Math.min(160, Math.round((6 + Math.floor(m * 2.2)) * D().cap));
        for (const tr of ['sword', 'spear', 'archer']) if (soldiersOf(side).length + reserveN(side) < cap && !train(side, tr)) break;
        if (m > 7 && Math.random() < 0.35) { const t = ['cav', 'slinger', 'naft', 'assassin'][Math.random() * 4 | 0]; for (const [r, n] of Object.entries(TROOPS[t].cost)) sd.res[r] = (sd.res[r] || 0) + n; train(side, t); }
        if (m > 11 && Math.random() < 0.25) { sd.res.iron += 4; sd.res.wood += 30; train(side, Math.random() < 0.5 ? 'mangonel' : 'springald'); }
        if (m > 6 && S.buildings.some(b => b.side === 0 && b.alive && /wall|gate/.test(b.kind)) && Math.random() < 0.4) {
            const t = ['ladder', 'ladder', 'ram', 'siegetower'][Math.random() * 4 | 0];
            for (const [r, n] of Object.entries(TROOPS[t].cost)) sd.res[r] = (sd.res[r] || 0) + n; train(side, t);
        }
    }
    // Campaign waves only. Keep the serialized active battle intact; wait if one is still going.
    if (side === 1 && (PEACE || coachOn || S.raid || S.qb || S.over)) return;
    sd.waveT += dt;
    const due = campaignWaveDue(sd.waves,q.has('fast'),D());
    if (S.battle || sd.waveT <= due - 45) return;
    const men = soldiersOf(side);
    const fresh = men.filter(p => p.order !== 'attack');
    const defenders = soldiersOf(0).length + reserveN(0);
    const ready = campaignWaveSize(sd.waves, defenders, men.length, men.length - fresh.length, fieldCapNow(1), D().size);
    if (!ready) return;
    if (side === 1 && !sd.warned && sd.waveT > due - 45) { sd.warned = true;toast(L('tGather', sideName(sd)),true); }
    if (sd.waveT > due) {
        const foe = S.sides[1 - side].keep;
        const allowed = ready;
        const dispatchT0=performance.now();
        const go = fresh.filter(p=>side!==0||!p.civilGuard).slice(-allowed);
        if(!go.length)return;
        sd.waveT = 0; sd.waves = (sd.waves || 0) + 1; sd.warned = false;
        if (side === 1) { S.speed = 1; $('speed').textContent = L('speed', 1); }
        for (const p of go) { p.order = 'attack'; p.goalB = foe; p.targetB = foe; walkTo(p, foe.x, foe.z); }
        // 24 Dec 2026: the computer's wave marches as one body too: at the pace of its slowest foot, the front
        // waiting for the rest, so it arrives as an army and not as a trickle of single men
        const walkers = go.filter(p => !TROOPS[p.troop].siege);
        if (walkers.length > 1) { const g = { men: walkers, avg: 0, t: -1, x: foe.x, z: foe.z }, v = Math.min(...walkers.map(p => p.speed)); for (const p of walkers) p.march = { g, v }; }
        startBattle(side, go);
        renderProbe('ATTACK',[dispatchT0, S.t, S.battle?.n || 0, side, performance.now()-dispatchT0, go.length]);
        if(side===1){toast(L('tWave',sideName(sd),menN(go.length)),true);}
    }
}
function aiWalls(side) {
    // a square ring of brick round the keep's yard, a gate on the side that faces the enemy
    const sd = S.sides[side], k = sd.keep;
    const R = 13;
    const [ci, cj] = W.cellOf(k.x, k.z);
    sd.ring = [];
    const cells = [];
    for (let t = -R; t <= R; t++) cells.push([ci + t, cj - R], [ci + t, cj + R], [ci - R, cj + t], [ci + R, cj + t]);
    const foe = S.sides[1 - side].keep;
    const gateDir = [Math.sign(foe.x - k.x), Math.sign(foe.z - k.z)];
    const gi = ci + (gateDir[0] > 0 ? R : -R), gj = cj;
    for (const [i, j] of cells) {
        if (!W.inGrid(i, j)) continue;
        if (Math.abs(i - gi) <= 1 && Math.abs(j - gj) <= 1) continue;
        if (placeProblem(side, 'wall', i, j)) continue;
        addBuilding(side, 'wall', i, j);
        const [x, z] = W.cellCenter(i, j); sd.ring.push([x, z]);
    }
    if (!placeProblem(side, 'gate', gi - (gateDir[0] > 0 ? 0 : 1), gj)) addBuilding(side, 'gate', gi - (gateDir[0] > 0 ? 0 : 1), gj);
}

// ---------------------------------------------------------------- start and end
function setupSide(side, style, ai) {
    const sd = newSide(side, style, ai);
    S.sides[side] = sd;
    const seat = W.SEATS[side];
    const [ci, cj] = W.cellOf(seat.x, seat.z);
    sd.keep = addBuilding(side, 'keep', ci - 3, cj - 3, true);
    const dir = side === 0 ? 1 : -1;
    sd.fire = addBuilding(side, 'campfire', ci - 1 + 8 * dir, cj - 1 + 2 * dir, true);
    addBuilding(side, 'stockpile', ci - 1 - 6 * dir, cj - 1 + 6 * dir, true);
    addBuilding(side, 'granary', ci - 1 + 1 * dir, cj - 1 + 8 * dir, true);
    sd.rally = [sd.keep.x + 10 * dir, sd.keep.z + 12 * dir];
    for (let i = 0; i < 10; i++) {
        const a = i / 10 * 6.28;
        const p = addPerson(side, 'peasant', sd.fire.x + Math.cos(a) * 3.5, sd.fire.z + Math.sin(a) * 3.5);
        p.rot = Math.atan2(-Math.cos(a), -Math.sin(a));
    }
    const lord = addPerson(side, 'lord', sd.keep.x, sd.keep.z + 7.5 * dir, TROOPS.lord.fig[style]);
    lord.troop = 'lord'; lord.hp = lord.maxHp = Math.round(TROOPS.lord.hp * hpMul(side, 'lord', 0.2)); lord.speed = TROOPS.lord.speed; lord.post = [lord.x, lord.z];
    sd.lord = lord;
    // a small guard from the first minute: four spearmen and two archers at the gate
    ['spear', 'spear', 'spear', 'spear', 'archer', 'archer'].forEach((t, n) => {
        const gx = sd.rally[0] + (n % 3) * 1.4 * dir - 1.4 * dir, gz = sd.rally[1] + Math.floor(n / 3) * 1.4 * dir;
        addSoldier(side, t, gx, gz);
    });
    if (q.has('rich') && side === 0) S.glory = 10;
    if (q.has('rich')) Object.assign(sd.res, { gold: 3000, wood: 600, bricks: 400, clay: 50, iron: 30, bow: 10, spear: 10, sword: 6 });
}
// the keep is down: the victors pour in and pull down everything inside, then the war is over
function castleFalls(side, occupied=false) {
    if(trainLock()){
        // Resolve this lesson as a battle result, not a campaign reset or a deletion of the training castle.
        if(S.battle&&!S.battle.pending){if(S.battle.att===1&&(!classicTraining()||!tut.defRound))tut.def=2;endBattle(side===0?1:0);}
        return;
    }
    if(ADVISOR_TEST){if(side===0&&!S.over){S.over=true;S.paused=true;advisorUI?.finish(false);}return;}
    if (S.fallen !== undefined || S.over) return;
    if(S.raid?.arenaMatch){
        if(S.fallen!==undefined)return;
        S.fallen=side;
        const k=S.sides[side]?.keep;if(k?.alive)removeBuilding(k,true);
        if(side===1){playFactionVictory(0);cheer(0,6);if(k)cam.goal=[k.x,k.z,70];}
        setTimeout(()=>{
            if(!S.raid?.arenaMatch||S.over)return;
            if(side===0||!S.raid.live){defeat(side);return;}
            S.raid.live.next=0;liveTick();
        },2200);
        return;
    }
    if(S.raid?.computerMatch){defeat(side);return;}
    if(TEST_DEFENSE&&side===0&&S.raid?.localDefense){defeat(0);return;}
    S.fallen = side;
    if (S.sides[side]) S.sides[side].reserve = null;   // a fallen castle's reserve scatters with it
    const k = S.sides[side].keep;
    banner(side === 0 ? L('fallH0') : L('fallH1'), side === 0 ? L('fallP0', sideName(S.sides[1])) : L('fallP1', sideName(S.sides[1])));
    if (side === 1) {
        playFactionVictory(0);
        cheer(0, 9);
        for (const p of S.people) if (p.side === 0 && !p.dead && (p.role === 'soldier' || p.role === 'lord')) { p.cheerT = 13; p.path = null; }
    }
    cam.goal = [k.x, k.z, 70];
    if(side===1&&captureSupported()){
        captureReady=true;S.paused=true;S.battle=null;rally=null;captureNewPending=false;
        if(!S.raid&&!capturePractice){
            try{const prev=localStorage.getItem(SAVE_KEY);if(prev&&!localStorage.getItem(SAVE_KEY+'-before-capture'))localStorage.setItem(SAVE_KEY+'-before-capture',prev);}catch{}
            saveGame(true,false);
        }
        if(occupied){
            if(liberates())cityObj.userData.setOwner?.(S.sides[0].col||'#2f7a3a');
            defeat(1);
        }else setTimeout(liberates()?liberate:victoryFilm,850);
        return;
    }
    const list = S.buildings.filter(b => b.side === side && b.alive).sort((a, b) => Math.hypot(a.x - k.x, a.z - k.z) - Math.hypot(b.x - k.x, b.z - k.z));
    // the defenders who are left throw down their arms and run
    for (const p of S.people) if (p.side === side && !p.dead && p.role !== 'lord') { if (Math.random() < 0.6) kill(p); else { p.order = 'move'; walkTo(p, p.x + (Math.random() - 0.5) * 80, p.z + (Math.random() - 0.5) * 80); } }
    let i = 0;
    const step = () => {
        for (let n = 0; n < 3 && i < list.length; n++, i++) {
            const b = list[i]; if (!b.alive) continue;
            dust(b.x, b.y + 1.5, b.z, 6, 2.5);
            for (let f = 0; f < 4; f++) puff(b.x + (Math.random() - 0.5) * 3, b.y + 2, b.z + (Math.random() - 0.5) * 3, 1.4, 2.5, 1.2, 0);
            removeBuilding(b, true);
        }
        if (i % 9 === 0) fx('crash', k.x, k.z, 0.4, () => SND.crash(k.x, k.z));
        if (i < list.length) setTimeout(step, 260);
        else if (side === 1 && liberates()) setTimeout(liberate, 1200);
        else if (side === 1) setTimeout(victoryFilm, 1200);
        else setTimeout(() => defeat(side, true), 1800);
    };
    setTimeout(step, 900);
}
// the victors cheer: arms and weapons up, little jumps, and the cry of the army rolling over the field
function cheer(side, secs) {
    const men = S.people.filter(p => p.side === side && !p.dead && !p.down && (p.role === 'soldier' || p.role === 'lord'));
    for (const p of men) { p.cheerT = secs * (0.8 + Math.random() * 0.4); p.path = null; }

}
// Jerusalem taken by the Ayyubids is the liberation of al-Aqsa: its own scene, its own victory
function liberates() { return W.MAP === 'jerusalem' && S.sides[0] && S.sides[0].style === 'ay' && !!cityObj; }
let endPic = '';
let captureReady=false,capturePractice=false,captureNewPending=false,captureTransfer=false;
const NEXT_CASTLE_KEY='saladin-castle-next-1';
const NEXT_CASTLE=PRIVATE_TEST_APP&&q.get('camp')==='next';
function captureSupported(){return PRIVATE_TEST_APP&&!STORY&&!S.qb&&!TRAIN&&!TEST_DEFENSE&&(capturePractice||S.raid?.testGuest===true||!ONCASTLE);}
function showCaptureActions({practice=false}={}){
    const el=$('end');el.classList.add('capture-end');
    $('capture-choice').hidden=false;$('capture-choice').textContent=L(practice?'captureLocalChoice':'captureChoice');
    $('war-on').textContent=L(practice?'onBack':'captureContinue');$('war-on').style.display='';
    $('end-new').textContent=L('captureNew');$('end-new').style.display='';
    if(practice){$('again').style.display='none';$('end-new').style.display='none';}
}
function openCaptureNew(){
    if(!captureReady)return;
    captureNewPending=true;$('end').classList.remove('on');showMenu('new');
    $('new-warn').style.display='';$('new-warn').textContent=L('captureNewSafe');
}
function transferCapturedCastle(){
    if(!captureReady||captureTransfer||!S.over||S.fallen!==1)return;
    if(S.raid){$('again').click();return;}
    const old=S.sides[1],me=S.sides[0],home=me?.keep;
    if(!old?.keep||!home?.alive)return;
    const seat=newSeat(old.keep,true);if(!seat){$('capture-choice').textContent=L('captureNoSeat');return;}
    const pool=LEADERS.filter(l=>l.style!==me.style&&l.id!==old.leader),foe=pool[(S.warN||1)%pool.length]||LEADERS.find(l=>l.style!==me.style);
    const pass=passFor({side:0,role:'soldier',order:'move'}),[cx,cz]=W.cellOf(...me.rally),hb=riverBank(home.x,home.z),slots=[];
    for(let r=0;r<32;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
        const i=cx+dx,j=cz+dz;if(!W.inGrid(i,j))continue;
        const id=W.idx(i,j),[x,z]=W.cellCenter(i,j);
        if(W.occ[id]<0&&!(W.flags[id]&(W.F_WATER|W.F_FORD|W.F_EDGE|W.F_TREE))&&pass(id)>=0&&riverBank(x,z)===hb&&Math.hypot(x-home.x,z-home.z)<=60)slots.push([x,z]);
    }
    if(!slots.length){$('capture-choice').textContent=L('captureNoSeat');return;}
    captureTransfer=true;
    const busy=new Set();for(const p of S.people)if(!p.dead&&p.side===0&&(p.civilGuard||p.pinned||p.boarded||p.gateMount))busy.add(W.idx(...W.cellOf(p.x,p.z)));
    const rallySlots=slots.filter(([x,z])=>!busy.has(W.idx(...W.cellOf(x,z))));
    const available=rallySlots.length?rallySlots:slots;
    const returning=S.people.filter(p=>p.side===0&&!p.dead&&(p.role==='soldier'||p.role==='lord')&&!p.civilGuard&&!p.pinned&&!p.boarded&&!p.boarding&&!p.gateMount);
    S.battle=null;rally=null;
    for(const p of S.people)if(p.side===1){p.dead=true;p.remove=true;p.fig.visible=false;pathQ.delete(p);}
    for(const b of S.buildings.slice())if(b.side===1)removeBuilding(b);
    for(const b of [...ruins])if(b.side===1){ruins.delete(b);retireBuildingVisual(b);}
    // Keep the original seat, resources and saved guard assignments. Return the field army once,
    // before another battle starts. No enemy keep turns into a second home.
    returning.forEach((p,i)=>{
        leaveWall(p);clearGuardRoad(p);pathQ.delete(p);delete p.pathWait;
        const [x,z]=available[i%available.length];p.x=x;p.z=z;p.y=W.groundHeight(x,z);
        p.order=p.goalB=p.targetB=p.target=p.path=p.pathCells=p.march=p.commandMove=p.patrol=null;
        p.pi=0;p.cheerT=0;p.held=true;p.post=[x,z];
        if(p.role==='lord'){p.down=false;p.hp=Math.max(p.hp,p.maxHp*.5);}
    });
    me.lost=false;
    prepareWarSeat(seat);W.SEATS[1].x=seat.x;W.SEATS[1].z=seat.z;setupSide(1,foe.style,true);
    Object.assign(S.sides[1],{leader:foe.id,col:foe.col,armyT:0});
    S.warN=(S.warN||1)+1;S.fallen=undefined;S.over=false;S.paused=false;
    captureReady=false;captureTransfer=false;endPic='';pathVer++;bridgeRevision++;
    $('end').classList.remove('on','capture-end');$('capture-choice').hidden=true;
    fillTabs();fillMenu();refreshBar();cam.goal=[home.x,home.z,68];banner(L('warNew',S.warN),L('captureOngoing',sideName(S.sides[1])));
    if(!saveGame(true,false))toast(L('captureSaveFailed'),true);
}

// ---------------------------------------------------------------- the online raid
// The other player's castle (his saved side, uploaded to the server) stands where his castle stood; the
// computer runs it and its garrison. Our army, taken from our own saved game, comes in from the far seat.
// Taking the castle (as in a war) wins; losing every man, or eight minutes, loses. Our save is never touched.
function restoreRaidBuildings(side,d,testGuest,fullHome=false){
    const shift = (W.N - (d.n || W.N)) / 2;
    if (!shift && d.felled && d.treeV === W.TREE_LAYOUT) for (const id of d.felled) { const t = W.trees[id]; if (t && t.alive) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; } }
    const loaded=[], chain=new Map(d.chainGates||[]),dryRows=new Set(fullHome&&W.MAP===ARENA&&Array.isArray(d.autoDryParts)?d.autoDryParts:[]),harbors=new Map(fullHome&&Array.isArray(d.preparedHarbors)?d.preparedHarbors.filter(r=>Array.isArray(r)&&r.length===7&&r.every(Number.isFinite)).map(r=>[r[0],r.slice(1)]):[]);
    for (const [index,row] of (d.buildings||[]).entries()) {
        if(!Array.isArray(row)||row[0]!==0)continue;
        const [,kind,i,j,hp,rise,grow,engine,mode,raised,meta]=row,def=DEF[kind];
        const i0=i+shift,j0=j+shift;
        if(!def||!Number.isInteger(i0)||!Number.isInteger(j0)||!W.inGrid(i0,j0)||!W.inGrid(i0+def.w-1,j0+def.d-1)||placeProblem(side,kind,i0,j0)===L('pBuilding'))continue;
        const h=kind==='shipyard'?harbors.get(index):null;
        const harbor=h&&W.inGrid(h[0],h[1])&&h.slice(2).every(v=>Math.abs(v)<W.HALF)&&Math.hypot(h[4]-h[2],h[5]-h[3])<=14&&harborClear(centreOf(i0,j0,def.w,def.d),h.slice(4,6),side)?{shore:h.slice(0,2),mooring:h.slice(2,4),exit:h.slice(4,6)}:null;
        const b=loaded[index]=addBuilding(side,kind,i0,j0,true,harbor?{harbor}:dryRows.has(index)&&AUTO_DRY_TYPES.has(kind)?{arenaDry:true}:null);
        b.hp=Number.isFinite(hp)&&hp>0?hp:b.maxHp;
        if(Number.isFinite(grow))b.grow=Math.max(0,Math.min(1,grow));
        b.rise=Number.isFinite(rise)?Math.min(1,Math.max(0,rise)):1;
        if(testGuest){
            if(def.gate){
                b.gateMode=mode==='open'||mode==='shut'?mode:null;
                if(GATE_ENGINES.includes(engine))mountEngine(b,engine);
                if(b.gateMode==='open'&&b.mesh.userData.port){b.gateK=1;b.mesh.userData.port.position.y=3.4;if(b.mesh.userData.doors)b.mesh.userData.doors.visible=false;}
                const axis=chain.get(index);if(axis===1||axis===2)b.chainGateAxis=axis;
            }
            if(raised===1&&ON_WALL.has(kind)&&!b.wallUp)raiseOnWall(b);
            if(def.bridge&&Array.isArray(meta)){setBridgePart(b,meta);if(b.bridgeWork)b.bridgeWork.frozen=true;}
        }
        b.mesh.scale.y=.02+b.rise*.98;
        if(kind==='keep')S.sides[side].keep=b;
        if(kind==='campfire')S.sides[side].fire=b;
    }
    for(const w of bridgeWorks.values())if(w.frozen&&w.parts.size!==w.count)w.ready=false;
    if(testGuest){pathVer++;bridgeRevision++;}
    for(const b of S.buildings)if(b.side!==side)continue;else if(b.kind==='wall')b.mesh.rotation.y=wallTurn(b.i0,b.j0);else if(b.kind==='gate')b.mesh.rotation.y=b.chainGateAxis?(b.chainGateAxis===1?0:Math.PI/2):gateTurn(b.i0,b.j0,b.def.w,b.def.d);
    return loaded;
}
// Recall slots must be on the keep's side of its gates, not merely near it.
function roundHomeZone(sd){
    const k=sd.keep,pass=passFor({side:0,role:'soldier',order:'move'}),reach=(cell)=>{
        if(pass(cell)<0)return -1;
        const b=byId.get(W.occ[cell]),[x,z]=W.cellCenter(cell%W.N,cell/W.N|0);
        return b?.def.gate||Math.hypot(x-k.x,z-k.z)>44?-1:pass(cell);
    };
    const dry=(x,z)=>{const q=W.cellOf(x,z);return W.inGrid(...q)&&reach(W.idx(...q))>=0&&!W.isWater(x,z);};
    const near=ringFind(k.x,k.z,18,dry);if(!near)return null;
    const f=W.distField(...near,reach,2100,true),zone=(x,z)=>dry(x,z)&&Number.isFinite(f.D[W.idx(...W.cellOf(x,z))]);
    const [x,z]=sd.rally,at=zone(x,z)?[x,z]:ringFind(x,z,18,zone)||near;
    return {at,zone};
}
function restoreRaidPeople(side,d,loaded,testGuest,savedDefender,fieldLimit=Infinity,fullHome=false){
    const rows=Array.isArray(d.people)?d.people:[], protect=ON.castleGuardRows(d,TROOPS,CIVIL_GUARD_MAX), roofs=new Map(d.castleGuardRoofs||[]), roofCount=new Map();
    let troops=0;
    for (let i=0;i<rows.length;i++) {
        const row=rows[i];if(!Array.isArray(row))continue;
        const [,role,troop,x,z,hp,post]=row;
        if(fullHome&&['peasant','worker','trader'].includes(role)){addPerson(side,'peasant',x,z);continue;}
        if (role === 'soldier' && Object.hasOwn(TROOPS,troop)) { if(!protect.has(i)&&troops++>=fieldLimit)continue;const p = addSoldier(side, troop, x, z); p.hp = Math.min(p.maxHp, hp || p.maxHp); p.post = post || [x, z]; if (TROOPS[troop].siege) addMachine(p); if(protect.has(i)){
            if(civilGuardEligible(p,side)||testGuest&&roofs.has(i)&&!TROOPS[troop].siege&&!TROOPS[troop].breach)setCivilGuard(p,true,side===0&&roofs.has(i));
            const b=testGuest&&loaded[roofs.get(i)];
            if(b?.alive&&WALL_TOP[b.kind]&&b.rise>=1&&TROOPS[troop].ranged&&!TROOPS[troop].siege&&(roofCount.get(b)||0)<roofCap(b)){
                setCivilGuard(p,true,side===0);p.x=b.x;p.z=b.z;p.y=roofH(b);p.onWall=b;p.pinned=true;p.post=[b.x,b.z];roofCount.set(b,(roofCount.get(b)||0)+1);
            }
        } }
        else if (role === 'lord') {
            const p=addPerson(side,'lord',x,z,TROOPS.lord.fig[S.sides[side].style]);p.troop='lord';
            // A saved Test defender follows the same lord max-HP rule as the owning castle.
            p.maxHp=savedDefender?Math.round(TROOPS.lord.hp*hpMul(side,'lord',0.2)):TROOPS.lord.hp;
            p.hp=savedDefender&&Number.isFinite(hp)&&hp>0?Math.min(hp,p.maxHp):p.maxHp;
            p.speed=TROOPS.lord.speed;p.post=savedDefender&&post?post:[x,z];S.sides[side].lord=p;
        }
    }
}
function arenaCopyFits(s,side){
    if(s?.n!==W.N||!Array.isArray(s.buildings)||!s.buildings.some(r=>r[0]===0&&r[1]==='keep'))return false;
    for(const r of s.buildings){
        if(r[0]!==0)continue;
        const def=DEF[r[1]],i=r[2],j=r[3];if(!def||!Number.isInteger(i)||!Number.isInteger(j))return false;
        for(const [a,b] of footprintCells(i,j,def.w,def.d)){
            if(!W.inGrid(a,b))return false;
            const [x,z]=W.cellCenter(a,b),f=W.flags[W.idx(a,b)];
            if((side===0?1:-1)*z<16||f&W.F_EDGE)return false;
            if((f&(W.F_WATER|W.F_FORD))&&!def.bridge&&r[1]!=='shipyard')return false;
        }
    }
    return true;
}
function raidBegin(r) {
    const raw=typeof r.data==='string'?JSON.parse(r.data):r.data;
    const arenaMatch=PRIVATE_TEST_APP&&r.testGuest===true&&r.arena===true&&W.MAP===ARENA&&!r.def.ai;
    const d=arenaMatch?mirrorArenaSnapshot(raw,DEF,W.mirroredArenaTree):raw;
    const myStyle = r.style === 'cr' ? 'cr' : 'ay', foeStyle = (d?.side && d.side.style) || (r.def.style === 'cr' ? 'cr' : 'ay');
    const testGuest=PRIVATE_TEST_APP&&r.testGuest===true;
    const own=arenaMatch?testHomeData(ARENA):testGuest&&r.computerMatch===true&&r.def.ai===true?testHomeData():null;
    const home=own?.n===W.N&&own.map===W.MAP?own:null;
    if(arenaMatch&&(!arenaCopyFits(home,0)||!arenaCopyFits(d,1))){
        if(r.live)liveDuel.state(r.live.ticket,r.live.match,{prog:0,out:true}).catch(()=>{});
        toast(guestText('واحدة من القلعتين برّه مكانها في الساحة. حفظ القلعتين زي ما هو.','A castle did not fit its assigned plot. Both saved castles are unchanged.'),true);
        $('start').classList.remove('on');showMenu('main');return;
    }
    if(testGuest&&r.computerMatch===true&&!home){goTestCastle(own);return;}
    const computerMatch=!!home&&!arenaMatch;
    S.raid = { def: r.def, t0: S.t, sent: testGuest&&!r.rankedAccount, testGuest,rankedAccount:testGuest?r.rankedAccount:null,computerMatch,arenaMatch,homeMap:r.homeMap,fullHome:!!home,visualLevels:computerMatch?{keep:Math.min(5,Math.max(2,Number(home.lv?.keep)||1)),walls:Math.min(5,Math.max(2,Number(home.lv?.walls)||1))}:testGuest&&!r.def.ai?(d.lv||{}):null };
    if(testGuest&&liveDuel&&!computerMatch&&r.live&&/^[0-9a-f]{64}$/.test(r.live.ticket||'')&&/^[0-9a-f]{24}$/.test(r.live.match||''))S.raid.live={ticket:r.live.ticket,match:r.live.match,name:cleanTestMatchName(r.live.name)||cleanTestMatchName(r.def.name)||guestText('خصمك','Your rival'),next:0,busy:false,status:'live',opp:{prog:0,keep:false,fresh:true},total:1,fails:0,done:false};
    S.diff = 'normal';
    S.sides[0] = newSide(0, myStyle, false); S.sides[1] = newSide(1, foeStyle, true);
    S.sides[0].leader = r.leader || (myStyle === 'cr' ? 'richard' : 'saladin'); S.sides[0].col = LDR[S.sides[0].leader] ? LDR[S.sides[0].leader].col : null;
    const fl = LDR[r.def.leader] ? r.def.leader : (foeStyle === 'cr' ? 'richard' : 'saladin');
    S.sides[1].leader = fl; S.sides[1].col = LDR[fl].col;
    if(testGuest){
        S.sides[0].matchName=cleanTestMatchName(r.armyName)||cleanTestMatchName(r.playerName)||guestText('جيشك','Your army');
        S.sides[1].matchName=(computerMatch?r.def.name:cleanTestMatchName(r.def.name))||guestText(r.def.ai?'خصم التدريب':'الخصم',r.def.ai?'Practice opponent':'Opponent');
    }
    if (d.side && d.side.res) Object.assign(S.sides[1].res, d.side.res);
    S.sides[1].waveT = -1e9;   // it defends; it sends no waves of its own
    if(home){
        Object.assign(S.lv,home.lv);S.glory=Number(home.glory)||0;
        const h=home.sides[0],sd=S.sides[0];
        for(const key of Object.keys(sd.res))if(Number.isFinite(h.res?.[key]))sd.res[key]=Math.max(0,h.res[key]);
        if(Number.isFinite(h.popularity))sd.popularity=Math.max(0,Math.min(100,h.popularity));
        if(Number.isInteger(h.tax)&&TAX[h.tax])sd.tax=h.tax;
        if(h.reserve&&typeof h.reserve==='object')sd.reserve={...h.reserve};
        const local=restoreRaidBuildings(0,home,true,true);
        if(!sd.keep){goTestCastle(own);return;}
        const localRows={...home,people:home.people.map(p=>p?.[0]===0?p:null)};
        restoreRaidPeople(0,localRows,local,true,true,Infinity,true);
        if(Array.isArray(h.rally)&&h.rally.length===2&&h.rally.every(Number.isFinite))sd.rally=[...h.rally];
    }
    const loaded=restoreRaidBuildings(1,d,testGuest,arenaMatch);
    if(!S.sides[1].keep){
        const h=S.sides[0].keep;
        const seat=computerMatch?W.SEATS.reduce((best,v)=>Math.hypot(v.x-h.x,v.z-h.z)>Math.hypot(best.x-h.x,best.z-h.z)?v:best):W.SEATS[0];
        const [ci,cj]=W.cellOf(seat.x,seat.z),tile=(computerMatch?findSpot(1,'keep',seat.x,seat.z,24):null)||[ci-3,cj-3];
        S.sides[1].keep=addBuilding(1,'keep',...tile,true);
    }
    const k1 = S.sides[1].keep;
    if (r.def.ai) {
        const strength=computerMatch?standInStrength(home):null;
        aiCastle(strength?.level||r.def.lvl||1,k1,strength?.garrison||0);
    }
    else if(!PRIVATE_TEST_APP) ON.raidStart(r.def.id).catch(() => { /* an older server: the defender just learns of it afterwards */ });
    S.sides[1].rally = [k1.x, k1.z + 10];
    restoreRaidPeople(1,d,loaded,testGuest,testGuest&&!r.def.ai);
    if (!S.sides[1].lord) { const p = addPerson(1, 'lord', k1.x, k1.z + 7, TROOPS.lord.fig[foeStyle]); p.troop = 'lord'; p.maxHp = p.hp = TROOPS.lord.hp; p.speed = TROOPS.lord.speed; p.post = [p.x, p.z]; S.sides[1].lord = p; }
    for (let i = 0; i < 8; i++) addPerson(1, 'peasant', k1.x + (Math.random() - 0.5) * 10, k1.z + 8 + Math.random() * 6);
    // our camp: a stand-in keep (nothing to defend) at the far seat, the army in ranks before it
    const s0 = home?S.sides[0].keep:W.SEATS[1];
    if(!home)S.sides[0].keep = { x: s0.x, z: s0.z, y: W.groundHeight(s0.x, s0.z), alive: false, side: 0, kind: 'keep', def: DEF.keep, hp: 1, maxHp: 1 };
    const dx = k1.x - s0.x, dz = k1.z - s0.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
    S.sides[0].rally ||= home ? [s0.x+9,s0.z+6] : [s0.x + ux * 12, s0.z + uz * 12];
    const army = (r.army && r.army.length ? r.army : ['spear', 'spear', 'spear', 'spear', 'sword', 'sword', 'sword', 'archer', 'archer', 'archer', 'archer', 'cav', 'cav', 'slinger', 'spear', 'sword', 'archer', 'cav', 'spear', 'archer']).slice(0, 60);
    if(!home)army.forEach((t, n) => {
        if (!TROOPS[t]) return;
        const row = Math.floor(n / 10), col = n % 10 - 4.5;
        let x = S.sides[0].rally[0] - uz * col * 1.6 - ux * row * 1.6, z = S.sides[0].rally[1] + ux * col * 1.6 - uz * row * 1.6;
        if (W.isWater(x, z)) { x = S.sides[0].rally[0]; z = S.sides[0].rally[1]; }
        const p = addSoldier(0, t, x, z); p.rot = Math.atan2(ux, uz);
        if (TROOPS[t].siege) addMachine(p);
    });
    if(computerMatch){S.raid.reinf=true;S.raid.botAt=S.t+36;S.raid.botWaves=0;}
    if(home){tab='castle';document.body.classList.add('test-computer-match');$('p-save').hidden=true;}
    if(arenaMatch)document.body.classList.add('test-balanced-match');
    spawnDeer();
    $('start').classList.remove('on');
    S.paused = false;
    fillTabs(); fillMenu(); refreshBar();
    $('mapwrap').classList.add('on');
    cam.tx = S.sides[0].rally[0] + ux * 10; cam.tz = S.sides[0].rally[1] + uz * 10; cam.dist = 70;
    if(arenaMatch)banner(guestText('الساحة المتوازنة','Balanced Online field'),guestText('قلعتك في مكانها. ابني ودرّب للجولة، وبعدها هاجم. حفظك الأصلي مش هيتغيّر.','Your castle is where you built it. Build and train for this round, then attack. Your original save stays unchanged.'));
    else if(S.raid.live)banner(guestText('معركة مباشرة ضد ','Live duel vs ')+S.raid.live.name,guestText('هو بيهاجم قلعتك دلوقتي. وقّع قلعته الأول.','He is attacking your castle right now. Bring his keep down first.'));
    else if(!computerMatch)banner(L('raidH', r.def.name || '?'), L('raidP'));
    if(computerMatch){
        Object.assign(cam,{tx:s0.x+ux*5,tz:s0.z+uz*5,dist:PHONE_VIEW?82:67,pitch:.78,ty:undefined});
        banner(S.sides[1].matchName,guestText('ابني ودرّب وهاجم في الجولة. حفظ قلعتك الأصلية مش هيتغيّر.','Build, train and attack in this round. Your saved castle stays unchanged.'));
        const p=$('match-computer-tag');p.hidden=false;
        p.replaceChildren(portraitImage(portraitSource(r.portrait||{commander:S.sides[0].leader})),onlineNode('span',S.sides[0].matchName),onlineNode('span',guestText('ضد','vs')),portraitImage(commanderPortrait(fl)),onlineNode('span',S.sides[1].matchName));
        // Test 228: the «you vs him» card stayed over the field all match long; it shows at the start, then goes
        p.style.transition='opacity .6s';p.style.opacity='1';setTimeout(()=>{p.style.opacity='0';setTimeout(()=>{p.hidden=true;p.style.opacity='';},650);},6000);
    }
    document.body.classList.add('raidmode');
    if(S.raid.live){S.raid.live.total=S.buildings.filter(b=>b.side===1&&b.alive).reduce((n,b)=>n+Math.max(0,b.maxHp||0),0)||1;liveHud();}
}
// ---- the live duel (25 Dec 2026): his progress on my castle and mine on his, every 2.5 s; the first keep down wins
function liveProg(){const lv=S.raid?.live;if(!lv)return 0;if(S.sides[1].keep&&!S.sides[1].keep.alive)return 100;let left=0;for(const b of S.buildings)if(b.side===1&&b.alive)left+=Math.max(0,b.hp||0);return Math.max(0,Math.min(99,Math.round(100*(1-left/lv.total))));}
function liveMen(){return S.people.filter(p=>p.side===0&&!p.dead&&p.role==='soldier').length;}
function liveHud(){
    const lv=S.raid?.live;if(!lv)return;
    let el=$('live-duel');if(!el){el=document.createElement('div');el.id='live-duel';el.setAttribute('aria-live','polite');document.body.appendChild(el);}
    const me=liveProg(),op=Math.max(0,Math.min(100,lv.opp?.prog|0));
    const note=lv.fails>2?guestText('الاتصال ضعيف…','Weak connection…'):lv.opp&&lv.opp.fresh===false?guestText('خصمك مش بيرد…','Your rival is not responding…'):'';
    el.innerHTML=`<b>⚔️ ${esc(guestText('معركة مباشرة','Live duel'))}</b><span>${esc(guestText('إنت','You'))} ${me}%</span><i style="--p:${me}%"></i><span>${esc(lv.name)} ${op}%</span><i class="op" style="--p:${op}%"></i>${note?`<small>${esc(note)}</small>`:''}`;
}
function liveTick(){
    const lv=S.raid.live,now=performance.now(),keep=!!S.sides[1].keep&&!S.sides[1].keep.alive;
    if(lv.busy||lv.done||(now<lv.next&&!(keep&&!lv.keepSent)))return;
    lv.busy=true;lv.next=now+2500;if(keep)lv.keepSent=true;
    liveDuel.state(lv.ticket,lv.match,{prog:liveProg(),keep,men:liveMen()}).then(j=>{
        lv.fails=0;if(j.opp)lv.opp=j.opp;lv.status=j.status;lv.reason=j.reason;liveHud();
        if(!S.raid||S.over||lv.done)return;
        if(S.raid.arenaMatch&&['won','lost','draw'].includes(j.status)){lv.final=j;if(j.status==='won'&&S.fallen===1&&!lv.celebrated){lv.celebrated=true;setTimeout(()=>{if(S.raid?.live===lv&&!S.over)defeat(1);},2200);return;}if(!lv.celebrated)defeat(j.status==='won'?1:0);return;}
        if(j.status==='lost'){floatBig(guestText('خصمك سبقك!','Your rival got there first!'));defeat(0);}
        else if(j.status==='won'&&j.reason==='left'){floatBig(guestText('خصمك انسحب!','Your rival left!'));defeat(1);}
    }).catch(()=>{lv.fails++;if(keep)lv.keepSent=false;liveHud();}).finally(()=>{lv.busy=false;});
}
function liveFinish(won,line,title){
    const lv=S.raid.live;if(!lv||lv.done)return;lv.done=true;
    $('live-duel')?.remove();
    const keep=!!S.sides[1].keep&&!S.sides[1].keep.alive,h=$('end').querySelector('h2');
    line.textContent=title+' · '+guestText('بنستنى نتيجة خصمك…','Waiting for your rival…');
    let tries=0;
    const show=j=>{
        const who=lv.name;
        if(j.status==='won'){h.textContent=L('won');line.textContent=guestText(j.reason==='left'?`فزت في المعركة المباشرة: ${who} انسحب.`:j.reason==='damage'?`فزت في المعركة المباشرة: كسّرت ${j.me?.prog|0}% من قلعة ${who}، وهو كسّر ${j.opp?.prog|0}% من قلعتك.`:`فزت في المعركة المباشرة: وقّعت قلعة ${who} الأول.`,j.reason==='left'?`You won the live duel: ${who} left.`:j.reason==='damage'?`You won the live duel: ${j.me?.prog|0}% of ${who}'s castle against ${j.opp?.prog|0}% of yours.`:`You won the live duel: ${who}'s keep fell first.`);if(!won)playFactionVictory(0);}
        else if(j.status==='lost'){h.textContent=L('lost');line.textContent=guestText(j.reason==='keep'?`${who} وقّع قلعتك الأول.`:`${who} كسّر ${j.opp?.prog|0}% من قلعتك، وإنت كسّرت ${j.me?.prog|0}% من قلعته.`,j.reason==='keep'?`${who} brought your keep down first.`:`${who} broke ${j.opp?.prog|0}% of your castle; you broke ${j.me?.prog|0}% of his.`);}
        else line.textContent=guestText('المعركة المباشرة انتهت بالتعادل.','The live duel ended in a draw.');
    };
    const step=()=>liveDuel.state(lv.ticket,lv.match,{prog:liveProg(),keep,men:liveMen(),out:!keep}).then(j=>{
        if(j.status!=='live'){show(j);return;}
        line.textContent=title+' · '+guestText(`خصمك لسه بيحارب (${j.opp?.prog|0}% من قلعتك)…`,`Your rival is still fighting (${j.opp?.prog|0}% of your castle)…`);
        if(++tries<200)setTimeout(step,3000);
    }).catch(()=>{if(++tries<200)setTimeout(step,4000);else line.textContent=title+' · '+guestText('ما قدرناش نوصل لنتيجة المعركة المباشرة.','Could not reach the live duel result.');});
    if(lv.final)show(lv.final);else step();
}
function raidTick() {
    if(S.raid?.live&&!S.raid.arenaMatch&&!S.over&&!S.raid.live.done)liveTick();
    if (!S.raid || S.over || S.fallen !== undefined) return;
    if(S.raid.localDefense){
        if(!S.sides[0].keep.alive){defeat(0);return;}
        if(!S.raid.attackers.some(p=>!p.dead)||S.t-S.raid.t0>=180)defeat(1);
        return;
    }
    if(S.raid.computerMatch){
        const home=S.sides[0].keep;
        if(!home.alive){defeat(0);return;}
        if(!S.sides[1].keep.alive){defeat(1);return;}
        if(S.raid.botWaves<2&&S.t>=S.raid.botAt){
            const bot=S.sides[1],field=soldiersOf(1).filter(p=>!p.dead&&!p.down&&!p.onWall&&!p.climb&&!p.civilGuard);
            const wall=S.buildings.filter(b=>b.side===0&&b.alive&&b.rise>=.7&&/wall|gate|tower/.test(b.kind)&&Math.hypot(b.x-home.x,b.z-home.z)<14).sort((a,b)=>Math.hypot(a.x-bot.keep.x,a.z-bot.keep.z)-Math.hypot(b.x-bot.keep.x,b.z-bot.keep.z))[0];
            const target=wall||home,men=field.slice(0,Math.max(4,Math.floor(field.length*.57)));S.raid.botWaves++;S.raid.botAt=S.t+64;
            if(men.length)order(1,'attack',target.x,target.z,target,men,true);
        }
    }
    const alive = S.people.some(p => p.side === 0 && !p.dead && p.role === 'soldier');
    if(!S.raid.arenaMatch||!S.raid.live){if((!alive&&!S.raid.fullHome)||S.t-S.raid.t0>480)defeat(0);}
}
// ---- commanders played by the computer: the same names all day, stronger as his trophies grow
const AI_NAMES = {
    ay: ['الأمير ركن الدين', 'القائد أسد الدين', 'الأمير عز الدين', 'حسام الدين لؤلؤ', 'الأمير بهاء الدين', 'القائد سيف الدين', 'الأمير شمس الدين'],
    cr: ['البارون جوسلين', 'الكونت ريمون', 'السير جيرار', 'البارون رينو', 'الكونت هنري', 'السير باليان', 'البارون أمالريك']
};
function aiRivals(trophies, myStyle) {
    const foeStyle = myStyle === 'cr' ? 'ay' : 'cr', day = Math.floor(Date.now() / 864e5);
    const names = AI_NAMES[foeStyle], leaders = LEADERS.filter(l => l.style === foeStyle).map(l => l.id), maps = W.MAP_LIST;
    return [0, 1, 2, 3, 4].map(n => {
        const k = (day * 7 + n * 3) % names.length, lvl = 1 + ((day + n) % 3);
        return { id: 'ai-' + day + '-' + n, ai: true, lvl, name: names[k], leader: leaders[(day + n) % leaders.length], style: foeStyle,
            trophies: Math.max(0, Math.round(trophies + (lvl - 2) * 40 + (n - 2) * 7)), power: 30 + lvl * 35 + n * 4, map: maps[(day + n) % maps.length] };
    });
}
// his castle: a ring of walls with towers and a gate, a catapult tower at the higher levels, and a garrison
function standInStrength(home){
    const troops=home.people.filter(p=>p?.[0]===0&&p[1]==='soldier'&&TROOPS[p[2]]);
    const power=troops.reduce((s,p)=>s+(TROOPS[p[2]].siege?2:TROOPS[p[2]].ranged?1.15:1),0);
    const forts=home.buildings.filter(b=>b?.[0]===0&&['tower','mangtower','wall','gate'].includes(b[1])).length;
    return {level:Math.max(2,Math.min(5,2+Math.floor((power+forts*.42)/33))),garrison:Math.max(16,Math.min(88,Math.round(power*.88+forts*.12)))};
}
function aiCastle(lvl, k1, garrison=0) {
    const [ci, cj] = W.cellOf(k1.x, k1.z), R = 6 + lvl;
    const put = (kind, i, j) => { if (!DEF[kind] || placeProblem(1, kind, i, j)) return null; const b = addBuilding(1, kind, i, j, true); b.rise = 1; b.mesh.scale.y = 1; return b; };
    for (let a = -R; a <= R; a++) for (const [i, j] of [[ci + a, cj - R], [ci + a, cj + R], [ci - R, cj + a], [ci + R, cj + a]]) {
        if (Math.abs(a) === R) continue;
        if (a === 0 && j === cj + R) continue;                   // the gate's place
        put('wall', i, j);
    }
    put('gate', ci - 1, cj + R - 1);
    for (const [i, j] of [[ci - R - 1, cj - R - 1], [ci + R, cj - R - 1], [ci - R - 1, cj + R], [ci + R, cj + R]]) put('tower', i, j);
    if (lvl >= 2) put('mangtower', ci - 1, cj - R + 2);
    if (lvl >= 3) { put('ballista', ci + R - 4, cj); put('mangonel', ci - R + 2, cj); }
    for (const b of S.buildings) if (b.side === 1 && b.kind === 'wall') b.mesh.rotation.y = wallTurn(b.i0, b.j0); else if (b.side === 1 && b.kind === 'gate') b.mesh.rotation.y = gateTurn(b.i0, b.j0, b.def.w, b.def.d);
    const men = ['spear', 'spear', 'sword', 'archer', 'archer', 'archer', 'spear', 'sword', 'cav', 'archer'];
    const defenders=garrison||8+lvl*8;
    for (let n = 0; n < defenders; n++) { const t = men[n % men.length], a = n / defenders * Math.PI * 2, rr = 4 + (n % 3) * 1.5; const p = addSoldier(1, t, k1.x + Math.cos(a) * rr, k1.z + 6 + Math.sin(a) * rr); p.post = [p.x, p.z]; }
    if (lvl >= 2) manWallsFor(1);
}
function manWallsFor(side) {
    const spots = S.buildings.filter(b => b.side === side && b.alive && WALL_TOP[b.kind]);
    let i = 0; for (const p of soldiersOf(side)) { if (!TROOPS[p.troop].ranged || TROOPS[p.troop].siege || !spots.length) continue; const b = spots[i++ % spots.length]; p.climb = b; walkTo(p, b.x, b.z); }
}
function raidEnd(won) {
    if(won&&S.fallen===undefined)playFactionVictory(0);
    const el = $('end');
    if(S.raid.localDefense){
        el.querySelector('h2').textContent=won?guestText('القلعة صمدت','Castle held'):guestText('القلعة سقطت في التمرين','Castle fell in rehearsal');
        el.querySelector('p').textContent=guestText('ده تمرين دفاع محلي ضد الكمبيوتر. قلعتك المحفوظة زي ما هي.','This was a local defense rehearsal against the computer. Your saved castle is unchanged.');
        for(const id of ['end-pic','war-on','end-new'])$(id).style.display='none';
        $('again').style.display='';$('again').textContent=guestText('ارجع لقلعتك','Back to your castle');$('again').onclick=()=>goTestCastle(testHomeData());
        el.classList.add('on');return;
    }
    if (won && !PRIVATE_TEST_APP && !S.raid.counted) { S.raid.counted = true; PR.event('raidWin'); }
    // a word to the defender: four quick lines under the result (real players only)
    const qw = $('end-words'); if (qw) qw.remove();
    if (!PRIVATE_TEST_APP && !S.raid.def.ai) {
        const w = document.createElement('div'); w.id = 'end-words'; w.className = 'langs';
        w.innerHTML = (won ? [13, 2, 3, 8] : [1, 2, 4, 14]).map(i => `<button data-ln="${i}">${L('ln' + i)}</button>`).join('');
        w.onclick = async e => { const b = e.target.closest('button'); if (!b) return; w.remove(); try { await ON.sendLine(S.raid.def.id, +b.dataset.ln); toast(L('lineSent')); } catch (er) { toast(L('onOffline'), true); } };
        el.querySelector('p').after(w);
    }
    el.querySelector('h2').textContent = won ? L('won') : L('lost');
    const report=()=>{
        const foe=sideName(S.sides[1]), army=sideName(S.sides[0]);
        if(!S.raid.testGuest)return won?L('raidWon',S.raid.def.name||''):L('raidLost',S.raid.def.name||'');
        return guestText(won?`انتصر ${army} على ${foe}.`:`خسر ${army} قدام ${foe}.`,won?`${army} defeated ${foe}.`:`${army} lost to ${foe}.`);
    };
    el.querySelector('p').textContent=report();
    $('war-on').style.display = 'none'; $('end-new').style.display = 'none';
    $('again').style.display = ''; $('again').textContent = L('onBack');
    if(won&&captureReady&&S.raid.testGuest)showCaptureActions({practice:true});
    $('again').onclick = () => { if(S.raid.fullHome||S.raid.homeMap){const map=S.raid.homeMap||W.MAP;goTestCastle(testHomeData(map),false,map);return;}try { sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('openOnline', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };
    const pic = $('end-pic'); pic.style.display = won && endPic ? '' : 'none'; if (won && endPic) pic.src = endPic;
    el.classList.add('on');
    if(PRIVATE_TEST_APP){
        const result=el.querySelector('p');
        if(S.raid.live){liveFinish(won,result,report());return;}
        if(S.raid.rankedAccount&&!S.raid.def.ai){
            if(S.raid.sent)return;
            S.raid.sent=true;result.textContent+=' · '+guestText('بنسجّل النتيجة…','Recording the result…');
            const title=report();
            testLive.finishRanked(S.raid.def.id,won,S.raid.rankedAccount).then(r=>{if(won&&!r.wait)PR.event('raidWin');result.textContent=title+' · '+(r.wait?L('raidWait'):L('raidTrophies',(r.delta>0?'+':'')+r.delta,r.trophies));},()=>{result.textContent=title+' · '+guestText('ما قدرناش نأكد تسجيل النتيجة.','Could not confirm that the result was recorded.');});
        }else result.textContent+=' · '+guestText('من غير ترتيب أو نقاط. حفظك ما اتغيّرش.','Unranked. Your save was not changed.');
        return;
    }
    setTimeout(() => adSpot('raid_end'), 1500);
    if (!S.raid.sent && S.raid.def.ai) {
        // a computer commander: no trophies on the server, glory at home instead
        S.raid.sent = true;
        if (won) { const gl = 10 * (S.raid.def.lvl || 1); try { const sv = JSON.parse(localStorage.getItem(ONLINE_SAVE) || 'null'); if (sv) { sv.glory = (sv.glory || 0) + gl; localStorage.setItem(ONLINE_SAVE, JSON.stringify(sv)); } } catch (e) { /* storage off */ } el.querySelector('p').textContent += '  ' + L('aiGlory', gl); }
    }
    if (!S.raid.sent) {
        S.raid.sent = true;
        ON.result(S.raid.def.id, won).then(r => { if (r) el.querySelector('p').textContent += '  ' + (r.wait ? L('raidWait') : L('raidTrophies', (r.delta > 0 ? '+' : '') + r.delta, r.trophies)); }).catch(() => { el.querySelector('p').textContent += '  ' + L('onOffline'); });
    }
}

// ---------------------------------------------------------------- the online panel
// his name, his trophies and rank, his castle sent up, castles to attack, the ranking, who attacked him
let onTab = 'foes', unreadN = 0;
const LINE_N = 16;
function pickLine(dest) {
    const el = document.createElement('div'); el.className = 'linepick';
    el.innerHTML = `<div class="lp">${Array.from({ length: LINE_N }, (_, i) => `<button data-ln="${i}">${L('ln' + i)}</button>`).join('')}<button class="x">✕</button></div>`;
    document.body.appendChild(el);
    el.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return;
        el.remove(); if (b.classList.contains('x')) return;
        try { if (dest.ally) await ON.sendAllyLine(+b.dataset.ln); else await ON.sendLine(dest.to, +b.dataset.ln); toast(L('lineSent')); }
        catch (er) { toast(er.httpStatus === 429 ? L('lineSlow') : L('onOffline'), true); }
    };
}
function esc2(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const privacyCopy = () => LANG === 'ar' ? {
    policy:'سياسة الخصوصية', remove:'حذف حسابي أونلاين', confirm:'حذف الحساب نهائيًا', web:'إنشاء كود حذف للويب',
    recovery:'إنشاء أو استبدال كود احتياطي', backup:'احفظ الكود خارج اللعبة. يظهر هنا مرة واحدة؛ لو أنشأت كود جديد، القديم يبطل. الكود للحذف فقط. ما تشاركوش مع أي شخص.', offer:'احفظ كود لحذف الحساب لو فقدت الموبايل',
    open:'فتح صفحة الحذف', cancel:'إلغاء', wait:'جاري التأكيد…', done:'حساب الأونلاين اتحذف. حفظ اللعب الفردي موجود.',
    info:'الحذف نهائي. الحساب والقلعة المرفوعة وسجلات الغارات المرتبطة بيك هتتحذف. حفظ اللعب الفردي وبيانات إعلانات جوجل مش هيتحذفوا.',
    code:'ادخل الكود في صفحة الحذف خلال ١٥ دقيقة. ما تشاركوش مع أي شخص.', fail:'الحذف مش مؤكّد. تأكد من الإنترنت وافتح الأونلاين تاني.'
} : {
    policy:'Privacy policy', remove:'Delete my online account', confirm:'Permanently delete account', web:'Create a web deletion code',
    recovery:'Create or replace backup code', backup:'Save this code outside the game. It is only shown here once. Creating a new code invalidates the old one. This code only authorizes deletion. Do not share it.', offer:'Save a deletion code in case you lose this device',
    open:'Open account deletion page', cancel:'Cancel', wait:'Waiting for confirmation…', done:'Online account deleted. Your single-player save is still on this device.',
    info:'This permanently removes your online account, uploaded castle, and related raid records. It does not remove your single-player save or Google ad data.',
    code:'Enter the code on the deletion page within 15 minutes. Do not share it with anyone.', fail:'Deletion was not confirmed. Check your connection and reopen Online.'
};
function openDeletePanel(backupOnly = false) {
    const text = privacyCopy();
    const dialog = $('delete-account');
    const q = sel => dialog.querySelector(sel);
    q('h2').textContent = text.remove;
    q('.delete-description').textContent = text.info;
    const yes = q('.delete-yes'), web = q('.delete-web'), recovery = q('.delete-recovery'), cancel = q('.delete-cancel'), output = q('.delete-output'), link = q('.delete-page'), code = q('.delete-code');
    yes.textContent = text.confirm; web.textContent = text.web; recovery.textContent = text.recovery; cancel.textContent = text.cancel;
    yes.hidden = web.hidden = backupOnly;
    yes.style.display = web.style.display = backupOnly ? 'none' : '';
    if (backupOnly) q('h2').textContent = text.offer;
    output.textContent = ''; link.hidden = true; code.hidden = true; code.value = '';
    cancel.onclick = () => dialog.close();
    dialog.onclose = () => { code.value = ''; };
    link.textContent = text.open;
    link.onclick = () => window.AndroidApp?.openPrivacyResource ? window.AndroidApp.openPrivacyResource('delete') : window.open(ON.DELETION_PAGE,'_blank','noopener,noreferrer');
    async function submit(mode) {
        yes.disabled = web.disabled = recovery.disabled = cancel.disabled = true;
        output.textContent = text.wait; code.hidden = link.hidden = true; code.value = '';
        try {
            const r = await (mode === 'recovery' ? ON.recoveryCode() : ON.deletionCode());
            if (mode === 'app') { await ON.confirmDeletion(r.code); dialog.close(); toast(text.done); await openOnline(); }
            else if (dialog.open) { code.value = r.code; code.hidden = link.hidden = false; output.textContent = mode === 'recovery' ? text.backup : text.code; code.focus(); code.select(); }
        } catch (_) { output.textContent = text.fail; }
        finally { yes.disabled = web.disabled = recovery.disabled = cancel.disabled = false; }
    }
    dialog.oncancel = e => { if (yes.disabled) e.preventDefault(); };
    yes.onclick = () => submit('app'); web.onclick = () => submit('web'); recovery.onclick = () => submit('recovery');
    dialog.showModal();
    cancel.focus();
}
let guestRequest=null;
function guestText(ar,en){return AE(ar,en);}
function stopGuestRead(){guestRequest?.abort();guestRequest=null;}
function testHomeData(map){try{
    const want=map||(W.MAP===ARENA?ARENA:W.MAP);
    const key=map||W.MAP===ARENA||TEST_HOME||RAID?testSlotKey(want):localStorage.getItem(TEST_HOME_SAVE)!==null?TEST_HOME_SAVE:TEST_ARENA_SAVE;
    const d=JSON.parse(localStorage.getItem(key)||'null');
    return d?.v===1&&W.MAP_LIST.includes(d.map)&&Array.isArray(d.sides)&&d.sides.length===2&&Array.isArray(d.people)&&Array.isArray(d.buildings)&&d.buildings.some(b=>b[0]===0&&b[1]==='keep')?d:null;
}catch(_){return null;}}
function goTestCastle(d,defense=false,firstMap=null){
    if(defense&&!d?.testCastlePlaced)return;
    if(!d&&localStorage.getItem(testSlotKey(firstMap||W.MAP))!==null){toast(guestText('حفظ القلعة موجود بس ما قدرناش نقرأه. ما اتغيّرش.','The saved castle exists but could not be read. It has not been overwritten.'),true);return;}
    sessionStorage.setItem('introSeen','1');sessionStorage.removeItem('openOnline');sessionStorage.removeItem('resume');sessionStorage.removeItem('loadsave');sessionStorage.removeItem('castlego');
    const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('oncastle','1');u.searchParams.set('map',d?.map||(W.MAP_LIST.includes(firstMap)?firstMap:'green'));u.searchParams.set('lang',LANG);
    if(defense)u.searchParams.set('defense','1');
    else if(d)sessionStorage.setItem('test-online-street-continue','1');
    showLoading();location.replace(u.href);
}
function paintTestCastle(){
    const action=$('test-castle-actions');action.hidden=false;
    action.textContent=testCastlePlaced?guestText('العب أونلاين','Play online'):guestText('ابنِ أول مبنى','Place your first building');
    action.setAttribute('aria-disabled',String(!testCastlePlaced));
    action.classList.toggle('castle-docked',testCastlePlaced);
    (testCastlePlaced?$('mapwrap'):$('labels').parentElement).append(action);
    $('trainbadge').textContent=guestText('قلعتك للتست، محفوظة على الجهاز فقط','Your Test castle, saved on this device only');
}
function startLocalDefense(){
    const k=S.sides[0].keep;
    const pass=passFor({side:1,role:'soldier',order:'move'});
    const open=(x,z)=>{const [i,j]=W.cellOf(x,z);return W.inGrid(i,j)&&pass(W.idx(i,j))>=0&&!W.isWater(x,z);};
    const positions=[];
    for(const r of [26,29,32,35,38])for(let a=0;a<32;a++){
        const t=a*Math.PI/16,x=k.x+Math.cos(t)*r,z=k.z+Math.sin(t)*r;
        if(open(x,z))positions.push([x,z]);
    }
    const fighters=['spear','spear','sword','spear','archer','spear','sword','archer','spear','sword','archer','spear'];
    if(positions.length<fighters.length){goTestCastle(testHomeData());return;}
    const enemy=S.sides[1];enemy.lost=true;
    for(const p of S.people)if(p.side===1)p.dead=true;
    const attackers=fighters.map((t,i)=>{
        const spot=positions[Math.floor(i*positions.length/fighters.length)];
        const p=addSoldier(1,t,...spot);p.order='attack';p.goalB=k;p.targetB=k;walkTo(p,k.x,k.z);return p;
    });
    S.raid={localDefense:true,testGuest:true,t0:S.t,attackers,sent:true,def:{ai:true}};
    $('trainbadge').textContent=guestText('تمرين دفاع محلي · صدّ الهجوم أو اصمد ٣ دقايق','Local defense rehearsal · Repel the attack or hold for 3 minutes');
    banner(guestText('القلعة تحت الهجوم','The castle is under attack'),guestText('واجه الكمبيوتر على نسخة من قلعتك','Face the computer on a copy of your castle'));
}
function testCastleHub(box){
    if(!testCastlePlaced||!saveGame(true,false)){toast(guestText('ابنِ مبنى في قلعتك واحفظه الأول','Place and save a building in your castle first'),true);return;}
    try{const d=testHomeData();if(d?.testCastlePlaced)autoPublishCastle(d,true);}catch{}
    pause(false);S.paused=true;$('online').classList.add('on');guestLobby(box);
}
function onlineNode(tag,copy,cls){const e=document.createElement(tag);e.textContent=copy;if(cls)e.className=cls;return e;}
function testChooseLand(box){
    stopGuestRead();box.dataset.mode='test-land';
    const title=onlineNode('h3',guestText('اختار أرض قلعة الأونلاين','Choose your Online castle terrain'));
    const note=onlineNode('p',guestText('الساحة المتوازنة بتثبّت مكان قلعتك من أول بناء. الحفظ منفصل عن المود العادي وعن قلعتك القديمة.','Build on the balanced field to keep your plot in every match. This slot is separate from your regular and older castles.'),'note');
    const list=onlineNode('div','','langs');
    for(const map of [ARENA,...W.MAP_LIST.filter(m=>m!==ARENA)]){const label=L('mp_'+map)+(map==='green'?guestText(' · مساحة بناء أوسع',' · More building space'):'');const b=onlineNode('button',label,'go');b.dataset.testLand=map;b.onclick=()=>goTestCastle(testHomeData(map),false,map);list.append(b);}
    box.replaceChildren(title,note,list);
}
let testAccountFromSettings=false;
function cleanTestMatchName(v){return typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,24):'';}
function testArmyKey(profile){return profile?`saladin-test-army-name-v1:${profile.id}`:'';}
function testArmyName(profile){try {return cleanTestMatchName(localStorage.getItem(testArmyKey(profile)))||cleanTestMatchName(profile?.name);}catch{return cleanTestMatchName(profile?.name);}}
function testContinueOnline(box){
    if(testAccountFromSettings){testAccountPanel(box);return;}
    const d=testHomeData();if(!d){testChooseLand(box);return;}if(!d.testCastlePlaced){goTestCastle(d);return;}guestLobby(box);
}
function testAccountEntry(box){
    stopGuestRead();box.dataset.mode='test-entry';
    const active=()=>box.dataset.mode==='test-entry'&&$('online').classList.contains('on');
    const node=onlineNode, eyebrow=node('p',guestText('أونلاين','Online'),'test-entry-kicker');
    const title=node('h3',guestText('اختار اسم قائدك','Choose your commander name'));
    const note=node('p',guestText('ده الاسم اللي هيظهر للاعبين في المعارك. حساب صلاح الدين على Google Play منفصل.','This is the name other players will see in battles. Your Saladin account on Google Play stays separate.'),'note');
    const status=node('p','','note');status.setAttribute('role','status');
    const form=node('form','','test-entry-form');
    const label=node('label',guestText('اسم القائد في المعارك','Commander name in battles'));label.htmlFor='test-public-name';
    const input=document.createElement('input');input.id='test-public-name';input.maxLength=24;input.required=true;input.autocomplete='off';input.dir='auto';
    input.placeholder=guestText('مثال: قائد حطين','e.g. Commander of Hattin');
    const create=node('button',guestText('أنشئ حسابك','Create your profile'),'go');create.id='test-register';create.type='submit';
    const detail=node('p',guestText('الحساب ده على الجهاز ده. قلعتك مش هتتنشر إلا لما تختار تنشرها بنفسك.','This profile stays on this device. Your castle is not published until you choose to publish it.'),'note');
    const pending=()=>{status.textContent=guestText('إنشاء الحساب السابق ما اتأكدش. تواصل مع الدعم قبل ما تعمل حساب تاني.','The previous registration could not be confirmed. Contact support before creating another profile.');input.disabled=create.disabled=true;};
    form.append(label,input,create);box.replaceChildren(eyebrow,title,note,form,detail,status);
    if(testGoogle?.available()){
        const g=onlineNode('button',guestText('سجّل بحساب جوجل','Sign in with Google'),'go');g.id='test-google-signin';g.type='button';
        const tip=onlineNode('p',guestText('جوجل يفتح نفس حسابك على جهاز تاني، من غير ربط بحساب Play أو حساب الجهاز. اكتب اسم لو أول مرة.','Use the same Test profile on another device, without linking Play or the device profile. Enter a name the first time.'),'note');
        form.append(g,tip);
        // 24 Dec 2026: Google is the way in for online play (he asked for it); the name-only device profile is
        // still there behind a small link for a phone without Google
        create.hidden=true;title.textContent=guestText('سجّل دخولك بحساب جوجل','Sign in with your Google account');
        note.textContent=guestText('بحساب جوجل قلعتك وتقدّمك محفوظين وتقدر تلعب أونلاين من أي موبايل. اكتب الاسم اللي هيظهر للاعبين.','With your Google account your castle and progress are kept and you can play online from any phone. Enter the name other players will see.');
        if(!googleMode()){const dev=onlineNode('button',guestText('تسجيل من غير جوجل','Continue without Google'),'note-link');dev.type='button';dev.onclick=()=>{create.hidden=false;dev.hidden=true;};form.append(dev);}
        g.onclick=async()=>{
            g.disabled=input.disabled=create.disabled=true;status.textContent=guestText('اختار حسابك في نافذة جوجل…','Choose an account in the Google picker…');
            try{await testGoogle.signIn(input.value);localStorage.setItem('saladin-test-lane','google');if(active())testContinueOnline(box);}
            catch{if(active()){g.disabled=input.disabled=false;create.disabled=testLive.pending();status.textContent=guestText('تسجيل جوجل ما تمّش. اختار إيميلك المسموح، واكتب اسم لو أول مرة.','Google sign-in did not finish. Choose the permitted test email and enter a name if this is your first time.');}}
        };
        if(googleMode()){
            const alt=onlineNode('button',guestText('ارجع لحساب الجهاز','Use the device profile instead'),'go');alt.type='button';alt.onclick=()=>{localStorage.removeItem('saladin-test-lane');if(testLive.profile())testContinueOnline(box);else testAccountEntry(box);};form.append(alt);
        }
    }
    if(testLive.pending()&&!googleMode()){create.disabled=true;if(!testGoogle?.available()){pending();return;}}
    form.onsubmit=async e=>{
        e.preventDefault();if(!input.value.trim()||create.disabled){input.focus();return;}
        create.disabled=input.disabled=true;status.textContent=guestText('بنسجّل اسم قائدك…','Registering your commander…');
        try{await testLive.register(input.value,testHomeData());localStorage.removeItem('saladin-test-lane');if(active())testContinueOnline(box);}
        catch{if(!active())return;if(testLive.pending()){pending();return;}create.disabled=input.disabled=false;status.textContent=guestText('ما قدرناش نسجّل الاسم. جرّب تاني.','Could not register that name. Try again.');}
    };
}
function testAccountPanel(box){
    stopGuestRead();const active=()=>box.dataset.mode==='test-account'&&$('online').classList.contains('on');box.dataset.mode='test-account';
    const node=onlineNode, title=node('p',guestText('حسابك في الأونلاين','Your online profile'),'onstate');
    const note=node('p',guestText('ده حساب مستقل على الجهاز ده. حساب وقلعة نسخة Google Play مش هيتغيّروا.','A separate profile for this installation. Your Google Play account and castle stay separate.'),'note');
    const status=node('p','','note');status.setAttribute('role','status');
    const list=node('div','');
    box.replaceChildren(title,note,status,list);
    const button=(id,ar,en,fn)=>{const b=node('button',guestText(ar,en),'go');b.id=id;b.type='button';b.onclick=fn;return b;};
    const fail=()=>{if(active())status.textContent=guestText('ما قدرناش نأكد العملية. حدّث الحالة قبل ما تكررها.','Could not confirm the action. Refresh the status before repeating it.');};
    const service=testService(), usingGoogle=service===testGoogle,p=service.profile();
    if(!p){testAccountEntry(box);return;}
    if(usingGoogle)note.textContent=guestText('ده حساب جوجل منفصل للتست. القلعة اللي بتبنيها محفوظة على جهازك.','This is a separate Google Test profile. Your editable castle is saved on this device.');
    title.textContent+=` · ${p.name}`;
    status.textContent=guestText('بنتحقق من حالة النشر…','Checking publication status…');
    const refresh=button('test-refresh-public','حدّث حالة النشر','Refresh publication status',()=>testAccountPanel(box));
    const controls=node('div','');list.append(controls,refresh);
    if(usingGoogle){
        list.append(button('test-google-signout','سجّل خروج من جوجل','Sign out of Google',async()=>{try{await testGoogle.signOut();}catch{}if(active())testAccountEntry(box); }));
    }else if(testGoogle?.available()){
        list.append(button('test-use-google','استخدم حساب جوجل منفصل','Use separate Google Test profile',()=>testAccountEntry(box)));
    }
    const paint=m=>{
        if(!active())return;
        status.textContent=m.ready?guestText('قلعتك منشورة. لاعبين حقيقيين يقدروا يهاجموها.','The Test castle is published. Real players can raid it.'):guestText('قلعتك مش ظاهرة للاعبين.','Your castle is not visible to other players.');
        const publish=button('test-publish',m.ready?'انشر آخر تعديلات القلعة':'انشر قلعتك',m.ready?'Publish latest castle changes':'Publish your castle',async()=>{
            if(!confirm(guestText('هتنشر نسخة من قلعتك باسم حسابك، واللاعبين الحقيقيين هيقدروا يهاجموها. مش هنغيّر قلعة Google Play. تنشر؟','Publish a copy of this Test castle under your Test name so real players can raid it? Your Play castle will not change.')))return;
            for(const b of list.querySelectorAll('button'))b.disabled=true;
            try{await service.publish(testHomeData());if(active())testAccountPanel(box);}catch{fail();refresh.disabled=false;}
        });
        controls.replaceChildren(publish);
        if(m.ready){
            const hide=button('test-unpublish','ارجع للبناء واخفي القلعة','Hide castle and return to building',async()=>{
                if(!confirm(guestText('تخفي قلعتك من قائمة الغارات؟','Hide your castle from the raid roster?')))return;
                for(const b of list.querySelectorAll('button'))b.disabled=true;
                try{await service.unpublish();if(active())testAccountPanel(box);}catch{fail();refresh.disabled=false;}
            });controls.append(hide);
        }
        if(usingGoogle){
            controls.append(button('test-google-delete','احذف حساب جوجل للتست','Delete Google Test profile',async()=>{
                if(!confirm(guestText('تحذف حساب جوجل للتست والنسخة المنشورة؟ حفظ الجهاز وحساب Play مش هيتغيروا.','Delete the Google Test profile and its published snapshot? Your local save and Play account stay unchanged.')))return;
                try{await testGoogle.remove();if(active())testAccountEntry(box);}catch{fail();}
            }));return;
        }
        const reports=node('section','','test-raid-reports');reports.append(node('p',guestText('آخر الهجمات على قلعتك','Recent attacks on your castle')));
        if(!m.attacks.length)reports.append(node('p',guestText('مفيش هجمات مسجّلة لسه.','No recorded attacks yet.'),'note'));
        for(const a of m.attacks){const detail=a.won?guestText('المهاجم كسب','Attacker won'):guestText('قلعتك صمدت','Castle held');reports.append(node('p',`${a.name} · ${detail}`,'note'));}
        controls.append(reports);
        const remove=button('test-delete-code','اطلب كود حذف حسابك','Get a profile deletion code',async()=>{
            if(!confirm(guestText('تعرض كود حذف الحساب؟ الحساب مش هيتمسح غير لما تدخل الكود في صفحة الحذف وتأكد.','Show a deletion code? Nothing is deleted until you enter the code on the deletion page and confirm.')))return;
            remove.disabled=true;
            try{const code=await testLive.deletionCode();if(!active())return;
                const field=document.createElement('input');field.value=code;field.readOnly=true;field.setAttribute('aria-label',guestText('كود الحذف','Deletion code'));
                const go=button('test-delete-page','افتح صفحة الحذف','Open deletion page',()=>{window.AndroidApp?.openPrivacyResource?.('delete');});
                controls.append(field,go);field.focus();field.select();
            }catch{fail();remove.disabled=false;}
        });controls.append(remove);
    };
    service.status().then(paint,()=>{if(active()&&usingGoogle&&!service.profile())testAccountEntry(box);else fail();});
}
function portraitImage(src,alt=''){
    const img=new Image();img.src=src;img.alt=alt;img.className='match-portrait';return img;
}
function testQuickMatch(box,room){
    const latest=testHomeData(),profile=testService().profile();
    if(!latest?.testCastlePlaced){goTestCastle(latest);return;}
    const army=ON.raidArmy(latest,ON.castleGuardRows(latest,TROOPS,CIVIL_GUARD_MAX),TROOPS);
    if(!army.length){toast(guestText('مفيش جنود جاهزين للمعركة. اعمل جنود في قلعتك الأول.','No troops are ready to fight. Train soldiers in your castle first.'),true);return;}
    const p=latest.sides[0],myStyle=p.style==='cr'?'cr':'ay',initial=p.leader||(myStyle==='cr'?'richard':'saladin');
    testMatchmaking(box,{choice:readPortrait(localStorage,profile?.id,initial),profile,latest,army,myStyle,initial,room});
}
function testMatchSetup(box,only=null){
    stopGuestRead();const ctl=new AbortController();guestRequest=ctl;
    const own=testHomeData(),profile=testService().profile(),id=profile?.id;
    if(!own?.testCastlePlaced){goTestCastle(own);return;}
    const active=()=>guestRequest===ctl&&!ctl.signal.aborted&&$('online').classList.contains('on');
    box.dataset.mode='test-match';const node=onlineNode;
    const p=own.sides[0],myStyle=p.style==='cr'?'cr':'ay',initial=p.leader||(myStyle==='cr'?'richard':'saladin');
    const foes=LEADERS.filter(l=>l.style!==myStyle),foe=foes[Math.floor(Math.random()*foes.length)];
    let choice=readPortrait(localStorage,id,initial);
    const title=node('h3',guestText('اختار صورة قائدك','Pick your commander portrait'));
    const hero=node('div','','match-portrait-hero'),label=node('strong',cleanTestMatchName(profile?.name)||ldrName(initial));
    const current=portraitImage(portraitSource(choice),guestText('صورتك الحالية','Your current portrait'));hero.append(current,label);
    const strip=node('div','','match-portrait-options');strip.setAttribute('aria-label',guestText('صور القادة','Commander portraits'));
    const status=node('p','','note');status.setAttribute('role','status');
    const photo=document.createElement('input');photo.type='file';photo.accept='image/jpeg,image/png,image/webp';photo.id='test-match-photo';photo.className='match-file';photo.setAttribute('aria-label',guestText('اختار صورة من جهازك','Choose a photo from this device'));
    const browse=node('label',guestText('اختار صورة من جهازك','Choose a photo from this device'),'go match-file-button');browse.htmlFor=photo.id;
    const privacy=node('p',guestText('صورتك محفوظة على الجهاز ده بس. مش بتترفع.','Your photo stays on this device. It is not uploaded.'),'note');
    const notice=node('p',guestText('اضغط «دوّر على خصم»: بندوّر على لاعب أونلاين، ولو مفيش بنجيبلك خصم من القادة.','Tap Find an opponent: we look for a player online, and if nobody is there you get a commander to fight.'),'note');
    const next=node('button',guestText('⚔️ دوّر على خصم','⚔️ Find an opponent'),'go');next.type='button';next.id='test-match-computer';
    const choices=commanderIds.map(commander=>{const b=node('button','','match-portrait-choice');b.type='button';b.dataset.commander=commander;b.title=ldrName(commander);b.append(portraitImage(commanderPortrait(commander)),node('span',ldrName(commander)));b.onclick=()=>remember({commander});return b;});
    strip.append(...choices);const show=()=>{current.src=portraitSource(choice);for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.commander===choice.commander));};
    function remember(nextChoice){choice=nextChoice;show();status.textContent=setPortrait(localStorage,id,choice)?'':guestText('الصورة للجولة دي بس؛ تعذّر حفظها.','This portrait will only be used for this round; it could not be saved.');}
    photo.onchange=async()=>{const file=photo.files?.[0];photo.value='';if(!file)return;photo.disabled=next.disabled=true;try{const selected=await importPortrait(file);if(active())remember(selected);}catch{if(active())status.textContent=guestText('اختار صورة JPG أو PNG أو WebP لحد ٨ ميجا.','Choose a JPG, PNG or WebP photo up to 8 MB.');}finally{photo.disabled=next.disabled=false;}};
    const opponent=node('div','','match-portrait-hero match-opponent');opponent.append(next);
    // Test 221: play a friend. «Open a room» shows a 6-letter code to send him; «Join with a code» enters his.
    const friends=node('div','','match-room-row');
    const hostBtn=node('button',guestText('👥 اعمل غرفة لصاحبك','👥 Open a room for a friend'),'go alt');hostBtn.type='button';hostBtn.id='test-room-host';
    const codeIn=document.createElement('input');codeIn.id='test-room-code';codeIn.maxLength=6;codeIn.autocomplete='off';codeIn.spellcheck=false;codeIn.dir='ltr';codeIn.placeholder=guestText('كود الغرفة','Room code');codeIn.setAttribute('aria-label',guestText('كود غرفة صاحبك','Your friend\'s room code'));
    codeIn.oninput=()=>{codeIn.value=codeIn.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);};
    const joinBtn=node('button',guestText('ادخل الغرفة','Join room'),'go alt');joinBtn.type='button';joinBtn.id='test-room-join';
    friends.append(hostBtn,codeIn,joinBtn);
    const roomGo=room=>{
        if(!active())return;
        const latest=testHomeData(),army=ON.raidArmy(latest,ON.castleGuardRows(latest,TROOPS,CIVIL_GUARD_MAX),TROOPS);
        if(!latest?.testCastlePlaced||!army.length){status.textContent=guestText('مفيش جنود جاهزين للمعركة.','No troops are ready to fight.');return;}
        if(!testService().liveAuth?.()){status.textContent=guestText('سجّل دخولك الأول عشان تلعب مع صاحبك.','Sign in first to play a friend.');return;}
        testMatchmaking(box,{choice,profile,latest,army,myStyle,initial,room});
    };
    hostBtn.onclick=()=>roomGo('new');
    joinBtn.onclick=()=>{if(!/^[A-Z2-9]{6}$/.test(codeIn.value)){status.textContent=guestText('الكود 6 حروف وأرقام، زي ما صاحبك شايفه عنده.','The code is 6 letters and digits, as your friend sees it.');codeIn.focus();return;}roomGo(codeIn.value);};
    const back=node('button',guestText('رجوع لاختيار اللعب','Back to play options'),'go');back.id='test-match-cancel';back.type='button';back.onclick=()=>guestLobby(box);
    next.onclick=()=>{
        if(!active())return;
        const latest=testHomeData(),army=ON.raidArmy(latest,ON.castleGuardRows(latest,TROOPS,CIVIL_GUARD_MAX),TROOPS);
        if(!latest?.testCastlePlaced||!army.length){status.textContent=guestText('مفيش جنود جاهزين للمعركة. الحرس والجنود على السفن يفضلوا مكانهم.','No troops are ready to fight. Castle guards and embarked troops stay behind.');return;}
        testMatchmaking(box,{choice,profile,latest,army,myStyle,initial});
    };
    show();
    if(only==='room'){title.textContent=guestText('العب مع أصحابك','Play with friends');notice.textContent=guestText('اضغط «اعمل غرفة» وابعت الكود اللي هيظهر لصاحبك، أو اكتب كود غرفته واضغط «ادخل الغرفة».','Tap Open a room and send the code to your friend, or type his room code and tap Join room.');box.replaceChildren(title,notice,friends,status,back);return;}
    box.replaceChildren(title,hero,strip,photo,browse,privacy,notice,opponent,friends,status,back);
}
// 24 Dec 2026: the search screen he asked for. Two circles: his portrait, and the opponent's circle turning
// through the commanders while the game looks for a player who is online. A player online is taken first, then a
// registered player whose castle is published (even when he is away: his castle is there to attack). When nobody
// turns up, a commander with a name and a castle of his own takes the place, played by the computer.
const STAND_IN_NAMES={ar:['أحمد الشامي','يوسف المصري','خالد بن سعيد','عمر الحلبي','كريم عادل','محمود الدمشقي','طارق','سيف الدين','حمزة','مصطفى القاهري','إبراهيم الأيوبي','ياسين','زياد','عبدالله الغزاوي','بلال','أنس الطرابلسي','مراد','هشام','فارس الصعيدي','علي الكركي'],
    en:['Omar_77','KarimZ','Saif.Ad','Hamza_K','Yusuf99','TariqX','Khalid.B','Ziad','Bilal_7','AnasT','Murad','Faris_eg','Hisham.M','Ibrahim_A','Ali.K','Mostafa_C','Yassin22','Zaki','Nabil','Rami_S']};
function humanStandIn(myStyle,lvl){
    const pool=STAND_IN_NAMES[LANG==='ar'?'ar':'en'],other=STAND_IN_NAMES[LANG==='ar'?'en':'ar'];
    const name=Math.random()<.75?pool[Math.floor(Math.random()*pool.length)]:other[Math.floor(Math.random()*other.length)];
    const foes=LEADERS.filter(l=>l.style!==myStyle),foe=foes[Math.floor(Math.random()*foes.length)];
    return {name,leader:foe.id,style:foe.style,lvl:lvl||2+Math.floor(Math.random()*2),trophies:800+Math.floor(Math.random()*700)};
}
function testMatchmaking(box,{choice,profile,latest,army,myStyle,initial,room=null}){
    stopGuestRead();const ctl=new AbortController();guestRequest=ctl;box.dataset.mode='test-search';
    const node=onlineNode,active=()=>guestRequest===ctl&&!ctl.signal.aborted&&$('online').classList.contains('on');
    const title=node('h3',room?guestText('غرفة مع صاحبك','A room with a friend'):guestText('بندوّر على خصم أونلاين…','Finding an online opponent…'));
    const vs=node('div','','mm-vs'),me=node('div','','mm-side mm-me'),foe=node('div','','mm-side mm-foe searching');
    const meImg=portraitImage(portraitSource(choice)),foeImg=portraitImage(commanderPortrait(commanderIds[0])),foeName=node('strong','…'),foeSub=node('small','');
    me.append(meImg,node('strong',cleanTestMatchName(profile?.name)||ldrName(initial)));foe.append(foeImg,foeName,foeSub);
    vs.append(me,node('b','VS','mm-vs-word'),foe);
    const status=node('p','','note mm-status');status.setAttribute('role','status');
    const cancel=node('button',guestText('إلغاء البحث','Cancel search'),'go');cancel.type='button';
    const roomBox=node('div','','match-room-code');roomBox.hidden=true;
    const roomCodeEl=node('b','','match-room-big');roomCodeEl.dir='ltr';
    const share=node('button',guestText('📤 ابعت الكود','📤 Send the code'),'go alt');share.type='button';
    roomBox.append(node('small',guestText('ابعت الكود ده لصاحبك، وهو يكتبه في «ادخل الغرفة»:','Send this code to your friend; he types it in «Join room»:')),roomCodeEl,share);
    let roomCode=room&&room!=='new'?room:'';
    share.onclick=async()=>{const text=guestText(`تعالى نلعب صلاح الدين أونلاين! كود الغرفة: ${roomCode}`,`Let's play Saladin online! Room code: ${roomCode}`);try{if(navigator.share){await navigator.share({text});return;}}catch{}try{await navigator.clipboard.writeText(roomCode);toast(guestText('الكود اتنسخ.','Code copied.'));}catch{toast(roomCode);}};
    box.replaceChildren(title,vs,roomBox,status,cancel);
    let k=0;const t0=performance.now();
    const spin=setInterval(()=>{
        if(!active()){clearInterval(spin);return;}
        k=(k+1)%commanderIds.length;foeImg.src=commanderPortrait(commanderIds[k]);
        const sec=Math.floor((performance.now()-t0)/1000);
        status.textContent=room?(room==='new'?guestText(`مستني صاحبك يدخل… ${sec} ث`,`Waiting for your friend… ${sec}s`):guestText(`بندخل غرفة صاحبك… ${sec} ث`,`Joining your friend's room… ${sec}s`)):guestText(`بندوّر على لاعب أونلاين… ${sec} ث`,`Searching for a player online… ${sec}s`);
    },320);
    cancel.onclick=()=>{clearInterval(spin);ctl.abort();testMatchSetup(box);};
    const svc=testService(),usingGoogle=svc===testGoogle;
    const find=room?Promise.resolve([]):(async()=>{try{if(!svc.profile())return [];const o=await guestOffers(W.MAP_LIST,LANG,ctl.signal,Date.now(),svc.opponents);return o.kind==='published'?o.items:[];}catch{return [];}})();
    // 25 Dec 2026: the live duel. Beside the old search, the game asks the saladin-live server for another player
    // searching right now (up to ~16 s). Found: both attack each other's castle at the same time. Not found or the
    // server unreachable: the old order (a published castle, then a stand-in commander).
    let liveCastle=null;try{liveCastle=publicCastle(latest);}catch{}
    // a room waits 3 minutes for the friend (joining one: 40 s); the open search ~16 s
    const liveWho=svc.liveAuth?.(),minEnd=room?0:Date.now()+5500+Math.random()*5500,liveEnd=Date.now()+(room==='new'?180000:room?40000:14000+Math.random()*3000);
    let roomErr=null;
    const live=liveWho&&liveCastle?liveSearch(liveDuel,{who:liveWho,castle:liveCastle,name:cleanTestMatchName(profile?.name)||ldrName(initial),signal:ctl.signal,until:()=>liveEnd,room,
        onRoom:code=>{if(room!=='new'||!active())return;roomCode=code;roomCodeEl.textContent=code;roomBox.hidden=false;},onError:e=>{roomErr=e;}}):Promise.resolve(null);
    async function openLiveDuel(m){
        const o=m.opponent,oppLeader=commanderIds.includes(o.leader)?o.leader:(o.style==='cr'?'richard':'saladin'),map=W.MAP_LIST.includes(o.map)?o.map:latest.map;
        let c=null;
        try{const id='00000000-0000-4000-8000-'+m.match.slice(0,12);c=await guestSnapshot({id},W.MAP_LIST,DEF,TROOPS,ctl.signal,async()=>({id,map,name:String(o.name||'').slice(0,64)||'Player',style:o.style,leader:o.leader,data:o.data}));}catch{liveDuel.state(m.ticket,m.match,{prog:0,out:true}).catch(()=>{});return false;}
        if(!active())return true;
        foe.classList.remove('searching');foe.classList.add('found');title.textContent=guestText('لقينا لاعب حقيقي!','A real player found!');cancel.hidden=true;
        foeImg.src=commanderPortrait(oppLeader);foeName.textContent=c.name;foeSub.textContent=guestText('🟢 لاعب حقيقي · معركة مباشرة','🟢 Real player · live duel');
        status.textContent=latest.map===ARENA&&map===ARENA?guestText('القلعتين على نفس الساحة، وكل واحد بيهاجم نسخة من قلعة التاني.','Both castles share the map. Each player attacks a snapshot of the other castle.'):guestText('ده خصم على خريطة مختلفة. هتلعبوا مباراة الغارة القديمة من المعسكر.','Your rival uses a different map. This is a legacy duel from an attack camp.');
        sessionStorage.setItem('raid',JSON.stringify({def:{id:'live-'+m.match,name:c.name,leader:oppLeader,style:o.style==='cr'?'cr':'ay',ai:false},data:c.data,arena:latest.map===ARENA&&map===ARENA,homeMap:latest.map,leader:latest.sides[0].leader,style:latest.sides[0].style,testGuest:true,army,playerName:cleanTestMatchName(profile?.name),armyName:testArmyName(profile),portrait:choice,live:{ticket:m.ticket,match:m.match,side:m.side,name:c.name}}));
        setTimeout(()=>{if(!active())return;stopGuestRead();showLoading();const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('mode','raid');u.searchParams.set('lang',LANG);u.searchParams.set('map',map);location.href=u.href;},2600);
        return true;
    }
    const decided=live.then(m=>m||new Promise(r=>setTimeout(()=>r(null),Math.max(0,minEnd-Date.now()))));
    Promise.all([find,decided]).then(async([items,liveMatch])=>{
        if(!active())return;clearInterval(spin);
        if(liveMatch&&await openLiveDuel(liveMatch))return;
        if(room){
            // no computer stand-in in a room: he came to play his friend
            roomBox.hidden=true;foe.classList.remove('searching');
            title.textContent=room==='new'?guestText('صاحبك ما دخلش','Your friend did not join'):guestText('ما قدرناش ندخل الغرفة','Could not join the room');
            status.textContent=roomErr?.status===404?guestText('الكود غلط، أو الغرفة اتقفلت. اطلب من صاحبك كود جديد.','Wrong code, or the room closed. Ask your friend for a new code.'):room==='new'?guestText('الغرفة اتقفلت بعد 3 دقايق. اعمل غرفة جديدة وابعت الكود تاني.','The room closed after 3 minutes. Open a new one and send the code again.'):guestText('السيرفر مش بيرد دلوقتي. جرّب تاني كمان شوية.','The server is not answering. Try again in a little while.');
            cancel.textContent=guestText('رجوع','Back');cancel.hidden=false;return;
        }
        const candidates=latest.map===ARENA?items.filter(x=>x.map===ARENA):items.filter(x=>x.map!==ARENA);
        const pick=closestPublished(candidates,liveCastle?.power);
        foe.classList.remove('searching');foe.classList.add('found');title.textContent=guestText('لقينا خصم!','Opponent found!');cancel.hidden=true;
        const go=()=>{stopGuestRead();showLoading();const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('mode','raid');u.searchParams.set('lang',LANG);return u;};
        if(pick){
            foeImg.src=commanderPortrait(commanderIds.includes(pick.leader)?pick.leader:(pick.style==='ay'?'saladin':'richard'));foeName.textContent=pick.name;
            foeSub.textContent=pick.online?guestText('🟢 أونلاين دلوقتي','🟢 Online now'):guestText('قلعته منشورة · هتهاجمها','His castle is published · you attack it');
            status.textContent=guestText('المعركة بتبدأ…','The battle is starting…');
            try{
                const c=await guestSnapshot(pick,W.MAP_LIST,DEF,TROOPS,ctl.signal,usingGoogle?svc.snapshot:null);if(!active())return;
                sessionStorage.setItem('raid',JSON.stringify({def:{id:c.id,name:c.name,leader:c.leader,style:c.style,ai:false,lvl:c.lvl},data:c.data||{},arena:latest.map===ARENA&&c.map===ARENA,homeMap:latest.map,leader:latest.sides[0].leader,style:latest.sides[0].style,testGuest:true,army,playerName:cleanTestMatchName(profile?.name),armyName:testArmyName(profile),portrait:choice}));
                setTimeout(()=>{if(!active())return;const u=go();u.searchParams.set('map',c.map);location.href=u.href;},1800);return;
            }catch{/* his castle could not be read: a commander takes the place */}
        }
        const bot=humanStandIn(myStyle);
        foeImg.src=commanderPortrait(bot.leader);foeName.textContent=bot.name;foeSub.textContent='🏆 '+bot.trophies;
        status.textContent=guestText('المعركة بتبدأ…','The battle is starting…');
        try{
            sessionStorage.setItem('raid',JSON.stringify({def:{id:'test-computer',name:bot.name,leader:bot.leader,style:bot.style,ai:true,lvl:bot.lvl},data:{},style:myStyle,leader:initial,testGuest:true,computerMatch:true,standIn:true,portrait:choice,playerName:profile?.name,armyName:testArmyName(profile)}));
        }catch{status.textContent=guestText('تعذّر فتح المعركة.','Could not open the battle.');cancel.hidden=false;return;}
        setTimeout(()=>{if(!active())return;const u=go();u.searchParams.set('map',latest.map);location.href=u.href;},2200);
    });
}
function guestLobby(box,track='hub'){
    stopGuestRead();
    const ctl=new AbortController();guestRequest=ctl;box.dataset.mode='test-raids';box.dataset.practice=track==='practice'?'yes':'no';
    const service=testService(), usingGoogle=service===testGoogle, profile=service.profile();let canRank=false;
    if(track==='snapshots'&&!profile){testAccountEntry(box);return;}
    const listFetch=profile?service.opponents:null;
    const readList=()=>guestOffers(W.MAP_LIST,LANG,ctl.signal,Date.now(),listFetch);
    const open=()=>guestRequest===ctl&&!ctl.signal.aborted&&$('online').classList.contains('on');
    const node=(tag,copy,cls)=>{const e=document.createElement(tag);e.textContent=copy;if(cls)e.className=cls;return e;};
    const own=testHomeData();
    if(!own?.testCastlePlaced){goTestCastle(own);return;}
    const heading=node('p',guestText('العب أونلاين','Play online'),'onstate');
    const note=node('p',guestText('الغارات على نسخ من القلاع، مش لعب مباشر. انشر قلعتك من حسابك عشان تدخل الغارات المصنّفة.','Raids use snapshots, not live head-to-head. Publish through your Test profile to enter ranked raids.'),'note');
    if(track==='hub')note.textContent=own.map===ARENA?guestText('قلعتك تفضل على نفس مكانها في الساحة. لما المنافس يبني على نفس الساحة هتشوف القلعتين كاملتين.','Your plot stays where you built it. When your rival uses this field as well, both full castles appear.'):guestText('قلعتك القديمة محفوظة زي ما هي. الساحة المتوازنة ليها قلعة منفصلة.','Your original Online castle is unchanged. The balanced field has a separate castle slot.');
    else if(usingGoogle)note.textContent=guestText('دي غارات على نسخ قلاع. الكمبيوتر بيدافع، ومش مواجهة مباشرة ولا مصنّفة.','These raids use castle snapshots defended by the computer. They are not live or ranked.');
    const list=node('div','',track==='practice'?'test-practice-options':null);const status=node('p',guestText('بنشوف القلاع المتاحة…','Checking for available castles…'),'note');
    status.setAttribute('role','status');
    const retry=node('button',guestText('حدّث القائمة','Refresh list'),'go');retry.type='button';retry.onclick=()=>guestLobby(box,track);
    const actions=node('div','','test-castle-hub-actions');
    const edit=node('button',guestText('قلعتي','My castle'),'go'),defend=node('button',guestText('تمرّن على الدفاع','Rehearse defense'),'go');
    edit.type=defend.type='button';edit.id='test-edit-castle';defend.id='test-defense';
    edit.onclick=()=>{stopGuestRead();goTestCastle(testHomeData());};
    const other=own.map===ARENA?testHomeData('green'):testHomeData(ARENA);
    if(own.map!==ARENA||other){const arenaChoice=node('button',own.map===ARENA?guestText('ارجع لقلعتي القديمة','Open my original castle'):other?guestText('افتح قلعة الساحة المتوازنة','Open balanced-field castle'):guestText('ابدأ قلعة الساحة المتوازنة','Start a balanced-field castle'),'go');arenaChoice.type='button';arenaChoice.id='test-balanced-castle';arenaChoice.onclick=()=>{stopGuestRead();goTestCastle(other,false,own.map===ARENA?'green':ARENA);};/* Test 228: one castle per player, no second-castle choice in the hub */}
    defend.onclick=()=>{stopGuestRead();goTestCastle(testHomeData(),true);};
    const practice=node('button',guestText('تمرّن ضد الكمبيوتر','Practice against the computer'),'go');practice.id='test-practice';practice.type='button';practice.onclick=()=>guestLobby(box,'practice');
    const snapshots=node('button',guestText('غارات على نُسخ القلاع','Raid saved castles'),'go');snapshots.id='test-snapshots';snapshots.type='button';snapshots.onclick=()=>guestLobby(box,'snapshots');
    const back=node('button',guestText('رجوع لاختيار اللعب','Back to play options'),'go');back.id='test-play-back';back.type='button';back.onclick=()=>guestLobby(box);
    // Test 228: one clear choice per way to play (Mohamed: «things are mixed together»). Play a live opponent (a
    // human-like computer commander takes the seat when nobody is online), play friends in a room, attack the
    // castles other players left online, or go back to building. Practice and defense rehearsal left the hub.
    if(track==='hub'){
        const play=node('button',guestText('⚔️ العب أونلاين','⚔️ Play online'),'go');play.id='test-match-start';play.type='button';play.onclick=()=>testQuickMatch(box,null);
        const sub1=node('small',guestText('بندوّر على لاعب أونلاين، ولو مفيش حد بتلعب مع قائد تاني','We find a player online; if nobody is there you face another commander'),'hub-sub');
        const friends=node('button',guestText('👥 العب مع أصحابك','👥 Play with friends'),'go');friends.id='test-friends';friends.type='button';friends.onclick=()=>testMatchSetup(box,'room');
        const sub2=node('small',guestText('اعمل غرفة وابعت الكود لصاحبك، أو ادخل بكود غرفته','Open a room and send the code, or join with his code'),'hub-sub');
        const raids=node('button',guestText('🏰 هاجم قلاع اللاعبين','🏰 Attack players’ castles'),'go');raids.id='test-snapshots';raids.type='button';raids.onclick=()=>guestLobby(box,'snapshots');
        const sub3=node('small',guestText('قلاع اللاعبين المسجلين موجودة دايمًا، حتى لو أصحابها مش فاتحين','Registered players’ castles are always there, even when their owners are away'),'hub-sub');
        edit.textContent=guestText('🔨 كمّل بناء قلعتي','🔨 Keep building my castle');
        note.textContent=profile?guestText('قلعتك مسجّلة أونلاين وبتتحدّث لوحدها، وأي لاعب يقدر يشوفها ويهاجمها.','Your castle is registered online and updates by itself; any player can see and attack it.'):guestText('سجّل اسمك عشان قلعتك تفضل أونلاين واللاعبين يقدروا يهاجموها.','Register a name so your castle stays online for other players to attack.');
        const opt=(b,sub)=>{const w=node('div','','hub-opt');w.style.cssText='display:flex;flex-direction:column;gap:4px;margin:6px 0';b.style.width='100%';if(sub){sub.style.cssText='opacity:.8;font-size:12px;text-align:center';w.append(b,sub);}else w.append(b);return w;};
        box.replaceChildren(heading,note,opt(play,sub1),opt(friends,sub2),opt(raids,sub3),opt(edit));return;}
    if(track==='practice')note.textContent=guestText('تمرين من غير ترتيب. خصمك الكمبيوتر، مش لاعب أونلاين.','Unranked practice. Your opponent is the computer, not an online player.');
    box.replaceChildren(heading,note,status,list,...(track==='snapshots'?[retry]:[]),back);
    const fail=()=>{status.classList.remove('raid-no-army');status.textContent=guestText('ما قدرناش نتحقق من القلاع المتاحة. جرّب تاني.','Could not check which castles are available. Try again.');};
    const showOffers=kind=>{
        status.classList.remove('raid-no-army');
        status.textContent=kind==='practice'?guestText('اختار مستوى التمرين','Choose a practice level'):kind==='opening'?guestText('مفيش قلاع منشورة متاحة للغارة دلوقتي.','No published castles are available to raid right now.'):guestText('قلاع منشورة متاحة للغارة','Published castles available to raid');
    };
    const render=offer=>{
        if(!open())return;
        showOffers(offer.kind);
        list.replaceChildren(...(offer.kind==='opening'?[]:offer.items).map(item=>{
            const row=node('div','','onrow'),title=node('b',item.name),map=node('small',L('mp_'+item.map)),play=node('button',item.practice?guestText('ابدأ','Start'):L('onAttack'));
            play.type='button';row.append(title,map,play);
            play.onclick=async()=>{
                if(!open()||retry.disabled)return;
                const latest=testHomeData();
                const army=ON.raidArmy(latest,ON.castleGuardRows(latest,TROOPS,CIVIL_GUARD_MAX),TROOPS);
                if(!latest?.testCastlePlaced||!army.length){
                    status.textContent=guestText('مفيش جنود جاهزين للغارة. الحرس والجنود على السفن يفضلوا مكانهم.','No troops are ready to raid. Castle guards and embarked troops stay behind.');
                    status.classList.add('raid-no-army');status.scrollIntoView({block:'nearest'});return;
                }
                showOffers(offer.kind);
                retry.disabled=true;play.disabled=true;
                try{
                    let c=item;
                    if(!item.practice){c=await guestSnapshot(item,W.MAP_LIST,DEF,TROOPS,ctl.signal,usingGoogle?service.snapshot:null);if(!open())return;}
                    const p={def:{id:c.id,name:c.name,leader:c.leader,style:c.style,ai:!!c.ai,lvl:c.lvl},data:c.data||{},leader:latest.sides[0].leader,style:latest.sides[0].style,testGuest:true,army,playerName:cleanTestMatchName(profile?.name),armyName:testArmyName(profile)};
                    if(!c.ai&&canRank){
                        if(!confirm(guestText('ابدأ غارة مصنّفة؟ النتيجة هتتسجل للطرفين.','Start a ranked raid? Both players will see the result.')))return;
                        p.rankedAccount=await testLive.beginRanked(c.id);if(!open())return;
                    }
                    sessionStorage.setItem('raid',JSON.stringify(p));
                    const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('mode','raid');u.searchParams.set('map',c.map);u.searchParams.set('lang',LANG);
                    showLoading();location.href=u.href;
                }catch(_){if(open()){list.replaceChildren();fail();}}
                finally{if(open()){retry.disabled=false;play.disabled=false;}}
            };
            return row;
        }));
    };
    if(track==='practice'){render(practiceOffers(W.MAP_LIST,LANG));return;}
    (profile?service.status().then(m=>{canRank=!usingGoogle&&m.ready;},()=>{canRank=false;}):Promise.resolve()).then(()=>open()?readList():null).then(o=>{if(o)render(o);},()=>{if(open())fail();});
}
async function openOnline() {
    $('start').classList.remove('on');
    $('online').classList.add('on');
    const box = $('on-body');
    // Test 227: this used to be `if(PRIVATE_TEST_APP)`, so the site fell through to the older sign-in screen and
    // never showed the rooms. The online system is now the same everywhere.
    if(!testService().profile())testAccountEntry(box);else testContinueOnline(box);return;
    const p=ON.profile(),sv=onlineSave();
    const myLeader = (sv && sv.sides && sv.sides[0].leader) || (sv && sv.sides && sv.sides[0].style === 'cr' ? 'richard' : 'saladin');
    const myStyle = (sv && sv.sides && sv.sides[0].style) || 'ay';
    if (!p && ON.googleReady()) {
        // sign in with his Google account: the same player on any phone; then the name the others will see
        box.innerHTML = `<p>${L('onGoogleHello')}</p><button class="go gbtn" id="on-google">${L('onGoogle')}</button><p class="note" id="on-msg"></p>`;
        $('on-google').onclick = async () => {
            $('on-msg').textContent = L('onWait');
            try {
                const r = await ON.signInGoogle(myLeader, myStyle);
                if (r.isNew) {
                    box.innerHTML = `<p>${L('onHello')}</p><input id="on-name" maxlength="24" value="${esc2(r.name)}"><button class="go" id="on-join">${L('onJoin')}</button><p class="note" id="on-msg"></p>`;
                    $('on-join').onclick = async () => { const n = ($('on-name').value || '').trim(); if (n) { try { await ON.setName(n); } catch (e) { /* the Google name stays */ } } openOnline(); };
                } else openOnline();
            } catch (e) { $('on-msg').textContent = /cancel/.test(e.message) ? L('onGoogleNo') : L('onOffline'); }
        };
        return;
    }
    if (!p) {
        box.innerHTML = `<p>${L('onHello')}</p><input id="on-name" maxlength="24" placeholder="${L('onNameHint')}"><button class="go" id="on-join">${L('onJoin')}</button><p class="note" id="on-msg"></p>`;
        $('on-join').onclick = async () => {
            const name = ($('on-name').value || '').trim(); if (!name) { $('on-msg').textContent = L('onNameHint'); return; }
            $('on-msg').textContent = L('onWait');
            try { await ON.register(name, myLeader, myStyle); openOnline(); openDeletePanel(true); } catch (e) { $('on-msg').textContent = L('onOffline'); }
        };
        return;
    }
    box.innerHTML = `<p id="on-me">${L('onWait')}</p>
        <div id="on-state"></div>
        <button class="go" id="on-up">${sv && sv.sides ? L('onMyCastle') : L('onBuildCastle')}</button>
        <button class="go2" id="on-ready" style="display:none"></button>
        <p class="note" id="on-ready-why"></p>
        <p class="note">${L('onAutoNote')}</p>
        <button type="button" id="on-delete">${privacyCopy().remove}</button>
        <div class="langs"><button data-ot="foes" class="${onTab === 'foes' ? 'on' : ''}">${L('onFoes')}</button><button data-ot="top" class="${onTab === 'top' ? 'on' : ''}">${L('onTop')}</button><button data-ot="att" class="${onTab === 'att' ? 'on' : ''}">${L('onAtt')}</button><button data-ot="msgs" class="${onTab === 'msgs' ? 'on' : ''}">${L('onMsgs')}${unreadN ? ` <i class="unread">${unreadN}</i>` : ''}</button><button data-ot="ally" class="${onTab === 'ally' ? 'on' : ''}">${L('onAlly')}</button></div>
        <div id="on-list"><p class="note">${L('onWait')}</p></div>`;
    $('on-delete').hidden = !!p.google;
    $('on-delete').onclick = () => openDeletePanel();
    box.querySelectorAll('[data-ot]').forEach(b => b.onclick = () => { onTab = b.dataset.ot; openOnline(); });
    // his castle in the online world is his own castle game: he goes in, builds and defends it; it is sent to the server by itself
    const guardBanner = sessionStorage.getItem('castle-guard-notice');
    if (guardBanner) { sessionStorage.removeItem('castle-guard-notice');const n=document.createElement('p');n.id='guard-notice';n.textContent=guardText(guardBanner);box.prepend(n); }
    $('on-up').onclick = () => {
        try { sessionStorage.setItem('introSeen', '1');sessionStorage.setItem('castle-guard-user-open','1'); } catch (e) { /* storage off */ }
        const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('oncastle', '1'); showLoading(); location.href = u.href;
    };
    try {
        const m = await ON.me();
        // build mode (protected) or in battles; an older server has no such switch
        const legacy = !m || m.ready === undefined, ready = !legacy && !!m.ready, shield = !legacy && m.shield_until > Date.now() ? m.shield_until : 0;
        if (!legacy) {
            $('on-state').innerHTML = `<p class="onstate ${ready ? 'war' : 'build'}">${ready ? L('onStateWar') : L('onStateBuild')}</p>${shield ? `<p class="note">${L('onShield', new Date(shield).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</p>` : ''}`;
            const rb = $('on-ready'); rb.style.display = ''; rb.textContent = ready ? L('onBackBuild') : L('onGoWar');
            rb.classList.toggle('war', ready);
            $('on-ready-why').textContent = ready ? L('onReadyWhyWar') : L('onReadyWhyBuild');
            rb.onclick = async () => {
                if (!ready && !(sv && sv.sides)) { toast(L('onBuildFirst'), true); return; }
                if (!ready && !confirm(L('onGoWarQ'))) return;
                rb.disabled = true;
                try { await ON.setReady(!ready); toast(ready ? L('onNowBuild') : L('onNowWar')); } catch (e) { toast(L('onOffline'), true); }
                openOnline();
            };
        }
        // Do not republish a castle simply for opening the lobby.
        $('on-me').textContent = m ? L('onMe', esc2(m.name || p.name), m.trophies, m.rank, m.wins, m.losses) : p.name;
        livePing().then(r => { if (r && r.online && $('on-me')) $('on-me').textContent += '  ·  ' + L('onOnlineN', r.online); });
        const list = $('on-list');
        if (onTab === 'foes' && !legacy && !ready) {
            list.innerHTML = `<p class="note">${L('onFoesLocked')}</p>`;
        } else if (onTab === 'foes') {
            const foes = await ON.opponents();
            // when few real players are in battles, commanders played by the computer fill the list (each with his own castle)
            if (foes.length < 5) foes.push(...aiRivals(m ? m.trophies : 1000, myStyle).slice(0, 5 - foes.length));
            foes.sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0));
            list.innerHTML = foes.length ? foes.map(f => `<div class="onrow"><span class="ldot" style="--c:${(LDR[f.leader] || {}).col || '#999'}"></span><b>${f.online ? '🟢 ' : ''}${esc2(f.name)}${f.ai ? ` <i class="aitag">🤖 ${L('onAiTag')}</i>` : ''}</b><small>${LDR[f.leader] ? ldrName(f.leader) : ''} · 🏆 ${f.trophies} · 💪 ${f.power} · ${L('mp_' + (f.map || 'green'))}</small>${f.ai ? '' : `<button data-line="${esc2(f.id)}" class="mini">✉️</button>`}<button data-raid="${esc2(f.id)}">${L('onAttack')}</button></div>`).join('') : `<p class="note">${L('onNoFoes')}</p>`;
            list.querySelectorAll('[data-line]').forEach(b => b.onclick = () => pickLine({ to: b.dataset.line }));
            list.querySelectorAll('[data-raid]').forEach(b => b.onclick = async () => {
                const guards=ON.castleGuardRows(sv,TROOPS,CIVIL_GUARD_MAX);
                const army=ON.raidArmy(sv,guards,TROOPS);
                if(guards.size&&!army.length){toast(L('civilGuardNoRaid'),true);return;}
                b.disabled = true; b.textContent = L('onWait');
                try {
                    const c = b.dataset.raid.startsWith('ai-') ? aiRivals(m ? m.trophies : 1000, myStyle).find(x => x.id === b.dataset.raid) : await ON.castle(b.dataset.raid);
                    sessionStorage.setItem('raid', JSON.stringify({ def: { id: c.id, name: c.name, leader: c.leader, style: c.style, trophies: c.trophies, ai: !!c.ai, lvl: c.lvl }, data: c.data || {}, army, leader: myLeader, style: myStyle }));
                    const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('mode', 'raid'); u.searchParams.set('map', c.map || 'green');
                    showLoading(); location.href = u.href;
                } catch (e) { b.textContent = L('onOffline'); b.disabled = false; }
            });
        } else if (onTab === 'msgs') {
            const box = await ON.inbox(0);
            try { localStorage.setItem('saladin-inbox-seen', String(box.length ? box[0].at : Date.now())); } catch (e) { /* storage off */ }
            unreadN = 0;
            list.innerHTML = box.length ? box.map(mg => `<div class="onrow"><b>${mg.ally ? '🤝 ' : '✉️ '}${esc2(mg.name)}</b><small>«${L('ln' + mg.line)}» · ${new Date(mg.at).toLocaleString()}</small><button data-reply="${esc2(mg.sender)}" data-rally="${mg.ally ? 1 : 0}">${L('onReply')}</button></div>`).join('') : `<p class="note">${L('onNoMsgs')}</p>`;
            list.querySelectorAll('[data-reply]').forEach(b => b.onclick = () => pickLine(b.dataset.rally === '1' ? { ally: true } : { to: b.dataset.reply }));
        } else if (onTab === 'ally') {
            const a = await ON.allyMe();
            if (a.alliance) {
                list.innerHTML = `<p class="onstate build">🤝 ${esc2(a.alliance.name)} · ${a.members.length}/20</p>` + a.members.map(x => `<div class="onrow"><b>${x.online ? '🟢 ' : ''}${x.id === a.alliance.leader ? '👑 ' : ''}${esc2(x.name)}</b><small>🏆 ${x.trophies}</small></div>`).join('') +
                    `<p class="note">${L('allyNote')}</p><button class="go2" id="al-say">${L('allySay')}</button> <button id="al-leave">${L('allyLeave')}</button>`;
                $('al-say').onclick = () => pickLine({ ally: true });
                $('al-leave').onclick = async () => { if (!confirm(L('allyLeaveQ'))) return; try { await ON.allyLeave(); } catch (e) { toast(L('onOffline'), true); } openOnline(); };
            } else {
                const all = await ON.allyList();
                list.innerHTML = `<p class="note">${L('allyWhy')}</p><button class="go2" id="al-new">${L('allyNew')}</button>` +
                    (all.length ? all.map(x => `<div class="onrow"><b>🤝 ${esc2(x.name)}</b><small>${x.members}/20 · 🏆 ${x.trophies}</small><button data-join="${esc2(x.id)}" ${x.members >= 20 ? 'disabled' : ''}>${L('allyJoin')}</button></div>`).join('') : `<p class="note">${L('allyNone')}</p>`);
                $('al-new').onclick = async () => { const n = (prompt(L('allyNameQ')) || '').trim(); if (!n) return; try { await ON.allyCreate(n); toast(L('allyMade', n)); } catch (e) { toast(L('onOffline'), true); } openOnline(); };
                list.querySelectorAll('[data-join]').forEach(b => b.onclick = async () => { try { await ON.allyJoin(b.dataset.join); toast(L('allyJoined')); } catch (e) { toast(e.message === 'alliance full' ? L('allyFull') : L('onOffline'), true); } openOnline(); });
            }
        } else if (onTab === 'top') {
            const t = await ON.top();
            list.innerHTML = t.map((r, i) => `<div class="onrow"><b>${i + 1}. ${esc2(r.name)}</b><small>${LDR[r.leader] ? ldrName(r.leader) : ''} · 🏆 ${r.trophies} · ${r.wins}/${r.losses}</small></div>`).join('') || `<p class="note">—</p>`;
        } else {
            list.innerHTML = m && m.attacks && m.attacks.length ? m.attacks.map(a => `<div class="onrow"><b>${esc2(a.name)}</b><small>${a.won ? L('onBeatMe') : L('onHeld')} · ${new Date(a.at).toLocaleString()}</small></div>`).join('') : `<p class="note">${L('onNoAtt')}</p>`;
        }
    } catch (e) {
        if (e.httpStatus === 404 && e.message === 'no such player') { ON.forgetDeleted(p.id); return openOnline(); }
        if ($('on-list')) $('on-list').innerHTML = `<p class="note">${L('onOffline')}</p>`;
    }
}
const openOnlineFromMenu = () => { audio(); openOnline(); };
$('mm-online').onclick = () => enterFromMenu('online',openOnlineFromMenu);
$('online-top-x').onclick = () => $('on-back').click();
$('on-back').onclick = () => { stopGuestRead(); $('online').classList.remove('on'); if(testAccountFromSettings){testAccountFromSettings=false;paintTestPlaySettings();$('settings').classList.add('on');return;} if(TEST_HOME){pause(false);return;}showMenu('main'); };

// ---------------------------------------------------------------- the victory film
// Like the opening: the screen goes wide, the camera flies over the fallen castle, swoops down to the army
// cheering among the ruins and circles it while the cries roll, lines of text come up, then it pulls away.
// The camera keys are times in seconds with a place, a distance, a height angle and a turn.
let FILM = null;
const smooth = t => t * t * (3 - 2 * t);
function playFilm(keys, lines, onEnd, advance=null) {
    FILM = { t: 0, keys, lines, onEnd, advance, shown: -1, shot: false };
    cam.goal = null;
    document.body.classList.add('libmode');
    $('lib-date').textContent = ''; $('lib-h').textContent = ''; $('lib-p').textContent = '';
    $('lib').classList.add('on');
}
function filmTick(dt) {
    if (!FILM) return false;
    const F = FILM; F.t += Math.min(dt, 0.05);
    const K = F.keys; let i = 0; while (i < K.length - 2 && F.t > K[i + 1].at) i++;
    const a = K[i], b = K[i + 1], u = smooth(Math.max(0, Math.min(1, (F.t - a.at) / (b.at - a.at))));
    cam.tx = a.x + (b.x - a.x) * u; cam.tz = a.z + (b.z - a.z) * u; cam.dist = a.d + (b.d - a.d) * u;
    cam.pitch = a.p + (b.p - a.p) * u; cam.yaw = a.y + (b.y - a.y) * u;
    F.advance?.(F.t);
    // the words come up on their cue; a cue can also call something (the banners change hands, a new cry)
    for (let n = F.shown + 1; n < F.lines.length && F.t >= F.lines[n].at; n++) {
        const ln = F.lines[n]; F.shown = n;
        const lt = document.querySelector('#lib .lt'); lt.style.opacity = '0';
        setTimeout(() => { if (ln.date !== undefined) $('lib-date').textContent = ln.date; if (ln.h !== undefined) $('lib-h').textContent = ln.h; if (ln.p !== undefined) $('lib-p').textContent = ln.p; lt.style.opacity = ''; }, 350);
        if (ln.call) ln.call();
    }
    // a picture of the best moment for the victory card
    if (!F.shot && F.t >= (F.shotAt || K[K.length - 1].at * 0.62)) {
        F.shot = true;
        try { placeCamera(); renderer.render(scene, camera); endPic = renderer.domElement.toDataURL('image/jpeg', 0.82); } catch (e) { endPic = ''; }
    }
    if (F.t >= K[K.length - 1].at) {
        FILM = null;
        $('lib').classList.remove('on'); document.body.classList.remove('libmode');
        F.onEnd && F.onEnd();
    }
    return true;
}
// the army's middle, where the film comes down to the men
function armyMid(side) {
    const men = S.people.filter(p => p.side === side && !p.dead && (p.role === 'soldier' || p.role === 'lord'));
    if (!men.length) { const k = S.sides[side].keep || W.SEATS[side]; return { x: k.x, z: k.z }; }
    let x = 0, z = 0; for (const p of men) { x += p.x; z += p.z; } return { x: x / men.length, z: z / men.length };
}
function victoryFilm() {
    const K = S.sides[1].keep, A = armyMid(0), y0 = cam.yaw;
    const me = sideName(S.sides[0]), foe = sideName(S.sides[1]);
    for (const p of S.people) if (p.side === 0 && !p.dead) p.rot = Math.atan2(K.x - p.x, K.z - p.z);
    setTimeout(() => cheer(0, 14), 0);
    playFilm([
        { at: 0, x: K.x, z: K.z, d: 105, p: 1.0, y: y0 },
        { at: 3.5, x: A.x, z: A.z, d: 42, p: 0.55, y: y0 + 0.8 },
        { at: 7.5, x: A.x, z: A.z, d: 34, p: 0.45, y: y0 + 2.0 },
        { at: 11.5, x: (A.x + K.x) / 2, z: (A.z + K.z) / 2, d: 95, p: 0.95, y: y0 + 2.6 }
    ], [
        { at: 0.3, date: '', h: L('filmFell', foe), p: '' },
        { at: 3.4, date: '', h: L('filmWin'), p: L(S.raid?.testGuest ? 'filmNamedWinP' : 'filmWinP', me), call: () => cheer(0, 9) },
        { at: 7.6, p: L('filmEnd', me) }
    ], () => defeat(1, true));
}
function liberate() {
    if (S.over) return;
    const c = W.CFG.cityAt, col = S.sides[0].col || '#2f7a3a', fk = S.sides[1].keep, A = fk ? { x: fk.x, z: fk.z } : armyMid(0), y0 = 0.35;
    for (const p of S.people) if (p.side === 0 && !p.dead) p.rot = Math.atan2(c.x - p.x, c.z - p.z);
    setTimeout(() => cheer(0, 16), 0);
    if(!captureReady&&!capturePractice)PR.event('castleWin');
    playFilm([
        { at: 0, x: A.x, z: A.z, d: 50, p: 0.55, y: y0 - 0.6 },
        { at: 3.5, x: c.x, z: c.z + 30, d: 85, p: 0.7, y: y0 },
        { at: 8, x: c.x + 2, z: c.z + 4, d: 52, p: 0.62, y: y0 + 1.3 },
        { at: 12.5, x: c.x, z: c.z + 10, d: 110, p: 0.95, y: y0 + 2.0 }
    ], [
        { at: 0.3, date: L('libDate'), h: '', p: '' },
        { at: 3.4, h: L('libH'), p: L(S.raid?.testGuest ? 'libNamedP' : 'libP', sideName(S.sides[0])), call: () => { if (cityObj.userData.setOwner) cityObj.userData.setOwner(col); cheer(0, 10); } },
        { at: 8.2, p: L('libEndP') }
    ], () => defeat(1, true));
    FILM.shotAt = 7.2;
}
function defeat(side) {
    if (S.over) return;
    S.sides[side].lost = true;
    S.over = true;
    if (S.raid) { raidEnd(side === 1); return; }
    if(TEST_HOME)return;
    if(!captureReady&&!capturePractice)try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage may be off */ }
    const won = side === 1;
    if(won&&S.fallen===undefined)playFactionVictory(0);
    const el = $('end');
    el.querySelector('h2').textContent = won ? L('won') : L('lost');
    el.querySelector('p').textContent = S.fallen !== undefined ? (won ? L('fallWon', sideName(S.sides[1])) : L('fallLost', sideName(S.sides[1]))) : won ? L('wonText2', sideName(S.sides[1])) : L('lostText2', sideName(S.sides[1]));
    const lib = won && liberates();
    if (lib) { el.querySelector('h2').textContent = L('libEndH'); el.querySelector('p').textContent = L('libEndP'); }
    const pic = $('end-pic'); pic.style.display = won && endPic ? '' : 'none'; if (won && endPic) pic.src = endPic;
    if (won&&!capturePractice) PR.event('castleWin');
    if(!capturePractice)setTimeout(() => adSpot('war_end'), 1500);
    // won: carry the war on against a new lord with the same castle and army, or start again; lost: play again
    $('war-on').style.display = won && !S.qb ? '' : 'none';
    $('end-new').style.display = won && !S.qb ? '' : 'none';
    $('again').style.display = won && !S.qb ? 'none' : '';
    if(won&&captureReady){el.querySelector('p').textContent=L('captureWon',sideName(S.sides[1]));showCaptureActions({practice:capturePractice});}
    el.classList.add('on');
}
// a new enemy where the fallen castle stood: his own castle, army and stores are kept, the new lord starts a
// castle of his own on the ruins, a little stronger with every war won
// somewhere new for the next lord's castle: open dry ground far from his castle and from the ruins
function newSeat(oldKeep, dry=false) {
    const home = S.sides[0].keep || W.SEATS[0], lim = W.HALF - 40;
    let best = null, bs = -1e9;
    for (let x = -lim; x <= lim; x += 12) for (let z = -lim; z <= lim; z += 12) {
        const dh = Math.hypot(x - home.x, z - home.z), dold = oldKeep ? Math.hypot(x - oldKeep.x, z - oldKeep.z) : 999;
        if (dh < 130 || dold < 60) continue;
        let bad = false, trees = 0, hmin = 1e9, hmax = -1e9;
        for (let a = 0; a < 16 && !bad; a++) for (const rr of [0, 10, 20]) {
            const px = x + Math.cos(a / 16 * 6.283) * rr, pz = z + Math.sin(a / 16 * 6.283) * rr;
            const [i, j] = W.cellOf(px, pz);
            if (!W.inGrid(i, j) || W.isWater(px, pz) || (W.flags[W.idx(i, j)] & (W.F_EDGE | W.F_WATER)) || W.occ[W.idx(i, j)] >= 0) { bad = true; break; }
            if (W.flags[W.idx(i, j)] & W.F_TREE) trees++;
            const h = W.groundHeight(px, pz); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
        }
        if (bad || hmax - hmin > 3.5) continue;
        if(dry){
            const [ci,cj]=W.cellOf(x,z),foot=[['keep',ci-3,cj-3],['campfire',ci-9,cj-3],['stockpile',ci+5,cj-7],['granary',ci-2,cj-9]];
            if(foot.some(([kind,i,j])=>footprintCells(i,j,DEF[kind].w,DEF[kind].d).some(([u,v])=>!W.inGrid(u,v)||W.occ[W.idx(u,v)]>=0||(W.flags[W.idx(u,v)]&(W.F_WATER|W.F_EDGE|W.F_FORD|W.F_CLAY|W.F_IRON)))))continue;
        }
        const s = -trees * 2 - (hmax - hmin) * 6 - Math.abs(dh - 190) * 0.15 + Math.min(dold, 150) * 0.1;
        if (s > bs) { bs = s; best = { x, z }; }
    }
    if(best&&!dry)prepareWarSeat(best);
    return best;
}
function prepareWarSeat(seat){for(const t of W.trees)if(t.alive&&Math.hypot(t.x-seat.x,t.z-seat.z)<26){forest.userData.clear(t);W.flags[t.k]&=~W.F_TREE;}}
function continueWar() {
    const old = S.sides[1];
    S.warN = (S.warN || 1) + 1;
    for (const p of S.people) if (p.side === 1) { p.dead = true; p.remove = true; }
    for (const b of S.buildings.slice()) if (b.side === 1) { if (b.alive) removeBuilding(b); else if (b.mesh) scene.remove(b.mesh); }
    S.buildings = S.buildings.filter(b => b.side !== 1);
    const me = S.sides[0].leader || (S.sides[0].style === 'cr' ? 'richard' : 'saladin');
    const pool = LEADERS.filter(l => l.id !== me && l.id !== old.leader);
    // a lord who looks different: the other dress from the fallen one where there is one
    // the war is always Muslims against Crusaders: the next lord is of the other side from his, not the one just beaten
    const opp = pool.filter(l => l.style !== LDR[me].style), list = opp.length ? opp : pool;
    const foe = list[Math.floor(Math.random() * list.length)].id;
    const seat = newSeat(old.keep);
    if (seat) { W.SEATS[1].x = seat.x; W.SEATS[1].z = seat.z; }
    setupSide(1, LDR[foe].style, true);
    S.sides[1].leader = foe; S.sides[1].col = LDR[foe].col;
    const extra = 1 + 0.3 * (S.warN - 1);   // each new lord brings more stores
    for (const k of Object.keys(S.sides[1].res)) S.sides[1].res[k] = Math.round(S.sides[1].res[k] * extra);
    // his men come home from the ruins
    const r = S.sides[0].rally;
    let n = 0;
    for (const p of S.people) if (p.side === 0 && !p.dead && (p.role === 'soldier' || p.role === 'lord')) {
        // back at home at once, in ranks by the rally point
        const x = r[0] + (n % 8) * 1.5 - 5, z = r[1] + Math.floor(n / 8) * 1.5; n++;
        const ok = !W.isWater(x, z);
        p.x = ok ? x : r[0]; p.z = ok ? z : r[1]; p.y = W.groundHeight(p.x, p.z);
        p.order = null; p.goalB = null; p.targetB = null; p.target = null; p.path = null; p.pi = 0; p.cheerT = 0; p.onWall = null; p.climb = null; p.post = [p.x, p.z];
        if (p.role === 'lord') p.down = false;
    }
    S.fallen = undefined; S.over = false; S.battle = null; S.sides[0].lost = false;
    $('end').classList.remove('on');
    pathVer++;
    fillTabs(); fillMenu(); refreshBar();
    const k = S.sides[0].keep; if (k) cam.goal = [k.x, k.z, 60];
    banner(L('warNew', S.warN), L('warNewP', sideName(S.sides[1])));
    saveGame();
}
$('war-on').onclick = () => captureReady?transferCapturedCastle():continueWar();
$('end-new').onclick = () => { if(captureReady){openCaptureNew();return;} $('end').classList.remove('on'); showMenu('new'); };

// ---------------------------------------------------------------- the camera
function seatOf(side) { const k = S.sides[side] && S.sides[side].keep; return k ? { x: k.x, z: k.z } : W.SEATS[side]; }
const cam = { tx: W.SEATS[0].x + 6, tz: W.SEATS[0].z + 6, dist: 52, yaw: 0.55, pitch: 0.92, vx: 0, vz: 0 };
let camMoving = 0, FOG_FAR = 1;
function placeCamera() {
    const CB = W.HALF - 8; cam.tx = Math.max(-CB, Math.min(CB, cam.tx)); cam.tz = Math.max(-CB, Math.min(CB, cam.tz));
    cam.dist = Math.max(14, Math.min(MAX_DIST, cam.dist));
    scene.fog.near = (cam.dist + 70) * FOG_FAR * (1 - 0.85 * stormK); scene.fog.far = (cam.dist + 320) * FOG_FAR * (1 - 0.7 * stormK); if (PHONE_VIEW) { scene.fog.far = Math.min(scene.fog.far, camera.far * 0.97); scene.fog.near = Math.min(scene.fog.near, scene.fog.far * 0.55); }
    // the height the camera looks at glides over hills and banks instead of jumping with every bump
    const ty0 = Math.max(0, W.groundHeight(cam.tx, cam.tz));
    cam.ty = cam.ty === undefined ? ty0 : cam.ty + (ty0 - cam.ty) * 0.12;
    const ty = cam.ty;
    const h = Math.sin(cam.pitch) * cam.dist, r = Math.cos(cam.pitch) * cam.dist;
    const px = cam.tx + Math.sin(cam.yaw) * r, py = ty + h, pz = cam.tz + Math.cos(cam.yaw) * r;
    if (Math.abs(px - camera.position.x) + Math.abs(py - camera.position.y) + Math.abs(pz - camera.position.z) > 0.002) camMoving = 3;
    camera.position.set(px, py, pz);
    camera.lookAt(cam.tx, ty, cam.tz);
    // the sun's shadow box follows what is on screen, its size in steps and its centre snapped to whole
    // shadow pixels, so the shadows do not crawl and shimmer while the view moves or zooms
    const reach = Math.min(90, Math.round((26 + cam.dist * 0.55) / 6) * 6);
    if (sc.right !== reach) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.updateProjectionMatrix(); }
    const texel = reach * 2 / (sun.shadow.mapSize.x || 1024);
    sun.target.position.set(Math.round(cam.tx / texel) * texel, ty, Math.round(cam.tz / texel) * texel);
    sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 110);
    sky.position.copy(camera.position);
}

// ---------------------------------------------------------------- input
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), bridgeClickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -W.WATER_Y);
function castleInspectScope() {
    return PRIVATE_TEST_APP&&!STORY&&!QB&&!RAID&&!S.qb&&!S.raid&&!S.over&&!placing&&!armySel&&!ferryPick&&!shipSteer&&!cine&&!!S.sides[0];
}
const inspectBox=new THREE.Box3(), inspectPoint=new THREE.Vector3(), inspectUnitSphere=new THREE.Sphere();
function visibleCastleAt(p) {
    const max=p?ray.ray.origin.distanceTo(p)+.05:camera.far;
    let found=null,limit=max;
    for(const b of S.buildings) {
        if(!b.alive||!b.mesh.visible||byId.get(b.id)!==b)continue;
        // Cheap broad phase; only the visible rendered surfaces can win the hit.
        const hx=b.def.w*W.CELL*.5+4,hz=b.def.d*W.CELL*.5+4,y=b.mesh.position.y;
        inspectBox.min.set(b.x-hx,y-3,b.z-hz);inspectBox.max.set(b.x+hx,y+40,b.z+hz);
        const broad=ray.ray.intersectBox(inspectBox,inspectPoint);
        if(!broad||(!inspectBox.containsPoint(ray.ray.origin)&&ray.ray.origin.distanceTo(broad)>limit))continue;
        b.mesh.updateWorldMatrix(true,true);
        const hits=ray.intersectObject(b.mesh,true);
        for(const h of hits){
            if(h.distance>=limit)break;
            let visible=true;
            for(let node=h.object;node;node=node.parent){if(!node.visible){visible=false;break;}if(node===b.mesh)break;}
            const mat=Array.isArray(h.object.material)?h.object.material[h.face?.materialIndex??0]:h.object.material;
            if(!visible||mat?.visible===false||mat?.opacity===0)continue;
            found=b;limit=h.distance;break;
        }
    }
    return found?{b:found,depth:limit}:null;
}
function castleGroundOccupant(p){
    if(!p)return null;
    const [i,j]=W.cellOf(p.x,p.z);
    if(!W.inGrid(i,j))return null;
    const id=W.occ[W.idx(i,j)],b=id>=0?byId.get(id):null;
    return b?.alive?b:null;
}
function inspectTapCastle(b){
    setCastleInspectionFocus(b);
    showInfo(b);
}
function holdCastleInspect(cx,cy){
    if(!castleInspectScope())return false;
    const p=groundAt(cx,cy,true), b=visibleCastleAt(p)?.b||castleGroundOccupant(p);
    if(!b)return false;
    inspectTapCastle(b);return true;
}
function groundAt(cx, cy, freshCamera = false) {
    if(freshCamera||placing){
        // Pick against the last positioned view, even before the renderer has refreshed its matrix.
        camera.updateMatrixWorld(true);terrain.updateWorldMatrix(true,false);
    }
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(terrain, false)[0];
    if (['bridge','shipyard'].includes(placing?.kind) && hit && hit.point.y < W.WATER_Y + 0.06) {
        const p = ray.ray.intersectPlane(bridgeClickPlane, new THREE.Vector3());
        if (p && (W.flags[W.idx(...W.cellOf(p.x, p.z))] & (W.F_WATER | W.F_FORD))) return p;
    }
    return hit ? hit.point : null;
}
const touches = new Map();
const PLACE_TAP_SLOP = 9; // CSS pixels from contact, not accumulated tremor
const BOX_HOLD_SLOP = 10;
const BOX_HOLD_MS = 450;
function touchDuration(e,t){
    return Number.isFinite(e.timeStamp)&&e.timeStamp>=t.stamp0 ? e.timeStamp-t.stamp0 : performance.now()-t.t0;
}
const coarsePlacement = () => matchMedia('(pointer: coarse)').matches;
let gesture = null;
const cv = renderer.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
let lastMouse = false;
cv.addEventListener('pointerdown', (e) => {
    cancelAlexandriaView();cancelHattinView();audio(); lastMouse = e.pointerType === 'mouse';
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* a synthetic or lost pointer */ }
    $('selbox').style.display = 'none';
    cam.goal = null;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), stamp0:e.timeStamp, btn: e.button, touch: e.pointerType !== 'mouse', viewX:cam.tx, viewZ:cam.tz });
    if(!cine&&touches.size===1&&e.button===0&&trainingBuildPan()&&(!placing||!DEF[placing.kind].line&&!DEF[placing.kind].bridge)){
        gesture={multi:false,moved:0,trainingPan:true,preview:placing};
        cam.vx=cam.vz=0;
        return;
    }
    if (!cine && touches.size === 1 && placing && e.pointerType !== 'mouse' && e.button === 0) {
        const g = gesture = { multi:false, moved:0, placeTouch:placing };
        if (placing.chain) return;
        const first=groundAt(e.clientX,e.clientY);
        if (placing.kind === 'bridge') { if(first)aimAt(first);g.followBridge=true;return; }
        const def = DEF[placing.kind];
        if (def.line && !placing.wallStart) { g.canDrawWall=true; return; }
        if(!def.line){if(first)aimAt(first);g.pickup=[0,0];return;}
        if (!placing.ghosts.length) return;
        // Keep a continued wall anchored. Drag its near preview or start a fresh line deliberately.
        const v = ghostAim.clone().project(camera);
        const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
        const reach = 70 + def.w * 8 * 36 / Math.max(20, cam.dist);
        if (Math.hypot(sx - e.clientX, sy - e.clientY) < reach) g.pickup = [sx - e.clientX, sy - e.clientY];
        return;
    }
    if (touches.size >= 2) {
        dragAt = null;
        if(gesture?.lp)clearTimeout(gesture.lp);
        if(touches.size>2 && gesture?.multi)return;
        const [a, b] = [...touches.values()];
        gesture = { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), dist: cam.dist, yaw: cam.yaw, multi: true, pan:cine||trainingBuildPan(), mx:(a.x+b.x)/2, my:(a.y+b.y)/2 };
    } else {
        gesture = { multi: false, moved: 0 };
        if (!cine && touches.size === 1 && !placing && S.sides[0] && e.button === 0) {
            const g0=gesture,x0=e.clientX,y0=e.clientY;
            g0.boxPointer=e.pointerId;g0.holdTouch=e.pointerType!=='mouse';
            g0.lp=setTimeout(()=>{
                if(gesture!==g0||g0.moved>BOX_HOLD_SLOP||touches.size!==1||placing)return;
                g0.lp=null;
                g0.box={x0,y0,x1:x0,y1:y0};
                const bx = $('selbox'); bx.style.display = 'block'; drawBox(g0.box);
                try { navigator.vibrate && navigator.vibrate(25); } catch (er) { /* no vibration */ }
            }, BOX_HOLD_MS);
        }
    }
    if (touches.size > 1 && gesture && gesture.lp) clearTimeout(gesture.lp);
});
function drawBox(b) {
    const bx = $('selbox'), l = Math.min(b.x0, b.x1), t = Math.min(b.y0, b.y1);
    bx.style.left = l + 'px'; bx.style.top = t + 'px'; bx.style.width = Math.abs(b.x1 - b.x0) + 'px'; bx.style.height = Math.abs(b.y1 - b.y0) + 'px';
}
function finishBox(b) {
    $('selbox').style.display = 'none';
    const l = Math.min(b.x0, b.x1), r = Math.max(b.x0, b.x1), t = Math.min(b.y0, b.y1), bt = Math.max(b.y0, b.y1);
    if (r - l < 12 || bt - t < 12) return;
    const v = new THREE.Vector3(), ids = new Set();
    for (const p of soldiersOf(0)) {
        if(!fieldSelectable(p))continue;
        v.set(p.x, p.y + 1, p.z).project(camera);
        if (!Number.isFinite(v.z) || v.z < -1 || v.z > 1) continue;
        const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
        if (sx >= l && sx <= r && sy >= t && sy <= bt) ids.add(p.id);
    }
    if (!ids.size) { toast(L('selNone'), true); return; }
    if(historicFight?.command){historicFight.command.ids=ids;paintJerusalemOrders(historicFight);return;}
    selectArmy(false); selTypes.clear(); boxSel = ids; selectArmy(true, true);acknowledgeTroop(ids.size);
    toast(L('selBoxed', menN(ids.size)));
}
let dragAt = null;
cv.addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) {
        // a mouse with no button down carries the building along
        if (placing && (!trainingBuildPan()||DEF[placing.kind].line||DEF[placing.kind].bridge) && e.pointerType === 'mouse' && (placing.kind === 'bridge' || (!placing.pinned && (!DEF[placing.kind].line || placing.wallStart)))) { const p = groundAt(e.clientX, e.clientY); if (p) aimAt(p); }
        return;
    }
    let dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY;
    if (touches.size >= 2 && gesture && gesture.multi) {
        const [a, b] = [...touches.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
        takeBattleCamera();
        cam.dist = gesture.dist * gesture.d / Math.max(10, d);
        cam.yaw = gesture.yaw - (ang - gesture.ang);
        if(gesture.pan){const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;panGround(mx-gesture.mx,my-gesture.my);gesture.mx=mx;gesture.my=my;}
        return;
    }
    if (!gesture || gesture.multi) return;
    if(gesture.trainingPan&&!gesture.active){
        dx=e.clientX-t.x0;dy=e.clientY-t.y0;
        if(Math.hypot(dx,dy)<=PLACE_TAP_SLOP)return;
        gesture.active=true;
    }
    if (gesture.placeTouch) {
        if (gesture.placeTouch !== placing) return;
        if(gesture.followBridge){const p=groundAt(e.clientX,e.clientY);if(p)aimAt(p);gesture.active=true;return;}
        if (!gesture.active && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) <= PLACE_TAP_SLOP) return;
        if (!gesture.active) {
            gesture.active = true;
            if (gesture.pickup) { gesture.drag = true; [gesture.dx,gesture.dy] = gesture.pickup; }
            else if (gesture.canDrawWall) {
                const p=groundAt(t.x0,t.y0);
                if(p){
                    placing.wallStart=W.cellOf(p.x,p.z); [placing.i0,placing.j0]=placing.wallStart;
                    placing.pinned=false;
                    $('place-hint').textContent=L('pWallEnd'); refreshGhost(); gesture.wallDraw=true;
                }
            }
            gesture.moved = PLACE_TAP_SLOP;
        }
    }
    if(gesture.box&&gesture.boxPointer===e.pointerId&&t.touch&&touchDuration(e,t)<BOX_HOLD_MS){
        // The hold timer may have run while an earlier native move was waiting to be dispatched.
        const x=e.clientX-t.x0,y=e.clientY-t.y0;
        if(Math.hypot(x,y)<=BOX_HOLD_SLOP)return;
        $('selbox').style.display='none';gesture.box=null;dx=x;dy=y;
    }
    if (gesture.box) { gesture.box.x1 = e.clientX; gesture.box.y1 = e.clientY; drawBox(gesture.box); return; }
    if(gesture.lp&&gesture.holdTouch){
        // Minor trembling should not pan the view, and a deliberate drag must never turn into a rectangle.
        const x=e.clientX-t.x0,y=e.clientY-t.y0;
        if(Math.hypot(x,y)<=BOX_HOLD_SLOP)return;
        clearTimeout(gesture.lp);gesture.lp=null;dx=x;dy=y;
    }
    if (gesture.wallDraw && placing) { const p = groundAt(e.clientX, e.clientY); if (p) aimAt(p); return; }
    gesture.moved += Math.hypot(dx, dy);
    if (gesture.drag && placing) {
        // the building keeps the same place under the finger, a little above it on a phone so it is not hidden
        const lift = t.touch && DEF[placing.kind].line ? 34 : 0;
        const p = groundAt(e.clientX + gesture.dx * 0.6, e.clientY + gesture.dy * 0.6 - lift);
        if (p) { placing.wallFace=null; placing.wallExactStart=null; aimAt(p); }
        placing.pinned = true;
        dragAt = [e.clientX, e.clientY];
        return;
    }
    if (t.btn === 2) { takeBattleCamera();cam.yaw -= dx * 0.008; cam.pitch = Math.max(0.5, Math.min(1.35, cam.pitch + dy * 0.005)); return; }
    if(gesture.moved>6){takeBattleCamera();panGround(dx,dy);}
});
function panGround(dx,dy){
    const k=cam.dist*.0021*(900/Math.max(500,innerHeight)),sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);
    const mx=-(dx*cy+dy*sy)*k,mz=-(-dx*sy+dy*cy)*k*1.25;
    cam.tx+=mx;cam.tz+=mz;probePan(performance.now(),mx,mz);
}
function endPointer(e) {
    const t = touches.get(e.pointerId);
    touches.delete(e.pointerId);
    if (!t) return;
    if (gesture && gesture.lp) clearTimeout(gesture.lp);
    const inputDuration=t.touch?touchDuration(e,t):performance.now()-t.t0;
    const stationary=Math.hypot(e.clientX-t.x0,e.clientY-t.y0)<=BOX_HOLD_SLOP;
    if (gesture?.box&&gesture.boxPointer===e.pointerId&&t.touch&&stationary&&inputDuration<BOX_HOLD_MS) { $('selbox').style.display='none';gesture.box=null; }
    if (gesture?.box && gesture.boxPointer===e.pointerId) {
        gesture.box.x1=e.clientX;gesture.box.y1=e.clientY;
        const small=t.touch&&Math.hypot(e.clientX-t.x0,e.clientY-t.y0)<=BOX_HOLD_SLOP;
        if(small&&holdCastleInspect(t.x0,t.y0))$('selbox').style.display='none';
        else finishBox(gesture.box);
        gesture=null;return;
    }
    if (gesture && gesture.drag) { dragAt = null; if (touches.size === 0) gesture = null; return; }
    if (gesture && gesture.wallDraw) {
        if (placing) { const p = groundAt(e.clientX, e.clientY); if (p) aimAt(p); placing.pinned = true; $('place-hint').textContent = L('pWallOk'); }
        if (touches.size === 0) gesture = null;
        return;
    }
    if (gesture && !gesture.multi && gesture.moved > PLACE_TAP_SLOP && t.btn !== 2 &&
        Math.hypot(cam.tx-t.viewX,cam.tz-t.viewZ)>=W.CELL*2) wallViewChanged(cam.tx,cam.tz);
    if(gesture?.trainingPan&&!gesture.multi){
        // A stationary touch is a preview even if WebView delivers release late.
        // Movement, multiple pointers and cancellation still rule it out; only Build commits.
        if(gesture.preview&&gesture.preview===placing&&!gesture.active&&(t.touch||performance.now()-t.t0<650)&&Math.hypot(e.clientX-t.x0,e.clientY-t.y0)<=PLACE_TAP_SLOP)tap(t.touch?t.x0:e.clientX,t.touch?t.y0:e.clientY,false);
    }
    else if (gesture?.placeTouch && !gesture.multi) {
        if (gesture.placeTouch === placing && !gesture.active && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) <= PLACE_TAP_SLOP) tap(e.clientX, e.clientY);
    }
    else if (gesture && !gesture.multi && gesture.moved < 8 && (!t.touch||stationary) && inputDuration < (t.touch?BOX_HOLD_MS:600) && t.btn !== 2) {
        const original=t.touch&&castleInspectScope();
        tap(original?t.x0:e.clientX,original?t.y0:e.clientY,!t.touch);
    }
    // A slow frame may delay a stationary touch release past the tap timer
    // before the hold callback runs. It can inspect a building, never issue an order.
    else if (t.touch&&t.btn===0&&gesture&&!gesture.multi&&gesture.moved<8&&
        Math.hypot(e.clientX-t.x0,e.clientY-t.y0)<=BOX_HOLD_SLOP) holdCastleInspect(t.x0,t.y0);
    // on a computer: left-click gives the order, right-click lets the men go
    else if (gesture && !gesture.multi && gesture.moved < 8 && t.btn === 2 && armySel) { selectArmy(false); toast(L('selCleared')); }
    if (touches.size === 0) gesture = null;
}
cv.addEventListener('pointerup', endPointer);
function cancelPointer(e) {
    if (!touches.delete(e.pointerId)) return;
    if (gesture?.lp) clearTimeout(gesture.lp);
    $('selbox').style.display='none';
    dragAt = null; gesture = null;
}
cv.addEventListener('pointercancel', cancelPointer);
cv.addEventListener('lostpointercapture', cancelPointer);
// Pointer capture normally returns release to the canvas. If it ends on another element, finish only that same pointer.
addEventListener('pointerup',e=>{if(e.target!==cv&&touches.has(e.pointerId)){if(gesture?.box&&gesture.boxPointer===e.pointerId)endPointer(e);else cancelPointer(e);}},true);
addEventListener('pointercancel',e=>{if(e.target!==cv&&touches.has(e.pointerId))cancelPointer(e);},true);
cv.addEventListener('wheel', (e) => { cancelAlexandriaView();cancelHattinView();takeBattleCamera();cam.dist *= Math.exp(e.deltaY * 0.0012); e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), s = 4;
    if(['w','s','a','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(k))takeBattleCamera();
    if (k === 'w' || k === 'arrowup') cam.tz -= s; if (k === 's' || k === 'arrowdown') cam.tz += s;
    if (k === 'a' || k === 'arrowleft') cam.tx -= s; if (k === 'd' || k === 'arrowright') cam.tx += s;
    if (k === 'q') cam.yaw += 0.1; if (k === 'e') cam.yaw -= 0.1;
    if (k === 'escape') cancelPlace();
    if (k === 'p' || k === ' ') { e.preventDefault(); pause(!S.paused); }
});

// ---------------------------------------------------------------- placing buildings

// A local placement map: each marker is the centre of one possible full footprint.
// A bounded, reused mesh instead of scanning and sorting the entire world on every selection.
const ZONE_RADIUS = PHONE_VIEW ? 8 : 10;
const zoneGeo = new THREE.PlaneGeometry(W.CELL * 0.84, W.CELL * 0.84); zoneGeo.rotateX(-Math.PI / 2);
const zone = new THREE.InstancedMesh(zoneGeo, new THREE.MeshBasicMaterial({ color: 0xffffff,
    transparent: true, opacity: 0.38, depthWrite: false }), (ZONE_RADIUS * 2 + 1) ** 2);
zone.name = 'placement-validity'; zone.count = 0; zone.visible = false; zone.frustumCulled = false; zone.renderOrder = 3; scene.add(zone);
const zoneMatrix = new THREE.Matrix4(), goodLand = new THREE.Color('#69e48a'), badLand = new THREE.Color('#f05046');
zone.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
let lastPlaced = null, lastWallTail=null, wallViewPick=null, suggestClock = 0, suggestAge = 0, suggestCell = '';
function viewAnchor(def, tx=cam.tx, tz=cam.tz) {
    // Nearest tile anchor for this footprint's centre, whether its width is odd or even.
    return [Math.round((tx + W.HALF) / W.CELL - def.w / 2), Math.round((tz + W.HALF) / W.CELL - def.d / 2)];
}
function adjacentRecent(i, j, def) {
    const p = lastPlaced;
    if (!p) return false;
    const [x, z] = centreOf(p.i, p.j, p.w, p.d);
    if (Math.hypot(x - cam.tx, z - cam.tz) > W.CELL * (ZONE_RADIUS - 1)) return false;
    const xTouch = i + def.w === p.i || p.i + p.w === i;
    const zTouch = j + def.d === p.j || p.j + p.d === j;
    return (xTouch && j < p.j + p.d && p.j < j + def.d) || (zTouch && i < p.i + p.w && p.i < i + def.w);
}
function placementFocus() { return placing?.guideCam && placing.guideCam===cam.goal ? cam.goal : [cam.tx,cam.tz]; }
function suggest(kind) {
    const def=DEF[kind], [tx,tz]=placementFocus(), [ci,cj]=viewAnchor(def,tx,tz), founded=[];
    // Early Training uses only the live first-plot suggestion. The wall's full plan is
    // evaluated when the player opens Automatic Perimeter, not on a building tap.
    const fast=placing.earlyTrainingSite;
    const e=kind!=='shipyard'&&!fast&&!def.line&&!def.bridge&&!PERIMETER_TOWERS.has(kind)&&(placing.guided||trainLock())?guideEnclosure():null;
    const inside=fast?fast.area:e?.inside;
    const fish=kind==='fisher'?(fast?.point||e?.plots.find(p=>p.kind==='fisher')?.base||null):null;
    zone.count = 0;
    for (let j = cj - ZONE_RADIUS; j <= cj + ZONE_RADIUS; j++) for (let i = ci - ZONE_RADIUS; i <= ci + ZONE_RADIUS; i++) {
        if (!W.inGrid(i, j)) continue;
        const [x, z] = centreOf(i, j, def.w, def.d);
        if (Math.abs(x) >= W.HALF || Math.abs(z) >= W.HALF) continue;
        if(inside&&footprintCells(i,j,def.w,def.d).some(p=>!W.inGrid(...p)||!inside.has(W.idx(...p))))continue;
        if((fast||e)&&kind==='fisher'&&(!fish||fish[0]!==i||fish[1]!==j))continue;
        const prob = playerPlaceProblem(kind,i,j,placing.moving);
        if (!prob) founded.push({ i, j, d: Math.hypot(x - tx, z - tz), recent: adjacentRecent(i, j, def) });
        const y = Math.max(W.groundHeight(x, z), W.isWater(x, z) ? W.WATER_Y : -Infinity);
        zoneMatrix.makeTranslation(x, y + 0.23, z);
        zone.setMatrixAt(zone.count, zoneMatrix);
        zone.setColorAt(zone.count++, prob ? badLand : goodLand);
    }
    zone.visible = zone.count > 0; zone.instanceMatrix.needsUpdate = true;
    if (zone.instanceColor) zone.instanceColor.needsUpdate = true;
    suggestCell = [ci, cj, pathVer, kind].join('/'); suggestAge = 0; suggestClock = 0.22;
    placing.localSpots = founded.sort((a, b) => Number(b.recent) - Number(a.recent) || a.d - b.d || a.j - b.j || a.i - b.i);
    const empty=$('place-local-empty');
    let key=placing.guideMiss?'pGuideNoSite':'pLocalEmpty', txt=null;
    // Test 226: a building that needs a resource flag (an iron mine, say) can have no valid cell anywhere near
    // the keep. Saying "no place here" leaves the player hunting; name the distance to the nearest source instead.
    if(!founded.length&&!fast&&!e&&def.need){
        const kp=S.sides[0]?.keep;
        const flag=def.need==='iron'?W.F_IRON:def.need==='clay'?W.F_CLAY:def.need==='shore'?W.F_SHORE:0;
        const src=flag&&kp?nearestFlag(kp.x,kp.z,flag):null;
        if(src){ key='pNeedFar'; txt=L(key,Math.round(Math.hypot(src[0]-kp.x,src[1]-kp.z))); }
    }
    if (empty.dataset.i18n!==key) { empty.dataset.i18n=key; empty.textContent=txt||L(key); }
    if(placing.localSpots.length) { placing.guideMiss=false; empty.hidden=true; }
    else empty.hidden=false;
}
function suggestTick(dt) {
    if (!placing || document.hidden) return;
    if (placing.chain) {
        suggestClock -= dt;
        if (suggestClock <= 0) { suggestClock = .22; refreshWallChain(); }
        return;
    }
    if (placing.kind === 'bridge' && !placing.moving) {
        suggestClock -= dt;
        if (placing.bridgeTile && suggestClock <= 0) { suggestClock = 0.22; refreshBridge(true); }
        return;
    }
    suggestClock -= dt; suggestAge += dt;
    if (suggestClock > 0) return;
    const [ci, cj] = viewAnchor(DEF[placing.kind],...placementFocus());
    if (suggestAge >= 0.72 || [ci, cj, pathVer, placing.kind].join('/') !== suggestCell) {
        suggest(placing.kind);
        // Rules can change while hovering without moving the pointer (e.g. a tree is felled).
        refreshGhost(true);
    }
}
function clearSuggest() { zone.count = 0; zone.visible = false; }
let placing = null;   // { kind, i0, j0, ghost, a: [i,j] for walls, b }
const ghostMat = new THREE.MeshStandardMaterial({ color: '#7fd07f', transparent: true, opacity: 0.55, depthWrite: false });
const badMat = new THREE.MeshStandardMaterial({ color: '#e06a5a', transparent: true, opacity: 0.55, depthWrite: false });
function ghostOf(kind) {
    const g = makeBuilding(kind, S.sides[0].style);
    g.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } });
    return g;
}
// A recommendation is a ghost, not a building. Work with the same footprint and lane rules as Build.
const RESOURCE_SITE_GUIDE = new Set(['shipyard','woodcutter','hunter','fisher','house','worship','stable','claypit','kiln','mine']);
const CITY_SITE_GROUPS=[['house','worship'],['barracks','armory','spearmaker','bowyer','smith','stable','potter'],['farm','mill','bakery','granary'],['stockpile','kiln']];
function resourceSite(kind,inside=null,reserved=null,proposed=[],preferred=null){
    if(kind==='shipyard')return findHarborPlot();
    const keep=S.sides[0]?.keep;if(!keep?.alive)return null;
    const def=DEF[kind], [ci,cj]=W.cellOf(keep.x,keep.z);
    const radius=(TEST_HOME||ADVISOR_TEST)&&W.MAP==='green'?GREEN_TEST_BUILD_REACH:CORE_BUILD_REACH;
    const reach=Math.ceil(radius/W.CELL)+1, loI=Math.max(1,ci-reach),hiI=Math.min(W.N-2,ci+reach),loJ=Math.max(1,cj-reach),hiJ=Math.min(W.N-2,cj+reach);
    const kb=riverBank(keep.x,keep.z), pass=passFor({side:0,role:'peasant'});
    // Mark a connected work area on the home bank using what a worker can actually cross.
    const seen=new Set(),queue=[];
    const open=(i,j)=>i>=loI&&i<=hiI&&j>=loJ&&j<=hiJ&&(!kb||riverBanks[W.idx(i,j)]===kb)&&pass(W.idx(i,j))>=0;
    const add=(i,j)=>{const k=W.idx(i,j);if(!seen.has(k)&&open(i,j)){seen.add(k);queue.push(k);}};
    const [ki,kj]=W.cellOf(...doorOf(keep));
    for(let step=0;step<=4&&!queue.length;step++)for(let j=kj-step;j<=kj+step;j++)for(let i=ki-step;i<=ki+step;i++)add(i,j);
    for(let n=0;n<queue.length;n++){
        const k=queue[n],i=k%W.N,j=(k/W.N)|0;
        add(i-1,j);add(i+1,j);add(i,j-1);add(i,j+1);
    }
    const connected=(x,z)=>{const [i,j]=W.cellOf(x,z),k=W.idx(i,j);return W.inGrid(i,j)&&seen.has(k)&&!reserved?.has(k);};
    const homes=S.buildings.filter(b=>b.side===0&&b.alive);
    const near=(x,z,reach)=>Math.abs(x-keep.x)<=reach&&Math.abs(z-keep.z)<=reach;
    let targets=[], limited=false;
    if(kind==='woodcutter'||kind==='hunter'){
        const wood=kind==='woodcutter',dist=wood?48:70;
        targets=(wood?W.trees:S.deer).filter(t=>(wood?t.alive&&!t.claimed:!t.dead&&!t.hunted)&&near(t.x,t.z,radius+dist)&&connected(t.x,t.z));limited=true;
    }else if(kind==='stable'){
        targets=homes.filter(b=>b.kind==='stable'||b.def.out==='horse');
        if(!targets.length)targets=homes.filter(b=>b.kind==='barracks'||b.kind==='armory');
    }else if(kind==='kiln')targets=homes.filter(b=>b.kind==='claypit'||b.kind==='stockpile');
    else if(kind==='house'||kind==='worship')targets=[keep];
    const group=CITY_SITE_GROUPS.find(row=>row.includes(kind))||[];
    const district=homes.filter(b=>group.includes(b.kind));
    const civil=homes.filter(b=>b.kind!=='campfire'&&!b.def.line&&!PERIMETER_TOWERS.has(b.kind)&&!STREET_MOUNT.has(b.kind));
    const bounds=civil.reduce((r,b)=>[Math.min(r[0],b.i0),Math.min(r[1],b.j0),Math.max(r[2],b.i0+b.def.w-1),Math.max(r[3],b.j0+b.def.d-1)],[ci,cj,ci,cj]);
    const candidates=[];
    for(let j=loJ;j<=hiJ-def.d+1;j++)for(let i=loI;i<=hiI-def.w+1;i++){
        const cells=footprintCells(i,j,def.w,def.d);
        if((inside||reserved)&&cells.some(p=>!W.inGrid(...p)||inside&&!inside.has(W.idx(...p))||reserved?.has(W.idx(...p))))continue;
        if(cityStreetRules()&&cityGapKind(kind)&&proposed.some(o=>streetEnvelope({i,j,w:def.w,d:def.d,needsGap:true},{i:o.base[0],j:o.base[1],w:DEF[o.kind].w,d:DEF[o.kind].d,needsGap:cityGapKind(o.kind)})))continue;
        const [x,z]=centreOf(i,j,def.w,def.d);
        if(!withinCastleLand(0,keep,x,z)||!connected(...doorOf({x,z,def,kind})))continue;
        const castleD=Math.hypot(x-keep.x,z-keep.z), viewD=Math.hypot(x-cam.tx,z-cam.tz);
        let d=Infinity;
        for(const t of targets)d=Math.min(d,(x-t.x)**2+(z-t.z)**2);
        if(limited&&d>=(kind==='woodcutter'?48:70)**2)continue;
        const grow=Math.max(0,bounds[0]-i,i+def.w-1-bounds[2])+Math.max(0,bounds[1]-j,j+def.d-1-bounds[3]);
        const row=[...district,keep].reduce((rank,b)=>Math.min(rank,Math.abs(i-b.i0),Math.abs(j-b.j0),Math.abs(i+def.w-b.i0-b.def.w),Math.abs(j+def.d-b.j0-b.def.d)),7);
        const together=district.length?Math.min(...district.map(b=>Math.hypot(b.x-x,b.z-z))):castleD;
        const targetScore=targets.length?Math.sqrt(d)*(limited?1.05:.72):0;
        const shoreline=kind==='shipyard'||kind==='fisher'||kind==='mine'||kind==='claypit';
        const rank=(preferred?.[0]===i&&preferred?.[1]===j?-100000:0)+targetScore+castleD*(shoreline?.31:.52)+together*.32+grow*2.6+row*2.9+viewD*.004;
        candidates.push([i,j,x,z,rank]);
    }
    candidates.sort((a,b)=>a[4]-b[4]||a[1]-b[1]||a[0]-b[0]);
    for(const [i,j,x,z] of candidates){
        if(playerPlaceProblem(kind,i,j)||!keepNearbyTroopLanes(kind,i,j))continue;
        let boatAccess=null;
        if(kind==='fisher'){
            const spot=fisherCastleShore({x,z},inside,(a,b)=>(a<i||a>=i+def.w||b<j||b>=j+def.d)&&seen.has(W.idx(a,b))&&!reserved?.has(W.idx(a,b)));
            if(!spot)continue;
            boatAccess={shore:W.cellOf(...spot.slice(0,2)),water:W.cellOf(...spot.slice(2,4))};
        }
        return [i,j,x,z,boatAccess];
    }
    return null;
}
// Compute one jointly non-overlapping set, not independent markers competing for one tile.
const CASTLE_GUIDE_PLAN=['fisher','claypit','mine','woodcutter','hunter','farm','barracks','armory','spearmaker','bowyer','smith','stable','potter','kiln','mill','bakery','worship','house','house'];
let guideModelMemo=null;
const GREEN_TRAINING_PERIMETER=Object.freeze({left:45,right:81,top:127,bottom:164});
let earlyTrainingAreaCache=null;
function earlyTrainingSite(kind,fromBuildCard){
    const d=DEF[kind],j=autoPerimeterJournal;
    if(!fromBuildCard||!trainLock()||goalI>=FIRST_WALL_GOAL||d.line||d.bridge||d.cat==='castle'&&kind!=='house'||!autoMode()||j&&['active','finished'].includes(j.status)||S.buildings.some(v=>v.side===0&&v.alive&&(v.kind==='wall'||v.kind==='gate')))return null;
    const keep=S.sides[0].keep,b=GREEN_TRAINING_PERIMETER;
    // The stock map has an intended training district. Do not reuse its coordinates
    // for a different saved castle. A committed perimeter always uses its real rim.
    const inCore=([i,k])=>i>b.left+1&&i<b.right-1&&k>b.top+1&&k<b.bottom-1;
    if(W.MAP!=='green'||!keep?.alive||!keep.cells.every(inCore)||!inCore(W.cellOf(...doorOf(keep))))return null;
    if(!earlyTrainingAreaCache){
        earlyTrainingAreaCache=new Set();
        for(let z=b.top+2;z<b.bottom-1;z++)for(let i=b.left+2;i<b.right-1;i++)earlyTrainingAreaCache.add(W.idx(i,z));
    }
    return {area:earlyTrainingAreaCache,point:null};
}
function previewSuggestedSite(kind,fast){
    if(!fast)return guidedResourceSite(kind);
    // Uses the same footprint, resource, connected-door and troop-lane checks as
    // the full planner, but finds one site rather than planning all future buildings.
    return fast.point=resourceSite(kind,fast.area);
}
function plannedBuildingSites(inside=null,blocked=[],preference=[]){
    const reserve=new Set(blocked.map(p=>W.idx(...p))), needs=new Map(), out=[];
    for(const kind of CASTLE_GUIDE_PLAN)needs.set(kind,(needs.get(kind)||0)+1);
    for(const kind of CASTLE_GUIDE_PLAN){
        const total=needs.get(kind)||0;if(!total||count(kind)+out.filter(p=>p.kind===kind).length>=total)continue;
        const preferred=preference.filter(p=>p[0]===kind)[out.filter(p=>p.kind===kind).length];
        const p=resourceSite(kind,inside,reserve,out,preferred?.slice(1));if(!p)continue;
        const d=DEF[kind],cells=footprintCells(p[0],p[1],d.w,d.d);
        const door=W.cellOf(...doorOf({x:p[2],z:p[3],def:d,kind}));
        cells.forEach(q=>reserve.add(W.idx(...q)));reserve.add(W.idx(...door));
        if(p[4])reserve.add(W.idx(...p[4].shore));
        out.push({kind,base:p.slice(0,2),cells,door,shore:p[4]?.shore,water:p[4]?.water,point:p});
    }
    return out;
}
function autoGuideModel(){
    const world=autoGround();world.transientUnits=true;
    // Test 228: the training's proven ring was given only to the training, so the same castle in a normal game
    // got «no safe place for the full wall». Any castle whose keep sits in that district gets the same ring.
    {const b=GREEN_TRAINING_PERIMETER,kp=S.sides[0]?.keep;
     if(W.MAP==='green'&&kp?.cells?.every(([i,k])=>i>b.left+1&&i<b.right-1&&k>b.top+1&&k<b.bottom-1))world.referenceBounds=b;}
    if(!classicTraining()&&!TEST_HOME&&!ONCASTLE){
        const full=enginePreview({...world,full:true});
        if(full.initial?.ok)return full;
        // A castle with no verified pair of gates must still get a wall instead of a dead end.
        const plain=enginePreview({...world,full:false});
        if(plain.initial?.ok)return {...plain,reduced:true};
        return full;
    }
    const broad=plannedBuildingSites();
    const envelope=enginePreview({...world,full:true});
    if(!envelope.initial.ok)return envelope;
    const blockedFor=p=>[...p.gates.flatMap(g=>[...g.cells,g.link.near,g.link.far]),...p.towers.flatMap(t=>t.cells)];
    const decorate=plan=>{
        if(!plan.ok)return plan;
        const inside=sealedInterior(plan.edge,W.N);
        if(!inside)return {ok:false,reason:'invalid-seal',bounds:plan.bounds};
        const blocked=blockedFor(plan), fit=plannedBuildingSites(inside,blocked), accepted=[];
        for(const p of fit){if(auditGroundedDraft(world,{...plan,protectedPlots:[...accepted,p]}).ok)accepted.push(p);}
        return {...plan,protectedPlots:accepted,navalPlot:accepted.some(p=>p.kind==='shipyard'),missingShore:!count('shipyard')&&!accepted.some(p=>p.kind==='shipyard')};
    };
    const base=decorate(envelope.initial), missing=broad.filter(p=>!base.protectedPlots.some(o=>o.kind===p.kind));
    const candidates=[{plan:base,engine:envelope}];
    // Nearby constrained sites must not push the whole plan out of build range. Try the few
    // irreplaceable locations separately, then validate the complete inside set on that outline.
    for(const desired of missing.filter(o=>o.kind==='shipyard'||o.kind==='mine'||o.kind==='claypit').slice(0,2)){
        const engine=enginePreview({...world,protectedPlots:[desired],full:true});
        if(engine.initial.ok){const plan=decorate(engine.initial);if(plan.ok)candidates.push({plan,engine});}
    }
    const rank=p=>p.protectedPlots.length;
    const {plan,engine}=candidates.sort((a,b)=>Number(b.plan.navalPlot)-Number(a.plan.navalPlot)||rank(b.plan)-rank(a.plan)||b.plan.usable-a.plan.usable)[0];
    return {...engine,initial:plan,replan:(...args)=>decorate(engine.replan(...args))};
}

function guideEnclosure(){
    if(!autoMode()||!classicTraining()&&!TEST_HOME&&!ONCASTLE)return null;
    const j=autoPerimeterJournal, fixed=j&&['active','finished'].includes(j.status)&&j.edge;
    const stamp=[pathVer,S.buildings.length,fixed?j.edge.length:0,fixed?j.status:'preview'].join(':');
    if(guideModelMemo?.stamp===stamp&&guideModelMemo.journal===j)return guideModelMemo;
    let inside,plots;
    if(fixed){
        inside=sealedInterior(j.edge,W.N);
        const blocked=[...(j.ops||[]).filter(o=>o.kind==='gate'||PERIMETER_TOWERS.has(o.kind)).flatMap(o=>footprintCells(...o.base,DEF[o.kind].w,DEF[o.kind].d)),...(j.gates||[]).flatMap(g=>[g.link.near,g.link.far])];
        if(inside){
            const preferred=Array.isArray(j.suggested)?j.suggested.slice(0,CASTLE_GUIDE_PLAN.length).filter(p=>Array.isArray(p)&&p.length===3&&CASTLE_GUIDE_PLAN.includes(p[0])&&p.slice(1).every(Number.isInteger)&&W.inGrid(p[1],p[2])):[];
            const raw=plannedBuildingSites(inside,blocked,preferred);
            if(j.status==='active'){plots=raw;}
            else{
                const world=autoGround();plots=[];
                for(const p of raw){
                    const all=[...plots,p], solid=new Set(all.flatMap(o=>o.cells).map(q=>W.idx(...q))),start=W.idx(...world.root), seen=new Set([start]), todo=[world.root];
                    for(let n=0;n<todo.length;n++)for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
                        const [i,jj]=todo[n],next=[i+di,jj+dj],k=W.idx(...next);
                        if(W.inGrid(...next)&&!seen.has(k)&&!solid.has(k)&&world.pass(k)>=0){seen.add(k);todo.push(next);}
                    }
                    if([...world.entrances,...all.flatMap(o=>[o.door,...(o.shore?[o.shore]:[])])].every(q=>seen.has(W.idx(...q))))plots.push(p);
                }
            }
        }
    }else{
        const plan=autoGuideModel().initial;
        if(plan?.ok){inside=sealedInterior(plan.edge,W.N);plots=plan.protectedPlots;}
    }
    return guideModelMemo={stamp,journal:j,inside:inside||new Set(),plots:plots||[]};
}
// Test 228: a clay pit, mine, hunter or fisher kept its spot only on the training land. Once a wall stood, only the
// plots planned inside the wall were offered (clay outside the wall: no spot), and a source beyond the usual reach
// or across the river was never offered. Now: the walled plot if there is one, else the usual search, else the
// nearest legal spot beside the nearest source of that resource, on any land.
function guidedResourceSite(kind){
    if(kind==='shipyard')return findHarborPlot();
    const e=guideEnclosure();
    return (e&&e.plots.find(p=>p.kind===kind)?.point)||resourceSite(kind)||resourceSiteAnywhere(kind);
}
function resourceSiteAnywhere(kind){
    const def=DEF[kind],kp=S.sides[0]?.keep;if(!def||!kp?.alive)return null;
    let src=null;
    if(def.need==='clay')src=nearestFlag(kp.x,kp.z,W.F_CLAY);
    else if(def.need==='iron')src=nearestFlag(kp.x,kp.z,W.F_IRON);
    else if(def.need==='shore')src=nearestFlag(kp.x,kp.z,W.F_SHORE);
    else if(kind==='hunter'){const d=S.deer.filter(t=>!t.dead).sort((a,b)=>Math.hypot(a.x-kp.x,a.z-kp.z)-Math.hypot(b.x-kp.x,b.z-kp.z))[0];if(d)src=[d.x,d.z];}
    else if(kind==='woodcutter'){const t=W.trees.filter(t=>t.alive&&!t.claimed).sort((a,b)=>Math.hypot(a.x-kp.x,a.z-kp.z)-Math.hypot(b.x-kp.x,b.z-kp.z))[0];if(t)src=[t.x,t.z];}
    if(!src)return null;
    const [si,sj]=W.cellOf(...src);let best=null,bd=1e9;
    for(let r=0;r<=14&&!best;r++)for(let j=sj-r;j<=sj+r;j++)for(let i=si-r;i<=si+r;i++){
        if(Math.max(Math.abs(i-si),Math.abs(j-sj))!==r||!W.inGrid(i,j)||!W.inGrid(i+def.w-1,j+def.d-1))continue;
        if(playerPlaceProblem(kind,i,j))continue;
        const [x,z]=centreOf(i,j,def.w,def.d),d=Math.hypot(x-kp.x,z-kp.z);
        if(d<bd){bd=d;best=[i,j,x,z];}
    }
    return best;
}
function useSuggestedSite(found){
    const [i,j,x,z]=found;
    placing.pinned=true;placing.i0=i;placing.j0=j;placing.snapAim=null;placing.specialAdvice=found[4]||null;
    placing.guideCam=cam.goal=[x,z,Math.min(55,cam.dist)];
}
$('suggested-site').onclick=()=>{
    if(!placing?.guided||placing.moving)return;
    const found=previewSuggestedSite(placing.kind,placing.earlyTrainingSite);
    if(!found){$('suggested-site').hidden=true;toast(L('pGuideNoSite'),true);return;}
    useSuggestedSite(found);suggest(placing.kind);refreshGhost();snapGhostPreview();
};
function startPlace(kind, fromBuildCard=false, afterBuild=false) {
    cancelPlace();
    const def = DEF[kind];
    const view=cam.goal||[cam.tx,cam.tz], moved=kind==='wall'&&fromBuildCard&&wallViewPick&&
        Math.hypot(view[0]-wallViewPick[0],view[1]-wallViewPick[1])<=W.CELL;
    placing = { kind, ghosts: [], cells: [], useWallTail:fromBuildCard||afterBuild,
        wallView:moved?wallViewPick:null };
    wallViewPick=null;
    cam.goal = null;
    if(cine)cineOff();
    [placing.i0, placing.j0] = viewAnchor(def);
    $('place-legend').hidden = !!def.bridge;
    // Test 229: inside an online match (mode=raid) the guide was off, so a clay pit landed wherever the camera was
    placing.guided=fromBuildCard&&(RESOURCE_SITE_GUIDE.has(kind)||CASTLE_GUIDE_PLAN.includes(kind)&&autoMode())&&!S.qb&&(!S.raid||ONCASTLE||S.raid?.testGuest===true);
    const guidedTraining=fromBuildCard&&trainLock()&&!def.line&&!def.bridge;
    placing.earlyTrainingSite=earlyTrainingSite(kind,fromBuildCard);
    const found=placing.guided||guidedTraining?previewSuggestedSite(kind,placing.earlyTrainingSite):null;
    $('suggested-site').hidden=!found||!placing.guided;
    if(found)useSuggestedSite(found);
    else if(placing.guided||guidedTraining)placing.guideMiss=true;
    // Test 222: the defence lessons put the piece where the lesson means it: on the wall, or over the nearest water
    const lessonGoal=trainLock()&&GOALS[goalI]&&DEFENCE_LESSONS.has(GOALS[goalI].key)?GOALS[goalI]:null;
    if(lessonGoal&&fromBuildCard&&kind!=='bridge'&&goKind(lessonGoal)===kind){const spot=lessonWallSpot(kind);if(spot){useSuggestedSite(spot);placing.guideMiss=false;}}
    if (!def.bridge) suggest(kind); else $('place-local-empty').hidden = true;
    if(lessonGoal&&kind==='bridge'){const t=lessonBridgeTile();if(t){placing.bridgeTile=t;placing.pinned=true;const [x,z]=W.cellCenter(...t);placing.guideCam=cam.goal=[x,z,Math.min(55,cam.dist)];refreshBridge();}}
    const near = placing.localSpots?.[0];
    if (!found && near) { placing.i0 = near.i; placing.j0 = near.j; }
    $('place').classList.add('on');
    $('place').classList.toggle('compact-wall',kind==='wall');
    $('wall-detail').hidden=true;
    $('wall-detail').open=false;
    $('wall-long-help').textContent=kind==='wall'?infoOf(kind):'';
    $('place-scroll').scrollTop=0;
    $('place-name').textContent = bn(kind);
    $('place-cost').textContent = buildCostText(def.cost) + (def.line ? L('perPiece') : '');
    $('place-info').textContent = infoOf(kind);
    $('place-hint').textContent = def.line ? L('pWallStart') : L(guidedTraining?'pCoachPan':placing.guided||coarsePlacement() ? 'pTouchChoose' : 'pDrag');
    arrow.visible = true; foot.visible = true;
    if (def.line) placing.wallStart = null;
    $('wallpad').style.display = def.line && !def.bridge ? '' : 'none';
    $('wall-chain-open').hidden = kind !== 'wall' || !matchMedia('(any-pointer: coarse)').matches;
    $('wall-chain').hidden = true;
    if (def.line && !def.bridge) wallDefault();
    if(trainLock()&&GOALS[goalI]?.key==='g9'&&fromBuildCard&&kind==='wall')placing.trainingManualWall=true;
    if (coachOn && GOALS[goalI]?.key==='g9' && fromBuildCard && (kind==='wall'||PERIMETER_TOWERS.has(kind)) && !(kind==='wall' && placing.resumeTail)) coachDefenseSpot(false);
    if (def.bridge) {
        $('place-hint').textContent = L(matchMedia('(pointer: coarse)').matches ? 'pBridgeHint' : 'pBridgeHintPC'); arrow.visible = false; foot.visible = false;
    }
    hidePanels();
    refreshGhost();
    if(kind==='wall')frameWallDraft();
    else snapGhostPreview();
    paintDefenseGuide();
}
function snapGhostPreview(){
    if(!placing||DEF[placing.kind].line||DEF[placing.kind].bridge||!placing.ghosts[0])return;
    const v=placing.ghosts[0].position.copy(ghostAim);
    arrow.position.set(v.x,v.y+ghostTop+1.4,v.z);foot.position.set(v.x,v.y+.12,v.z);
}
function frameWallDraft(){
    const pts=placing?.spots;if(placing?.kind!=='wall'||pts?.length===0||!pts)return;
    const a=W.cellCenter(...pts[0]),b=W.cellCenter(...pts.at(-1));
    const dx=b[0]-a[0],dz=b[1]-a[1],s=Math.sin(cam.yaw),c=Math.cos(cam.yaw);
    const width=Math.abs(dx*c-dz*s)+W.CELL*3;
    const scale=2*Math.tan(Math.PI*camera.fov/360)*Math.max(.3,camera.aspect);
    const panel=$('place').getBoundingClientRect(),mobile=matchMedia('(any-pointer: coarse)').matches;
    const left=mobile&&panel.width?Math.min(innerWidth*.78,panel.right+12):innerWidth*.16;
    const right=innerWidth-(mobile?44:16),area=Math.max(.20,(right-left)/innerWidth);
    const need=width/(scale*area)+Math.abs(dx*s+dz*c)*.38;
    const distance=Math.min(MAX_DIST,Math.max(cam.dist,need));
    const shift=mobile&&panel.width?((left+right)/(2*innerWidth)-.5)*scale*distance:0;
    placing.guideCam=cam.goal=[(a[0]+b[0])/2-shift*c,(a[1]+b[1])/2+shift*s,distance];
}
// a wall is laid out at once: it carries on from the last piece he built (or starts where he is looking),
// six pieces long, and the arrows shift it, stretch it, shorten it or turn it until it sits right
// This is a client-side preview default. It never moves a real wall or changes save/server data.
const ownWallTail=b=>b?.alive&&b.side===0&&(b.kind==='wall'||b.kind==='gate')&&b.cells.every(([i,j])=>W.occ[W.idx(i,j)]===b.id);
function storeWallTail(b,dir,end){if(ownWallTail(b))lastWallTail={b,dir:dir.slice(),end:end.slice()};}
function readWallTail(){
    if(ownWallTail(lastWallTail?.b))return lastWallTail;
    const b=S.buildings.findLast(ownWallTail);if(!b)return null;
    const a=[];
    const note=(i,j,dx,dz)=>{if(!W.inGrid(i,j))return;const q=byId.get(W.occ[W.idx(i,j)]);if(q?.id<b.id&&ownWallTail(q))a.push({q,dir:[dx,dz],i,j});};
    const xAxis=b.kind==='wall'||Math.abs(Math.sin(b.mesh.rotation.y))<.5, zAxis=b.kind==='wall'||!xAxis;
    if(xAxis)for(let j=b.j0;j<b.j0+b.def.d;j++){note(b.i0-1,j,1,0);note(b.i0+b.def.w,j,-1,0);}
    if(zAxis)for(let i=b.i0;i<b.i0+b.def.w;i++){note(i,b.j0-1,0,1);note(i,b.j0+b.def.d,0,-1);}
    a.sort((x,y)=>y.q.id-x.q.id);
    const prev=a[0],sd=screenDir('right');
    const dir=prev?.dir||(b.kind==='wall'?sd:xAxis?[sd[0]||1,0]:[0,sd[1]||1]);
    const [dx,dz]=dir;
    const end=[dx>0?b.i0+b.def.w-1:dx<0?b.i0:prev?.i??b.i0,dz>0?b.j0+b.def.d-1:dz<0?b.j0:prev?.j??b.j0];
    storeWallTail(b,dir,end);return lastWallTail;
}
// Only deliberate camera movement or an explicit nearby tap may replace the stale tail.
// Use occupied cells on our own wall/gate, and begin on an adjacent legal cell facing the pick.
function wallFaceNear(x,z,radius) {
    const [i,j]=viewAnchor(DEF.wall,x,z), step=Math.ceil(radius), d=W.CELL;
    const right=screenDir('right'),down=screenDir('down');
    const dirs=[right,down,[-right[0],-right[1]],[-down[0],-down[1]]];
    let best=null;
    for(let b=j-step;b<=j+step;b++)for(let a=i-step;a<=i+step;a++){
        if(!W.inGrid(a,b))continue;
        const q=byId.get(W.occ[W.idx(a,b)]);
        if(!ownWallTail(q))continue;
        const [ax,az]=W.cellCenter(a,b), anchorD=((ax-x)**2+(az-z)**2)/d**2;
        if(anchorD>radius**2)continue;
        for(const dir of dirs){
            const [di,dj]=dir,start=[a+di,b+dj];
            if(!W.inGrid(...start)||placeProblem(0,'wall',...start))continue;
            const [sx,sz]=W.cellCenter(...start), startD=((sx-x)**2+(sz-z)**2)/d**2;
            // The occupied face and the adjacent free start both matter, especially at corners.
            const score=startD+.36*anchorD;
            if(!best||score<best.score-1e-6)best={b:q,end:[a,b],start,dir,score};
        }
    }
    return best;
}
function wallRun([i,j],[di,dj],limit) {
    let n=0;
    while(n<limit&&W.inGrid(i+di*n,j+dj*n)&&!placeProblem(0,'wall',i+di*n,j+dj*n))n++;
    return n;
}
function previewWallFace(face,len) {
    const {start,dir}=face;
    placing.wallStart=start.slice();
    placing.i0=start[0]+dir[0]*(len-1);placing.j0=start[1]+dir[1]*(len-1);
    placing.pinned=true;placing.resumeTail=true;placing.wallFace=face;
    $('place-hint').textContent=L('pWallPicked');
}
// A ground tap is a specific tile choice, not a request to score nearby legal tiles.
function selectWallStart(x,z){
    const [i,j]=W.cellOf(x,z);
    if(!W.inGrid(i,j))return null;
    const tile=byId.get(W.occ[W.idx(i,j)]);
    if(ownWallTail(tile))return null; // tapping the built wall still uses its adjacent face
    const [cx,cz]=W.cellCenter(i,j),radius=3.25;
    for(let b=j-3;b<=j+3;b++)for(let a=i-3;a<=i+3;a++){
        if(!W.inGrid(a,b)||(a-i)**2+(b-j)**2>radius**2)continue;
        if(ownWallTail(byId.get(W.occ[W.idx(a,b)])))return [i,j,cx,cz];
    }
    return null;
}
function retargetWall(x,z,radius,tapped=false) {
    if(placing?.kind!=='wall'||placing.moving||placing.chain?.gateOn)return false;
    const c=placing.chain, first=placing.spots?.[0];
    if(!tapped&&(c?.exactStart||placing.wallExactStart))return false;
    const tile=tapped&&selectWallStart(x,z);
    if(tile){
        const [i,j,cx,cz]=tile,face=wallFaceNear(cx,cz,2.65);
        const matches=face?.start[0]===i&&face.start[1]===j;
        const keepsHeading=c?.exactStart||placing.wallExactStart;
        const dir=keepsHeading?(c?.dir||placing.wallExactStart.dir):matches?face.dir:c?.dir||placing.wallFace?.dir||screenDir('right');
        if(c){
            Object.assign(c,{last:null,anchor:null,seed:[[i,j]],dir,turn:'straight',exactStart:true,wallEdited:true,retargeted:true});
            refreshWallChain();
        }else{
            const len=Math.max(1,placing.spots?.length||1);
            placing.wallExactStart={dir};placing.wallFace=null;placing.wallStart=[i,j];placing.pinned=true;placing.resumeTail=true;placing.guideCam=null;
            placing.i0=i+dir[0]*(len-1);placing.j0=j+dir[1]*(len-1);
            $('place-hint').textContent=L('pWallExact');refreshGhost();paintDefenseGuide();
        }
        return true;
    }
    const face=wallFaceNear(x,z,radius);
    if(!face)return false;
    if(tapped){if(c)c.exactStart=false;placing.wallExactStart=null;}
    if(!tapped&&first?.[0]===face.start[0]&&first[1]===face.start[1])return true;
    if(c){
        // Keep the number of unbuilt pieces; nothing moves or spends until Build is pressed.
        c.last=face.b;c.anchor=face.end;c.dir=face.dir;c.turn='straight';c.seed=[];
        c.wallEdited=true;c.retargeted=true;
        refreshWallChain();
    }else{
        previewWallFace(face,Math.max(1,placing.spots?.length||1));
        placing.guideCam=null;refreshGhost();paintDefenseGuide();
    }
    return true;
}
function wallViewChanged(x,z){
    wallViewPick=[x,z];
    if(placing?.kind==='wall'){
        retargetWall(x,z,3.75);
        wallViewPick=null;
    }
}
function wallDefault() {
    const kind = placing.kind, lw = S.lastLine && S.lastLine[kind], here = viewAnchor(DEF[kind]);
    const long = (a,dir) => wallRun(a,dir,6);
    if(kind==='wall'&&placing.wallView){
        const face=wallFaceNear(...placing.wallView,3.75);
        if(face){previewWallFace(face,long(face.start,face.dir));return;}
    }
    if(kind==='wall'&&placing.useWallTail){
        const tail=readWallTail();
        if(tail){
            const [dx,dz]=tail.dir,[ei,ej]=tail.end,a=[ei+dx,ej+dz];
            const n=Math.max(0,long(a,tail.dir)-1);
            placing.wallStart=a;placing.i0=a[0]+dx*n;placing.j0=a[1]+dz*n;placing.pinned=true;placing.resumeTail=true;
            placing.wallFace={...tail,start:a.slice()};
            const [x,z]=W.cellCenter(a[0],a[1]);
            if(Math.hypot(x-cam.tx,z-cam.tz)>cam.dist*.38){placing.guideCam=cam.goal=[x,z,Math.min(cam.dist,70)];suggest(kind);}
            $('place-hint').textContent=L('pWallTail');return;
        }
    }
    const right = screenDir('right'), down = screenDir('down');
    const options = [right, down, [-right[0], -right[1]], [-down[0], -down[1]]];
    let a = null, dir = null, n = 0, continuation = false;
    if (lw) {
        const [ei, ej] = lw.end;
        if (Math.max(Math.abs(ei - here[0]), Math.abs(ej - here[1])) <= ZONE_RADIUS - 2) {
            for (const d of [lw.dir, [lw.dir[1], -lw.dir[0]], [-lw.dir[1], lw.dir[0]]]) {
                const c = [ei + d[0], ej + d[1]], len = long(c, d);
                if (len) { a = c; dir = d; n = len; continuation = true; break; }
            }
        }
    }
    if (!a) {
        const near = placing.localSpots[0];
        a = near ? [near.i, near.j] : here;
        for (const d of options) { const len = long(a, d); if (len > n) { dir = d; n = len; } }
    }
    const d = dir || right, len = Math.max(0, n - 1);
    placing.wallStart = a; placing.i0 = a[0] + d[0] * len; placing.j0 = a[1] + d[1] * len; placing.pinned = true;
    $('place-hint').textContent = L(continuation ? 'pWallCont' : 'pWallPad');
}
// the grid direction that looks like up/down/left/right on the screen from where the camera stands
function screenDir(which) {
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    let [x, z] = which === 'up' ? [fx, fz] : which === 'down' ? [-fx, -fz] : which === 'right' ? [-fz, fx] : [fz, -fx];
    return Math.abs(x) >= Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)];
}
function wallNudge(cmd) {
    if (!placing || !DEF[placing.kind].line) return;
    if (!placing.wallStart) wallDefault();
    const a = placing.wallStart, b = [placing.i0, placing.j0];
    if(['left','right','up','down','turn'].includes(cmd))placing.wallFace=null;
    if(['left','right','up','down'].includes(cmd))placing.wallExactStart=null;
    if(['left','right','up','down'].includes(cmd))placing.resumeTail=false;
    const len = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    const dir = len ? [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])] : placing.wallExactStart?.dir||screenDir('right');
    if (['up', 'down', 'left', 'right'].includes(cmd)) {
        const [di, dj] = screenDir(cmd);
        a[0] += di; a[1] += dj; placing.i0 += di; placing.j0 += dj;
    } else if (cmd === 'longer' && len < 40) { placing.i0 += dir[0]; placing.j0 += dir[1]; }
    else if (cmd === 'shorter' && len > 0) { placing.i0 -= dir[0]; placing.j0 -= dir[1]; }
    else if (cmd === 'turn') { const nd = [-dir[1], dir[0]]; if(placing.wallExactStart)placing.wallExactStart.dir=nd; placing.i0 = a[0] + nd[0] * len; placing.j0 = a[1] + nd[1] * len; }
    placing.pinned = true;
    refreshGhost();
}
document.querySelectorAll('#wallpad [data-wn]').forEach(b => b.onclick = () => wallNudge(b.dataset.wn));
function cancelPlace() {
    if (!placing) return;
    if(placing.trainingManualWall)tut.wallManualSeen=true;
    if (placing.moving && !placing.moved) for (const [i, j] of placing.moving.cells) W.occ[W.idx(i, j)] = placing.moving.id;
    for (const g of placing.ghosts) killGhost(g);
    if(placing.guideCam && cam.goal===placing.guideCam)cam.goal=null;
    if(placing.chain&&wallChainVisual){wallChainVisual.visible=false;wallChainVisual.count=0;}
    if(placing.chain?.gateGhost)killGhost(placing.chain.gateGhost);
    placing = null; dragAt = null;
    $('place-ok').dataset.i18n = 'buildHere'; $('place-ok').textContent=L('buildHere');
    arrow.visible = false; foot.visible = false;
    clearSuggest();
    $('place-why').classList.remove('bridge-valid');
    $('wall-chain').hidden = true;
    $('wall-chain-open').hidden = true;
    $('defense-spot').hidden = true;$('defense-preview-auto').hidden=true;$('suggested-site').hidden=true;
    $('place-no').dataset.i18n = 'cancel'; $('place-no').textContent = L('cancel');
    $('place-legend').hidden = false;
    $('place').classList.remove('on','wall-chain-mode','defense-coach','compact-wall');
    $('wall-detail').hidden=true;$('wall-detail').open=false;
    $('place-scroll').scrollTop=0;
}
// the golden arrow and the footprint that follow the building being placed
const arrow = new THREE.Group();
{
    const gold = new THREE.MeshStandardMaterial({ color: '#f2c94c', emissive: '#7a5410', roughness: 0.4, metalness: 0.3 });
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 16), gold); head.rotation.x = Math.PI; head.position.y = 0.65;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.5, 12), gold); shaft.position.y = 2.0;
    arrow.add(head, shaft); arrow.visible = false; scene.add(arrow);
}
const footMat = new THREE.MeshBasicMaterial({ color: '#7fe07f', transparent: true, opacity: 0.32, depthWrite: false });
const foot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), footMat);
foot.rotation.x = -Math.PI / 2; foot.visible = false; foot.renderOrder = 3; scene.add(foot);
const ghostAim = new THREE.Vector3();
let ghostTop = 4;
// ghosts are throwaway: free their GPU buffers when they leave the scene, or a long wall drag
// exhausts the context (white screen). Ghost geometries are made fresh per ghost; materials are shared.
function killGhost(g) { scene.remove(g); g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
function bridgePlan(i, j) {
    const wet = (a, b) => {
        if (!W.inGrid(a, b)) return false;
        const k = W.idx(a, b), ob = byId.get(W.occ[k]);
        return !!(W.flags[k] & (W.F_WATER | W.F_FORD)) || !!(ob?.alive && ob.def.moat);
    };
    const land = (a, b) => {
        if (!W.inGrid(a, b) || wet(a, b)) return false;
        const k = W.idx(a, b), ob = byId.get(W.occ[k]);
        return !(W.flags[k] & (W.F_EDGE | W.F_TREE)) && !(ob?.alive) && !W.isWater(...W.cellCenter(a,b));
    };
    if (!wet(i, j)) return { why: 'pBridgeLand' };
    const [tx,tz] = W.cellCenter(i,j);
    const river = W.CFG.river && Math.abs(tz - W.riverZ(tx)) < 8 && !!(W.flags[W.idx(i,j)] & (W.F_WATER | W.F_FORD));
    const options = [];
    let blocked = false;
    for (let axis = 0; axis <= 1; axis++) {
        const ix = axis === 0 ? 1 : 0, iz = axis === 1 ? 1 : 0;
        let a = 0, b = 0;
        while (a > -20 && wet(i + (a-1)*ix, j + (a-1)*iz)) a--;
        while (b < 20 && wet(i + (b+1)*ix, j + (b+1)*iz)) b++;
        if (b-a+1 > 20 || !land(i+(a-1)*ix,j+(a-1)*iz) || !land(i+(b+1)*ix,j+(b+1)*iz)) continue;
        if (river && riverBank(...W.cellCenter(i+(a-1)*ix,j+(a-1)*iz)) === riverBank(...W.cellCenter(i+(b+1)*ix,j+(b+1)*iz))) continue;
        const spots = Array.from({length:b-a+1}, (_, q) => [i+(a+q)*ix, j+(a+q)*iz]);
        if (spots.some(([u,v]) => placeProblem(0, 'bridge', u, v))) { blocked = true; continue; }
        options.push({ axis, spots });
    }
    options.sort((a, b) => a.spots.length - b.spots.length || a.axis - b.axis);
    return options[0] || { why: blocked ? 'pBridgeBlocked' : 'pBridgeBanks' };
}
const bridgeGoodGhost = new THREE.MeshBasicMaterial({ color: '#82f5a2', transparent: true, opacity: .78, depthWrite: false });
const bridgeBadGhost = new THREE.MeshBasicMaterial({ color: '#fb907e', transparent: true, opacity: .65, depthWrite: false });
function refreshBridge(revalidate = false) {
    const tile = placing.bridgeTile, plan = tile ? bridgePlan(...tile) : null;
    const spots = plan?.spots || (tile ? [tile] : []);
    const mark = JSON.stringify([plan?.axis, !!plan?.spots, spots]);
    if (mark !== placing.bridgeMark) {
        for (const g of placing.ghosts) killGhost(g);
        placing.ghosts = [];
        for (const [index, [i,j]] of spots.entries()) {
            const g = ghostOf('bridge'), [x,z] = W.cellCenter(i,j);
            g.position.set(x, Math.max(W.WATER_Y + .12, W.groundHeight(x,z)), z);
            g.rotation.y = plan?.axis === 0 ? Math.PI/2 : 0;
            g.traverse(o => {
                if (o.isMesh) { o.material = plan?.spots ? bridgeGoodGhost : bridgeBadGhost; o.renderOrder = 3; }
                if (o.name === 'bridge-ramp-in') o.visible = !!plan?.spots && index === 0;
                if (o.name === 'bridge-ramp-out') o.visible = !!plan?.spots && index === spots.length-1;
            });
            scene.add(g); placing.ghosts.push(g);
        }
        placing.bridgeMark = mark;
    }
    placing.spots = plan?.spots || [];
    const total = placing.spots.length;
    const afford = total && canBuild(DEF.bridge.cost, total);
    $('place-cost').textContent = total ? costText(Object.fromEntries(Object.entries(DEF.bridge.cost).map(([k,v]) => [k,v*total]))) : costText(DEF.bridge.cost) + L('perPiece');
    $('place-ok').disabled = !afford;
    $('place-why').classList.toggle('bridge-valid', !!afford);
    $('place-why').textContent = !tile ? '' : plan?.why ? L(plan.why) : !afford ? L('pNoRes') : L('pBridgePieces', total);
}
function buildBridge() {
    if (!placing.bridgeTile) return;
    const plan = bridgePlan(...placing.bridgeTile), n = plan.spots?.length || 0;
    if (!n || !canBuild(DEF.bridge.cost, n)) { refreshBridge(); return; }
    const key = 'bridge/' + plan.axis + '/' + plan.spots[0].join('/') + '/' + n + '/' + S.nextId + '/' + Math.round(S.t*1000);
    for (const [index,[i,j]] of plan.spots.entries()) {
        payBuild(DEF.bridge.cost);
        const b = addBuilding(0, 'bridge', i, j);
        setBridgePart(b, [key,index,n,plan.axis,0,0]);
        b.mesh.scale.y = 0.02;
    }
    if(!capturePractice&&!ADVISOR_TEST&&!classicTraining())PR.event('built'); cancelPlace(); refreshBar(); fillMenu();
}
// Keep the original draft. A new section, once built, anchors to its actual last wall tile.
let wallChainVisual=null;
const wallChainMatrix=new THREE.Matrix4(), wallChainGood=new THREE.Color('#82f5a2'), wallChainBad=new THREE.Color('#fb907e');
function chainVisual(){
    if(wallChainVisual)return wallChainVisual;
    // One low-poly crenellated mesh batch for the entire draft instead of creating one model per tile per edit.
    const blocks=[new THREE.BoxGeometry(2.02,4.45,1.8).translate(0,2.225,0)];
    for(const x of [-.73,0,.73])for(const z of [-.68,.68])blocks.push(new THREE.BoxGeometry(.43,.55,.43).translate(x,4.72,z));
    const geo=mergeGeometries(blocks);for(const part of blocks)part.dispose();
    // Storage for a legacy prefix and one complete straight continuation across the grid. Not a build limit.
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.67,depthWrite:false}),W.N*2);
    mesh.name='wall-chain-preview';mesh.count=0;mesh.visible=false;mesh.renderOrder=3;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);wallChainVisual=mesh;return mesh;
}
function startWallChain() {
    if (!placing || placing.kind !== 'wall' || placing.moving || placing.chain) return;
    const seed=(placing.spots?.length ? placing.spots : [[placing.i0,placing.j0]]).map(a=>a.slice());
    const last=seed.at(-1), prev=seed.at(-2);
    const f=placing.wallFace;
    const dir=prev ? [last[0]-prev[0],last[1]-prev[1]] : f?.dir||(placing.resumeTail?readWallTail()?.dir:null)||screenDir('right');
    placing.chain={seed,last:null,dir,turn:'straight',len:seed.length};
    if(placing.wallExactStart)Object.assign(placing.chain,{seed:[seed[0]],dir:placing.wallExactStart.dir,exactStart:true,wallEdited:true,retargeted:true});
    else if(f&&ownWallTail(f.b)&&seed[0][0]===f.start[0]&&seed[0][1]===f.start[1]&&dir[0]===f.dir[0]&&dir[1]===f.dir[1])
        Object.assign(placing.chain,{seed:[],last:f.b,anchor:f.end,wallEdited:true,retargeted:true});
    for (const g of placing.ghosts) killGhost(g);
    placing.ghosts=[];clearSuggest();arrow.visible=false;foot.visible=false;
    $('place-legend').hidden=true; $('place-local-empty').hidden=true;
    $('wallpad').style.display='none'; $('wall-chain-open').hidden=true; $('wall-chain').hidden=false;
    $('place').classList.add('wall-chain-mode');
    $('place-info').textContent=L('pChainInfo');refreshWallChain();paintDefenseGuide();
}
function wallChainPlan(c) {
    if (c.last && (!c.last.alive || byId.get(c.last.id)!==c.last || !['wall','gate'].includes(c.last.kind) || c.last.side!==0 || !c.last.cells.every(([i,j])=>W.occ[W.idx(i,j)]===c.last.id))) return {spots:[],lost:true};
    const [x,z]=c.dir;
    const dir=c.turn==='left'?[z,-x]:c.turn==='right'?[-z,x]:[x,z];
    const seed=c.seed, base=c.last?chainFace(c,dir):seed.at(-1), [dx,dz]=dir;
    const spots=seed.slice(0,c.len);
    for(let n=1;n<=c.len-seed.length;n++)spots.push([base[0]+dx*n,base[1]+dz*n]);
    const used=new Set();
    const problem=([i,j])=>used.has(i+':'+j)?L('pChainDuplicate'):placeProblem(0,'wall',i,j);
    const probs=spots.map(q=>{const why=problem(q);used.add(q.join(':'));return why;});
    const n=c.len-seed.length+1;
    const next=c.len<seed.length?seed[c.len]:[base[0]+dx*n,base[1]+dz*n];
    return {spots,probs,why:probs.find(Boolean),stop:problem(next),dir,base};
}
function chainFace(c,[dx,dz]){
    const b=c.last;
    if(b.kind==='wall')return [b.i0,b.j0];
    const [i,j]=c.anchor;
    return [dx>0?b.i0+b.def.w-1:dx<0?b.i0:i,dz>0?b.j0+b.def.d-1:dz<0?b.j0:j];
}
function gateChainPlan(c,wall){
    if(!c.gateOn||wall.lost)return null;
    const pending=!c.last||c.wallEdited;
    if(pending&&!wall.spots.length)return null;
    const tip=wall.spots.at(-1),prev=wall.spots.at(-2);
    const [u,v]=pending&&tip&&prev?[tip[0]-prev[0],tip[1]-prev[1]]:c.dir;
    const dir=c.gateHeading||(c.gateTurn==='left'?[v,-u]:c.gateTurn==='right'?[-v,u]:[u,v]),[dx,dz]=dir;
    const [x,z]=pending?wall.spots.at(-1):chainFace(c,dir),def=DEF.gate;
    const i=x+(dx>0?1:dx<0?-def.w:0),j=z+(dz>0?1:dz<0?-def.d:0);
    const cells=footprintCells(i,j,def.w,def.d);
    const chosen=pending?new Set(wall.spots.map(q=>q.join(':'))):null;
    const overlap=cells.some(([a,b])=>W.inGrid(a,b)&&(W.occ[W.idx(a,b)]>=0||chosen?.has(a+':'+b)));
    return {i,j,dir,far:[x+dx*def.w,z+dz*def.d],pending,why:overlap?L('pBuilding'):placeProblem(0,'gate',i,j)};
}
function toggleChainGate(){
    const c=placing?.chain;if(!c)return;
    c.gateOn=!c.gateOn;c.gateHeading=null;c.gateTurn='straight';
    refreshWallChain();
}
function refreshWallChain() {
    const c=placing?.chain;if(!c)return;
    const plan=wallChainPlan(c), len=plan.spots.length, gate=gateChainPlan(c,plan);
    const show=gate&&!gate.pending?[]:plan.spots;
    const affordable=len&&canBuild(DEF.wall.cost,len), gateAfford=gate&&canBuild(DEF.gate.cost);
    const mark=JSON.stringify([show,plan.probs,pathVer,gate?.i,gate?.j,gate?.dir]);
    if(mark!==c.mark){
        const mesh=chainVisual();let n=0;
        for(const [index,[i,j]] of show.entries()){
            if(!W.inGrid(i,j))continue;
            const [x,z]=W.cellCenter(i,j),toward=show[index+1]||show[index-1]||plan.base;
            const a=(toward[1]!==j||(toward[0]===i&&!plan.dir[0]))?Math.PI/2:0;
            wallChainMatrix.makeRotationY(a);wallChainMatrix.setPosition(x,W.groundHeight(x,z)+.08,z);
            mesh.setMatrixAt(n,wallChainMatrix);mesh.setColorAt(n++,plan.probs[index]?wallChainBad:wallChainGood);
        }
        mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
        const tip=show.at(-1);arrow.visible=!!tip&&W.inGrid(...tip)&&!gate;
        if(arrow.visible){const [x,z]=W.cellCenter(...tip);ghostAim.set(x,W.groundHeight(x,z),z);ghostTop=5.1;}
        c.mark=mark;
    }
    if(gate){
        if(!c.gateGhost){c.gateGhost=ghostOf('gate');c.gateGhost.name='wall-chain-gate-preview';scene.add(c.gateGhost);}
        const [x,z]=centreOf(gate.i,gate.j,DEF.gate.w,DEF.gate.d);
        c.gateGhost.rotation.y=gate.dir[0]?0:Math.PI/2;
        c.gateGhost.position.set(x,W.groundHeight(x,z)+.05,z);
        const material=gate.why||(!gate.pending&&!gateAfford)?bridgeBadGhost:bridgeGoodGhost;
        if(c.gateMaterial!==material){c.gateGhost.traverse(o=>{if(o.isMesh){o.material=material;o.renderOrder=3;}});c.gateMaterial=material;}
    }else if(c.gateGhost){killGhost(c.gateGhost);c.gateGhost=null;c.gateMaterial=null;}
    placing.spots=plan.spots;
    const ok=gate?(!gate.why&&(gate.pending?(affordable&&!plan.why):gateAfford)):!!(len&&affordable&&!plan.why);
    const build=$('place-ok'), key=gate?(gate.pending?'pChainBuildWallFirst':'pChainBuildGate'):'buildHere';
    build.disabled=!ok;build.dataset.i18n=key;build.textContent=L(key);
    $('place-name').textContent=bn(gate?'gate':'wall');
    $('place-cost').textContent=gate&&!gate.pending?costText(DEF.gate.cost):len?costText({bricks:DEF.wall.cost.bricks*len}):'';
    $('place-hint').textContent=L(gate?(gate.pending?'pChainGateAfterDraft':'pChainGateReady'):c.exactStart?'pWallExact':'pChainScreenHint');
    $('place-why').classList.toggle('bridge-valid',!!ok);
    $('place-why').textContent=plan.lost?L('pChainLost'):gate?.why?L('pChainBlockedGate',gate.why):gate&&!gate.pending?(!gateAfford?L('pNoRes'):''):plan.why?L('pChainBlocked',plan.why):len&&!affordable?L('pNoRes'):plan.stop&&!gate?L('pChainStop',plan.stop):L('pChainQuoted',len);
    $('wall-chain-count').textContent=show.length;
    $('place-no').dataset.i18n=c.didBuild?'pChainDone':'cancel';$('place-no').textContent=L($('place-no').dataset.i18n);
    const dirRow=$('wall-chain-screen-dirs');
    dirRow.hidden=c.gateOn;dirRow.setAttribute('aria-label',L('pChainHeading'));
    $('wall-chain-gate-dirs').hidden=!c.gateOn;
    for(const b of dirRow.querySelectorAll('[data-chain-dir]')){
        const key=b.dataset.chainDir,[x,z]=screenDir(key),dir=plan.dir;
        b.setAttribute('aria-label',L('pChainScreen'+key[0].toUpperCase()+key.slice(1)));
        b.setAttribute('aria-pressed',String(dir?.[0]===x&&dir[1]===z));b.disabled=!!plan.lost;
    }
    document.querySelectorAll('#wall-chain [data-chain]').forEach(button=>{
        const key=button.dataset.chain;
        button.disabled=!len||(key==='less'&&(c.gateOn||c.len<=1))||(key==='more'&&(c.gateOn||!!(plan.stop||plan.why)));
        if(key==='gate'){const k=c.gateOn?'pChainExtend':'pChainGate';button.dataset.i18n=k;button.textContent=L(k);}
        else if(key!=='less'&&key!=='more')button.setAttribute('aria-pressed',String(key===(c.gateOn?c.gateTurn:c.turn)));
    });
}

function buildWallChain() {
    const c=placing.chain,plan=wallChainPlan(c),n=plan.spots.length,gate=gateChainPlan(c,plan);
    if(plan.lost||gate?.why){refreshWallChain();return;}
    if(gate&&!gate.pending){
        if(!canBuild(DEF.gate.cost)){refreshWallChain();return;}
        payBuild(DEF.gate.cost);const b=addBuilding(0,'gate',gate.i,gate.j);
        b.chainGateAxis=gate.dir[0]?1:2;b.mesh.rotation.y=b.chainGateAxis===1?0:Math.PI/2;
        c.didBuild=true;c.retargeted=false;c.exactStart=false;placing.wallExactStart=null;c.last=b;c.anchor=gate.far;c.dir=gate.dir;c.gateOn=false;c.gateHeading=null;c.seed=[];c.len=1;c.wallEdited=false;c.turn='straight';
        lastPlaced={i:b.i0,j:b.j0,w:b.def.w,d:b.def.d};
        (S.lastLine=S.lastLine||{}).wall={end:c.anchor.slice(),dir:c.dir.slice()};storeWallTail(b,c.dir,c.anchor);
        if(!capturePractice&&!ADVISOR_TEST&&!classicTraining())PR.event('built');if(!finishStarterWall())refreshWallChain();refreshBar();fillMenu();savePlayerIntentSoon();return;
    }
    if(!n||plan.why||!canBuild(DEF.wall.cost,n)){refreshWallChain();return;}
    let last;
    for(const [i,j] of plan.spots){payBuild(DEF.wall.cost);last=addBuilding(0,'wall',i,j);}
    if(!capturePractice&&!ADVISOR_TEST&&!classicTraining())PR.event('built');
    const prev=plan.spots.at(-2)||(c.last?plan.base:null);
    c.dir=prev?[last.i0-prev[0],last.j0-prev[1]]:plan.dir;
    c.didBuild=true;c.retargeted=false;c.exactStart=false;placing.wallExactStart=null;c.last=last;c.anchor=[last.i0,last.j0];c.seed=[];c.len=1;c.wallEdited=false;c.turn='straight';
    if(gate){c.gateHeading=gate.dir;c.gateTurn='straight';}
    lastPlaced={i:last.i0,j:last.j0,w:1,d:1};
    (S.lastLine=S.lastLine||{}).wall={end:[last.i0,last.j0],dir:c.dir.slice()};storeWallTail(last,c.dir,c.anchor);
    if(!finishStarterWall())refreshWallChain();refreshBar();fillMenu();savePlayerIntentSoon();
}
$('wall-chain-open').onclick=startWallChain;
// Absolute screen directions include a true reverse. Until Build the whole draft can pivot
// around its selected wall/gate; a free draft keeps its starting tile instead.
document.querySelectorAll('#wall-chain [data-chain-dir]').forEach(b=>b.onclick=()=>{
    const c=placing?.chain;if(!c||c.gateOn||b.disabled)return;
    c.dir=screenDir(b.dataset.chainDir);c.turn='straight';
    if(!c.last&&c.seed.length>1)c.seed=[c.seed[0]];
    refreshWallChain();
});
document.querySelectorAll('#wall-chain [data-chain]').forEach(button=>button.onclick=()=>{
    const c=placing?.chain;if(!c||button.disabled)return;
    const key=button.dataset.chain;
    if(key==='gate'){toggleChainGate();return;}
    if(key==='more'){
        const plan=wallChainPlan(c);if(plan.lost||plan.why||plan.stop){refreshWallChain();return;}c.len++;c.wallEdited=true;
    } else if(key==='less'){c.len=Math.max(1,c.len-1);c.wallEdited=true;}
    else if(c.gateOn){c.gateTurn=key;c.gateHeading=null;}
    else c.turn=key;
    refreshWallChain();
});
function refreshGhost(revalidate = false) {
    if (!placing) return;
    if (placing.chain) { refreshWallChain(); return; }
    if (placing.kind === 'bridge' && !placing.moving) { refreshBridge(revalidate); return; }
    const def = DEF[placing.kind];
    if (!def.line) {
        // one building: keep the same ghost and let it glide to the new cell
        const prob = !placing.pinned&&placing.guideMiss?'pGuideNoSite':playerPlaceProblem(placing.kind,placing.i0,placing.j0,placing.moving);
        const elevated=placing.trainingCatapult&&ON_WALL.has(placing.kind)&&footprintCells(placing.i0,placing.j0,def.w,def.d).some(([i,j])=>ownWallTail(byId.get(W.occ[W.idx(i,j)]))&&byId.get(W.occ[W.idx(i,j)]).kind==='wall');
        if (!placing.ghosts.length) {
            const g = ghostOf(placing.kind);
            const [x, z] = centreOf(placing.i0, placing.j0, def.w, def.d);
            g.position.set(x, W.groundHeight(x, z) + 0.05, z);
            scene.add(g); placing.ghosts.push(g);
            const box = new THREE.Box3().setFromObject(g); ghostTop = Math.max(2.5, box.max.y - box.min.y);
        }
        const g = placing.ghosts[0];
        g.traverse(o => { if(o.isMesh){o.material=prob?badMat:ghostMat;if(placing.kind==='shipyard')o.renderOrder=3;} });
        if (placing.kind === 'gate') g.rotation.y = gateTurn(placing.i0, placing.j0, def.w, def.d);
        const [x, z] = centreOf(placing.i0, placing.j0, def.w, def.d);
        ghostAim.set(x, (placing.kind==='shipyard'&&!prob?W.WATER_Y+.25:W.groundHeight(x,z)+.05)+(elevated?WALL_TOP.wall:0), z);
        placing.spots = [[placing.i0, placing.j0]];
        foot.scale.set(def.w * W.CELL, def.d * W.CELL, 1);
        footMat.color.set(prob ? '#ff6a50' : '#7fe07f');
        const afford = placing.moving ? true : canBuild(def.cost, 1);
        $('place-ok').disabled = !!prob || !afford;
        // Test 227: prob can be a translation key (pGuideNoSite); L() passes plain text through unchanged.
        $('place-why').textContent = !afford ? L('pNoRes') : (prob ? L(prob) : '');
        return;
    }
    let spots = [];
    if (def.line) {
        if (!placing.wallStart) { spots = [[placing.i0, placing.j0]]; }
        else spots = lineCells(placing.wallStart, [placing.i0, placing.j0]);
    } else spots = [[placing.i0, placing.j0]];
    const same = revalidate && placing.spots?.length === spots.length && spots.every(([i, j], n) => i === placing.spots[n][0] && j === placing.spots[n][1]);
    if (!same) { for (const g of placing.ghosts) killGhost(g); placing.ghosts = []; }
    placing.spots = spots;
    let okAll = true, why = '', n = 0;
    for (let q = 0; q < spots.length; q++) {
        const [i, j] = spots[q], prob = placeProblem(0, placing.kind, i, j);
        if (prob) { okAll = false; why = prob; } else n++;
        const [x, z] = centreOf(i, j, def.w, def.d);
        const g = placing.ghosts[q] || ghostOf(placing.kind);
        g.position.set(x, W.groundHeight(x, z) + 0.05, z);
        g.traverse(o => { if (o.isMesh) o.material = prob ? badMat : ghostMat; });
        if (!placing.ghosts[q]) { scene.add(g); placing.ghosts.push(g); }
    }
    const last = placing.ghosts[placing.ghosts.length - 1];
    if (last) { ghostAim.copy(last.position); ghostTop = 4.5; }
    foot.scale.set(0.001, 0.001, 1);
    const afford = canBuild(def.cost, Math.max(1, n));
    $('place-ok').disabled = !(n > 0 && afford) || (def.line && !placing.wallStart) || (placing.resumeTail&&!okAll);
    $('place-why').textContent = !afford ? L('pNoRes') : (okAll ? (def.line && placing.wallStart ? L('pPieces', n) : '') : (why ? L(why) : ''));
}
function lineCells(a, b) {
    const out = [];
    const [i0, j0] = a, [i1, j1] = b;
    if(i0===i1&&j0===j1)return [[i0,j0]];
    // walls run straight: along the longer axis, then the short leg
    const di = Math.sign(i1 - i0), dj = Math.sign(j1 - j0);
    if (Math.abs(i1 - i0) >= Math.abs(j1 - j0)) { for (let i = i0; i !== i1 + di; i += di || 1) { out.push([i, j0]); if (!di) break; } for (let j = j0 + dj; dj && j !== j1 + dj; j += dj) out.push([i1, j]); }
    else { for (let j = j0; j !== j1 + dj; j += dj || 1) { out.push([i0, j]); if (!dj) break; } for (let i = i0 + di; di && i !== i1 + di; i += di) out.push([i, j1]); }
    return out.slice(0, 60);
}
// moving a building of his to another spot, free of charge
function startMove(b) {
    if(b.mobileCrew||b.roofAsset){toast(L('gearUnloadFirst'),true);return;}
    if(b.kind==='shipyard'&&(b.ship.state!=='dock'||liveShipCargo(b.ship).length)){toast(L('ferryBusy'),true);return;}
    hidePanels();
    if(b.kind==='shipyard')pathVer++;
    for (const [i, j] of b.cells) W.occ[W.idx(i, j)] = -1;   // its own ground is free while it is being moved
    startPlace(b.kind);
    placing.moving = b;
    $('place-name').textContent = L('moveT', bn(b.kind));
    $('place-cost').textContent = L('free');
    $('place-ok').dataset.i18n = 'moveHere'; $('place-ok').textContent=L('moveHere');
    $('place-hint').textContent = L(coarsePlacement() ? 'pTouchMove' : 'moveHint');
    refreshGhost();
}
function relocate(b, i0, j0) {
    const def = b.def;
    const [x, z] = centreOf(i0, j0, def.w, def.d);
    const cells = footprintCells(i0, j0, def.w, def.d);
    let sum = 0;
    for (const [i, j] of cells) { const [cx, cz] = W.cellCenter(i, j); sum += W.groundHeight(cx, cz); }
    const harbor=b.kind==='shipyard'?harborPlot(b.side,i0,j0):null;
    const y = harbor?W.WATER_Y+.24:b.kind === 'mine' ? W.groundHeight(x, z) : Math.max(W.WATER_Y + 0.15, sum / cells.length);
    if (b.kind !== 'mine'&&!harbor) { W.levelGround(x - def.w, z - def.d, x + def.w, z + def.d, y); W.refreshTerrain(terrain, x - def.w, z - def.d, x + def.w, z + def.d); }
    dust(b.x, b.y + 1, b.z, 8, 2);
    Object.assign(b, { i0, j0, x, z, y, cells });
    b.mesh.position.set(x, y, z);
    if(harbor){b.harbor=harbor;prepareHarbor(x,z,harbor);fitHarborPier(b.mesh,x,z,harbor);b.ship.home=harbor.mooring.slice();placeShipHome(b);}
    for (const [i, j] of cells) W.occ[W.idx(i, j)] = b.id;
    noteGroveFootprint(cells);
    b.fishSpot = null;
    if (b.kind === 'campfire') for (const p of S.people) if (p.side === 0 && p.role === 'peasant' && !p.dead) walkTo(p, x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6);
    if (b.worker) { const p = b.worker; p.queue.length = 0; p.act = null; p.carry = null; }
    for (const p of S.people) if (Math.abs(p.x - x) < def.w + 2 && Math.abs(p.z - z) < def.d + 2) p.y = W.groundHeight(p.x, p.z);
    dust(x, y + 1, z, 8, 2);
}
function commitPlace() {
    if (!placing || (trainLock()&&autoPerimeterJournal?.status==='active')) return;
    if (placing.chain) { buildWallChain(); return; }
    if (placing.kind === 'bridge' && !placing.moving) { buildBridge(); return; }
    const def = DEF[placing.kind];
    if(!def.line&&cityStreetRules()&&placing.spots?.length===1){
        const [i,j]=placing.spots[0],kind=placing.kind,old=placing.moving,to=snapCityPlacement(kind,i,j,old);
        let final=to;
        if(!playerPlaceProblem(kind,...to,old)&&!keepNearbyTroopLanes(kind,...to)){
            // On a crowded map, find a nearby legal spot without cutting off the people already there.
            const bank=riverBank(...centreOf(...to,def.w,def.d));
            final=snappedPlot(to[0],to[1],(x,y)=>riverBank(...centreOf(x,y,def.w,def.d))===bank&&!playerPlaceProblem(kind,x,y,old)&&keepNearbyTroopLanes(kind,x,y),4);
            if(!final){toast(AE('المكان ده هيقفل ممرّ الجنود. اختار مكان قريب.','This plot would close a troop passage. Pick a nearby spot.'),true);return;}
        }
        if(final[0]!==i||final[1]!==j){[placing.i0,placing.j0]=final;placing.spots=[final];}
    }
    if (placing.moving) {
        const b = placing.moving, [i0, j0] = placing.spots[0];
        if (playerPlaceProblem(b.kind,i0,j0,b)) return;
        relocate(b, i0, j0);
        if(districtMode()||cityStreetRules())pathVer++;
        lastPlaced = { i: i0, j: j0, w: def.w, d: def.d };
        placing.moved = true;
        cancelPlace();
        toast(L('moved', bn(b.kind)));
        return;
    }
    if(placing.resumeTail&&placing.spots.some(([i,j])=>placeProblem(0,placing.kind,i,j)))return;
    let built = 0, lastBuilt=null; const placed = [];
    for (const [i, j] of placing.spots) {
        if (playerPlaceProblem(placing.kind,i,j,placing.moving)) continue;
        if (!canBuild(def.cost)) { toast(L('pRanOut'), true); break; }
        payBuild(def.cost);
        lastBuilt=addBuilding(0, placing.kind, i, j);
        if(lastBuilt?.overWall&&PERIMETER_TOWERS.has(placing.kind)&&trainLock())tut.wallTower=true;
        if(lastBuilt&&(placing.kind==='mangtower'||placing.kind==='volleytower')&&trainLock())(tut.eng||(tut.eng={}))[placing.kind]=true; if(lastBuilt&&placing.kind==='fisher'&&placing.specialAdvice?.water&&i===placing.i0&&j===placing.j0){const z=placing.specialAdvice;lastBuilt.fishSpot=[...W.cellCenter(...z.shore),...W.cellCenter(...z.water)];} if(!S.raid?.fullHome&&!capturePractice&&!ADVISOR_TEST&&!classicTraining())PR.event('built');
        lastPlaced = { i, j, w: def.w, d: def.d };
        placed.push([i, j]); built++;
    }
    if (built) dust(...centreOf(placing.spots[0][0], placing.spots[0][1], def.w, def.d).flatMap((v, i) => i === 0 ? [v, 0.5] : [v]), 6, 2);
    const kind = placing.kind;
    if (def.line && built) {
        const e = placed[placed.length - 1], last = placing.spots.findIndex(([i,j]) => i === e[0] && j === e[1]);
        const p2 = placing.spots[last - 1] || placing.wallStart || e;
        const d = [Math.sign(e[0] - p2[0]), Math.sign(e[1] - p2[1])];
        (S.lastLine = S.lastLine || {})[kind] = { end:e.slice(),dir:d[0]||d[1]?d:placing.wallFace?.dir||screenDir('right') };
        if(kind==='wall')storeWallTail(lastBuilt,S.lastLine.wall.dir,e);
    } else if(kind==='gate' && lastBuilt){
        lastWallTail=null;readWallTail();
    }
    cancelPlace();
    if(lastBuilt?.harbor)cam.goal=[lastBuilt.x,lastBuilt.z,Math.min(cam.dist,44)];
    if (def.line && !(kind==='wall'&&finishStarterWall())) startPlace(kind,false,built>0);   // keep drawing walls until he says stop
    refreshBar();
    fillMenu();   // the count on its button goes up at once (1, 2, 3…), not only after another tab is opened
    if(trainLock()&&built){if(kind==='woodcutter'&&trainTabs())tut.tabs=CASTLE_TABS.length;tickGoal();coachTick();savePlayerIntentSoon();}
}
function aimAt(p) {
    if (!placing || placing.chain) return;
    const def = DEF[placing.kind];
    const [i, j] = W.cellOf(p.x, p.z);
    if (def.bridge && !placing.moving) {
        if (placing.bridgeTile?.[0] !== i || placing.bridgeTile?.[1] !== j) { placing.bridgeTile = [i,j]; refreshBridge(); }
        return;
    }
    let i0 = def.line ? i : i - Math.floor(def.w / 2) + (def.w % 2 ? 0 : (p.x - W.cellCenter(i, j)[0] > 0 ? 1 : 0));
    let j0 = def.line ? j : j - Math.floor(def.d / 2) + (def.d % 2 ? 0 : (p.z - W.cellCenter(i, j)[1] > 0 ? 1 : 0));
    if(!def.line){
        const sig=`${i0}/${j0}/${pathVer}`;if(placing.snapAim?.sig===sig)[i0,j0]=placing.snapAim.value;
        else{const value=snapCityPlacement(placing.kind,i0,j0,placing.moving);placing.snapAim={sig,value};[i0,j0]=value;}
    }
    if (i0 === placing.i0 && j0 === placing.j0) return;
    placing.i0 = i0; placing.j0 = j0;placing.specialAdvice=null;
    if (!def.line || placing.wallStart) refreshGhost();
}
let orderClick = false;
function tap(cx, cy, mouse = false) {
    if(trainLock()&&!placing)return;
    const inspect=!mouse&&castleInspectScope();
    const p=groundAt(cx,cy,inspect);
    if(!p){const hit=inspect&&visibleCastleAt(null);if(hit)inspectTapCastle(hit.b);return;}
    if(historicFight?.command){touchJerusalemOrder(historicFight,p);return;}
    // in the battle view a tap on any fighter follows him
    if (cine && !placing && !ferryPick) {
        const f = S.people.find(o => !o.dead && (o.role === 'soldier' || o.role === 'lord') && Math.hypot(o.x - p.x, o.z - p.z) < 2.6);
        if (f) { cineManual=false;cineFollow=f;toast(L('cineFollow',f.side===0?tn(f.troop):L('cineFoe'))); }
        return; // blank ground while watching cannot move the army
    }
    if (placing) {
        const def = DEF[placing.kind];
        const [i, j] = W.cellOf(p.x, p.z);
        const build = () => { if (!$('place-ok').disabled) commitPlace(); else toast($('place-why').textContent || L('pNoRes'), true); };
        if (placing.kind==='wall'&&!placing.moving&&retargetWall(p.x,p.z,2.65,true)) return;
        if (placing.chain) return; // unrelated taps never discard a wall draft
        if (def.bridge && !placing.moving) {
            placing.bridgeTile = [i,j]; refreshBridge();
            if (mouse && !$('place-ok').disabled) build();
            return;
        }
        if (def.line) {
            if(placing.wallFace)placing.wallFace=null;
            if(placing.wallExactStart)placing.wallExactStart=null;
            if (!placing.wallStart) { placing.wallStart = [i, j]; placing.i0 = i; placing.j0 = j; placing.pinned = false; $('place-hint').textContent = L('pWallEnd'); refreshGhost(); return; }
            if(placing.kind==='wall'&&placing.resumeTail&&!placing.spots.some(([a,b])=>a===i&&b===j)){
                const [a,b]=placing.wallStart;
                placing.wallStart=[i,j];placing.i0+=i-a;placing.j0+=j-b;placing.resumeTail=false;placing.wallFace=null;
                $('place-hint').textContent=L('pWallOk');refreshGhost();return;
            }
            // a tap on the far side of the castle (the wall would cut through the keep or other buildings to get
            // there) moves the whole wall to that spot instead, same length and direction
            {
                const thru = lineCells(placing.wallStart, [i, j]).some(([ci, cj]) => { const id = W.occ[W.idx(ci, cj)]; const ob = id >= 0 ? byId.get(id) : null; return ob && ob.alive && ob.kind !== 'wall' && ob.kind !== 'tower' && ob.kind !== 'gate'; });
                if (thru) {
                    const a0 = placing.wallStart, len = Math.max(Math.abs(placing.i0 - a0[0]), Math.abs(placing.j0 - a0[1]));
                    const dir = len ? [Math.sign(placing.i0 - a0[0]), Math.sign(placing.j0 - a0[1])] : screenDir('right');
                    placing.wallStart = [i, j]; placing.i0 = i + dir[0] * len; placing.j0 = j + dir[1] * len; placing.pinned = true;
                    refreshGhost(); return;
                }
            }
            // A touch only places the wall preview. Keep the existing desktop shortcut.
            placing.i0 = i; placing.j0 = j; refreshGhost();
            if (mouse) { build(); return; }
            placing.pinned = true; $('place-hint').textContent = L('pWallOk');
            return;
        }
        // Mouse keeps the existing two-click shortcut; a touch always previews and never commits.
        const onIt = placing.pinned && i >= placing.i0 && i < placing.i0 + def.w && j >= placing.j0 && j < placing.j0 + def.d;
        if (mouse && onIt && !placing.guided && !trainLock()) { build(); return; }
        aimAt(p);
        placing.pinned = true;
        $('place-hint').textContent = L(trainingBuildPan()?'pCoachPan':mouse && !placing.guided ? 'pPinned' : placing.moving ? 'pTouchMove' : 'pTouchChoose');
        if (!mouse || placing.guided) snapGhostPreview(); // silhouette and footprint share the first tap
        return;
    }
    if (ferryPick) { ferryPick = false; startFerry(chosenMen(), p.x, p.z); return; }
    if (shipSteer && shipSteer.ship && shipSteer.ship.state === 'dock') { const y = shipSteer; shipSteer = null; steerShip(y, p.x, p.z); return; }
    // a tap on a ship opens its yard's panel
    if(!armySel) {
        const depth=ray.ray.origin.distanceTo(p);
        const sy=S.buildings.find(o=>o.side===0&&o.alive&&o.ship&&
            (Math.hypot(o.ship.x-p.x,o.ship.z-p.z)<8 || ray.intersectObject(o.ship.mesh,true).some(h=>h.distance<depth)));
        if(sy){showInfo(sy);return;}
    }
    // An actual soldier silhouette in front of the building still selects the army.
    const near = S.people.find(o => o.side === 0 && !o.dead && (o.role === 'soldier') && !o.civilGuard && Math.hypot(o.x - p.x, o.z - p.z) < 1.8);
    const surface=inspect&&visibleCastleAt(p);
    if(surface){
        if(near){
            inspectUnitSphere.center.set(near.x,near.y+1.1,near.z);inspectUnitSphere.radius=.9;
            const front=ray.ray.intersectSphere(inspectUnitSphere,inspectPoint);
            if(front&&ray.ray.origin.distanceTo(front)<surface.depth){selectArmy(true);acknowledgeTroop(1);return;}
        }
        inspectTapCastle(surface.b);return;
    }
    if (near) { selectArmy(true); acknowledgeTroop(1); return; }
    const b=castleGroundOccupant(p);
    orderClick = false;
    if (armySel) {
        const men = chosenMen();
        if (b && !sameTeam(b.side, 0)) { acknowledgeTroop(order(0, 'attack', b.x, b.z, b, men)); toast(L('aGoing')); marker(b.x, b.z, '#e05a40'); }
        else {
            const foe = S.people.find(o => !sameTeam(o.side, 0) && !o.dead && Math.hypot(o.x - p.x, o.z - p.z) < 2.5);
            if (foe) { acknowledgeTroop(order(0, 'attack', foe.x, foe.z, nextTargetB({ x: foe.x, z: foe.z, side: 0 }), men)); marker(foe.x, foe.z, '#e05a40'); }
            else { acknowledgeTroop(order(0, 'move', p.x, p.z, null, men)); marker(p.x, p.z, '#f2d27a'); }
        }
        return;
    }
    if (b) { if(inspect)inspectTapCastle(b);else showInfo(b);return; }
    const tr = treeNear(p.x, p.z);
    if (tr) { showTree(tr); return; }
    hidePanels();
}
function treeNear(x, z) {
    let best = null, bd = 2.2;
    for (const t of W.trees) { if (!t.alive) continue; const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } }
    return best;
}
// a tree he taps: cut this one, or clear the patch round it (to make room for a wall, say)
function showTree(t) {
    openInfo = null;setCastleInspectionFocus(null);
    const el = $('info'); el.classList.add('on');
    const around = W.trees.filter(o => o.alive && Math.hypot(o.x - t.x, o.z - t.z) < 7).length;
    el.innerHTML = `<h4>🌳 ${L('treeTitle')}</h4><p>${L(t.mark ? 'treeMarked' : 'treeInfo')}</p>
        <div class="chop"><button data-chop="1">🪓 ${L('treeCut')}</button><button data-chop="7">🪓 ${L('treeCutArea', around)}</button></div>
        <div class="row"><button id="info-x">✖</button></div>`;
    el.querySelectorAll('[data-chop]').forEach(btn => btn.onclick = () => {
        const r = +btn.dataset.chop; let n = 0;
        for (const o of W.trees) if (o.alive && !o.mark && Math.hypot(o.x - t.x, o.z - t.z) < (r === 1 ? 0.01 : r)) { o.mark = true; n++; }
        if (!t.mark) { t.mark = true; n++; }
        toast(L('treeSent', n)); marker(t.x, t.z, '#c98a3a'); hidePanels();
    });
    $('info-x').onclick = hidePanels;
}
// marked trees are cut by idle villagers too, so it happens even before there is a woodcutter
let chopT = 0;
function chopTick(dt) {
    chopT -= dt; if (chopT > 0) return; chopT = 1.5;
    const sd = S.sides[0]; if (!sd) return;
    const marked = W.trees.filter(t => t.mark && t.alive && !t.claimed);
    if (!marked.length) return;
    const idle = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving && !p.queue.length);
    for (const p of idle.slice(0, Math.min(3, marked.length))) {
        const t = marked.sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z)).shift();
        if (!t) break;
        t.claimed = p; p.reserved = true; p.queue.length = 0; p.act = null;
        const a = Math.atan2(p.x - t.x, p.z - t.z);
        setFig(p, 'woodcutter');
        p.queue.push(A.walk(t.x + Math.sin(a) * 1.1, t.z + Math.cos(a) * 1.1), A.work(5, 'work', t.x, t.z),
            A.call(() => { if (t.alive) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; thud(t.x, t.z); sd.res.wood += 3; } t.claimed = null; t.mark = false; p.reserved = false; setFig(p, 'peasant'); }));
    }
}
const markerMesh = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 24), new THREE.MeshBasicMaterial({ color: '#f2d27a', transparent: true, depthWrite: false }));
markerMesh.rotation.x = -Math.PI / 2; markerMesh.visible = false; scene.add(markerMesh);
let markerT = 0;
function marker(x, z, color) { markerMesh.material.color.set(color); markerMesh.position.set(x, W.groundHeight(x, z) + 0.08, z); markerMesh.visible = true; markerT = 1.2; }

// ---------------------------------------------------------------- the interface
const bar = $('bar'), tabs = $('tabs'), menu = $('menu');
let tab = 'castle', armySel = false;
// which of the army is chosen: by kind (spears, swords, horse…) and/or by a box drawn on the ground
let selTypes = new Set(), boxSel = null;
function fieldSelectable(p){return !p.dead&&!p.down&&!p.pinned&&!p.civilGuard&&!p.gateMount&&!p.boarded&&!p.boarding&&p.order!=='ferry';}
function freeMen(){return soldiersOf(0).filter(fieldSelectable);}
function chosenMen() {
    let m = freeMen();
    if (selTypes.size) m = m.filter(p => selTypes.has(p.troop));
    if (boxSel) m = m.filter(p => boxSel.has(p.id));
    return m;
}
// Waiting equipment is counted as owned, not selectable. A map-box selection remains field-only.
function paintSelectionTotal(el, field, carried, showSplit) {
    const all = el.querySelector('[data-st="*"]');
    if (!all) return;
    const waiting=showSplit?reserveN(0):0, siege=showSplit?waitingSiege(0):0;
    all.querySelector('b').textContent=menN(field+carried+waiting);
    const aboard=all.querySelector('.sel-aboard'), active=all.querySelector('.sel-field-total'), foot=all.querySelector('.sel-reserve-foot'), engines=all.querySelector('.sel-reserve-machines');
    aboard.hidden=!carried;if(carried)aboard.textContent=L('selAboardShort',menN(carried));
    active.hidden=!showSplit; foot.hidden=waiting===siege; engines.hidden=!siege;
    if(showSplit)active.textContent=L('selFieldShort',menN(field));
    if(waiting>siege)foot.textContent=L('selFootReserveShort',menN(waiting-siege));
    if(siege)engines.textContent=L('selSiegeReserveShort',siege);
    all.querySelector('b').classList.toggle('sel-recruited',!boxSel&&performance.now()<recruitUntil);
}
function fillSelBar() {
    const el=$('selbar');
    document.body.classList.toggle('selon',armySel);
    if (!armySel) {
        el.classList.remove('on');
        if(el.querySelector('.sel-types'))el.querySelector('.sel-types').scrollTop=0;
        return;
    }
    const all=boxSel ? freeMen().filter(p=>boxSel.has(p.id)) : freeMen(), by=Object.create(null), water=Object.create(null), posted=Object.create(null), canPick=Object.create(null);
    const scope=!boxSel&&!S.qb&&!S.raid;
    const active=scope?soldiersOf(0).filter(p=>!p.civilGuard):all;
    let carried=0;
    for(const p of active){
        const store=p.boarded?water:by;store[p.troop]=(store[p.troop]||0)+1;
        if(p.boarded)carried++;
        else if(p.pinned&&(p.onWall||p.climb))posted[p.troop]=(posted[p.troop]||0)+1;
    }
    for (const p of all) canPick[p.troop]=(canPick[p.troop]||0)+1;
    const inReserve=scope ? rosterWaitingByType(0) : Object.create(null);
    const allTypes=[...new Set([...Object.keys(by),...Object.keys(water),...Object.keys(inReserve)])];
    if (tab==='siege') allTypes.sort((a,b)=>Number(!!TROOPS[b].siege)-Number(!!TROOPS[a].siege));
    const icon=t=>SICON[t]||(TROOPS[t].weapon?RES[TROOPS[t].weapon].icon:'⚔️');
    const chips=allTypes.map(t=>{
        const on=by[t]||0, afloat=water[t]||0, pin=posted[t]||0, able=canPick[t]||0, wait=inReserve[t]||0, heavy=!!TROOPS[t].siege;
        const count=n=>heavy?n:menN(n);
        const title=scope?L('selSiegeTypeFull',tn(t),count(on+afloat+wait),count(on),count(wait))+(afloat?' · '+L('selAboardShort',count(afloat)):'')+(pin?' · '+L('selWallPinnedShort',count(pin)):''):tn(t);
        const portrait=troopPortrait(t);
        return `<button type="button" data-st="${t}" title="${esc(title)}" aria-label="${esc(title)}" ${able?'':'disabled'} class="${able&&selTypes.has(t)?'on':''} ${scope?'sel-siege':''}">
            ${portrait?`<img class="pt" src="${portrait}" alt="">`:`<span class="sel-icon" aria-hidden="true">${icon(t)}</span>`}
            <b>${count(on+afloat+wait)}</b>${scope?`<span class="sel-split"><span>${L('selFieldShort',count(on))}</span><span>${L('selTypeReserveShort',count(wait))}</span>${afloat?`<span class="sel-pinned">${L('selAboardShort',count(afloat))}</span>`:''}${pin?`<span class="sel-pinned">${L('selWallPinnedShort',count(pin))}</span>`:''}</span>`:''}</button>`;
    }).join('');
    const html=`<button type="button" data-st="*" class="sel-all ${selTypes.size?'':'on'}"><span>${L('selAll')} <b></b></span><span class="sel-field-total" hidden></span><span class="sel-aboard" hidden></span><span class="sel-reserve-foot" hidden></span><span class="sel-reserve-machines" hidden></span></button>
        <div class="sel-types" aria-label="${esc(L('aSelect'))}">${chips}</div>
        <button type="button" data-st="form" class="form" title="${esc(L('aForm'))}">${FORM_IC[formation]} <span class="formation-label">${L('aForm')}</span></button>
        <button type="button" data-st="x" class="x" aria-label="${esc(L('close'))}">✖</button>`;
    if(el.dataset.sig===html){paintSelectionTotal(el,active.length-carried,carried,scope);return;}
    const scroll=el.querySelector('.sel-types')?.scrollTop||0, focus=el.contains(document.activeElement)?document.activeElement.dataset.st:null;
    el.dataset.sig=html;el.innerHTML=html;el.classList.add('on');
    el.querySelector('.sel-types').scrollTop=scroll;
    paintSelectionTotal(el,active.length-carried,carried,scope);
    if(focus){const b=[...el.querySelectorAll('[data-st]')].find(b=>b.dataset.st===focus);if(b&&!b.disabled)b.focus({preventScroll:true});}
    el.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{
        const t=b.dataset.st;
        if(t==='x'){selectArmy(false);return;}
        if(t==='form'){changeSelectedFormation();return;}
        if(t==='*')selTypes.clear();else if(selTypes.has(t))selTypes.delete(t);else selTypes.add(t);
        fillSelBar();fillMenu();if(t==='*'||selTypes.has(t))acknowledgeTroop(chosenMen().length);
    });
}
let barPrev = null;
let armyHudSide = null, recruitUntil = 0, recruitPulse = 0;
function resetArmyPulse() {
    if (armyHudSide !== S.sides[0]) { armyHudSide = S.sides[0]; recruitUntil = 0; recruitPulse = 0; }
}
function armyTotal(side = 0, includeGuards = true) {
    let n = reserveN(side);
    for (const p of S.people) if (p.side === side && p.role === 'soldier' && !p.dead && (includeGuards || !p.civilGuard)) n++;
    return n;
}
// Count accepted orders, not the display multiplier or combat-ready people.
function recruitTrainingCount() {
    let n=0;
    for(const p of S.people){
        const finish=p.hudRecruitJob?.finish;
        if(p.side===0 && !p.dead && p.reserved && finish && (p.act===finish || p.queue.includes(finish)))n++;
    }
    return n;
}
function recruitTrainingCopy(n){return L('armyTrainingCount','\u2066+'+n.toLocaleString('en-US')+'\u2069');}
function refreshRecruitTraining(){
    const el=bar.querySelector('[data-recruit-pending]');
    if(!el)return;
    const n=recruitTrainingCount(), text=n ? recruitTrainingCopy(n) : '';
    if(el.textContent!==text)el.textContent=text;
    el.hidden=!n;
}
function armyRecruited(n) {
    refreshRecruitTraining();
    resetArmyPulse();
    const now = performance.now();
    recruitPulse = (now < recruitUntil ? recruitPulse : 0) + n;
    recruitUntil = now + 2200;
    const hud = bar.querySelector('[data-r="army"]');
    if (!hud) return;  // the next normal HUD fill still contains the accurate total
    const total = armyTotal(0,false);
    hud.classList.add('up');
    hud.querySelector('b').textContent = menN(total);
    hud.querySelector('i').textContent = '+' + menN(recruitPulse);
    if (barPrev) barPrev.army = total;
    if (armySel && !boxSel) fillSelBar();
}
function refreshBar() {
    const sd = S.sides[0];
    if (!sd) return;
    const r = sd.res;
    const food = FOODS.reduce((s, f) => s + r[f], 0);
    const idleN = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving).length;
    const arms = WEAPONS.reduce((s, f) => s + r[f], 0);
    resetArmyPulse();
    const added = performance.now() < recruitUntil ? recruitPulse : 0;
    const training = recruitTrainingCount();
    // every count with its name under it, and a green flash when it goes up
    const items = [
        ['wood', '🪵', rn('wood'), r.wood], ['clay', '🟫', rn('clay'), r.clay], ['bricks', '🧱', rn('bricks'), r.bricks], ['iron', '⛓️', rn('iron'), r.iron],
        ['army', added ? '+' + menN(added) : '🛡️', L('armyTotal'), armyTotal(0,false)], ['food', '🍞', L('c_food'), food], ['arms', '⚔️', L('c_arms'), arms], ['idle', '👷', L('idleShort'), idleN],
        ['pop', '👥', L('popShort'), `${sd.pop || 0}/${sd.cap || 0}`], ['mood', sd.popularity >= 60 ? '😊' : sd.popularity >= 45 ? '😐' : '😠', L('moodShort'), Math.round(sd.popularity)],
        ['glory', '⭐', L('rankLabel', rankOf()), S.glory]];   // «⭐ 0 جندي» read like «0 soldiers»: the rank now says it is a rank
    barPrev = barPrev || {};
    bar.innerHTML = items.map(([k, ic, name, v]) => {
        const n = typeof v === 'number' ? Math.floor(v) : v;
        const up = (k === 'army' && !!added) || (typeof v === 'number' && barPrev[k] !== undefined && n > barPrev[k]);
        const low = (k === 'idle' && !n) || (k === 'mood' && sd.popularity < 50) || (k === 'food' && n < 5);
        barPrev[k] = n;
        return `<span data-r="${k}" class="${up ? 'up' : ''} ${low ? 'low' : ''}"><i>${ic}</i><b>${k === 'army' ? menN(n) : n}</b><small>${esc(name)}</small>${k === 'army' ? `<em class="army-training" data-recruit-pending${training ? '' : ' hidden'}>${training ? esc(recruitTrainingCopy(training)) : ''}</em>` : ''}</span>`;
    }).join('');
    if ($('stock').classList.contains('on')) fillStock();
    if (openInfo?.ship && openInfo.side===0 && openInfo.rise>=1) refreshShipPanel(openInfo);
    else if (openInfo) showInfo(openInfo, true);
    if ($('civil-guard').open) refreshCivilGuard();
    if ((tab === 'army' || tab === 'siege') && menu.dataset.tab === tab) fillMenu();
    fillSelBar();
}
function fillStock() {
    const r = S.sides[0].res;
    const sd0 = S.sides[0], idle = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved).length;
    $('stock-list').innerHTML = `<p class="wide">${L('idleLine', idle, sd0.pop || 0, sd0.cap || 0)}</p>` + Object.entries(RES).filter(([k]) => k !== 'gold').map(([k, v]) => `<div><span>${v.icon} ${rn(k)}</span><b>${Math.floor(r[k])}</b></div>`).join('');
}
bar.addEventListener('click', () => { $('stock').classList.toggle('on'); fillStock(); });
$('stock').addEventListener('click', () => $('stock').classList.remove('on'));
function fillTabs() {
    const min = $('dock').classList.contains('min');
    if(!tabs.querySelector('[data-c]')){
        tabs.innerHTML=CASTLE_TABS.map(c=>`<button data-c="${c}"></button>`).join('')+'<button class="fold" data-fold></button>';
        tabs.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{
            tab=b.dataset.c;
            if(trainTabs()&&tab===CASTLE_TABS[tut.tabs]){tut.tabs++;savePlayerIntentSoon();}
            $('dock').classList.remove('min');fillTabs();fillMenu();if(armySel)fillSelBar();
            if(trainLock()){tickGoal();coachTick();}
        });
        tabs.querySelector('[data-fold]').onclick=()=>{$('dock').classList.toggle('min');fillTabs();};
    }
    for(const b of tabs.querySelectorAll('[data-c]')){b.classList.toggle('on',!min&&b.dataset.c===tab);b.textContent=L('c_'+b.dataset.c);}
    tabs.querySelector('[data-fold]').textContent=min?'▲':'▼';
}
// the row of buttons scrolls sideways with the mouse wheel and by dragging it
{
    menu.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { menu.scrollBy({ left: e.deltaY * (document.documentElement.dir === 'rtl' ? -1 : 1) }); e.preventDefault(); } }, { passive: false });
    let down = null, dragged = false;
    menu.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = { x: e.clientX, s: menu.scrollLeft }; dragged = false; } });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 6) dragged = true; if (dragged) menu.scrollLeft = down.s - dx; });
    addEventListener('pointerup', () => { down = null; setTimeout(() => { dragged = false; }, 0); });
    menu.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
}
function peekMenu() {
    const items = [...menu.children].filter(e => e.classList && e.classList.contains('item') && e.style.display !== 'none');
    for (const e of items) e.style.width = '';
    if (items.length < 2 || tab === 'army' || tab === 'siege') return;   // orders and troops have their own widths
    const cw = menu.clientWidth, cs = getComputedStyle(menu), gap = parseFloat(cs.columnGap) || 4, pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const w0 = items[0].getBoundingClientRect().width, inner = cw - pad;
    if (menu.scrollWidth <= cw + 2) return;
    // whole buttons that fit, then shrink them a little so the next one sticks out by about a third
    let fit = Math.floor((inner + gap) / (w0 + gap));
    let w = (inner - gap * fit) / (fit + 0.38);
    if (w < w0 * 0.82) { fit -= 1; w = (inner - gap * fit) / (fit + 0.38); }
    if (fit < 1) return;
    for (const e of items) e.style.width = w.toFixed(1) + 'px';
}
addEventListener('resize', () => setTimeout(peekMenu, 50));
function fillMenu() {
    if (tab !== 'army' && tab !== 'siege') menu.dataset.sig = '';
    menu.dataset.tab = tab;
    if (tab === 'up') {
        const ups=cityStreetRules()?[...UPS,['harbor','⚓','ux_harbor']]:UPS;
        menu.innerHTML = ups.map(([k, ic, ex, req]) => {
            const lv = S.lv[k] || 1, c = upCost(lv), max = lv >= MAXLV;
            if (req && (S.lv[req] || 1) < 2) return `<button class="item up poor locked" data-up="${k}"><i>${ic}</i><span>${L('u_' + k)}</span><small>🔒 ${L('upReq', L('u_' + req))}</small><small class="ex">${L(ex)}</small></button>`;
            const can = !max && S.glory >= c.glory && canAfford(0, c.res);
            return `<button class="item up ${can ? '' : 'poor'} ${req ? 'adv' : ''}" data-up="${k}"><i>${ic}</i><span>${L('u_' + k)}</span><small>${max ? L('lvlMax') : L('lvl', lv, MAXLV)}</small><small>${max ? '' : `⭐${c.glory} · ${costText(c.res)}`}</small><small class="ex">${L(ex)}</small></button>`;
        }).join('');
        peekMenu();
        menu.querySelectorAll('[data-up]').forEach(b => b.onclick = () => upgrade(b.dataset.up));
        return;
    }
    if (tab === 'army' || tab === 'siege') {
        const sd = S.sides[0], heavyTab = tab === 'siege', isHeavy = t => SIEGE.includes(t) || BREACH.includes(t);
        const quickSiege=!!S.qb&&TEST_SECTIONS&&!STORY&&!RESERVE_ONLY&&!S.qb.reserve;
        const men = soldiersOf(0);
        const count = (t) => men.filter(p => p.troop === t).length;
        const guards = civilGuardMode() ? men.filter(p=>p.civilGuard).length : 0;
        // the orders come first: the leader's power, pick the army, to the walls, home, attack
        const siegeShortcut=quickSiege&&!heavyTab?`<button class="item cmd gold" data-cmd="qb-siege"><i aria-hidden="true">⚙</i><span>${reserveText('منجنيق وحصار','Catapults & siege')}</span></button>`:'';
        const cmds = `${siegeShortcut}${(() => { const id = leaderOf(0), a = ABIL[id], left = Math.ceil(abilityLeft(0)); return a ? `<button class="item cmd ${left ? 'poor' : 'gold'}" data-cmd="ability"><i>${STORY?'✦':a.ic}</i><span>${L('ab_' + id)}</span><small>${left ? '⏳ ' + left : L('abReady')}</small></button>` : ''; })()}
            <button class="item cmd tr ${armySel ? 'on' : ''}" data-cmd="sel"><i>${STORY?'◎':'🎯'}</i><span>${armySel ? L('aSelected') : L('aSelect')}</span><small>${armySel ? menN(chosenMen().length) : L('aCount', menN(men.length-guards))}</small></button>
            ${civilGuardMode()&&!heavyTab ? `<button class="item cmd ${guards?'on':''}" data-cmd="guard"><i>🛡️</i><span>${L('civilGuard')}</span><small>${L('civilGuardCount',menN(guards))}</small></button>` : ''}
            ${S.qb ? `<button class="item cmd danger" data-cmd="charge"><i>⚔️</i><span>${L('qbCharge')}</span><small>${L('qbChargeSub')}</small></button>
            <button class="item cmd ${S.qb.hold ? 'on' : ''}" data-cmd="hold"><i>🛡️</i><span>${L('qbHold')}</span><small>${L('qbHoldSub')}</small></button>
            <button class="item cmd ${qbMany > 1 ? 'on' : ''}" data-cmd="many"><i>✖️</i><span>${L('qbMany')}</span><small>×${qbMany}</small></button>
            ${STORY || S.qb.reserve || S.qb.reinf ? '' : `<button class="item cmd gold" data-cmd="reinf"><i>📺</i><span>${L('qbReinf')}</span><small>${L('qbReinfSub')}</small></button>`}` : `${ADVISOR_TEST?'':`<button class="item cmd danger" data-cmd="attack"><i>⚔️</i><span>${L('aAttack')}</span><small>${L('aAttackSub', sideName(S.sides[1]))}</small></button>`}
            <button class="item cmd" data-cmd="home"><i>🏰</i><span>${L('aHome')}</span><small>${L('aHomeSub')}</small></button>
            ${true/* Test 228: the training taught this button, so every mode has it */?`<button class="item cmd" data-cmd="walls"><i>🧱</i><span>${L('aWalls')}</span><small>${L('aWallsSub')}</small></button>`:''}
            ${(() => { const pinned = soldiersOf(0).filter(p => p.pinned).length, up = soldiersOf(0).filter(p => (p.onWall || p.climb) && !p.pinned).length;
                return (up && (!castleGuardMode()||coachOn) ? `<button class="item cmd" data-cmd="pin"><i>📌</i><span>${L('aPin')}</span><small>${L('aPinSub', menN(up))}</small></button>` : '') +
                    (pinned ? `<button class="item cmd on" data-cmd="unpin"><i>🔓</i><span>${L('aUnpin')}</span><small>${L('aUnpinSub', menN(pinned))}</small></button>` : ''); })()}
            ${S.buildings.some(b => b.side === 0 && b.alive && b.ship && !b.ship.noBerth && b.rise >= 1) ? `<button class="item cmd" data-cmd="ferry"><i>⛵</i><span>${L('aFerry')}</span><small>${L('aFerrySub')}</small></button>` : ''}
            ${S.raid && !S.raid.reinf ? `<button class="item cmd gold" data-cmd="rreinf"><i>📺</i><span>${L('qbReinf')}</span><small>${L('qbReinfSub')}</small></button>` : ''}`}`;
        const sep = '<span class="msep"></span>';
        const storyField=STORY?storyCounts(S,TROOPS,0):null,costs=STORY?HATTIN_COST:QB_COST;
        const qbBtns=S.qb?Object.keys(costs).filter(t=>isHeavy(t)===heavyTab).map(t=>{
            const cost=costs[t],c=cost*qbMany,space=STORY?storySlotCount(0,t,storyField):Infinity;
            const canRecruit=(!(S.qb.reserve||quickSiege)||qbCamp(0).length>0)&&space>0,n=canRecruit?Math.min(space,Math.floor(S.qb.sup[0]/cost)):0,can=n>0;
            const label=quickSiege&&t==='mangonel'?reserveText('منجنيق الحجارة','Stone catapult'):tn(t);
            const info=tag=>`<span class="qb-siege-help">${tag}</span>`;
            const count=quickSiege&&heavyTab?info(reserveText('على الأرض','On field')+' '+men.filter(p=>p.troop===t).length):'';
            return `<button class="item tr ${can?'':'poor'}" data-raise="${t}" ${(S.qb.reserve||STORY||quickSiege)&&!can?'disabled':''} title="${esc2(label)}">${troopPic(t)}<span>${label}</span><small>📦 ${c}${count}</small><em class="can ${n?'':'zero'}">${n}</em></button>`;
        }).join('') : '';
        // every troop says plainly what it needs and what is missing, and where that comes from
        const idleN = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved).length;
        const hasBar = storesOf(0, 'barracks').length > 0;
        const why = (need) => {
            if (!hasBar) return `<small class="miss">${L('needBarracks')}</small>`;
            const miss = Object.entries(need).filter(([k, v]) => (sd.res[k] || 0) < v);
            if (miss.length) { const [k] = miss[0]; const from = OUT_OF[k]; return `<small class="miss">${L('missing', RES[k] ? RES[k].icon + ' ' + rn(k) : rn(k))}${from ? ' ← ' + bn(from) : ''}</small>`; }
            if (!idleN) return `<small class="miss">${L('noIdle')}</small>`;
            return '';
        };
        const canN = need => !hasBar ? 0 : Math.max(0, Math.min(idleN, ...Object.entries(need).map(([k, v]) => Math.floor((sd.res[k] || 0) / v))));
        const owned = !S.qb&&!S.raid ? rosterWaitingByType(0) : null;
        if(owned)for(const p of soldiersOf(0))if(!p.civilGuard)owned[p.troop]=(owned[p.troop]||0)+1;
        const troops = S.qb ? [] : ['spear', 'archer', 'sword', ...NEWT, ...SIEGE, ...BREACH].filter(t => isHeavy(t) === heavyTab).map(t => {
            const tr = TROOPS[t], need = tr.cost || { [tr.weapon]: 1 };
            const ok = hasBar && idleN > 0 && canAfford(0, need);
            const ic = tr.cost ? SICON[t] : RES[tr.weapon].icon;
            const n = canN(need);
            const count = !owned ? '' : `<small class="army-owned">${L('armyTypeOwned',tr.siege?(owned[t]||0):menN(owned[t]||0))}</small>`;
            return `<button class="item tr ${ok ? '' : 'poor'}" data-train="${t}">${troopPic(t)}<span>${tn(t)}</span>${count}<small>${costText(need)}</small>${why(need)}<em class="can ${n ? '' : 'zero'}">${n}</em></button>`;
        }).join('');
        const html = quickSiege&&heavyTab?qbBtns+sep+cmds:cmds+sep+qbBtns+troops;
        // the same buttons are left alone, so a finger on one is not lost when the bar refreshes
        if (menu.dataset.sig === html) return;
        menu.dataset.sig = html;
        menu.innerHTML = html;
        peekMenu();
        menu.querySelectorAll('[data-raise]').forEach(b => b.onclick = () => {
            const t=b.dataset.raise,before=S.qb?.mix?.queues?.[0]?.length||0;
            let n=0;for(let i=0;i<qbMany;i++)if(qbRaise(0,t))n++;
            if(!n)toast(quickSiege&&!qbCamp(0).length?reserveText('لازم تكون عندك ثكنة شغّالة.','You need an active barracks.'):L(STORY&&storySlotCount(0,t)<=0?'hattinFieldFull':'qbNoSup'),true);
            else if(quickSiege&&TROOPS[t].siege)toast((S.qb?.mix?.queues?.[0]?.length||0)>before?reserveText('المعدة اتسجّلت في الاحتياطي لحد ما يفضى مكان.','Siege engine is queued until a field slot opens.'):reserveText('خرج من الثكنة: ','Deployed from barracks: ')+tn(t));
            if(STORY)storyHud();
            menu.dataset.sig = ''; fillMenu();
        });
        menu.querySelectorAll('[data-train]').forEach(b => b.onclick = () => { const why = train(0, b.dataset.train); if (why) { toast(why, true); if (!coachOn) setTimeout(() => guideFor(b.dataset.train), 900); } else if (coachOn) { tut.trained = (tut.trained || 0) + 1; tut.tr[b.dataset.train] = (tut.tr[b.dataset.train] || 0) + 1; setTimeout(tickGoal, 30); } refreshBar(); fillMenu(); });
        menu.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => {
            if(STORY&&S.qb?.storyPending)return;
            const c = b.dataset.cmd, sd0 = S.sides[0];
            const finalRecall=trainLock()&&GOALS[goalI]?.key==='g10b';
            if(c==='qb-siege'&&quickSiege){tab='siege';fillTabs();fillMenu();menu.scrollLeft=0;return;}
            if (c === 'sel') {selectArmy(!armySel);if(armySel)acknowledgeTroop(chosenMen().length);}
            if (c === 'ability') { if (!useAbility(0)) toast(L('abWait', Math.ceil(abilityLeft(0))), true); }
            if (c === 'charge') { if(S.qb.storyPending){if(STORY_HANDOFF)return;storyEngage();}if (S.qb.reserve && S.qb.reserve.phase === 'forming') { startReserveCombat(); return; } S.qb.hold = false; const m = armySel ? chosenMen() : soldiersOf(0); m.forEach(qbSend); acknowledgeTroop(m.length); if(STORY)focusStoryAttack(m,S.sides[1]?.rally); toast(L('aSent', menN(m.length))); }
            if (c === 'many') qbMany = qbMany === 1 ? 5 : 1;
            // a rewarded ad, once per battle: eight more men at the rally point
            // the same offer in an online raid: eight more men, once per raid
            if (c === 'rreinf' && S.raid && !S.raid.reinf) showAd('raid', () => { S.raid.reinf = true; const r = S.sides[0].rally; const k = S.sides[1].keep; ['spear', 'spear', 'sword', 'sword', 'archer', 'archer', 'cav', 'cav'].forEach((t, n) => { const p = addSoldier(0, t, r[0] + (n % 4) * 1.5 - 2, r[1] + Math.floor(n / 4) * 1.5); if (k) { p.order = 'attack'; p.goalB = p.targetB = k; walkTo(p, k.x, k.z); } }); toast(L('adOk')); fillMenu(); });
            if (c === 'reinf' && !STORY && !S.qb.reserve && !S.qb.reinf) showAd('qb', () => { S.qb.reinf = true; const r = S.sides[0].rally || [S.sides[0].keep.x, S.sides[0].keep.z]; ['spear', 'spear', 'sword', 'sword', 'archer', 'archer', 'cav', 'cav'].forEach((t, n) => { const p = addSoldier(0, t, r[0] + (n % 4) * 1.5 - 2, r[1] + Math.floor(n / 4) * 1.5); if (!S.qb.hold) qbSend(p); }); toast(L('adOk')); fillMenu(); });
            if (c === 'hold') { if (S.qb.reserve && S.qb.reserve.phase === 'forming') return; S.qb.hold = !S.qb.hold; if (S.qb.hold) { const [rx, rz] = S.sides[0].rally; (armySel ? chosenMen() : soldiersOf(0)).forEach((p, i) => { p.order = 'move'; p.goalB = p.targetB = null; walkTo(p, rx + 14 + (i % 4) * 1.5, rz - 10 + (i * 1.3) % 20); }); } else soldiersOf(0).forEach(qbSend); }
            if (c === 'ferry') { if (!armySel) selectArmy(true); ferryPick = true; toast(L('ferryPick')); }
            if (c === 'pin' && (!castleGuardMode()||coachOn)) { let n = 0; for (const p of soldiersOf(0)) if ((p.onWall || p.climb) && !p.pinned) { p.pinned = true; n++; } if (n) savePlayerIntentSoon(); if(!ADVISOR_TEST||!n)toast(L('pinOk', menN(n))); if (coachOn && n) { tut.pinned = true; setTimeout(tickGoal, 50); } }
            if (c === 'unpin') { let n = 0; for (const p of soldiersOf(0)) if (p.pinned) { p.pinned = false; n++; } if (n) savePlayerIntentSoon(); toast(L('unpinOk', menN(n))); if (coachOn && n) { tut.unpinned = true; setTimeout(tickGoal, 50); } }
            if (c === 'form') { formation = FORMS[(FORMS.indexOf(formation) + 1) % FORMS.length]; toast(L('formOk', L('form_' + formation))); }
            if (c === 'guard') openCivilGuard();
            if (c === 'walls') { const n = manWalls(armySel ? chosenMen() : null); if (n) savePlayerIntentSoon(); selectArmy(false); if(!ADVISOR_TEST||!n)toast(n ? L('aWallsOk', menN(n)) : L('aWallsNone'), !n); if (coachOn && (n||soldiersOf(0).some(p=>p.onWall||p.climb))) { if (tut.def) tut.walled = true; else tut.climbed = true; setTimeout(tickGoal, 50); } }
            if(c==='home'){
                const hm=!finalRecall&&armySel?chosenMen():null,before=S.battle;
                acknowledgeTroop(order(0,'move',sd0.rally[0],sd0.rally[1],null,hm));
                for(const p of hm||freeMen()){p.held=false;p.manualPost=false;}
                selectArmy(false);toast(L(before?.canceled?'aAttackCanceled':'aGoingHome'));
                if(finalRecall){tut.returned=true;tickGoal();savePlayerIntentSoon();}
            }
            if(c==='attack'&&finalRecall){toast(trainCopy('attackOptional'));return;}
            if (c === 'attack'&&!ADVISOR_TEST&&!finalRecall) { const n = order(0, 'attack', S.sides[1].keep.x, S.sides[1].keep.z, S.sides[1].keep, armySel ? chosenMen() : null); acknowledgeTroop(n);selectArmy(false); toast(n ? L('aSent', menN(n)) : L('aNone'), !n); if (n && coachOn) { tut.sent = true; setTimeout(tickGoal, 50); } if (n && !trainLock()) setTimeout(cineOn, 600); }
            fillMenu();
        });
        return;
    }
    const showTowerChoice=PRIVATE_TEST_APP&&tab==='castle';
    const towerKinds=['tower','mangtower','volleytower'];
    const items=Object.entries(DEF).filter(([k,d])=>d.cat===tab&&k!=='volleytower'&&(!showTowerChoice||!towerKinds.includes(k)));
    const shown=items.map(([k,d])=>`<button class="item ${canBuild(d.cost)?'':'poor'}" data-k="${k}"><i>${ICON[k]||'🏠'}</i><span>${bn(k)}</span><small>${buildCostText(d.cost)}</small>${count(k)&&!d.line?`<em>${count(k)}</em>`:''}</button>`);
    if(showTowerChoice){const i=items.findIndex(([k])=>k==='wall');if(autoMode())shown.splice(i+1,0,`<button type="button" class="item" data-auto-wall><i>🧱</i><span>${autoCopy('السور التلقائي','Automatic perimeter')}</span></button>`);shown.splice(i+1,0,`<button type="button" class="item" data-tower-chooser><i>🗼</i><span>${L('defenseTowerChoice')}</span></button>`);}
    menu.innerHTML=shown.join('');
    const auto=menu.querySelector('[data-auto-wall]');if(auto)auto.onclick=()=>openAutoWall();
    const show=menu.querySelector('[data-tower-chooser]');
    if(show)show.onclick=()=>{const dialog=$('defensive-tower-chooser'), options=$('defensive-tower-options');
        const text=['towerBasicArrow','towerStone','b_volleytower'];
        options.innerHTML=towerKinds.map((k,i)=>`<li><button type="button" data-tower="${k}"><b>${L(text[i])}</b><small>${buildCostText(DEF[k].cost)}</small></button></li>`).join('');
        options.querySelectorAll('[data-tower]').forEach(b=>{b.onclick=()=>{dialog.close();startPlace(b.dataset.tower,true);};});
        $('defensive-tower-x').onclick=()=>dialog.close();if(!dialog.open)dialog.showModal();};
    peekMenu();
    menu.querySelectorAll('[data-k]').forEach(b => b.onclick = () => openBuildingCard(b.dataset.k));
}
function openBuildingCard(k){
    if (ONE_IS_ENOUGH.includes(k) && count(k) >= 1) toast(L('dupWarn', bn(k), count(k)), true);
    if(k==='gate'&&placing?.kind==='wall'&&!placing.moving&&coarsePlacement()){
        if(!placing.chain)startWallChain();
        if(placing.chain){if(!placing.chain.gateOn)toggleChainGate();return;}
    }
    startPlace(k,true);
}
// Ordinary Training previews open on a settled release, never on contact down and never by building.
// In the first lessons use the matching trusted Android TouchEvent as a fallback when WebView omits pointerup.
{
    const controlOf=el=>el?.closest?.('#menu button[data-k]');
    const early=()=>trainLock()&&goalI<FIRST_WALL_GOAL;
    const control=b=>{
        if(!trainLock()||!b||!allowedTrainingAction(b))return null;
        const k=b.dataset.k,d=DEF[k];
        if(d&&!d.line&&!d.bridge&&!['gate','tower','mangtower','volleytower'].includes(k))return ['card',k,menu];
        return null;
    };
    const active=new Set();let pointer=null,touch=null,handled=null;
    const distance=(g,e)=>Math.hypot(e.clientX-g.x,e.clientY-g.y);
    const tagged=(b,id,e,t)=>{
        const c=control(b);return c&&{id,type:c[0],key:c[1],row:c[2],tab,step:goalI,x:e.clientX,y:e.clientY,t,scroll:c[2].scrollLeft};
    };
    const short=(g,e,t)=>g&&distance(g,e)<=9&&t>=g.t&&t-g.t<450;
    const release=(g,e,t,id)=>{
        if(!short(g,e,t)||g.tab!==tab||g.step!==goalI||Math.abs(g.row.scrollLeft-g.scroll)>1)return;
        if(handled&&distance(handled,e)<=10&&Math.abs(t-handled.t)<=500)return;
        const b=controlOf(document.elementFromPoint(e.clientX,e.clientY)),c=control(b);
        if(!c||c[0]!==g.type||c[1]!==g.key||c[2]!==g.row)return;
        handled={id,x:e.clientX,y:e.clientY,t};
        openBuildingCard(g.key);
    };
    addEventListener('pointerdown',e=>{
        if(!e.isTrusted||e.pointerType!=='touch')return;
        if(e.isPrimary)active.clear(); // The prior contact may have ended without a PointerEvent.
        active.add(e.pointerId);pointer=null;handled=null;
        if(active.size===1&&e.isPrimary)pointer=tagged(controlOf(e.target),e.pointerId,e,e.timeStamp);
    },true);
    addEventListener('pointermove',e=>{
        if(pointer?.id===e.pointerId&&distance(pointer,e)>9)pointer=null;
    },{capture:true,passive:true});
    addEventListener('pointerup',e=>{
        if(!e.isTrusted||e.pointerType!=='touch')return;
        const one=active.size===1&&active.has(e.pointerId);active.delete(e.pointerId);
        const g=pointer;pointer=null;
        if(one&&g?.id===e.pointerId)release(g,e,e.timeStamp,e.pointerId);
    },true);
    const passive={capture:true,passive:true};
    addEventListener('touchstart',e=>{
        if(!e.isTrusted)return;
        touch=null;
        if(!early()||e.touches.length!==1||e.changedTouches.length!==1)return;
        const f=e.changedTouches[0];handled=null;
        touch=tagged(controlOf(f.target),f.identifier,f,e.timeStamp);
    },passive);
    addEventListener('touchmove',e=>{
        if(!e.isTrusted||!touch)return;
        if(e.touches.length!==1||e.touches[0].identifier!==touch.id||distance(touch,e.touches[0])>9)touch=null;
    },passive);
    addEventListener('touchend',e=>{
        if(!e.isTrusted||!touch)return;
        const g=touch;touch=null;
        if(e.touches.length||e.changedTouches.length!==1)return;
        const f=e.changedTouches[0];
        if(f.identifier===g.id)release(g,f,e.timeStamp,null);
    },passive);
    addEventListener('touchcancel',e=>{if(e.isTrusted){touch=null;pointer=null;}},passive);
    addEventListener('click',e=>{
        if(!handled||!e.isTrusted||distance(handled,e)>10||e.timeStamp-handled.t<0||e.timeStamp-handled.t>500)return;
        if(e.pointerType==='touch'){if(handled.id!==null&&e.pointerId>=0&&e.pointerId!==handled.id)return;}
        else if(!e.sourceCapabilities?.firesTouchEvents)return;
        handled=null;e.preventDefault();e.stopImmediatePropagation();
    },true);
    const clearPointer=e=>{if(active.delete(e.pointerId))pointer=null;};
    addEventListener('pointercancel',clearPointer,true);
    addEventListener('lostpointercapture',clearPointer,true);
    const clear=()=>{active.clear();pointer=touch=handled=null;};
    addEventListener('blur',clear);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
}
// the build and upgrade cards light up (or grey out) by themselves when wood, bricks… come back or run out,
// without leaving the tab: only the 'poor' look changes, so a finger on a card is never lost
setInterval(() => {
    try {
        if (!menu || !S || !S.sides || !S.sides[0] || tab === 'army' || tab === 'siege') return;
        menu.querySelectorAll('[data-k]').forEach(b => { const d = DEF[b.dataset.k]; if (d) b.classList.toggle('poor', !canBuild(d.cost)); });
        menu.querySelectorAll('[data-up]:not(.locked)').forEach(b => {
            const lv = S.lv[b.dataset.up] || 1, c = upCost(lv);
            b.classList.toggle('poor', !(lv < MAXLV && S.glory >= c.glory && canAfford(0, c.res)));
        });
    } catch (e) { /* still loading */ }
}, 600);
// ---------------------------------------------------------------- missions and medals
PR.listen(m => { floatBig(m.ic + ' ' + L(m.id)); toast(L('medalNew', L(m.id))); }, m => toast('✅ ' + L('dDone', L('d_' + m.id, m.goal))));
function openMedals() {
    const draw = () => {
        const ds = PR.daily(), md = PR.medals();
        $('md-daily').innerHTML = ds.map((m, i) => `<div class="mrow ${m.claimed ? 'done' : ''}"><span>${L('d_' + m.id, m.goal)}</span><div class="mbar"><i style="width:${Math.round(m.have / m.goal * 100)}%"></i></div>
            ${m.claimed ? '<b>✔</b>' : m.have >= m.goal ? `<button data-claim="${i}">⭐ 3</button><button data-claim2="${i}" class="gold">📺 ⭐ 6</button>` : `<small>${m.have}/${m.goal}</small>`}</div>`).join('') + (PR.bank() ? `<p class="note">${L('bankWait', PR.bank())}</p>` : '');
        const st = PR.streak();
        $('md-daily').insertAdjacentHTML('afterbegin', `<div class="streak">${L('streakT', st.streak)}<div class="sdays">${st.gifts.map((gf, k) => `<span class="${k < st.day ? 'got' : ''}">${L('streakD', k + 1)}<b>⭐${gf}</b></span>`).join('')}</div></div>`);
        $('md-medals').innerHTML = PR.MEDALS.map(m => `<div class="medal ${md[m.id] ? 'on' : ''}"><i>${m.ic}</i><b>${L(m.id)}</b><small>${L(m.id + 'i')}</small></div>`).join('');
        $('md-daily').querySelectorAll('[data-claim]').forEach(b => b.onclick = () => { const gl = PR.claim(+b.dataset.claim); if (gl) toast(L('bankAdd', gl)); draw(); medalDot(); });
        // double it for a short ad
        $('md-daily').querySelectorAll('[data-claim2]').forEach(b => b.onclick = () => showAd('daily', () => { const gl = PR.claim(+b.dataset.claim2, 2); if (gl) toast(L('bankAdd', gl)); draw(); medalDot(); }));
    };
    draw();
    $('medals').classList.add('on');
}
$('medals-top-x').onclick = () => $('md-close').click();
$('md-close').onclick = () => $('medals').classList.remove('on');
// a red dot on the medal buttons while a finished mission waits
function medalDot() { const on = PR.ready(); for (const id of ['medalbtn', 'start-medals', 'mm-medals']) { const b = $(id); if (b) b.classList.toggle('dot', on); } }
setInterval(medalDot, 3000); setTimeout(medalDot, 1500);
// the daily check-in, once a day when the game opens
function dailyRewardCopy(day,glory){
    const num=n=>LANG==='ar'?String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[Number(d)]):n;
    return L('streakGot',num(day),num(glory));
}
if (!STORY&&!ADVISOR_TEST&&!TEST_DEFENSE&&!(PRIVATE_TEST_APP&&q.get('mode')==='raid')) setTimeout(() => { const ci=PR.checkIn(); if(ci){floatBig('📅');toast(dailyRewardCopy(ci.day,ci.gift));medalDot();} },3500);
$('start-medals').onclick = openMedals;
$('medalbtn').onclick = openMedals;
const ONE_IS_ENOUGH = ['stockpile', 'granary', 'armory', 'barracks', 'khan'];
// which building makes each good, to tell the player where a missing one comes from
const OUT_OF = Object.fromEntries(Object.entries(DEF).filter(([, d]) => d.out).reverse().map(([k, d]) => [d.out, k]));
const SICON = { ram: '🐏', ladder: '🪜', siegetower: '🗼', mangonel: '🪨', springald: '🏹', ballista: '🎯', cav: '🐎', slinger: '🪨', naft: '🔥', assassin: '🗡️' };
const ICON = { bridge: '🌉', shipyard: '⚓', mangtower: '🏯', khan: '🐪', dock: '⛵', sheepfold: '🐑', stable: '🐎', potter: '🏺', garden: '🍅', worship: '🕌', mangonel: '🪨', ballista: '🎯', moat: '〰️', stockpile: '📦', granary: '🏺', armory: '🛡️', house: '🏠', wall: '🧱', tower: '🗼', gate: '🚪', woodcutter: '🪓', claypit: '🟫', kiln: '🔥', mine: '⛏️',
    farm: '🌾', mill: '🌬️', bakery: '🍞', hunter: '🦌', fisher: '🎣', bowyer: '🏹', spearmaker: '🔱', smith: '⚒️', barracks: '⚔️' };
function selectArmy(on, quiet = false) {
    armySel = on;
    if(on&&castleInspectionBuilding)hidePanels();
    if (!on) { selTypes.clear(); boxSel = null; }
    for (const p of soldiersOf(0)) p.fig.scale = on && fieldSelectable(p) && (!boxSel||boxSel.has(p.id)) ? 1.08 : 1;
    if (on) { tab = 'army'; fillTabs(); fillMenu(); if (!quiet) toast(L(lastMouse ? 'aSelHintPC' : 'aSelHint')); }
    else if (tab === 'army' || tab === 'siege') fillMenu();
    $('selbar').dataset.sig = ''; fillSelBar();
}
const guardAmount=$('guard-amount');
function civilGuardChoices(amount=Infinity){
    const modern=castleGuardMode(), guards=soldiersOf(0).filter(p=>p.civilGuard);
    const eligible=modern?(armySel?chosenMen():freeMen()).filter(castleGuardEligible):armySel?chosenMen().filter(p=>civilGuardEligible(p)):[];
    const byType=new Map(), assigned=new Map(), fresh=new Map(), add=[];
    for(const p of guards)assigned.set(p.troop,(assigned.get(p.troop)||0)+1);
    for(const p of eligible){if(!byType.has(p.troop))byType.set(p.troop,[]);byType.get(p.troop).push(p);}
    while(add.length<amount && guards.length+add.length<CIVIL_GUARD_MAX && byType.size){
        let choice=null;
        for(const t of byType.keys())if(choice===null||(modern&&(fresh.get(t)||0)!==(fresh.get(choice)||0)?(fresh.get(t)||0)<(fresh.get(choice)||0):(assigned.get(t)||0)<(assigned.get(choice)||0)))choice=t;
        const queue=byType.get(choice);
        add.push(queue.shift());assigned.set(choice,(assigned.get(choice)||0)+1);fresh.set(choice,(fresh.get(choice)||0)+1);
        if(!queue.length)byType.delete(choice);
    }
    return {guards,eligible,add,max:Math.max(0,Math.min(CIVIL_GUARD_MAX-guards.length,eligible.length))};
}
function guardMix(men){
    const by=new Map();for(const p of men)by.set(p.troop,(by.get(p.troop)||0)+1);
    return [...by].map(([t,n])=>tn(t)+' '+menN(n)).join(' · ');
}
function guardRequested(){
    const text=guardAmount.value.trim().replace(/[٠-٩۰-۹]/g,m=>String(m.charCodeAt(0)&15)).replace(/[٬,]/g,'');
    const n=/^\d{1,6}$/.test(text)?Number(text):0;
    return n>0&&n%MEN===0?n/MEN:0;
}
function refreshCivilGuard(){
    const modern=castleGuardMode(), requested=modern?guardRequested():Infinity;
    const {guards,eligible,add,max}=civilGuardChoices(requested);
    $('guard-roster').textContent=guards.length?L('civilGuardCount',menN(guards.length))+': '+guardMix(guards):L('civilGuardZero');
    $('guard-sizing').hidden=!modern;
    const legacy=modern?guards.filter(p=>!p.castleGuard).length:0;
    const activate=$('guard-convert');activate.hidden=!legacy;
    activate.textContent=legacy?L('castleGuardConvert',menN(legacy)):'';
    const hint=$('guard-hint'), assign=$('guard-assign');
    if(modern){
        hint.textContent=!eligible.length?L('castleGuardNone'):!max?L('civilGuardLimit',menN(CIVIL_GUARD_MAX)):L('castleGuardInfo');
        const valid=requested>0&&requested<=max&&add.length===requested;
        $('guard-range').textContent=max?L('castleGuardRange',menN(1),menN(max)):'';
        const offers=[1,3,6,12];if(max>0&&!offers.includes(max))offers.push(max);
        const presets=$('guard-presets'), options=offers.filter(n=>n<=max), sig=options.join(',');
        if(presets.dataset.options!==sig){
            presets.dataset.options=sig;presets.replaceChildren(...options.map(n=>{
                const b=document.createElement('button');b.type='button';b.textContent=menN(n);b.dataset.amount=n;
                b.onclick=()=>{guardAmount.value=String(n*MEN);refreshCivilGuard();};return b;
            }));
        }
        for(const b of presets.children)b.setAttribute('aria-pressed',String(Number(b.dataset.amount)===requested));
        $('guard-preview').textContent=valid?L('castleGuardMix',guardMix(add)):guardAmount.value.trim()&&max?L('castleGuardInvalid',menN(1),menN(max)):'';
        assign.textContent=valid?L('castleGuardAssign',menN(requested)):L('castleGuardAction');assign.disabled=!valid;
    }else{
        hint.textContent=eligible.length>add.length?L('civilGuardLimit',menN(CIVIL_GUARD_MAX)):armySel&&!eligible.length?L('civilGuardNone'):L('civilGuardInfo');
        assign.textContent=armySel?L('civilGuardAssign',menN(add.length)):L('civilGuardPick');assign.disabled=armySel&&!add.length;
    }
    const release=$('guard-release');release.hidden=!guards.length;release.textContent=L('civilGuardRelease',menN(guards.length));
}
function openCivilGuard(){
    if(!civilGuardMode())return;
    cancelPlace();hidePanels();guardAmount.value='';refreshCivilGuard();
    const teaching=trainLock()&&GOALS[goalI]?.key==='g22', note=$('guard-lesson-note');
    note.hidden=!teaching;note.textContent=teaching?lessonCopy('guard-lesson'):'';
    if(!$('civil-guard').open)$('civil-guard').showModal();
}
$('civil-guard').addEventListener('close',()=>{
    if(trainLock()&&GOALS[goalI]?.key==='g22'){
        tut.guardSeen=true;tickGoal();coachTick();savePlayerIntentSoon();
    }
});
guardAmount.oninput=refreshCivilGuard;
$('guard-top-x').onclick=()=>$('guard-close').click();
$('guard-close').onclick=()=>$('civil-guard').close();
$('guard-assign').onclick=()=>{
    if(!civilGuardMode())return;
    const modern=castleGuardMode();
    if(!modern&&!armySel){$('civil-guard').close();selectArmy(true);return;}
    const wanted=modern?guardRequested():Infinity,{add,max}=civilGuardChoices(wanted);
    if(!add.length||modern&&(wanted>max||add.length!==wanted))return;
    for(const p of add)setCivilGuard(p,true,modern);
    $('civil-guard').close();selectArmy(false);refreshBar();savePlayerIntentSoon();
    toast(L('civilGuardAssigned',menN(add.length)));
};
$('guard-convert').onclick=()=>{
    if(!castleGuardMode())return;
    const {guards}=civilGuardChoices(0), legacy=guards.filter(p=>!p.castleGuard);
    if(!legacy.length)return;
    for(const p of legacy)setCivilGuard(p,true,true);
    refreshCivilGuard();savePlayerIntentSoon();
    toast(L('castleGuardConverted',menN(legacy.length)));
};
$('guard-release').onclick=()=>{
    const {guards}=civilGuardChoices(0);if(!guards.length)return;
    for(const p of guards){
        // Keep a released archer on his current resolved roof; regular army orders can bring him down.
        if(p.castleGuard&&p.guardRoofMove){
            const b=p.onWall;
            p.x=p.guardRoofMove.fromX;p.z=p.guardRoofMove.fromZ;
            p.y=liveRoof(b)?roofH(b):W.groundHeight(p.x,p.z);
        }
        setCivilGuard(p,false);
    }
    $('civil-guard').close();refreshBar();savePlayerIntentSoon();
    toast(L('civilGuardReleased',menN(guards.length)));
};
let openInfo = null, castleInspectionBuilding=null;
const inspectOutlineGeo=new THREE.BufferGeometry();
inspectOutlineGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(48),3));
const inspectOutline=new THREE.LineSegments(inspectOutlineGeo,new THREE.LineBasicMaterial({color:'#ffe079',depthTest:false,depthWrite:false,transparent:true,opacity:.92}));
inspectOutline.name='castle-inspection-focus';inspectOutline.visible=false;inspectOutline.frustumCulled=false;inspectOutline.renderOrder=5;scene.add(inspectOutline);
function setCastleInspectionFocus(b){
    castleInspectionBuilding=b?.alive&&b.side===0?b:null;
    inspectOutline.visible=!!castleInspectionBuilding;if(!inspectOutline.visible)return;
    const hw=b.def.w*W.CELL*.5+.12,hd=b.def.d*W.CELL*.5+.12,f=(b.kind==='wall'?4.6:.1)*(b.mesh.scale.y||1);
    const a=inspectOutlineGeo.attributes.position;let k=0;
    for(const x of [-1,1])for(const z of [-1,1]){
        const u=b.x+x*hw,v=b.z+z*hd,h=Math.max(W.groundHeight(u,v),b.mesh.position.y)+f+.1,len=Math.min(.62,hw*.62,hd*.62);
        a.setXYZ(k++,u,h,v);a.setXYZ(k++,u-x*len,h,v);a.setXYZ(k++,u,h,v);a.setXYZ(k++,u,h,v-z*len);
    }
    a.needsUpdate=true;
}
function shipStatus(state){return state==='load'?L('shipBoardingStage'):state==='sail'?L('shipAway'):L('shipStanding');}
function shipRoster(sh){const cargo=liveShipCargo(sh),types=new Map();for(const p of cargo)types.set(p.troop,(types.get(p.troop)||0)+1);return {n:cargo.length,types};}
function landingText(sh){
    const r=sh.landingReport;if(!r||performance.now()-r.at>16000)return '';
    return r.blocked?(r.landed?L('shipLandedPartial',menN(r.landed)):L('shipLandedNone')):L('shipLandedNow',menN(r.landed));
}
function refreshShipPanel(yard){
    const sh=yard.ship,root=$('info'),status=root.querySelector('[data-ship-status]');
    if(!sh||!yard.alive||yard!==openInfo||!root.classList.contains('on'))return;
    const {n,types}=shipRoster(sh),controls=[...root.querySelectorAll('[data-ship-type]')];
    if(status?.dataset.shipStatus!==sh.state||types.size!==controls.length||controls.some(e=>!types.has(e.dataset.shipType))){
        // In-place updates elsewhere invalidate the old HTML signature; rebuild if the row structure changes.
        delete root.dataset.sig;showInfo(yard,true);return;
    }
    const tally=root.querySelector('[data-ship-aboard]'),result=root.querySelector('[data-ship-result]');
    const text=L('shipAboardOnly',menN(n)),landed=landingText(sh);
    let changed=false;
    if(tally&&tally.textContent!==text){tally.textContent=text;tally.dataset.shipAboard=n;changed=true;}
    if(result&&result.textContent!==landed){result.textContent=landed;result.hidden=!landed;changed=true;}
    for(const e of controls){const count=menN(types.get(e.dataset.shipType));if(e.textContent!==count){e.textContent=count;changed=true;}}
    if(changed)delete root.dataset.sig;
}

function showInfo(b, quiet = false) {
    if(castleInspectionBuilding&&b!==castleInspectionBuilding)setCastleInspectionFocus(null);
    openInfo = b;
    const el = $('info');
    el.classList.add('on');
    const sd = S.sides[b.side];
    el.classList.toggle('ship-info',b.kind==='shipyard'&&b.side===0&&!!b.ship&&b.rise>=1);
    el.classList.toggle('mobile-gate-info',!!b.mobileCrew);
    let body = '';
    if (b.side !== 0) body = `<p>${L('iEnemy')}</p>`;
    else if (b.kind === 'keep') {
        body = `<p>${L('iPop', sd.pop, sd.cap, Math.round(sd.popularity))}</p>
            <p class="dim">${L('i_keep')}</p>`;
    } else if (b.kind === 'barracks') {
        body = `<p>${L('iBarracks')}</p><div class="row">${['spear', 'archer', 'sword'].map(t => `<button data-train="${t}">${tn(t)} (${Math.floor(sd.res[TROOPS[t].weapon])})</button>`).join('')}</div>`;
    } else {
        const st = b.rise < 1 ? L('iBuilding') : b.def.job ? (b.worker ? (b.note || L('iWorking')) : (b.note || L('iWaitWorker'))) : infoOf(b.kind);
        body = `<p>${st}</p>${infoOf(b.kind) && b.def.job ? `<p class="dim">${infoOf(b.kind)}</p>` : ''}`;
        if (b.kind === 'stockpile' || b.kind === 'granary' || b.kind === 'armory') {
            const list = Object.entries(STORE_OF).filter(([, s]) => s === b.kind).map(([r]) => `${RES[r].icon} ${Math.floor(sd.res[r])}`).join(' · ');
            body += `<p>${list}</p>`;
        }
    }
    if (b.kind === 'keep' && b.side === 0) body += `<div class="row"><button data-feast>🎉 ${L('feast')}</button></div><p class="dim">${sd.feastT > 0 ? L('feastOn', Math.ceil(sd.feastT)) : L('feastHint')}</p><p class="dim">${moodWhy(sd)}</p>`;
    if (b.kind === 'granary' && b.side === 0) body += marketHtml();
    if (b.kind === 'gate' && b.side === 0 && b.rise >= 1) {
        const md = b.gateMode || 'auto';
        if(b.mobileCrew)body=`<p>${L('gearNow', tn(b.mobileCrew.troop))}</p>`;
        body += `<div class="row">${['auto', 'open', 'shut'].map(m => `<button data-gmode="${m}" class="${md === m ? 'on' : ''}">${L('gate_' + m)}</button>`).join('')}</div>`;
        body += b.roofAsset ? '' : b.mobileCrew ? `<div class="row"><button data-mobile-unload>${L('gearUnload')}</button></div>` : b.engine ? `<p>${L('gateHas', bn(b.engine))}</p><div class="row"><button data-geng="">✖ ${L('gateDrop')}</button></div>`
            : `<p class="dim">${L('gateTopHint')}</p><div class="row">${GATE_ENGINES.map(k => `<button data-geng="${k}" class="${canAfford(0, DEF[k].cost) ? '' : 'poor'}">${bn(k)} · ${costText(DEF[k].cost)}</button>`).join('')}</div>`;
        if(gateTransferMode()&&!b.mobileCrew&&!b.engine){const match=gateMobileAvailable(b);body+=match?`<div class="row"><button data-mobile-load="${match.p.id}">${L('gearLoad',tn(match.p.troop))}</button></div>`:`<p class="dim">${L('gearBring')}</p>`;}
    }
    if(b.kind==='wall'&&gateTransferLive(b)){
        const m=gateMobileAvailable(b);
        if(b.mobileCrew)body+=`<p>${L('gearNow',tn(b.mobileCrew.troop))}</p><div class="row"><button data-mobile-unload>${L('gearUnload')}</button></div>`;
        else if(m)body+=`<div class="row"><button data-mobile-load="${m.p.id}">${L('gearLoad',tn(m.p.troop))}</button></div>`;
    }
    if(gateTransferLive(b)){
        if(b.roofAsset)body+=`<p>${L('gearFixedTop',bn(b.roofAsset.kind))}</p><button data-fixed-unload>${L('gearUnload')}</button>`;
        else {const src=fixedRoofCandidates(b)[0];if(src)body+=`<div class="row"><button data-fixed-load="${src.id}">${L('gearFixedRaise',bn(src.kind))}</button></div>`;}
    }
    if (b.kind === 'shipyard' && b.side === 0 && b.ship && b.rise >= 1) {
        const sh=b.ship,st=sh.state,{n,types}=shipRoster(sh),note=landingText(sh);
        if(cityStreetRules())body+=`<p class="dim">${L('harborTier',lvOf(0,'harbor'),MAXLV)}</p>`;
        const atHome = !sh.noBerth&&Math.hypot(sh.x - sh.home[0], sh.z - sh.home[1]) < 15;
        if(sh.noBerth)body+=`<p class="dim">${guestText('مفيش مرسى صالح عند الترسانة دي. انقلها لمكان مناسب على المية.','This old shipyard has no safe berth. Move it to a marked shipyard site.')}</p>`;
        body+=`<p data-ship-status="${st}">${shipStatus(st)}</p><p class="ship-tally" data-ship-aboard="${n}" role="status">${L('shipAboardOnly',menN(n))}</p><p class="ship-report" data-ship-result${note?'':' hidden'}>${note}</p>`;
        if(st==='load')body+=`<div class="row"><button data-shipstop>⛔ ${L('shipStopLoad')}</button></div>`;
        if(n)body+=`<div class="row">${[...types].map(([t,count])=>`<button data-unl="${t}">⬇️ ${tn(t)} <span data-ship-type="${t}">${menN(count)}</span></button>`).join('')}<button data-unl="*">⬇️ ${L('shipUnloadAll')}</button></div>`;
        if ((!sh.noBerth||sh.recoveredAfloat)&&(st === 'dock' || st === 'load')) {
            let row = '';
            if (atHome) row += `<button data-shipload>⛵ ${L('shipLoad')}</button>`;
            if (st === 'dock') row += `<button data-shipgo>🧭 ${L('shipSteer')}</button>`;
            if (st === 'dock' && !atHome&&!sh.noBerth) row += `<button data-shiphome>🏠 ${L('shipBack')}</button>`;
            body += `<div class="row">${row}</div>`;
            if (atHome) body += `<p class="dim">${L(armySel ? 'shipLoadSel' : 'shipLoadAll')}</p>`;
        }
    }
    const hp = b.maxHp ? `<div class="hp"><i style="width:${Math.max(0, b.hp / b.maxHp * 100)}%"></i></div>` : '';
    const html = `<div class="overlay-topline"><h3>${bn(b.kind)}</h3><button type="button" class="game-top-x" data-info-top-x aria-label="${esc(L('close'))}">×</button></div>${hp}${body}<div class="row end">${b.side === 0 && !/keep|wall/.test(b.kind) && !b.bridgeWork && !b.mobileCrew && !b.roofAsset && b.rise >= 1 ? `<button data-move>↔ ${L('move')}</button>` : ''}${b.side === 0 && !b.mobileCrew && !b.roofAsset && !/keep|campfire/.test(b.kind) ? `<button class="danger" data-del>${L('demolish')}</button>` : ''}<button data-close>${L('close')}</button></div>`;
    if (quiet && el.dataset.sig === html) return;
    el.dataset.sig = html;
    el.innerHTML = html;
    const fe = el.querySelector('[data-feast]'); if (fe) fe.onclick = () => feast();
    el.querySelectorAll('[data-gmode]').forEach(x => x.onclick = () => { b.gateMode = x.dataset.gmode === 'auto' ? null : x.dataset.gmode; pathVer++; toast(L('gate_' + x.dataset.gmode + 'T')); showInfo(b); });
    el.querySelectorAll('[data-geng]').forEach(x => x.onclick = () => {
        const k = x.dataset.geng;
        if (b.mobileCrew||b.roofAsset) return;
        if (k && !canAfford(0, DEF[k].cost)) { toast(L('pNoRes'), true); return; }
        if (k) { pay(0, DEF[k].cost); refreshBar(); }
        mountEngine(b, k || null); toast(k ? L('gateMounted', bn(k)) : L('gateDropped')); showInfo(b);
    });
    const fixedLoad=el.querySelector('[data-fixed-load]'),fixedUnload=el.querySelector('[data-fixed-unload]');
    if(fixedLoad)fixedLoad.onclick=()=>{if(!raiseFixedWeapon(b,byId.get(+fixedLoad.dataset.fixedLoad)))toast(L('gearBring'),true);showInfo(b);};
    if(fixedUnload)fixedUnload.onclick=()=>{if(!lowerFixedWeapon(b))toast(L('gearNoLanding'),true);showInfo(b);};
    const gload=el.querySelector('[data-mobile-load]'),gunload=el.querySelector('[data-mobile-unload]');
    if(gload)gload.onclick=()=>{if(!loadGateMobile(b,S.people.find(p=>p.id===+gload.dataset.mobileLoad)))toast(L('gearBring'),true);else savePlayerIntentSoon();showInfo(b);};
    if(gunload)gunload.onclick=()=>{if(!groundGateMobile(b))toast(L('gearNoLanding'),true);else savePlayerIntentSoon();showInfo(b);};
    const sl = el.querySelector('[data-shipload]'); if (sl) sl.onclick = () => { loadShip(b, armySel ? chosenMen() : freeMen()); selectArmy(false); showInfo(b); };
    const sg = el.querySelector('[data-shipgo]'); if (sg) sg.onclick = () => { shipSteer = b; hidePanels(); toast(L('shipWhere'), true); cam.goal = [b.ship.x, b.ship.z, 70]; };
    const shb = el.querySelector('[data-shiphome]'); if (shb) shb.onclick = () => { sailShip(b, b.ship.home[0], b.ship.home[1], false); hidePanels(); };
    el.querySelectorAll('[data-unl]').forEach(button=>button.onclick=()=>{
        const kind=button.dataset.unl;unloadShip(b,kind==='*'?null:kind);refreshShipPanel(b);
    });
    const sst = el.querySelector('[data-shipstop]'); if (sst) sst.onclick = () => { stopLoading(b); showInfo(b); };
    el.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => { trade(x.dataset.buy, x.dataset.pay); showInfo(b, true); });
    el.querySelectorAll('[data-pay]').forEach(x => { if (!x.dataset.buy) x.onclick = () => { marketPay = x.dataset.pay; showInfo(b, true); }; });
    el.querySelectorAll('[data-tax]').forEach(x => x.onclick = () => { sd.tax = +x.dataset.tax; showInfo(b); });
    el.querySelectorAll('[data-train]').forEach(x => x.onclick = () => { const why = train(0, x.dataset.train); if (why) toast(why, true); showInfo(b); });
    // touch: act on pointerdown - the synthetic click comes ~300ms late and the panel may have re-rendered by then
    const press = (elm, fn) => { if (!elm) return; elm.onpointerdown = (e) => { e.preventDefault(); fn(); }; };
    press(el.querySelector('[data-move]'),()=>{if(openInfo===b&&b.alive&&byId.get(b.id)===b)startMove(b);});
    press(el.querySelector('[data-del]'),()=>{if(openInfo!==b||!b.alive||byId.get(b.id)!==b)return;if(b.mobileCrew||b.roofAsset){toast(L('gearUnloadFirst'),true);return;}removeBuilding(b);hidePanels();});
    press(el.querySelector('[data-close]'), hidePanels);
    el.querySelector('[data-info-top-x]').onclick=hidePanels;
    if (!quiet) cancelPlace();
}
// ---------------------------------------------------------------- the people's mood: why, and how to mend it
function moodWhy(sd) {
    const why = [];
    if (FOODS.every(f => (sd.res[f] || 0) < 1)) why.push(L('whyNoFood'));
    else if (FOODS.filter(f => sd.res[f] >= 1).length < 2) why.push(L('whyOneFood'));
    if ((sd.cap || 0) <= (sd.pop || 0)) why.push(L('whyCrowded'));
    if (!S.buildings.some(b => b.side === 0 && b.kind === 'worship' && b.alive)) why.push(L('whyNoWorship'));
    return why.length ? L('whyLabel') + ' ' + why.join(' · ') : L('whyHappy');
}
function feast() {
    const sd = S.sides[0];
    if (sd.feastT > 0) return;
    // a feast costs twenty rations of whatever food there is
    let need = 20;
    const have = FOODS.reduce((s, f) => s + Math.floor(sd.res[f] || 0), 0);
    if (have < need) { toast(L('feastNo'), true); return; }
    for (let guard = 0; need > 0 && guard < 200; guard++) { const f = FOODS.filter(x => sd.res[x] >= 1)[guard % 4] || FOODS.find(x => sd.res[x] >= 1); if (!f) break; sd.res[f]--; need--; }
    sd.popularity = Math.min(100, sd.popularity + 12); sd.feastT = 120;
    toast(L('feastDone'));
    const fire = sd.fire; if (fire) for (let i = 0; i < 6; i++) puff(fire.x + (Math.random() - 0.5) * 3, fire.y + 1.5, fire.z + (Math.random() - 0.5) * 3, 1.2, 3, 1.2, 1);
    refreshBar();
}
// ---------------------------------------------------------------- the market at the granary: barter, goods for goods
const PRICE = { wood: 1, clay: 1, bricks: 2, iron: 6, wheat: 1.5, flour: 2.5, bread: 3, meat: 3, fish: 3, veg: 2.5, bow: 8, spear: 6, sword: 14, horse: 12, firepot: 4 };
let marketPay = 'wood';
const LOT = 5;
function lotCost(buy, pay) { return Math.ceil(PRICE[buy] * LOT * 1.25 / PRICE[pay]); }   // the merchant keeps a quarter
function marketHtml() {
    const r = S.sides[0].res;
    const pays = Object.keys(PRICE).filter(k => r[k] >= 1);
    if (!pays.includes(marketPay)) marketPay = pays[0] || 'wood';
    return `<h4 class="mk">🏪 ${L('market')}</h4><p class="dim">${L('marketHint')}</p>
        <div class="row">${pays.map(k => `<button data-pay="${k}" class="${k === marketPay ? 'on' : ''}">${RES[k].icon} ${Math.floor(r[k])}</button>`).join('')}</div>
        <div class="row">${Object.keys(PRICE).filter(k => k !== marketPay).map(k => { const c = lotCost(k, marketPay); return `<button data-buy="${k}" data-pay="${marketPay}" class="${r[marketPay] >= c ? '' : 'poor'}">+${LOT} ${RES[k].icon} ← ${c} ${RES[marketPay].icon}</button>`; }).join('')}</div>`;
}
function trade(buy, pay) {
    const r = S.sides[0].res, c = lotCost(buy, pay);
    if (r[pay] < c) { toast(L('pNoRes'), true); return; }
    r[pay] -= c; r[buy] += LOT;
    toast(L('traded', LOT, rn(buy), c, rn(pay)));
    refreshBar();
}
function hidePanels(){openInfo=null;setCastleInspectionFocus(null);$('info').classList.remove('on','ship-info');}
let toastT = 0;
function toast(text, bad = false) {
    const el = $('toast');
    el.textContent = text; el.className = 'on' + (bad ? ' bad' : '');
    toastT = 3.2;
}
$('place-ok').onclick = commitPlace;
// X always discards the uncommitted preview. Unlike a lesson Skip, it cannot advance coaching.
$('place-top-x').onclick = cancelPlace;
$('place-no').onclick = () => { if (coachOn && !classicTraining() && placing && !placing.moving && GOALS[goalI]?.key!=='g9') { coachSkip.add(placing.kind); setTimeout(tickGoal, 30); } cancelPlace(); };
$('speed').onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 4 : 1; $('speed').textContent = L('speed', S.speed); };
$('mute').onclick = () => { muted = !muted; SND.setMuted(muted); if(muted){victoryAudio.stop();unitVoice.stop();if(typeof classicVoice!=='undefined')classicVoice.media?.pause();if(typeof lessonVoiceStop==='function')lessonVoiceStop();} setPref('muted', muted ? '1' : ''); $('mute').textContent = muted ? '🔇' : '🔊'; };
$('end-menu').onclick = () => { if(entryPage.practice){leaveEntryPractice(false);return;} try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };
$('again').onclick = () => { try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } location.reload(); };

// the start screen: language, then side
paint();
document.title = L('title') + ': ' + L('modeCastle');
$('speed').textContent = L('speed', 1);
// ---------------------------------------------------------------- settings
// the language follows the phone's own unless he picks another here; sound, picture quality, button size
const pref = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage may be off */ } };
function applyQuality() {
    const low = pref('quality', 'high') === 'low';
    renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = !low;
    applyRecoveryGraphics();
    scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => { x.needsUpdate = true; }); } });
    renderer.setSize(innerWidth, innerHeight);
}
function applyLogo() {
    const src = (typeof LANG !== 'undefined' ? LANG : document.documentElement.lang) === 'ar' ? 'img/logo-ar.jpg' : 'img/logo-en.jpg';
    for (const id of ['menu-logo', 'intro-logo']) { const el = document.getElementById(id); if (el && !el.src.endsWith(src)) el.src = src; }
}
// the resource bar starts where the buttons end, however many buttons there are
function fitBar() {
    const t = $('tools'),bar=$('bar'); if (!t||!bar) return;
    // Keep the landscape toolbar measurement out of the portrait HUD layout.
    if(innerHeight>innerWidth){bar.style.removeProperty('left');return;}
    const r = t.getBoundingClientRect();
    bar.style.left = Math.round(r.right + 8) + 'px';
}
addEventListener('resize', () => setTimeout(fitBar, 60));
function applyUi() {
    setTimeout(() => { fitBar(); applyLogo(); }, 0);
    const ui = pref('ui', 'auto');
    document.body.classList.toggle('compact', ui === 'small' || ui === 'tiny' || (ui === 'auto' && Math.min(innerWidth, innerHeight) < 560));
    document.body.classList.toggle('tiny', ui === 'tiny');
    document.body.classList.toggle('portrait', innerHeight > innerWidth);
}
addEventListener('resize', () => applyUi());
// how the phone is held: landscape, portrait, or turn with the phone
function applyOrient() {
    const v = pref('orient', 'landscape');
    try { window.AndroidApp && window.AndroidApp.setOrientation(v); } catch (e) { /* no bridge in the browser */ }
    try { if (screen.orientation && screen.orientation.lock && v !== 'auto') screen.orientation.lock(v).catch(() => {}); } catch (e) { /* not allowed outside fullscreen */ }
}
applyOrient();
function savedDifficulty(value) { return Object.prototype.hasOwnProperty.call(DIFF, value) ? value : 'normal'; }
function paintStorySchedule(api,enabled){
    const next=$('story-schedule-next'),hist=$('story-schedule-history'),check=$('story-schedule-check'),btn=$('story-background-check'),attempt=$('story-schedule-check-attempt');
    if(!api?.storyScheduleDetails||!api?.scheduleStoryCheck){next.hidden=hist.hidden=check.hidden=btn.hidden=attempt.hidden=true;return;}
    const d=JSON.parse(api.storyScheduleDetails()),dt=new Intl.DateTimeFormat(LANG,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    const when=n=>Number.isFinite(n)&&n>0?dt.format(n):L('storyNone');
    const reason={retry:'storyRetry',queue_failed:'storyQueueFailed',pending:'storyQueuePending',uncertain:'storyUncertain',blocked:'storyBlocked'};
    const more=(code)=>reason[code]?` ${L(reason[code])}`:'';
    btn.hidden=false;btn.disabled=!!d.checkDue&&d.checkState!=='queue_failed';
    btn.onclick=()=>{$('story-test-status').hidden=true;api.scheduleStoryCheck(L('storyCheckTitle'),L('storyCheckBody'));};
    next.hidden=!enabled;hist.hidden=false;check.hidden=false;attempt.hidden=!d.checkAttempt;
    next.textContent=(d.due?L('storyDueAt',when(d.due)):L('storyNoDue'))+more(d.state);
    hist.textContent=L('storyHistory',when(d.attempt),when(d.posted))+(d.lastOutcome==='uncertain'?more(d.lastOutcome):'');
    const overdue=d.checkDue>0&&Date.now()>d.checkDue+60e3&&!d.checkAttempt&&['queued','pending'].includes(d.checkState);
    const restriction=d.restricted?` ${L('storyBackgroundRestricted')}`:'';
    const accessKey={permission:'storyCheckNoPermission',channel:'storyCheckChannelOff',blocked:'storyCheckAppOff'}[d.accessDetail];
    const access=accessKey?` ${L(accessKey)}`:'';
    const checkReason=d.checkState==='blocked'&&accessKey?'':more(d.checkState);
    check.textContent=(d.checkDue?L('storyCheckDue',when(d.checkDue))+checkReason+(overdue?` ${L('storyCheckOverdue')}`:''):d.checkState==='uncertain'?L('storyUncertain'):d.checkPosted?L('storyCheckPosted',when(d.checkPosted)):L('storyCheckNotQueued'))+access+restriction;
    attempt.textContent=L('storyCheckAttempt',when(d.checkAttempt));
}
let storyPendingChoice=null,storyChoiceTimeout=0;
function storyChoiceFailed(){
    clearTimeout(storyChoiceTimeout);storyPendingChoice=null;updateStorySettings();
    const el=$('story-test-status');el.textContent=L('storySaveFailed');el.hidden=false;
}
function updateStorySettings() {
    const api = window.AndroidNotify, section = $('story-settings');
    if (RESERVE_ONLY || !section || !api?.testStoryNotification) return;
    try {
        api.storyCopy(L('storyNoticeTitle'), L('storyNoticeBody'));
        const enabled = api.storyOptedIn(), blocked = api.storyAccess() !== 'allowed';
        section.hidden = false;
        const toggle = $('story-toggle'), permission = $('story-permission');
        if(storyPendingChoice===enabled){storyPendingChoice=null;clearTimeout(storyChoiceTimeout);}
        const state=$('story-choice-state');state.dataset.on=String(enabled);state.textContent=L(enabled?'storyChoiceOn':'storyChoiceOff');
        toggle.disabled=storyPendingChoice!==null;
        toggle.textContent = toggle.disabled ? L('storySaving') : enabled ? L('storyDisable') : AE('ارجّع التذكير','Restore reminder');
        toggle.setAttribute('aria-pressed', String(enabled));
        $('story-status').textContent = L(enabled ? (blocked ? 'storyBlocked' : 'storyOn') : 'storyOff');
        permission.hidden = !blocked;
        paintStorySchedule(api,enabled);
        toggle.onclick = () => {
            if(storyPendingChoice!==null)return;
            try{
                const next=!api.storyOptedIn();
                storyPendingChoice=next;toggle.disabled=true;toggle.textContent=L('storySaving');
                $('story-test-status').hidden=true;
                storyChoiceTimeout=setTimeout(()=>{if(storyPendingChoice===null)return;updateStorySettings();if(storyPendingChoice!==null)storyChoiceFailed();},3200);
                api.setStoryEnabled(next);
            }catch(_){storyChoiceFailed();}
        };
        permission.onclick = () => api.openNotificationSettings();
        $('story-test').onclick = () => {
            $('story-test-status').hidden = true;
            api.testStoryNotification(L('storyTestTitle'), L('storyTestBody'));
        };
    } catch (_) { section.hidden = true; }
}
window.refreshStorySettings = result => {
    if(result==='failed'&&storyPendingChoice!==null){storyChoiceFailed();return;}
    if (!$('settings')?.classList.contains('on')) return;
    updateStorySettings();
    const status = $('story-test-status');
    if (!result || !status) return;
    status.textContent = L(result === 'check_pending' ? 'storyScheduleStarted' : result === 'sent' ? 'storyTestSent' : result === 'blocked' ? 'storyBlocked' : 'storyTestFailed');
    status.hidden = false;
};
setInterval(()=>{const api=window.AndroidNotify;if($('settings')?.classList.contains('on')&&!document.hidden&&api?.storyScheduleDetails){try{paintStorySchedule(api,api.storyOptedIn());}catch{}}},6000);
function fillSettings() {
    updateStorySettings();
    const stored = savedGame(), playDiff = S.sides[0] ? S.diff : stored?.sides ? stored.diff : null;
    const label = $('set-difficulty');
    label.hidden = QB || RAID || (playDiff === null && !S.sides[0]);
    label.textContent = `${L('dfTitle')}: ${L('df_' + savedDifficulty(playDiff))}`;
    const opt = (box, items, cur, fn) => {
        $(box).innerHTML = items.map(([v, label]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${label}</button>`).join('');
        $(box).querySelectorAll('[data-v]').forEach(b => b.onclick = () => { fn(b.dataset.v); fillSettings(); });
    };
    opt('langs', LANGS.map(l => [l.id, l.name]), LANG, v => {
        if (v === LANG) return;
        setLang(v);
        // keep the game: save it, reload in the new language and carry on where he was
        if (S.sides[0] && !S.over) { saveGame(); try { sessionStorage.setItem('resume', '1'); } catch (e) { /* storage may be off */ } }
        const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.href);
    });
    opt('set-sound', [['on', L('on')], ['off', L('off')]], muted ? 'off' : 'on', v => { muted = v === 'off'; SND.setMuted(muted); if(muted){victoryAudio.stop();unitVoice.stop();if(typeof classicVoice!=='undefined')classicVoice.media?.pause();if(typeof lessonVoiceStop==='function')lessonVoiceStop();} $('mute').textContent = muted ? '🔇' : '🔊'; setPref('muted', v === 'off' ? '1' : ''); });
    opt('set-q', [['high', L('qHigh')], ['low', L('qLow')]], pref('quality', 'high'), v => { setPref('quality', v); applyQuality(); });
    opt('set-ui', [['auto', L('uiAuto')], ['tiny', L('uiTiny')], ['small', L('uiSmall')], ['large', L('uiLarge')]], pref('ui', 'auto'), v => { setPref('ui', v); applyUi(); });
    opt('set-orient', [['landscape', L('orLand')], ['portrait', L('orPort')], ['auto', L('orAuto')]], pref('orient', 'landscape'), v => { setPref('orient', v); applyOrient(); });
    opt('set-fps', [['30', L('fps30')], ['60', L('fps60')]], String(fpsCap), v => { fpsCap = +v; setPref('fps', v); });
}
let setWasPaused = false;
function paintTestPlaySettings(){
    const sec=$('test-play-settings'), account=$('test-account-manage'), form=$('test-army-form'), name=$('test-army-name'), status=$('test-army-status');
    sec.hidden=!(PRIVATE_TEST_APP&&TEST_HOME&&!TEST_DEFENSE&&!S.qb&&!S.raid);
    if(sec.hidden)return;
    $('test-play-title').textContent=guestText('إعدادات قلعة الأونلاين','Online castle settings');
    account.textContent=guestText('حسابك والنشر','Your profile and publication');
    account.onclick=()=>{testAccountFromSettings=true;$('settings').classList.remove('on');$('online').classList.add('on');testAccountPanel($('on-body'));};
    const profile=testService().profile();form.hidden=!profile;status.textContent='';
    if(!profile)return;
    name.value=testArmyName(profile);$('test-army-label').textContent=guestText('اسم جيشك في المعركة','Your army name in battle');
    $('test-army-submit').textContent=guestText('احفظ الاسم','Save name');
    form.onsubmit=e=>{
        e.preventDefault();const current=testService().profile();if(current?.id!==profile.id)return;
        const v=cleanTestMatchName(name.value);
        if(!v){status.textContent=guestText('اكتب اسم جيشك.','Enter your army name.');return;}
        try{localStorage.setItem(testArmyKey(current),v);name.value=v;status.textContent=guestText('الاسم اتحفظ على الجهاز ده.','Name saved on this device.');}
        catch{status.textContent=guestText('ما قدرناش نحفظ الاسم.','Could not save the name.');}
    };
}
function openSettings() {
    if(STORY&&(campaignIntro||document.body.classList.contains('hattin-film')||FILM))return;
    paintDistrictSetting();paintTestPlaySettings();
    const policy = $('policy-link');
    policy.textContent = privacyCopy().policy;
    policy.onclick = () => window.AndroidApp?.openPrivacyResource ? window.AndroidApp.openPrivacyResource('policy') : window.open('https://mohamed-mostafa94.github.io/saladin/privacy/','_blank','noopener,noreferrer');
    const scan=$('perimeter-scan-open');
    const scanAllowed=()=>PRIVATE_TEST_APP&&TEST_HOME&&!TEST_DEFENSE&&!S.qb&&!S.raid&&!S.over&&!!S.sides[0]?.keep?.alive;
    scan.hidden=!scanAllowed();
    scan.textContent=AE('فحص السور (تجربة)','Perimeter check (Test)');
    scan.onclick=()=>{
        if(!scanAllowed())return;
        const grid=readPerimeterGrid({W,S,byId,roads:districtRoad?.userData.cells,check:(kind,i,j)=>{
            const issue=playerPlaceProblem(kind,i,j); if(!issue)return null;
            return ['pFar','pOut','pWater','pTrees','pBuilding','pSteep'].find(key=>L(key)===issue)||'pOtherLocal';
        }});
        showPerimeterGrid(grid,LANG==='ar',key=>key==='pOtherLocal'?(AE('مش متاحة','Unavailable')):L(key));
    };
    fillSettings(); setWasPaused = S.paused; S.paused = true; $('settings').classList.add('on'); }
$('setbtn').onclick = openSettings;
$('start-set').onclick = openSettings;
$('settings-top-x').onclick = () => $('set-close').click();
$('set-close').onclick = () => { $('settings').classList.remove('on'); S.paused = setWasPaused; };
if (pref('muted', '') === '1') { muted = true; $('mute').textContent = '🔇'; }
if (pref('quality', 'high') === 'low') applyQuality();
fpsCap = +pref('fps', matchMedia('(pointer: coarse)').matches ? '30' : '60');
// a phone gets a lighter shadow map; the shadows still show
if (matchMedia('(pointer: coarse)').matches) { sun.shadow.mapSize.set(1024, 1024); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pref('quality', 'high') === 'low' ? 1 : 1.35)); }
// the computer gets the full picture: sharper (up to 2× pixels), finer shadows, crisper ground far off,
// and a longer view; the phone keeps its own settings and drops quality by itself when it runs slow
else if (pref('quality', 'high') !== 'low') {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3;
    scene.traverse(o => { const m = o.material; if (m && m.map) { m.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); m.map.needsUpdate = true; } });
    FOG_FAR = 1.35;
}
applyUi();
addEventListener('resize', applyUi);
let chosen = 'ay';
document.querySelectorAll('#start [data-side]').forEach(b => b.onclick = () => {
    chosen = b.dataset.side;
    document.querySelectorAll('#start [data-side]').forEach(x => x.classList.toggle('on', x === b));
});
$('go').onclick = () => {
    audio();
    if (QB) { openArmyPick(); return; }
    if(captureNewPending){
        let have=false;try{have=!!localStorage.getItem(NEXT_CASTLE_KEY);}catch{}
        if(have&&!confirm(L('captureNewReplace')))return;
        try{sessionStorage.setItem('castlego',JSON.stringify({me:castleMe,foe:castleFoe}));sessionStorage.setItem('introSeen','1');}catch{toast(L('captureSaveFailed'),true);return;}
        captureNewPending=false;const u=new URL(location.pathname,location.origin);u.searchParams.set('camp','next');u.searchParams.set('lang',LANG);u.searchParams.set('map',castleMap);showLoading();location.replace(u.href);return;
    }
    if (castleMap !== W.MAP || S.sides[0] || S.buildings.length) {
        try { sessionStorage.setItem('castlego', JSON.stringify({ me: castleMe, foe: castleFoe })); sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('mapgo', castleMap); } catch (e) { /* storage off */ }
        const u = new URL(location.href); u.hash = ''; u.searchParams.delete('mode');
        u.searchParams.set('map', castleMap);
        showLoading();
        location.replace(u.href); return;
    }
    begin(null, castleMe, castleFoe);
};
let castleMe = null, castleFoe = null, castleMap = W.MAP;
function begin(style, me, foe) {
    wallViewPick=null;lastWallTail=null;bridgeWorks.clear(); groveClosed.clear(); groveArmy.clear(); groveZoneT = 0;
    S.diff = diffPick;
    me = me || castleMe || (style === 'cr' ? 'richard' : 'saladin');
    foe = foe || castleFoe || (LDR[me].style === 'ay' ? 'richard' : 'saladin');
    setupSide(0, LDR[me].style, false);
    setupSide(1, LDR[foe].style, true);
    S.sides[0].leader = me; S.sides[1].leader = foe;
    S.sides[0].col = LDR[me].col; S.sides[1].col = LDR[foe].col;
    spawnDeer();
    $('start').classList.remove('on');
    S.paused = false;
    fillTabs(); fillMenu(); refreshBar();
    toast(L('beginHint', sideName(S.sides[1])));
    $('mapwrap').classList.add('on');
    let seen = false; try { seen = !!localStorage.getItem(onboardingKey('lesson1')); } catch (e) { /* storage may be off */ }
    if(TEST_HOME||ADVISOR_TEST)return;
    // The selected normal Castle mode follows its own pre-entry lesson/skip, not a second coach.
    if(PRIVATE_TEST_APP&&!TRAIN&&!ONCASTLE&&!NEXT_CASTLE&&wasEntryHandled('castle'))return;
    if (!q.has('auto')) startCoach(TRAIN,!!practiceKey);
    else if (!seen) openLesson();
}

// ---------------------------------------------------------------- the quick battle
// Two armies on open ground, no castle and no economy: he picks his men with a budget of points,
// the computer gets the same budget, and the fight is to the last man.
const QB = STORY || RESERVE_ONLY || q.get('mode') === 'battle' || location.hash === '#battle';
const RAID = !STORY && q.get('mode') === 'raid';   // an online attack on another player's castle
// ---------------------------------------------------------------- the main menu
// carry on the saved game, start a new castle, or set up a quick battle; missions, settings, the opening
function drawNewDiff() { $('diff-new').innerHTML = diffRow('dr-new'); wireDiff($('diff-new'), drawNewDiff); }
function drawNewPick() {
    if (!castleMe) { castleMe = chosen === 'cr' ? 'richard' : 'saladin'; castleFoe = LDR[castleMe].style === 'ay' ? 'richard' : 'saladin'; }
    const chip = (id, attr, on) => `<button class="ldr ${on ? 'on' : ''}" ${attr} style="--c:${LDR[id].col}"><i></i>${ldrName(id)}<small>${L(LDR[id].style === 'ay' ? 'sideAy' : 'sideCr')}</small></button>`;
    $('newpick').innerHTML = `<h4>${L('qbYou')}</h4><div class="ldrs">${LEADERS.map(l => chip(l.id, `data-nme="${l.id}"`, l.id === castleMe)).join('')}</div>
        <h4>${L('cFoe')}</h4><div class="ldrs">${LEADERS.filter(l => l.style !== LDR[castleMe].style).map(l => chip(l.id, `data-nfoe="${l.id}"`, l.id === castleFoe)).join('')}</div>
        <h4>${L('cLand')}</h4><div class="langs">${W.MAP_LIST.filter(m=>m!==ARENA).map(m => `<button data-nmap="${m}" class="${castleMap === m ? 'on' : ''}">${L('mp_' + m)}</button>`).join('')}</div><p class="note">${L('mpi_' + castleMap)}</p>`;
    $('newpick').querySelectorAll('[data-nme]').forEach(b => b.onclick = () => { castleMe = b.dataset.nme; if (castleFoe === castleMe || LDR[castleFoe].style === LDR[castleMe].style) castleFoe = LEADERS.find(l => l.style !== LDR[castleMe].style).id; drawNewPick(); });
    $('newpick').querySelectorAll('[data-nfoe]').forEach(b => b.onclick = () => { castleFoe = b.dataset.nfoe; drawNewPick(); });
    $('newpick').querySelectorAll('[data-nmap]').forEach(b => b.onclick = () => { castleMap = b.dataset.nmap; drawNewPick(); });
}
// the very first time the game is opened, it goes straight into the training lesson (once only); after that
// the main menu opens as always, and the lesson stays in «وضع التدريب»
function firstTimeTraining() {
    if (PRIVATE_TEST_APP || TRAIN || ONCASTLE || QB || RAID || q.has('camp') || q.has('story')) return false;
    let first = false;
    try { first = !localStorage.getItem('saladin-tut-done') && !localStorage.getItem('saladin-save-1') && !localStorage.getItem('saladin-train-1') && !localStorage.getItem('saladin-first-train'); } catch (e) { return false; }
    if (!first) return false;
    try { localStorage.setItem('saladin-first-train', '1'); sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ }
    const u = new URL(location.href); u.hash = ''; u.searchParams.delete('mode'); u.searchParams.set('train', '1');
    showLoading(); location.replace(u.href);
    return true;
}
function paintNextCastle(){try{$('mm-next-castle').hidden=!(PRIVATE_TEST_APP&&!NEXT_CASTLE&&localStorage.getItem(NEXT_CASTLE_KEY));}catch{$('mm-next-castle').hidden=true;}}
function showMenu(view) {
    if (view === 'main' && firstTimeTraining()) return;
    { const sv = savedGame(); $('cont').style.display = sv && sv.sides ? '' : 'none'; }
    if (view === 'new') { drawNewDiff(); drawNewPick(); }
    paintNextCastle();
    if(!captureNewPending)$('new-warn').textContent=L('newWarn');
    $('mm').style.display = view === 'new' ? 'none' : '';
    $('newgame').style.display = view === 'new' ? '' : 'none';
    $('new-warn').style.display = view === 'new' && savedGame() ? '' : 'none';
    $('start').classList.add('on');
    if(view==='main')menuReturnSpot();
}
const openCastleFromMenu = () => { audio(); showMenu('new'); };
$('mm-new').onclick = () => enterFromMenu('castle',openCastleFromMenu);
$('new-back').onclick = () => {if(captureNewPending){captureNewPending=false;$('start').classList.remove('on');$('end').classList.add('on');return;}showMenu('main');};
$('mm-next-castle').onclick=()=>{let v;try{v=JSON.parse(localStorage.getItem(NEXT_CASTLE_KEY)||'null');}catch{}if(!v?.sides)return;sessionStorage.setItem('loadsave','1');sessionStorage.setItem('introSeen','1');const u=new URL(location.pathname,location.origin);u.searchParams.set('camp','next');u.searchParams.set('lang',LANG);u.searchParams.set('map',W.MAP_LIST.includes(v.map)?v.map:'green');showLoading();location.replace(u.href);};
const openBattleFromMenu = () => { audio(); openArmyPick(); };
$('mm-qb').onclick = () => enterFromMenu('battle',openBattleFromMenu);
const reserveMenu = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; location.replace(u.href); };
const openReservesFromMenu = () => {
    const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('mode', 'reserves'); u.searchParams.set('lang', LANG);
    location.href = u.href;
};
$('mm-reserves').onclick = () => enterFromMenu('reserves',openReservesFromMenu);
$('qb-back').onclick = () => { if (QB) { reserveMenu(); return; } $('qb').classList.remove('on'); showMenu('main'); };
$('mm-medals').onclick = () => openMedals();
$('mm-set').onclick = () => openSettings();
$('mm-intro').onclick = () => { try { sessionStorage.removeItem('introSeen'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.replace(u.href); };
const QB_COST = { spear: 4, archer: 6, sword: 9, slinger: 4, cav: 14, naft: 8, assassin: 10, mangonel: 24, springald: 20, ballista: 20, ram: 18, siegetower: 30 };
const HATTIN_COST={...QB_COST,ladder:12};
function storySlotCount(side,t,counts=storyCounts(S,TROOPS,side)){
    const k=TROOPS[t]?.siege?1:0;return Math.max(0,S.qb.storyCap[k]-counts[k]);
}
function storyHud(){
    const Q=S.qb;if(!STORY||!Q||Q.over)return;
    const counts=[storyCounts(S,TROOPS,0),storyCounts(S,TROOPS,1)],c=[qbCamp(0).length,qbCamp(1).length];
    const left=Math.max(0,QB_TIME-Q.t),clock=`${Math.floor(left/60)}:${String(Math.floor(left%60)).padStart(2,'0')}`;
    $('qbhud').innerHTML=`<span class="sup">${L('hattinSupply',Math.floor(Q.sup[0]))}</span><span class="hattin-own">${L('hattinOwn',`<bdi dir="ltr">${counts[0][0]+counts[0][1]} / ${Q.storyCap[0]+Q.storyCap[1]}</bdi>`)}</span><span class="hattin-foe">${L('hattinFoe',counts[1][0]+counts[1][1])}</span><span>${L('hattinCampMap',`<bdi dir="ltr">${c[0]} : ${c[1]}</bdi>`)}</span>${Q.mangonelHero&&!Q.mangonelHero.dead?`<span class="hattin-engine" title="${bookText('المنجنيق المميّز بعلم أخضر','The marked mangonel flies a green pennant')}">${bookText('منجنيق مميّز','Marked mangonel')}</span>`:''}<span dir="ltr">${clock}</span>`;
}

const QB_BUDGET = 300;
const qbPick = { spear: 10, archer: 10, sword: 6, slinger: 6, cav: 4, naft: 3, assassin: 2, mangonel: 0, springald: 1, ballista: 0 };
function qbSpent() { return Object.entries(qbPick).reduce((s, [k, n]) => s + n * QB_COST[k], 0); }
// the leaders, each with his own colour and his own way of raising an army
const LEADERS = [
    { id: 'saladin', style: 'ay', col: '#3f9a4e', plan: ['spear', 'archer', 'sword', 'cav', 'spear', 'archer', 'slinger', 'naft', 'sword', 'springald'] },
    { id: 'nuraldin', style: 'ay', col: '#2f7fae', plan: ['archer', 'spear', 'archer', 'slinger', 'sword', 'archer', 'cav', 'ballista'] },
    { id: 'baybars', style: 'ay', col: '#d4a52c', plan: ['cav', 'spear', 'cav', 'archer', 'sword', 'cav', 'naft', 'assassin'] },
    { id: 'qutuz', style: 'ay', col: '#8e44ad', plan: ['sword', 'spear', 'naft', 'archer', 'assassin', 'sword', 'cav', 'mangonel'] },
    { id: 'richard', style: 'cr', col: '#c0392b', plan: ['sword', 'cav', 'spear', 'archer', 'sword', 'cav', 'springald'] },
    { id: 'philip', style: 'cr', col: '#2d5bbf', plan: ['archer', 'spear', 'archer', 'springald', 'sword', 'slinger', 'archer', 'ballista'] },
    { id: 'barbarossa', style: 'cr', col: '#a8a8b0', plan: ['spear', 'spear', 'sword', 'archer', 'spear', 'cav', 'mangonel'] },
    { id: 'baldwin', style: 'cr', col: '#e0832a', plan: ['spear', 'archer', 'sword', 'slinger', 'cav', 'naft', 'assassin', 'springald'] }
];
const LDR = Object.fromEntries(LEADERS.map(l => [l.id, l]));
LDR['hattin-franks']={...LDR.richard,id:'hattin-franks'};
const ldrName = id => L('ld_' + id);
let qbMe = null, qbFoes = [], qbMap = W.MAP, qbAlly = 'ffa', reserveCap = TEST_SECTIONS ? 110 : 100;
function openArmyPick() {
    $('start').classList.remove('on');
    if(PRIVATE_TEST_APP&&!STORY&&!TRAIN)$('qb').dataset.modeBackdrop=RESERVE_ONLY?'reserves':'quick';
    if (!qbMe) {
        qbMe = chosen === 'cr' ? 'richard' : 'saladin';
        qbFoes = [chosen === 'cr' ? 'saladin' : 'richard'];
    }
    if (RESERVE_ONLY) {
        qbMe = 'saladin'; qbFoes = ['richard']; qbMap = W.MAP; qbAlly = 'ffa';
        const drawReserve = () => {
            $('reserve-heading').textContent = reserveText('احتياطي صلاح الدين', 'Saladin Reserves');
            $('qb-left').textContent = reserveText('معركة اختيارية • صلاح الدين ضد ريتشارد • حفظ قلعتك منفصل', 'Optional battle • Saladin vs Richard • Your castle save stays separate');
            $('qb-list').innerHTML = `<p>${reserveText('لكل طرف 180 وحدة جاهزة. العدد اللي على الأرض محدود، والباقي احتياطي. تقدر تجنّد وحدات إضافية من الإمداد المتاح. الإمداد في التجربة دي محدود.', 'Each side starts with 180 units. The field limit does not cap reserves. You can recruit more with your remaining supplies, which are finite in this test.')}</p>
                <h4>${reserveText('الحد على الأرض لكل طرف', 'Field limit per side')}</h4><div class="langs">${(TEST_SECTIONS?[110,160]:[100,150]).map(n => `<button data-limit="${n}" class="${n === reserveCap ? 'on' : ''}">${n}</button>`).join('')}</div>
                <p>${reserveText('استنى تجهيز الجيشين وبعدين اضغط هجوم. آخر ثكنة بتوقف التجنيد الجديد بس؛ الاحتياطي الجاهز ينزل من نقطة بديلة.', 'Wait for both armies to form, then Charge. Losing the last barracks stops new recruitment only. Existing reserves use a fallback entry.')}</p>`;
            $('qb-list').querySelectorAll('[data-limit]').forEach(b => b.onclick = () => { reserveCap = +b.dataset.limit; drawReserve(); });
        };
        drawReserve(); $('qb').classList.add('on'); return;
    }
    const draw = () => {
        const chip = (id, attr, on) => `<button class="ldr ${on ? 'on' : ''}" ${attr}="${id}" style="--c:${LDR[id].col}"><i></i>${ldrName(id)}<small>${L(LDR[id].style === 'ay' ? 'sideAy' : 'sideCr')}</small></button>`;
        $('qb-left').textContent = L('qbSetup');
        $('qb-list').innerHTML = `<h4>${L('qbYou')}</h4><div class="ldrs">${LEADERS.map(l => chip(l.id, 'data-me', l.id === qbMe)).join('')}</div>
            <h4>${L('qbField')}</h4><div class="langs">${W.MAP_LIST.filter(m=>m!==ARENA).map(m => `<button data-map="${m}" class="${qbMap === m ? 'on' : ''}">${L('mp_' + m)}</button>`).join('')}</div><p class="note">${L('mpi_' + qbMap)}</p>
            <h4>${L('dfTitle')}</h4>${diffRow('dr-qb')}
            <h4>${L('qbHowMany')}</h4><div class="langs">${[1, 2, 3].map(n => `<button data-n="${n}" class="${qbFoes.length === n ? 'on' : ''}">${n}</button>`).join('')}</div>
            <h4>${L('qbFoes')}</h4><div class="ldrs">${LEADERS.filter(l => l.id !== qbMe).map(l => chip(l.id, 'data-foe', qbFoes.includes(l.id))).join('')}</div>
            <p class="note">${L('qbFoePick')}</p>
            ${qbFoes.length > 1 ? `<h4>${L('qbTeams')}</h4><div class="langs">${['ffa', 'vsyou', 'ally'].map(m => `<button data-ally="${m}" class="${qbAlly === m ? 'on' : ''}">${L('al_' + m)}</button>`).join('')}</div><p class="note">${L('ali_' + qbAlly, ldrName(qbFoes[0]))}</p>` : ''}`;
        $('qb-list').querySelectorAll('[data-me]').forEach(b => b.onclick = () => { qbMe = b.dataset.me; qbFoes = qbFoes.map(f => f === qbMe ? LEADERS.find(l => l.id !== qbMe && !qbFoes.includes(l.id) && l.style !== LDR[qbMe].style).id : f); draw(); });
        $('qb-list').querySelectorAll('[data-map]').forEach(b => b.onclick = () => { qbMap = b.dataset.map; draw(); });
        wireDiff($('qb-list'), draw);
        $('qb-list').querySelectorAll('[data-ally]').forEach(b => b.onclick = () => { qbAlly = b.dataset.ally; draw(); });
        $('qb-list').querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
            const n = +b.dataset.n;
            while (qbFoes.length < n) qbFoes.push(LEADERS.find(l => l.id !== qbMe && !qbFoes.includes(l.id) && l.style !== LDR[qbMe].style)?.id || LEADERS.find(l => l.id !== qbMe && !qbFoes.includes(l.id)).id);
            qbFoes.length = n; draw();
        });
        // tap a leader to put him on the field against you, tap again to take him off; at most three
        $('qb-list').querySelectorAll('[data-foe]').forEach(b => b.onclick = () => {
            const id = b.dataset.foe, k = qbFoes.indexOf(id);
            if (k >= 0) { if (qbFoes.length > 1) qbFoes.splice(k, 1); }
            else { if (qbFoes.length >= 3) qbFoes.shift(); qbFoes.push(id); }
            draw();
        });
    };
    draw();
    $('qb').classList.add('on');
}
$('qb-go').onclick = () => {
    if (RESERVE_ONLY) audio();
    $('qb').classList.remove('on');
    if (qbMap === W.MAP) { beginQuick(); return; }
    // another field: the land is made anew, so the page loads again on it and the battle starts at once
    try { sessionStorage.setItem('qbgo', JSON.stringify({ me: qbMe, foes: qbFoes, ally: qbAlly })); } catch (e) { /* storage off */ }
    const u = new URL(location.href); u.searchParams.set('mode', 'battle'); u.hash = '';
    if (qbMap === 'green') u.searchParams.delete('map'); else u.searchParams.set('map', qbMap);
    location.replace(u.href);
};
function enemyArmy() {
    // the same budget spent the way a general would: a front of spears, archers behind, swords, an engine
    const out = { spear: 0, archer: 0, sword: 0, slinger: 0, cav: 0, naft: 0, assassin: 0, mangonel: 0, springald: 0, ballista: 0 };
    let left = QB_BUDGET;
    const plan = ['springald', 'cav', 'sword', 'spear', 'spear', 'archer', 'slinger', 'naft', 'spear', 'archer', 'assassin', 'cav', 'sword', 'spear', 'slinger'];
    for (let i = 0; left >= 4; i++) { const k = plan[i % plan.length]; if (QB_COST[k] <= left && !(TROOPS[k].siege && out[k] >= 1)) { out[k]++; left -= QB_COST[k]; } if (i > 200) break; }
    return out;
}
// Quick battle: two camps of barracks face each other across an open field. Supplies come in at
// the same pace for both; every company he raises marches out of his barracks at the enemy camp.
// The side that raises men faster and better wins: burn all the enemy's barracks, or have more men
// on the field when the time runs out.
const QB_RATE = 6, QB_CAP = 600, QB_TIME = 360;
const QB_PLAN = ['spear', 'archer', 'spear', 'sword', 'slinger', 'cav', 'archer', 'spear', 'naft', 'sword', 'assassin', 'archer', 'springald', 'cav', 'spear', 'slinger'];
let qbMany = 1;
const QB_SPOTS = W.CFG.spots;
const QB_MID = W.CFG.mid;
let hattinScene=null,hattinEnding=null,campaignIntro=null,prologueMarks=null,storyScreen='opening',storyPanelBack=null;
const STORY_TRAIL=(q.get('trail')||'').slice(0,280).split(',').map(x=>x.split(':')).filter(([id,screen])=>CHAPTERS.includes(id)&&['opening','syria','result','record'].includes(screen)).slice(-8);
function openRequestedBook(){
    if(!PRIVATE_TEST_APP||STORY||!q.has('storybook'))return;
    const u=new URL(location.href);u.searchParams.delete('storybook');history.replaceState(history.state,'',u);
    if(!arriving&&!loadSaveFence&&!S.sides[0])showStoryBook();
}
const bookText=(ar,en)=>AE(ar,en);
// Only the campaign selector sets this. The older storyscale=trial URL remains a QA switch,
// not the player setting and not an entry point to the experimental Jerusalem field pilot.
const storyLargerOpening=PRIVATE_TEST_APP&&STORY&&q.get('storyarmy')!=='standard';
// Experimental rosters are opt-in for private profiling, not a handset-safe default.
const storyScaleReview=storyLargerOpening&&q.get('storyscale')==='review';
let storyBookArmy=q.get('storyarmy')==='standard'?'standard':'larger';
function wireStoryArmy(){
 const controls=$('campaign-army-size'),label=$('campaign-army-title');
 label.textContent=bookText('حجم الجيش في القصة','Story army size');
 $('campaign-army-help').textContent=bookText('الخيار ده للقصة بس. لو لاحظت تقطيع، اختار عادي.','Story only. If play stutters, switch to Standard.');
 const picks=controls.querySelectorAll('button');
 const sync=()=>picks.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.storyArmy===storyBookArmy)));
 for(const b of picks){b.textContent=b.dataset.storyArmy==='larger'?bookText('أكبر','Larger'):bookText('عادي','Standard');b.onclick=()=>{storyBookArmy=b.dataset.storyArmy;sync();};}
 sync();
}

function showStoryBook(){
 const book=$('campaign-book'),state=historyProgress.read();book.querySelector('header span').innerHTML=BOOK_SVG;
 $('campaign-book-title').textContent=bookText('كتاب التاريخ','History Book');
 $('campaign-book-intro').textContent=bookText('ابدأ من مصر والشام أو ادخل حطّين مباشرة. القدس والأقصى نهاية الحملة الرئيسية، وبعدها فصول الحملة الصليبية الثالثة.','Begin in Egypt and Syria or go straight to Hattin. Jerusalem and Al-Aqsa close the main campaign; the Third Crusade follows in separate chapters.');
 wireStoryArmy();
 $('campaign-book-main').textContent=bookText('الحملة الرئيسية','Main campaign');
 $('campaign-book-bonus').textContent=bookText('بعد النهاية: الحملة الصليبية الثالثة','After the finale: The Third Crusade');
 for(const [dest,list] of [[$('campaign-main'),MAIN],[$('campaign-bonus'),BONUS]])dest.replaceChildren(...list.map(id=>{
    const c=bookCopy(id,LANG),b=document.createElement('button'),title=document.createElement('strong'),info=document.createElement('small'),mark=document.createElement('span');
    b.type='button';b.dataset.chapter=id;b.disabled=!state.unlocked.includes(id);
    title.textContent=c.title;info.textContent=c.date;
    if(id==='prologue')mark.textContent=state.done.includes(id)?bookText('مكتمل · تقدر تعيده','Completed · replay any time'):bookText('ابدأ من البداية','Start from the beginning');
    else if(id==='jerusalem')mark.textContent=bookText('النهاية الرئيسية','Main finale');
    else mark.textContent=state.done.includes(id)?bookText('مكتمل','Completed'):b.disabled?bookText('مغلق','Locked'):bookText('متاح','Open');
    b.append(title,info,mark);b.onclick=()=>openStoryChapter(id);return b;
 }));
 $('campaign-book-close').textContent=L('back');$('campaign-book-close').onclick=()=>{book.close();$('mm-story').focus();};
 if(!book.open)book.showModal();
}
function chapterMission(id){
 const c=bookCopy(id,LANG),old=chapterCopy(id,LANG);
 if(c?.mission){const [play,objective,move,settle,result]=c.mission;return {...old,chapter:c.title,date:c.date,intro:c.voice,play,objective,move,settle,result};}
 if(!old)return null;
 return {...old,chapter:c.title,date:c.date,intro:c.voice};
}
function showChapterNotes(id,details=$('chapter-sources')){
 const c=bookCopy(id,LANG);details.hidden=!c; if(!c)return;
 details.open=false;details.replaceChildren();const summary=document.createElement('summary');
 summary.textContent=bookText('ما تقوله المصادر','What the sources say');details.append(summary);
 if(c.losses){const p=document.createElement('p');p.textContent=c.losses;details.append(p);}
 const list=document.createElement('ul'); for(const [label,url] of c.sources){
    const li=document.createElement('li'),a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noreferrer noopener';a.textContent=label;li.append(a);list.append(li);
 }details.append(list);
}
const CAMPAIGN_SHOTS={egypt:{cast:22,dist:63,yaw:.38,pitch:.73,layout:'column'},syria:{cast:30,dist:75,yaw:-.74,pitch:.78,layout:'ranks'},hattin:{cast:28,dist:68,yaw:.12,pitch:.72,layout:'ranks'},tiberias:{cast:32,dist:65,yaw:.55,pitch:.68,layout:'column'},ascalon:{cast:46,dist:74,yaw:-.68,pitch:.74,layout:'ranks'},jerusalem:{cast:56,dist:88,yaw:-.42,pitch:.82,layout:'gate'},acre:{cast:48,dist:68,yaw:.9,pitch:.58,layout:'ranks'},arsuf:{cast:58,dist:79,yaw:-.88,pitch:.57,layout:'column'},jaffa:{cast:36,dist:81,yaw:1.13,pitch:.75,layout:'gate'}};
function showJerusalemMovie(onEnd,onBack){
 const panel=$('campaign-film'),video=$('jerusalem-chapter-movie'),voice=$('campaign-narration'),subtitle=$('campaign-caption'),skip=$('campaign-film-skip');
 const track=voiceTrack('jerusalem',LANG,Object.keys(CAMPAIGN_AUDIO.jerusalem),false),cues=splitCaptions(track.text),c=bookCopy('jerusalem',LANG);
 const oldPaused=S.paused;S.paused=true;let finished=false,started=false;
 function destroy(){
  if(finished)return;finished=true;clearTimeout(timer);video.onended=video.onerror=voice.onended=null;video.pause();voice.pause();video.removeAttribute('src');voice.removeAttribute('src');video.load();voice.load();video.hidden=true;panel.hidden=true;document.body.classList.remove('campaign-film-on');campaignIntro=null;S.paused=oldPaused;
 }
 const ready=()=>{if(!finished){destroy();onEnd();}};
 const back=()=>{if(finished)return;destroy();if(onBack){onBack();return;}$('history-panel').hidden=false;$('history-primary').focus();};
 const fallback=()=>{if(finished)return;destroy();beginChapterIntro('jerusalem',onEnd,false,onBack,true);};
 panel.hidden=false;panel.dataset.establish='yes';video.disableRemotePlayback=true;video.hidden=false;document.body.classList.add('campaign-film-on');$('history-panel').hidden=true;
 $('campaign-film-title').textContent=c.title;$('campaign-film-date').textContent=c.date;$('campaign-status').textContent='';
 subtitle.lang=track.subtitle;subtitle.dir=track.subtitle==='ar'?'rtl':'ltr';subtitle.textContent=cues[0]?.line||'';skip.textContent=bookText('تخطّي المقدمة','Skip intro');skip.onclick=ready;skip.focus();
 const timer=setTimeout(()=>{if(!started)fallback();},4500);
 campaignIntro={destroy,finish:ready,back,suspend:()=>{video.pause();voice.pause();},resume:()=>{if(!finished){video.play().catch(fallback);voice.play().catch(()=>{});}},tick:()=>{
    if(finished||!started||document.hidden)return;
    const k=Number.isFinite(video.duration)?video.currentTime/video.duration:0;panel.dataset.establish=k<.145?'yes':'no';
    let line='';for(const cue of cues){if(cue.start>k)break;line=cue.line;}if(line&&subtitle.textContent!==line)subtitle.textContent=line;
 }};
 video.onended=ready;video.onerror=fallback;video.src='img/jerusalem-chapter-film.mp4';voice.src=track.file;
 video.play().then(()=>{if(!finished){started=true;clearTimeout(timer);if(Number.isFinite(video.duration))video.playbackRate=video.duration/CAMPAIGN_AUDIO.jerusalem[track.spoken];}}).catch(fallback);
 voice.play().catch(()=>{if(!finished)$('campaign-status').textContent=bookText('التعليق الصوتي غير متاح.','Narration is unavailable.');});
}
// A brief visual prologue before the existing narrated scenes. Never advances campaign progress.
function showStoryPrelude(id,proceed){
 const src=PRIVATE_TEST_APP&&preludeVideo[id];if(!src){proceed();return;}
 if(campaignIntro)return;
 const panel=$('campaign-film'),screen=$('jerusalem-chapter-movie'),skip=$('campaign-film-skip'),before=S.paused;let done=false,waitAt=performance.now();
 S.paused=true;panel.hidden=false;panel.dataset.establish='yes';$('history-panel').hidden=true;
 document.body.classList.add('campaign-film-on');
 $('campaign-film-title').textContent=bookCopy(id,LANG).title;$('campaign-film-date').textContent='';
 $('campaign-caption').textContent=$('campaign-status').textContent='';skip.textContent=bookText('تخطّي المشهد','Skip scene');
 const movie=quietFilm(screen,src,null,()=>finish(false));
 function finish(back){
   if(done)return;done=true;movie.close();panel.hidden=true;document.body.classList.remove('campaign-film-on');campaignIntro=null;S.paused=before;
   if(back){$('history-panel').hidden=false;$('history-primary').focus();}else proceed();
 }
 // Keep the original scene reachable even if media stalls. Don't continue while the app is hidden.
 campaignIntro={destroy:()=>finish(true),finish:()=>finish(false),back:()=>finish(true),suspend:()=>movie.pause(),resume:()=>{waitAt=performance.now();movie.play();},tick:()=>{if(!document.hidden&&(screen.currentTime>0?performance.now()-waitAt>16000:performance.now()-waitAt>4500))finish(false);}};
 skip.onclick=()=>finish(false);skip.focus();
}
function beginChapterIntro(id,onEnd,extra=false,onBack=null,liveFallback=false){
 if(campaignIntro)return;
 const modern=PRIVATE_TEST_APP&&LANG==='ar'?arabicStoryTracks[(extra?'interlude-':'opening-')+id]:null;
 if(!modern&&PRIVATE_TEST_APP&&q.get('storyscale')==='trial'&&id==='jerusalem'&&!extra&&!liveFallback){showJerusalemMovie(onEnd,onBack);return;}
const c=bookCopy(id,LANG),shot=CAMPAIGN_SHOTS[id],center=prologueMarks?.[id]||W.CFG.cityAt||{x:-16,z:11,d:20};
 if($('settings').classList.contains('on'))$('set-close').click();
 const wasPaused=S.paused,wasPanel=!$('history-panel').hidden,oldCam=[cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw];S.paused=true;
 if(extra){$('history-hud').hidden=true;if(id==='hattin')$('hattin-history').hidden=true;}
 const panel=$('campaign-film'),clip=$('campaign-narration'),subtitle=$('campaign-caption'),status=$('campaign-status'),skip=$('campaign-film-skip');
 const bank=extra?CAMPAIGN_EXTRA_AUDIO:CAMPAIGN_AUDIO,entry=bank[id]||{},langs=Array.isArray(entry)?entry:Object.keys(entry);
 const tr=voiceTrack(id,LANG,langs,extra),cues=splitCaptions(tr.text),actors=[];
 const duration=Math.max(22,Math.min(51,tr.text.split(/\s+/).length/2.4));
 const movie=PRIVATE_TEST_APP&&!extra&&!liveFallback?quietFilm($('jerusalem-chapter-movie'),chapterVideo[id],id==='jerusalem'?(modern?.duration||Number(entry[tr.spoken])||duration):null):null;
 const landing=PRIVATE_TEST_APP&&id==='jaffa'&&!extra?coastalOpening({THREE,W,scene,crowd,shipModel,cam}):null;
 const march=PRIVATE_TEST_APP&&id==='syria'&&!extra&&center.parts?stageSyriaMarch({W,crowd,cam},center,{larger:storyScaleReview,reduced:PERF.lv>=2||recoveryGraphics}):null;
 const open=new Set();
 for(let i=0;!landing&&!march&&i<shot.cast;i++){
   const fr=PROLOGUE||i%2===0,cols=shot.layout==='column'?4:8,slot=PROLOGUE?i:Math.floor(i/2),lane=slot%cols,row=Math.floor(slot/cols);
   const a=PROLOGUE?(lane-2)*2.14:(fr?-1:1)*(10+lane*2.1),front=(center.d||18)/2+6;
   try{const [x,z]=safeStoryGround(center.x+a,center.z+front+row*2.55,open);const arm=fr?'ay':'cr';
     const k=i%9===0?'cav':i%5===0?'sword':i%3===0?'archer':'spear';
     const f=crowd.add(arm+'-'+k,x,W.groundHeight(x,z),z);f.rot=fr?2.85:.14;f.pose='guard';f.phase=(i%7)*.41;actors.push(f);
   }catch{break;}
 }
 panel.hidden=false;panel.dataset.establish='yes';$('campaign-film-title').textContent=extra?bookText('وقائع الفصل','The chapter in history'):c.title;$('campaign-film-date').textContent=c.date;
 subtitle.lang=modern?'ar':tr.subtitle;subtitle.dir=subtitle.lang==='ar'?'rtl':'ltr';subtitle.textContent=modern?.cues[0]?.text||cues[0]?.line||'';
 skip.textContent=bookText('تخطّي المقدمة','Skip intro');status.textContent='';
 $('history-panel').hidden=true;document.body.classList.add('campaign-film-on');
 let t=0,usingAudio=false,pending=!!tr.file,done=false,clock=performance.now(),speech=null;
 const destroy=()=>{
   if(done)return;done=true;if(speech)speech.close();else{clip.onended=clip.onerror=null;clip.pause();clip.removeAttribute('src');clip.load();}
   movie?.close();for(const f of actors)crowd.remove(f);landing?.destroy();march?.destroy();panel.hidden=true;document.body.classList.remove('campaign-film-on');campaignIntro=null;S.paused=wasPaused;
 };
 const finish=()=>{if(done)return;destroy();onEnd();};
 const fallback=()=>{if(done)return;pending=false;usingAudio=false;clock=performance.now();status.textContent=bookText('التعليق الصوتي غير متاح. النص ظاهر على الشاشة.','Narration unavailable. Captions are shown.');};
 skip.onclick=finish;
 if(modern){speech=playArabicStory(clip,modern,{onEnd:finish,onCaption:msg=>{if(subtitle.textContent!==msg)subtitle.textContent=msg;},onUnavailable:fallback});}
 else{clip.onended=finish;clip.onerror=fallback;if(tr.file){clip.src=tr.file;clip.play().then(()=>{if(!done){usingAudio=true;pending=false;}}).catch(fallback);}else fallback();}
 const back=()=>{
    destroy();Object.assign(cam,{tx:oldCam[0],tz:oldCam[1],dist:oldCam[2],pitch:oldCam[3],yaw:oldCam[4],goal:null});
    if(onBack)onBack();else if(wasPanel){$('history-panel').hidden=false;$('history-primary').focus();}else if(id==='hattin')hattinEnding?.rewind();else backStoryPage();
 };
 campaignIntro={destroy,finish,back,landing,march,arabicSpeech:!!modern,suspend:()=>{movie?.pause();if(speech)speech.suspend();else if(usingAudio)clip.pause();},resume:()=>{if(document.hidden)return;movie?.play();clock=performance.now();if(speech)speech.resume();else if(usingAudio)clip.play().catch(fallback);},tick:()=>{
    if(done||document.hidden)return;const now=performance.now(),step=Math.min(.16,(now-clock)/1000);clock=now;
    if(speech){t=speech.time();if(done||!speech.active())return;}
    else{if(pending){t+=step;if(t<3)return;fallback();t=0;}if(usingAudio)t=clip.currentTime;else t+=step;}
    const span=modern?.duration||(usingAudio?(Number(entry[tr.spoken])||(Number.isFinite(clip.duration)?clip.duration:duration)):duration),k=Math.min(1,t/span);
    const front=(center.d||18)/2, site=cityObj?.userData.landmarkAnchors;
    if(landing){landing.tick(k);}
    else if(march){march.tick(k);}
    else if(id==='jerusalem'&&site){
      const shots=[[0,center.x+8,center.z+6,89,.72,-.44],[.23,center.x+site.aqsa[0],center.z+site.aqsa[1]-2,44,.56,-2.84],[.56,center.x+site.dome[0],center.z+site.dome[1],48,.63,-1.42],[.82,center.x+9,center.z+8,64,.82,.46],[1,center.x,center.z+1,92,.86,.81]];
      let i=0;while(i<shots.length-2&&k>shots[i+1][0])i++;
      const a=shots[i],b=shots[i+1],w=smooth((k-a[0])/(b[0]-a[0]));const qn=a.map((v,i)=>v+(b[i]-v)*w);
      Object.assign(cam,{tx:qn[1],tz:qn[2],dist:qn[3],pitch:qn[4],yaw:qn[5],goal:null,ty:undefined});
    }else Object.assign(cam,{tx:center.x+9*(1-k),tz:center.z+front*(1-k),dist:shot.dist-21*Math.sin(k*Math.PI*.8),yaw:shot.yaw+(extra?-1.5:.0)+1.15*k,pitch:shot.pitch-.27*Math.sin(k*Math.PI*.85),goal:null,ty:undefined});
    panel.dataset.establish=k<.15?'yes':'no';
    if(!speech){let msg='';for(const cue of cues){if(cue.start>k)break;msg=cue.line;}if(msg&&subtitle.textContent!==msg)subtitle.textContent=msg;if(!usingAudio&&k===1)finish();}
 }};
 skip.focus();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)campaignIntro?.suspend();else campaignIntro?.resume();});
function beginAlexandriaIntro(onMissionComplete,onBack){
 if(campaignIntro||historicFight||S.qb)return;
 const panel=$('campaign-film'),card=$('history-panel'),hud=$('history-hud'),clip=$('campaign-narration'),caption=$('campaign-caption'),status=$('campaign-status'),skip=$('campaign-film-skip');
 const mark=prologueMarks.egypt.group,markVisible=mark.visible,land={id:'egypt',def:{kind:'hold'},props:[]};
 const [x,z]=HISTORIC_FIGHTS.egypt[0].base,prior={sides:S.sides.slice(),t:S.t,paused:S.paused,qb:S.qb,battle:S.battle,rally};
 S.paused=true;dressStoryBackdrop(land,x,z);mark.visible=false;
 const alexandria=alexandriaProfile(recoveryGraphics||PERF.lv>=2);
 const viz=createEgyptHarborIntro({THREE,W,scene,crowd,shipModel,cam,port:[x,z],harborDecor:harbour,deckCount:alexandria.deck});
 const data=arabicStoryTracks['flashback-alexandria'],c=bookCopy('egypt',LANG);
 const landingMovie=$('jerusalem-chapter-movie'),movieAt=44.7;
 let movieRequested=false,moviePending=false,movieFailed=false,movieShown=false;
 const movieActive=()=>movieShown&&!movieFailed&&!landingMovie.hidden;
 const clearLandingMovie=()=>{
   if(!movieRequested)return;
   landingMovie.onplaying=landingMovie.onerror=null;landingMovie.pause();landingMovie.hidden=true;
   landingMovie.removeAttribute('src');landingMovie.load();landingMovie.preload='none';
   delete panel.dataset.alexandriaMovie;
 };
 const movieUnavailable=()=>{moviePending=false;movieFailed=true;movieShown=false;clearLandingMovie();};
 const updateLandingMovie=seconds=>{
   if(!PHONE_VIEW||movieFailed||seconds<38)return;
   if(!movieRequested){
     movieRequested=true;landingMovie.preload='auto';landingMovie.hidden=true;landingMovie.muted=true;
     landingMovie.loop=false;landingMovie.disableRemotePlayback=true;landingMovie.onerror=movieUnavailable;
     landingMovie.onplaying=()=>{if(done||suspended||movieFailed)return;movieShown=true;landingMovie.hidden=false;panel.dataset.alexandriaMovie='yes';};
     const layout=innerHeight>innerWidth?'portrait':'wide';
     landingMovie.src=new URL('../img/story/alexandria-landing-'+layout+'.mp4',import.meta.url).href;
   }
   if(seconds<movieAt||suspended||landingMovie.readyState<2||landingMovie.ended)return;
   const videoTime=Math.min(Math.max(0,landingMovie.duration-.04),Math.max(0,seconds-movieAt));
   if(!Number.isFinite(videoTime))return;
   if(Math.abs(landingMovie.currentTime-videoTime)>.4)landingMovie.currentTime=videoTime;
   if(!moviePending&&landingMovie.paused){
     moviePending=true;landingMovie.playbackRate=state==='audio'?clip.playbackRate:1;
     landingMovie.play().then(()=>{moviePending=false;if(done||suspended)landingMovie.pause();}).catch(err=>{moviePending=false;if(!suspended&&!done&&err.name!=='AbortError')movieUnavailable();});
   }
 };
 let state='loading',done=false,suspended=document.hidden,m=null,t=0,clock=performance.now(),lastAdvance=clock;
 // Keep the HTML captions sharp, and give the live harbor a smaller 3D buffer
 // on touch devices. The normal map setting comes back when leaving this scene.
 const harborRatio=renderer.getPixelRatio(),filmRatio=PHONE_VIEW?Math.min(harborRatio,.80):harborRatio;
 if(filmRatio!==harborRatio)renderer.setPixelRatio(filmRatio);
 const keepCamera=()=>[cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw];
 const captionAt=seconds=>{
   const line=data.cues.find(q=>seconds>=q.start&&seconds<q.end)?.text||'';
   if(caption.textContent!==line)caption.textContent=line;
 };
 const followAudio=()=>{if(!done&&!suspended&&state!=='silent'&&!clip.ended)captionAt(clip.currentTime);};
 const background=[];let revealed=0;
 const prepare=()=>{
   if(done||m)return;
   const before=keepCamera(),cameraHeight=cam.ty,arrival=viz.takeProps();
   m=gameFightIn('egypt',onMissionComplete,{alexandria,props:[...land.props,...arrival.props],onExit:()=>{arrival.onExit();mark.visible=markVisible;}});
   hud.hidden=true;
   for(const q of m.opener?.points||[])q.marker.visible=false;
   viz.bindRoster(m.own,keepCamera());
   const backgroundGroups=[m.own.filter(u=>u.fig.visible),m.foes];
   for(let i=0;i<Math.max(...backgroundGroups.map(g=>g.length));i++){
     for(const group of backgroundGroups){const u=group[i];if(u){u.fig.visible=false;background.push(u);}}
   }
   Object.assign(cam,{tx:before[0],tz:before[1],dist:before[2],pitch:before[3],yaw:before[4],ty:cameraHeight});
 };
 const showAt=seconds=>{
   const span=Number.isFinite(clip.duration)&&clip.duration>0?clip.duration:data.duration;
   const k=Math.max(0,Math.min(1,seconds/span));
   // Bring the posts into view ahead of the crew, a few at a time as the
   // camera turns toward land. Don't wake both full lines on a single frame.
   const target=k>=1?background.length:Math.ceil(background.length*Math.max(0,Math.min(1,(k-.757)/.148)));
   const budget=k>=1?target:Math.min(target,revealed+4);
   while(revealed<budget)background[revealed++].fig.visible=true;
   updateLandingMovie(seconds);
   viz.tick(k);
   if(state==='silent'||seconds===0)captionAt(seconds);
   panel.dataset.establish=k<.15?'yes':'no';
 };
 const stop=()=>{clip.onended=clip.onerror=clip.ontimeupdate=null;clip.pause();clip.removeAttribute('src');clip.load();};
 const close=(carry=false)=>{
   if(done)return false;done=true;stop();clearLandingMovie();viz.destroy({restoreCamera:!carry});
   if(filmRatio!==harborRatio&&!recoveryGraphics&&renderer.getPixelRatio()===filmRatio)renderer.setPixelRatio(harborRatio);
   if(!carry){
     if(m){clearFightPhase(m);historicFight=null;S.sides=prior.sides;S.t=prior.t;S.qb=prior.qb;S.battle=prior.battle;rally=prior.rally;}
     else{for(const p of land.props){scene.remove(p);releaseBuildingAssets(p);}mark.visible=markVisible;}
     S.paused=prior.paused;hud.hidden=true;document.body.classList.remove('history-fight-on','qbmode');
   }
   panel.hidden=true;delete panel.dataset.alexandriaSilent;caption.textContent='';status.textContent='';skip.onclick=null;
   document.body.classList.remove('campaign-film-on');campaignIntro=null;return true;
 };
 const finish=()=>{
   if(done)return;
   prepare();showAt(Math.max(data.duration,Number.isFinite(clip.duration)?clip.duration:0));
   if(!close(true))return;
   hud.hidden=false;const guard=m.opener?.points[0];if(guard)guard.marker.visible=true;
   $('history-order').focus({preventScroll:true});
 };
 const fallback=()=>{
   if(done||state==='silent')return;
   t=Math.max(t,clip.currentTime||0);state='silent';clock=performance.now();stop();
   panel.dataset.alexandriaSilent='yes';
   status.textContent=bookText('الصوت مش متاح. تقدر تكمّل مع النص.','Narration unavailable. You can continue with captions.');
 };
 const play=()=>{
   if(done||suspended||!m||state==='silent')return;
   clip.play().then(()=>{if(done||state==='silent')return;if(suspended){clip.pause();return;}state='audio';lastAdvance=performance.now();}).catch(err=>{if(!suspended&&err.name!=='AbortError')fallback();});
 };
 $('campaign-film-title').textContent=c.title;$('campaign-film-date').textContent=c.date;
 caption.lang='ar';caption.dir=data.direction;status.textContent=bookText('بنجهّز المينا…','Preparing the harbor…');skip.textContent=bookText('تخطّي المقدمة','Skip intro');
 panel.hidden=false;card.hidden=true;document.body.classList.add('campaign-film-on');
 clip.onended=()=>{if(!suspended)finish();};clip.onerror=fallback;clip.ontimeupdate=followAudio;skip.onclick=finish;
 campaignIntro={alexandria:true,movieActive,destroy:()=>close(),finish,back:()=>{if(close())onBack();},
   suspend:()=>{if(done||suspended)return;suspended=true;landingMovie.pause();if(state!=='silent')clip.pause();},
   resume:()=>{if(done||!suspended||document.hidden)return;suspended=false;clock=lastAdvance=performance.now();if(state!=='silent'&&clip.ended)finish();else play();},
   tick:()=>{
     if(done||suspended||document.hidden||!m)return;
     const now=performance.now(),step=Math.max(0,Math.min(.16,(now-clock)/1000));clock=now;
     if(state==='audio'&&clip.currentTime>t+.001){t=clip.currentTime;lastAdvance=now;}
     else if(state!=='silent'&&now-lastAdvance>5000)fallback();
     if(state==='silent')t+=step;
     showAt(t);
     if(state==='silent'&&t>=data.duration)finish();
   }};
 showAt(0);clip.src=new URL('../sfx/'+data.audio,import.meta.url).href;
 // Build live posts before speech starts, not synchronously during the last ramps.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(done)return;prepare();clock=lastAdvance=performance.now();if(state!=='silent'){status.textContent='';play();}}));
 skip.focus({preventScroll:true});
}

const HATTIN_PREVIEW_SIDES=[{style:'ay'},{style:'cr'}];
function storyUrl(id,trail,screen='opening'){
    const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('story',id);u.searchParams.set('lang',LANG);
    u.searchParams.set('storyarmy',storyBookArmy);
    if(trail.length)u.searchParams.set('trail',trail.slice(-8).map(a=>a.join(':')).join(','));
    if(screen!=='opening')u.searchParams.set('storypage',screen);
    if(STORY_STANDALONE)u.searchParams.set('standalone','1');
    if(q.has('qa')&&location.hostname==='127.0.0.1')u.searchParams.set('qa','1');
    try{sessionStorage.setItem('introSeen','1');}catch{}
    return u.href;
}
function openStoryChapter(id){
    if(!historyProgress.canOpen(id))return;
    hattinScene?.remove();campaignIntro?.destroy();
    const trail=STORY&&id!==STORY_CHAPTER?[...STORY_TRAIL,[STORY_CHAPTER,storyScreen]]:STORY_TRAIL;
    location.href=storyUrl(id,trail);
}
function backStoryPage(){
    if(STORY_TRAIL.length){const [id,page]=STORY_TRAIL.at(-1);location.replace(storyUrl(id,STORY_TRAIL.slice(0,-1),page));}
    else if(STORY_STANDALONE){const u=new URL(location.href);u.search='';u.searchParams.set('storybook','1');u.searchParams.set('lang',LANG);u.searchParams.set('storyarmy',storyBookArmy);location.replace(u.href);}
    else storyToMenu();
}
function backStoryScreen(){
    if(campaignIntro){campaignIntro.back();return true;}
    if(!$('history-skip').hidden&&FILM&&cancelJerusalemFilm){cancelJerusalemFilm();return true;}
    if(hattinEnding?.checkBack())return true;
    if(hattinScene?.active()){
        hattinScene.remove();$('hattin-card').dataset.phase='briefing';$('hattin-caption').hidden=true;document.body.classList.remove('hattin-film');$('hattin-play').focus();return true;
    }
    if(!$('history-panel').hidden){const details=$('history-panel').querySelector('details[open]');if(details){details.open=false;details.querySelector('summary')?.focus();return true;}if(storyPanelBack)storyPanelBack();else backStoryPage();return true;}
    if(!$('hattin-card').hidden){const d=$('hattin-sources');if(d.open){d.open=false;d.querySelector('summary')?.focus();}else backStoryPage();return true;}
    if(historicFight){if(['fight','entry'].includes(historicFight.status)){pause(true);return true;}const m=historicFight;
        if(m.status==='entry-ready'||m.status==='entry-secured'){if(m.status==='entry-secured')closeJerusalemEntry(m);else offerJerusalemTerms(m);return true;}
        if(m.routeArgs?.onBack){clearFightPhase(m);historicFight=null;S.qb=null;m.routeArgs.onBack();return true;}
        if(m.phase>0){resumeFightCheckpoint(m);return true;}
        clearFightPhase(m);historicFight=null;S.qb=null;$('history-hud').hidden=true;document.body.classList.remove('history-fight-on','qbmode');$('history-panel').hidden=false;$('history-primary').focus();return true;}
    if($('qbend').classList.contains('on')){backStoryPage();return true;}
    if(S.qb&&!S.qb.over){pause(true);return true;}
    backStoryPage();return true;
}
function historyPanel(title,date,text,primary,fire,secondary,onBack=backStoryPage){
    storyPanelBack=onBack;
    const root=$('history-panel');root.hidden=false;root.classList.remove('timeline-mode');$('history-scroll').scrollTop=0;
    $('history-title').textContent=title;$('history-date').textContent=date;$('history-body').textContent=text;$('history-feedback').textContent='';$('chapter-sources').hidden=true;$('prologue-timeline').hidden=true;
    const a=$('history-primary'),b=$('history-secondary');a.textContent=primary;a.onclick=fire;
    b.hidden=!secondary;b.textContent=secondary||'';b.onclick=onBack;a.focus();
}
function prologueTimeline(stage,onBattle,remember={}){
 const list=$('prologue-timeline'),ar=LANG==='ar',i=ar?0:1;
 list.replaceChildren(...ROAD_TO_HATTIN.map(({id,date,title,note,battle})=>{
    const row=document.createElement('li'),item=document.createElement('details'),sum=document.createElement('summary'),year=document.createElement('strong'),text=document.createElement('span'),desc=document.createElement('div'),p=document.createElement('p');
    row.dataset.event=id;year.textContent=date[i];text.textContent=title[i];p.textContent=note[i];
    row.dataset.seen=String(stage>=2||stage===1&&['alexandria','vizier','fatimid'].includes(id));
    desc.className='timeline-expanded';desc.append(p);
    if(battle&&onBattle){const button=document.createElement('button');button.type='button';button.className='timeline-battle';button.textContent=bookText('ابدأ المعركة','Start battle');button.onclick=()=>onBattle(battle,{event:id,top:$('history-scroll').scrollTop});desc.append(button);}
    sum.append(year,text);item.append(sum,desc);row.append(item);
    if(remember.event===id)item.open=true;
    item.addEventListener('toggle',()=>{if(item.open)for(const other of list.querySelectorAll('details[open]'))if(other!==item)other.open=false;});return row;
 }));list.hidden=false;$('history-panel').classList.add('timeline-mode');
 if(remember.event){$('history-scroll').scrollTop=remember.top||0;list.querySelector(`[data-event="${remember.event}"] .timeline-battle`)?.focus({preventScroll:true});}
}
function setupPrologue(){
 $('start').classList.remove('on');$('p-save').hidden=true;
 prologueMarks=makeProloguePlaces(W,scene);
 if(PRIVATE_TEST_APP){
    const mark=prologueMarks.syria,fort=makeSyriaFort({W,scene,makeBuilding,mergeStatic},mark);
    if(fort){
       mark.group.visible=false;prologueMarks.syria=fort;
       const tents=[];for(const [dx,dz] of [[-10,39],[-16,42],[-12,46],[-21,46],[-16,50],[13,46]])try {
          const p=safeStoryGround(fort.x+dx,fort.gateZ+dz);if(Math.hypot(p[0]-fort.x-dx,p[1]-fort.gateZ-dz)<3)tents.push(p);
       }catch{}
       storyCampTents({THREE,W,scene},tents);
    }
 }
 const look=id=>{const a=prologueMarks[id];Object.assign(cam,{tx:a.x,tz:a.z+2,dist:62,pitch:.74,yaw:.21,goal:null});};
 const p=bookCopy('prologue',LANG),play=bookText('شاهد المشهد','Watch the scene'),go=bookText('ادخل فصل حطّين','Go to Hattin'),back=bookText('رجوع','Back'),begin=bookText('ابدأ المعركة','Start battle');
 const jump=()=>openStoryChapter('hattin');
 const language=LANG==='ar'?0:1;
 function tactical(id,onFinish,onBack){
    const previous={sides:S.sides.slice(),time:S.t,paused:S.paused,qb:S.qb,battle:S.battle,rally,c:[cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw,cam.ty]};
    const restore=()=>{
      S.sides=previous.sides;S.t=previous.time;S.paused=previous.paused;S.qb=previous.qb;S.battle=previous.battle;rally=previous.rally;
      [cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw,cam.ty]=previous.c;cam.goal=null;
      $('history-hud').hidden=true;frontBtns().hidden=true;document.body.classList.remove('history-fight-on','qbmode');
    };
    const m=gameFightIn(id,()=>{restore();onFinish();},null,{replay:true,alexandria:id==='egypt'&&PRIVATE_TEST_APP?alexandriaProfile(recoveryGraphics||PERF.lv>=2):null,onBack:()=>{restore();onBack();}});
    return m;
 }
 function attachTimeline(stage,view,memo){
    prologueTimeline(stage,(id,restore)=>{
      const returnRow=()=>view(restore);
      const c=EPISODES_1179[id];
      tactical(id,()=>{if(c)afterEpisode(id,returnRow,false);else returnRow();},returnRow);
    },memo);showChapterNotes('prologue');
 }
 function finish(fromRecord=false,memo){
    storyScreen='result';const retained=fromRecord||historyProgress.complete('prologue');
    historyPanel(bookText('من البداية إلى حطّين','From the beginning to Hattin'),p.date,bookText('مصر والشام بقوا قاعدة الحملة. تقدر تعيد أي معركة هنا أو تدخل حطّين.','Egypt and Syria were the base of the campaign. Replay a battle here or continue to Hattin.'),go,jump,back,egypt);
    if(!retained)$('history-feedback').textContent=route('saveError');attachTimeline(2,m=>finish(true,m),memo);
 }
 function afterEpisode(id,returnRow,chronological){
    const c=EPISODES_1179[id],title=bookCopy(id,LANG);
    if(!chronological){historyPanel(title.title,title.date,c.result[language],bookText('العودة للخط الزمني','Back to timeline'),returnRow);showChapterNotes(id);return;}
    const action=c.next?bookCopy(c.next,LANG).title:bookText('شوف الخط الزمني','View the timeline');
    historyPanel(title.title,title.date,c.result[language],action,()=>c.next?briefEpisode(c.next):finish(),go,jump);showChapterNotes(id);
 }
 function briefEpisode(id){
    const c=EPISODES_1179[id],title=bookCopy(id,LANG);if(!c)return;
    historyPanel(title.title,title.date,c.brief[language],begin,()=>tactical(id,()=>afterEpisode(id,()=>briefEpisode(id),true),()=>briefEpisode(id)),go,jump);showChapterNotes(id);
 }
 const afterHama=()=>{if(!PRIVATE_TEST_APP){finish();return;}const saved=historyProgress.complete('prologue');briefEpisode('marj-ayyun');if(!saved)$('history-feedback').textContent=route('saveError');};
 function syria(memo){
    storyScreen='syria';look('syria');const c=bookCopy('syria',LANG);
    historyPanel(c.title,c.date,bookText('بعد القاهرة، تابع كيف اتسع حكم صلاح الدين في الشام قبل حطّين.','After Cairo, see how Saladin built his rule in Syria before Hattin.'),play,()=>beginChapterIntro('syria',()=>gameFightIn('syria',afterHama)),go,egypt);
    $('history-secondary').onclick=jump;attachTimeline(1,syria,memo);
 }
 function egypt(memo){
    storyScreen='opening';look('egypt');
    const intro=()=>{
       if(PRIVATE_TEST_APP&&LANG==='ar')beginAlexandriaIntro(syria,()=>egypt(memo));
       else beginChapterIntro('egypt',()=>gameFightIn('egypt',syria),false,()=>egypt(memo));
    };
    // Starting the story always opens the film. Its end and its Skip both open the
    // next scene, not the battle. The Alexandria intro still leads to manual staging.
    historyPanel(p.title,p.date,bookText('ابدأ بالإسكندرية، وبعدها الشام ومعارك ١١٧٩. المقدمة اختيارية، وتقدر تدخل حطّين من غير ما تغيّر تقدّمك.','Begin at Alexandria, then continue through Syria and the battles of 1179. This prologue is optional; enter Hattin directly without changing your progress.'),bookText('ابدأ القصة','Start story'),()=>showStoryPrelude('prologue',intro),go);
    $('history-secondary').onclick=jump;attachTimeline(0,egypt,memo);
 }
 const view=q.get('storypage');if(view==='syria')syria();else if(view==='result'&&historyProgress.read().done.includes('prologue')){look('syria');finish(true);}else egypt();
}
function setupJerusalem(){
    $('start').classList.remove('on');$('p-save').hidden=true;
    const layout=W.CFG.cityAt;Object.assign(cam,{tx:layout.x,tz:layout.z+7,dist:72,pitch:.74,yaw:.20});
    if(!historyProgress.canOpen('jerusalem')){historyPanel(route('ch2'),route('prepDate'),route('locked'),L('back'),()=>openStoryChapter('hattin'));return;}
    if(q.get('storypage')==='result'&&historyProgress.read().done.includes('jerusalem')){showJerusalemSummary();return;}
    const c=bookCopy('jerusalem',LANG);historyPanel(c.title,c.date,route('intro'),bookText('شاهد المقدمة','Watch intro'),()=>beginChapterIntro('jerusalem',()=>gameFightIn('jerusalem')),L('back'));
}
function safeStoryGround(x,z,occupied=new Set()){
    const [i,j]=W.cellOf(x,z);
    for(let r=0;r<=10;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){
        if(Math.max(Math.abs(di),Math.abs(dj))!==r||!W.inGrid(i+di,j+dj))continue;
        const k=W.idx(i+di,j+dj);if(occupied.has(k)||W.occ[k]>=0||W.flags[k]&(W.F_EDGE|W.F_WATER|W.F_TREE|W.F_FORD))continue;
        occupied.add(k);return W.cellCenter(i+di,j+dj);
    }
    throw Error('No usable ground for the story route');
}
function setupLaterStory(){
    $('start').classList.remove('on');$('p-save').hidden=true;
    const copy=chapterMission(STORY_CHAPTER),c=W.CFG.cityAt||{x:-18,z:25};
    Object.assign(cam,{tx:c.x+5,tz:c.z+10,dist:74,pitch:.75,yaw:.45});
    if(!historyProgress.canOpen(STORY_CHAPTER)){
        const next=historyProgress.next();
        const prompt=AE('كمّل الفصل اللي قبله الأول.','Complete the preceding chapter first.');
        historyPanel(copy.chapter,copy.date,prompt,L('back'),()=>openStoryChapter(next));return;
    }
    if(q.get('storypage')==='result'&&historyProgress.read().done.includes(STORY_CHAPTER)){showChapterResult(STORY_CHAPTER,copy,true);return;}
    historyPanel(copy.chapter,copy.date,bookText('بعد المقدمة تقود الاشتباكات بنفسك.','After the intro, you command the engagements.'),bookText('شاهد المقدمة','Watch intro'),()=>{const play=()=>beginChapterIntro(STORY_CHAPTER,()=>gameFightIn(STORY_CHAPTER));if(STORY_CHAPTER==='jaffa')showStoryPrelude('jaffa',play);else play();},L('back'));
}
function completeLaterVisit(mode){
    if(mode.finished||mode.step!==mode.waypoints.length)return;
    mode.finished=true;S.qb.over=true;
    for(const m of mode.markers)scene.remove(m);
    if(mode.chapter==='jaffa'){showJaffaTerms(0,mode.later);return;}
    showChapterResult(mode.chapter,mode.later);
}
function showChapterResult(id,copy,fromRecord=false){
    storyScreen='result';
    if(id==='jaffa'){showJaffaTerms(2,copy,fromRecord);return;}
    const next=CHAPTERS[CHAPTERS.indexOf(id)+1],retained=fromRecord||historyProgress.complete(id);
    historyPanel(copy.chapter,copy.date,copy.result,bookCopy(next,LANG).title,()=>openStoryChapter(next),L('back'));showChapterNotes(id);
    if(!retained)$('history-feedback').textContent=route('saveError');
}
function showJaffaTerms(step,copy,fromRecord=false){
    if(step===0)historyPanel(copy.chapter,copy.date,copy.term1,copy.next,()=>showJaffaTerms(1,copy),L('back'));
    else if(step===1)historyPanel(copy.chapter,copy.date,copy.term2,copy.settle,()=>showJaffaTerms(2,copy),L('back'),()=>showJaffaTerms(0,copy));
    else{
        storyScreen='result';const retained=fromRecord||historyProgress.complete('jaffa');
        historyPanel(copy.chapter,copy.date,copy.result,route('finish'),storyToMenu,L('back'),()=>showJaffaTerms(1,copy));showChapterNotes('jaffa');
        if(!retained)$('history-feedback').textContent=route('saveError');
    }
}

// An explicit Story attack gets one closer framing. It does not follow or move troops,
// and the existing camera controls cancel the same goal as other camera navigation.
function focusStoryAttack(men, aim=null) {
    if (!STORY || S.paused || S.over || S.qb?.over || S.qb?.storyPending || cine || !Array.isArray(men)) return;
    const eligible=men.filter(p=>p?.side===0&&!p.dead&&!p.down&&!p.boarded&&!p.civilGuard&&Number.isFinite(p.x)&&Number.isFinite(p.z));
    const force=eligible.filter(p=>!TROOPS[p.troop]?.siege);
    const troops=force.length?force:eligible;
    if (!troops.length) return;
    const median=key=>{const a=troops.map(p=>p[key]).sort((x,y)=>x-y);const mid=a.length>>1;return a.length%2?a[mid]:(a[mid-1]+a[mid])/2;};
    let x=median('x'),z=median('z');
    if (aim?.length===2&&aim.every(Number.isFinite)) {
        const dx=aim[0]-x,dz=aim[1]-z,d=Math.hypot(dx,dz);
        if(d>0){const lead=Math.min(6,d*.18)/d;x+=dx*lead;z+=dz*lead;}
    }
    const [i,j]=W.cellOf(x,z);if(!W.inGrid(i,j))return;
    const dist=Math.min(cam.dist,innerHeight>innerWidth?44:38);
    cam.goal=[x,z,dist];
}

// Story-local missions share the established soldier simulation, but never write Castle progress.
let historicFight=null;
const fightWords=pair=>fightLine(pair,LANG);
const frontBtns=()=>$('history-field-actions');
function fightButton(id,label,fn,show=true){const b=$(id);b.hidden=!show;b.disabled=false;b.textContent=label;b.onclick=fn;}
function gameFightIn(id,onFinish=null,sceneHandoff=null,routeArgs=null){
 if(historicFight||S.qb||!HISTORIC_FIGHTS[id])return;
 $('history-panel').hidden=true;document.body.classList.add('qbmode','history-fight-on');
 const m=historicFight={id,phase:0,onFinish,sceneHandoff,routeArgs,alexandria:sceneHandoff?.alexandria||routeArgs?.alexandria,ready:false,actors:[],props:[],walls:[],uiClock:0};
 S.qb={t:0,over:false,hold:false,storyPending:false,sup:[0,0],raised:[0,0],ally:'ffa',storyCap:[0,0],historyFight:m};
 S.t=540;S.battle=null;loadFightPhase(m);return m;
}
function clearFightPhase(m){
 m.exitHarborScene?.();m.exitHarborScene=null;
 if(m.replayTrees){forest.userData.restoreStoryClear(m.replayTrees);for(const t of m.replayTrees)W.flags[t.tree.k]=t.flags;m.replayTrees=null;}
 if(m.entry?.edgeFlags?.length){for(const [k,f] of m.entry.edgeFlags)W.flags[k]=f;m.entry.edgeFlags=[];pathVer++;}
 const gone=new Set(m.actors);
 for(const p of gone){pathQ.delete(p);if(S.people.includes(p)){crowd.remove(p.fig);if(p.machine){scene.remove(p.machine);releaseBuildingAssets(p.machine);}}}
 S.people=S.people.filter(p=>!gone.has(p));
 for(const b of m.walls)if(b.alive)removeBuilding(b);
 if(m.id==='jacobs-ford'&&m.walls.length){const built=new Set(m.walls);S.buildings=S.buildings.filter(b=>!built.has(b));}
 for(const p of m.props){scene.remove(p);releaseBuildingAssets(p);}
 if(m.camp){m.camp.tent.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});m.camp=null;}
 m.alexView=null;m.actors=[];m.props=[];m.walls=[];m.own=[];m.foes=[];m.sea=null;m.wall=null;m.reserves=null;S.battle=null;rally=null;selectArmy(false);
 m.command?.members?.dispose();m.command=null;m.opener=null;$('jerusalem-order-panel').hidden=true;
}
function fightSites(base){
 const [x,z]=base; return [[x,z+8],[x,z-10]];
}
// The citadel is behind the lines. It is scenery, with no change to the saved world or the objective wall.
function storyCitadel(props,base,style,dir=1,axis='x'){
 const [x,z]=base,claimed=new Set(),facing=axis==='x'?(dir>0?-.3:.3):0;
 const offsets=[[0,0],[-5,6],[5,6]];
 for(const [slot,pair] of offsets.entries()){
  const size=slot?2.4:5.2,kind=slot?'tower':'keep';
  let xy=null;
  for(const [di,dj] of [[0,0],[0,4],[4,0],[-4,0],[0,-4],[6,4],[-6,4],[4,-6],[-4,-6]]){
   const a=x+pair[0]+di,b=z+pair[1]+dj,h=W.groundHeight(a,b);
   if(!Number.isFinite(h)||[...claimed].some(([u,v,r])=>Math.hypot(u-a,v-b)<size+r))continue;
   let clear=true;
   for(const dx of [-size,0,size])for(const dz of [-size,0,size]){
    const [i,j]=W.cellOf(a+dx,b+dz);
    if(!W.inGrid(i,j)){clear=false;continue;}
    const k=W.idx(i,j);
    if(W.occ[k]>=0||W.flags[k]&(W.F_EDGE|W.F_WATER|W.F_TREE|W.F_FORD)||Math.abs(W.groundHeight(a+dx,b+dz)-h)>2)clear=false;
   }
   if(clear){xy=[a,b,h];break;}
  }
  if(!xy){if(slot===0)return false;continue;}
  const [a,b,h]=xy;claimed.add([a,b,size]);
  const art=makeBuilding(kind,style,true,4,true);art.position.set(a,h,b);art.rotation.y=facing;art.scale.setScalar(slot?1.13:1.22);
  try{mergeStatic(art);}catch{}
  art.userData.storyCitadel=kind;scene.add(art);props.push(art);warmLater(art);
 }
 return true;
}
// A small backdrop, not a new city simulation. These set pieces stay outside the combat lanes.
const historyAssault=(id,kind)=>['tiberias','ascalon','jerusalem','jaffa','jacobs-ford'].includes(id)&&['push','breach'].includes(kind);
function dressFord(m,x,z){
 const center=m.wall?[m.wall.x,m.wall.z]:[x,z-14];
 const dry=(a,b,r)=>{const height=W.groundHeight(a,b);if(!Number.isFinite(height)||m.actors.some(p=>Math.hypot(p.x-a,p.z-b)<r+.8))return false;
    for(const dx of [-r,0,r])for(const dz of [-r,0,r]){const [i,j]=W.cellOf(a+dx,b+dz);if(!W.inGrid(i,j))return false;const k=W.idx(i,j);if(W.occ[k]>=0||W.flags[k]&(W.F_EDGE|W.F_WATER|W.F_TREE|W.F_FORD)||Math.abs(W.groundHeight(a+dx,b+dz)-height)>1.08)return false;}return true;};
 const fort=fordStonework(THREE,(a,b)=>W.groundHeight(a,b),dry,center);
 if(fort){fort.userData.jacobsFordStonework=true;scene.add(fort);m.props.push(fort);warmLater(fort);}
}
function dressStoryBackdrop(m,x,z){
 const coastal=m.id==='egypt'||m.id==='acre'||m.id==='jaffa', siege=m.def.kind==='breach';
 // 25 Dec 2026: one city per battle (the chapter's own walled city), never a second castle beside it. Open battles
 // get only the army's camp behind its own line; no stray crusader tower among Saladin's houses.
 const city=W.CFG.cityAt,nearCity=!!city&&Math.hypot(city.x-x,city.z-z)<Math.max(city.w,city.d)*.5+70;
 const sets=m.fieldGate||nearCity?[]:coastal?[['granary',-22,17,'ay'],['stockpile',-28,12,'ay']]:
    siege?[['barracks',25,22,'ay'],['stockpile',-25,18,'ay']]:
    [['barracks',-25,22,'ay'],['stockpile',-25,15,'ay']];
 const expedition=historyAssault(m.id,m.def.kind);
 if(expedition){
    const camp=[],used=new Set(),options=[[-14,16],[-20,20],[-15,24],[-24,14],[17,25],[-19,26],[-11,28],[15,15],[22,19],[13,30],[-12,36],[0,30],[8,34],[-22,36],[21,37]];
    for(const [dx,dz] of options)try{
       const p=safeStoryGround(x+dx,z+dz,used),h=W.groundHeight(...p);
       if(Math.hypot(p[0]-x-dx,p[1]-z-dz)<7&&camp.every(([a,b])=>Math.hypot(p[0]-a,p[1]-b)>5.2)&&[-2,2].every(a=>[-2,2].every(b=>!W.isWater(p[0]+a,p[1]+b)&&Math.abs(W.groundHeight(p[0]+a,p[1]+b)-h)<2)))camp.push(p);
       if(camp.length===5)break;
    }catch{}
    m.props.push(...storyCampTents({THREE,W,scene},camp));
 }
 if(m.id==='jacobs-ford')dressFord(m,x,z);
 const occupied=new Set();
 for(const [kind,dx,dz,style] of sets){
  let xy;try{xy=safeStoryGround(x+dx,z+dz,occupied);}catch{continue;}
  const [a,b]=xy;if(Math.abs(a-x)<17||Math.hypot(a-x-dx,b-z-dz)>7)continue;
  const h=W.groundHeight(a,b);if(!Number.isFinite(h))continue;
  // Avoid thin shore strips, woods and cliffs wider than the prop's actual base.
  let safe=true;
  for(const u of [-2,0,2])for(const v of [-2,0,2]){
   const [i,j]=W.cellOf(a+u,b+v),k=W.idx(i,j);
   if(!W.inGrid(i,j)||W.occ[k]>=0||W.flags[k]&(W.F_EDGE|W.F_WATER|W.F_TREE|W.F_FORD)||Math.abs(W.groundHeight(a+u,b+v)-h)>1.35)safe=false;
  }
  if(!safe)continue;
  const art=makeBuilding(kind,style,true,1);art.position.set(a,h,b);art.rotation.y=dx>0?-.27:.30;
  try{mergeStatic(art);}catch{}
  art.userData.storyBackdrop=true;scene.add(art);m.props.push(art);warmLater(art);
 }
}
function loadFightPhase(m){
 clearFightPhase(m);m.def=HISTORIC_FIGHTS[m.id][m.phase];m.ready=false;m.t=0;m.uiClock=0;m.withdraw=false;m.status='ready';
 S.paused=true;$('history-panel').hidden=true;$('history-hud').hidden=false;frontBtns().hidden=false;
 toastT=0;$('toast').className='';
 if(PRIVATE_TEST_APP&&q.get('storyscale')==='trial'&&m.id==='jerusalem'&&m.phase===0){loadJerusalemFieldPilot(m);return;}
 $('history-fight-title').hidden=false;$('history-fight-title').textContent=fightWords(m.def.name);
 const p=m.def;
 if(p.kind==='sea'){loadAcreSea(m);return;}
 const fieldGate=PRIVATE_TEST_APP&&storyLargerOpening&&m.id==='jerusalem'&&p.kind==='breach'&&Number.isFinite(cityObj?.userData.southEntry);
 const [x,z]=fieldGate?[W.CFG.cityAt.x+(cityObj.userData.southEntryX||0),W.CFG.cityAt.z+cityObj.userData.southEntry+29]:p.base;
 m.fieldGate=fieldGate;
 const handoff=m.id==='egypt'?m.sceneHandoff:null,treeSnapshots=handoff||m.routeArgs?.replay?[]:null;
 if(!handoff&&treeSnapshots)m.replayTrees=treeSnapshots;
 for(const t of W.trees){if(t.alive&&Math.abs(t.x-x)<19&&Math.abs(t.z-z)<22){
    if(treeSnapshots)treeSnapshots.push({tree:t,wasGrowing:forest.userData.growing.has(t),flags:W.flags[t.k],state:{alive:t.alive,fallT:t.fallT,grow:t.grow,downT:t.downT,qbCleared:t.qbCleared}});
    forest.userData.clear(t);W.flags[t.k]&=~W.F_TREE;t.qbCleared=true;
 }}
 const ps=fightSites([x,z]),where=ps.map(a=>safeStoryGround(...a));
 for(let side=0;side<2;side++){
   const sd=newSide(side,side===0?'ay':'cr',false),[hx,hz]=where[side];
   sd.keep={x:hx,z:hz,y:W.groundHeight(hx,hz),hp:1e9,maxHp:1e9,alive:false,side,kind:'keep',def:DEF.keep};
   sd.team=side;sd.rally=[hx,hz];sd.leader=side===0?'saladin':'hattin-franks';S.sides[side]=sd;
 }
 if(p.kind==='breach'){
   const [sx,sz]=safeStoryGround(x+(m.fieldGate?6:0),z-14);const [i,j]=W.cellOf(sx,sz);
   const cells=footprintCells(i,j,DEF.wall.w,DEF.wall.d);
   if(cells.every(([a,b])=>W.inGrid(a,b)&&!(W.flags[W.idx(a,b)]&(W.F_TREE|W.F_EDGE|W.F_WATER))&&W.occ[W.idx(a,b)]<0)){
      m.wall=addBuilding(1,'wall',i,j,true,m.id==='jacobs-ford'?{storyWall:true}:null);m.walls.push(m.wall);m.wall.hp=m.wall.maxHp=150;
   }
 }
 const assault=PRIVATE_TEST_APP&&historyAssault(m.id,p.kind);
 const occ=new Set(),review=storyLargerOpening?storyOpeningTrial(m.id,m.phase,p.kind):null;
 const territoryCap=HATTIN_PROFILES[storyGrade(q,PHONE_VIEW)].reduce((a,b)=>a+b,0);
 // Still a trial: adapt the opening, not the roster during play. No fabricated handset-safe maximum.
 // 24 Dec 2026: every land battle of the story is fought at Hattin's size (he asked for it): about 84 against 66
 // groups on a phone and 112 against 90 on a computer, inside Hattin's own budget; weak phones keep the smaller roster
 const scaleTrial=storyLargerOpening&&p.kind!=='sea'&&!recoveryGraphics&&PERF.lv<2?(storyArmy(m.id,m.phase,!PHONE_VIEW)||(PHONE_VIEW?[84,66]:[112,90])).map(n=>Math.min(territoryCap-8,n)):null;
 // Assaults get enough friendly pressure and a siege detachment even on Standard. Do not change the opponent or defensive phases.
 const assaultOwn=assault?(p.kind==='breach'?42:38):0;
 let wider=null;m.scaleTrial=false;
 // a cramped field (a harbour, a narrow valley) tries a little smaller before it falls back to the old roster
 m.scaleWhy=[!!storyLargerOpening,p.kind,!!recoveryGraphics,PERF.lv,territoryCap];
 const tries=scaleTrial?[scaleTrial,scaleTrial.map(n=>Math.round(n*.82)),scaleTrial.map(n=>Math.round(n*.66))]:[];
 for(const groups of [...tries,review].filter(Boolean)){
  // Reserve dry spaces for both formations before spawning either side.
  try{
   const big=tries.includes(groups),draft=new Set(),cols=big?12:10,sx=big?2.3:2.2;
   wider=groups.map((n,side)=>Array.from({length:n},(_,i)=>{
     const tx=where[side][0]+(i%cols-(cols-1)*.5)*sx,tz=where[side][1]+Math.floor(i/cols)*(side?-2.15:2.15);
     const at=safeStoryGround(tx,tz,draft);
     if(big&&Math.hypot(at[0]-tx,at[1]-tz)>10)throw Error('mustering ground too restricted');
     return at;
   }));
   for(const k of draft)occ.add(k);
   m.scaleTrial=big;
   break;
  }catch(e){wider=null;m.scaleWhy.push(String(e.message||e).slice(0,40));}
 }
 m.musterCap=m.scaleTrial?territoryCap:null;
 m.own=spawnHistoryForce(m,0,where[0],wider?wider[0].length:assaultOwn||m.alexandria?.own||(p.kind==='withdraw'?25:30),occ,wider?.[0]);m.foes=spawnHistoryForce(m,1,where[1],wider?wider[1].length:m.alexandria?.foes||p.foes,occ,wider?.[1]);
 m.largerTrial=!!wider;m.holdSeconds=m.largerTrial?30:20;m.opening=[m.own.length,m.foes.length];
 m.reserves={home:where,left:[2,2],sent:[0,0],cool:[0,0]};
 m.exit=safeStoryGround(x,z+22,occ);m.front=safeStoryGround(x,z,occ);
 if(p.kind==='withdraw')makeFightFlag(m,m.exit);
 if(handoff){
    m.sceneHandoff=null;m.props.push(...handoff.props);
    m.exitHarborScene=()=>{handoff.onExit();forest.userData.restoreStoryClear(treeSnapshots);for(const t of treeSnapshots)W.flags[t.tree.k]=t.flags;};
 }else{
    if(m.id==='egypt'||m.id==='jaffa')showCoastalSetting(m,z);
    if(STORY&&PRIVATE_TEST_APP)dressStoryBackdrop(m,x,z);
 }
 if(PRIVATE_TEST_APP&&m.id==='jaffa')makeJaffaCamp(m,where[0],occ);
 Object.assign(cam,{tx:x,tz:z+(m.camp?9:1),dist:m.scaleTrial?(innerWidth>=innerHeight?82:96):wider||m.camp?71:m.id==='egypt'?61:55,pitch:m.scaleTrial?.74:.65,yaw:m.scaleTrial?.30:.15,ty:undefined,goal:null});
 $('history-objective').textContent=historyRosterCaption(m,true)+' · '+fightWords(p.guide)+(m.own.some(u=>u.storyMangonelHero)?bookText(' · المنجنيق المميّز بعلم أخضر',' · Your marked mangonel flies a green pennant'):'');
 fightButton('history-order',m.camp?bookText('اطلع بقواتك من المعسكر','March out from camp'):bookText('ابدأ الاشتباك','Engage'),()=>startFightLand(m));
 fightButton('history-support','',null,false);fightButton('history-retreat','',null,false);
 if(PRIVATE_TEST_APP)setupChapterOpening(m,where[0],occ);
 $('history-order').focus();
 fightBriefing(m);
}
// 24 Dec 2026: every battle opens with a short look over the field before the order is given: the camera passes
// over his army, then the enemy, then the ground between, while the panel says who is where, what the enemy is
// made of and what beats it. A tap on the screen or the order button ends it at once.
function fightBriefing(m){
 if(m.briefed===m.phase)return;
 // 25 Dec 2026: never over a film or a narrated intro (in Alexandria the narration and the briefing spoke at the
 // same moment): wait until the intro has closed, then brief
 if(campaignIntro||document.body.classList.contains('campaign-film-on')){
   if(!m.briefWait)m.briefWait=setInterval(()=>{
     if(m!==historicFight){clearInterval(m.briefWait);m.briefWait=0;return;}
     if(campaignIntro||document.body.classList.contains('campaign-film-on'))return;
     clearInterval(m.briefWait);m.briefWait=0;setTimeout(()=>{if(m===historicFight)fightBriefing(m);},600);
   },400);
   return;
 }
 m.briefed=m.phase;
 const live=a=>!a.dead&&!a.down,mid=list=>{const l=list.filter(live);if(!l.length)return null;let x=0,z=0;for(const p of l){x+=p.x;z+=p.z;}return [x/l.length,z/l.length,l.length];};
 const own=mid(m.own),foe=mid(m.foes);if(!own||!foe)return;
 const back=[cam.tx,cam.tz,cam.dist],cap=$('history-objective'),plain=cap.textContent,phase=m.phase;
 const kinds={};for(const p of m.foes)if(live(p)&&TROOPS[p.troop]&&!TROOPS[p.troop].siege)kinds[p.troop]=(kinds[p.troop]||0)+1;
 const top=Object.entries(kinds).sort((a,b)=>b[1]-a[1])[0]?.[0],tip={cav:'cntCav',archer:'cntArcher',slinger:'cntArcher',spear:'cntSpear',sword:'cntSword'}[top];
 const lines=[
   [own[0],own[1],34,bookText(`جيشك هنا: ${menN(own[2])} مقاتل، مستعدّين لأمرك.`,`Your army: ${menN(own[2])} men, waiting for your order.`)],
   [foe[0],foe[1],36,bookText(`العدو قدّامك: ${menN(foe[2])} مقاتل.`,`The enemy ahead: ${menN(foe[2])} men.`)+(tip?' '+L(tip):'')],
   [(own[0]+foe[0])/2,(own[1]+foe[1])/2,back[2],fightWords(m.def.guide)]
 ];
 let i=0,timer=0,voice=null;
 const still=()=>m===historicFight&&m.phase===phase&&m.status==='ready'&&!m.ready;
 // 25 Dec 2026: a tap or the start of the fight only ends the camera tour. The narrator goes on to the end of his
 // briefing over the battle; only «تخطّي الشرح», leaving this fight or muting stops him.
 const stopVoice=()=>{if(voice){voice.onended=null;voice.pause();voice=null;}$('brief-skip')?.remove();clearInterval(watch);};
 const watch=setInterval(()=>{if(!voice){clearInterval(watch);return;}if(m!==historicFight||m.phase!==phase||muted||appBackgrounded)stopVoice();},500);
 const end=()=>{clearTimeout(timer);cv.removeEventListener('pointerdown',end);if(!still())return;cam.goal=[back[0],back[1],back[2]];cap.textContent=plain;};
 // 25 Dec 2026: in Arabic the narrator of the story speaks a short briefing from the recorded history while the
 // camera goes over the field; the text is on the panel as he speaks, then the numbers and the advice follow
 const said=LANG==='ar'&&BRIEFING_AR[`${m.id}-${m.phase}`];
 // 25 Dec 2026: a battle at a city opens on the city itself: its walls, and whose banner flies over it
 const city=W.CFG.cityAt,CITY_AR={alexandria:'الإسكندرية',tiberias:'طبرية',ascalon:'عسقلان',jerusalem:'القدس',acre:'عكّا',jaffa:'يافا'},CITY_EN={alexandria:'Alexandria',tiberias:'Tiberias',ascalon:'Ascalon',jerusalem:'Jerusalem',acre:'Acre',jaffa:'Jaffa'};
 const cityKind=JERUSALEM?'jerusalem':W.CFG.city,nearCity=city&&CITY_AR[cityKind]&&Math.hypot(city.x-own[0],city.z-own[1])<100;
 if(nearCity){
   const holder=W.CFG.cityHolder||(cityKind==='jerusalem'?'cr':null);
   lines.unshift([city.x,city.z+city.d*.5+4,Math.max(64,city.w*1.35),bookText(`${CITY_AR[cityKind]}${holder==='ay'?' — تحت راية صلاح الدين.':holder==='cr'?' — في إيد الصليبيين.':'.'}`,`${CITY_EN[cityKind]}${holder==='ay'?' — under Saladin\'s banner.':holder==='cr'?' — held by the crusaders.':'.'}`)]);
 }
 let gap=nearCity?[3600,3800,3800,5200]:[3800,3800,5200];
 if(said&&!muted&&!appBackgrounded){
   try{
     voice=new Audio(new URL(`../sfx/briefing/${m.id}-${m.phase}-ar.ogg`,import.meta.url).href);voice.volume=1;
     voice.onloadedmetadata=()=>{const d=Number.isFinite(voice?.duration)?voice.duration*1000:0;if(d>4000)gap=nearCity?[d*.26,d*.25,d*.25,Math.max(5200,d*.24+1500)]:[d*.34,d*.33,Math.max(5200,d*.33+1500)];};
     voice.onended=stopVoice;
     voice.play().then(()=>{
       if(!voice)return;
       const b=document.createElement('button');b.id='brief-skip';b.type='button';b.textContent='⏭ '+bookText('تخطّي الشرح','Skip briefing');
       b.onclick=e=>{e.stopPropagation();stopVoice();end();};$('brief-skip')?.remove();document.body.appendChild(b);
     }).catch(()=>{voice=null;});
   }catch{voice=null;}
   const o=nearCity?1:0,counts=lines[o+1][3];
   if(nearCity)lines[0][3]=lines[0][3]+' '+said;
   lines[o][3]=said;lines[o+1][3]=said;lines[o+2][3]=counts+' · '+fightWords(m.def.guide);
 }
 const step=()=>{
   if(!still()){cv.removeEventListener('pointerdown',end);return;}
   if(i>=lines.length){end();return;}
   const [x,z,d,t]=lines[i++];cam.goal=[x,z,d];cap.textContent=t;timer=setTimeout(step,gap[i-1]);
 };
 cv.addEventListener('pointerdown',end,{once:true});
 timer=setTimeout(step,700);
}
function setupChapterOpening(m,home,occupied){
 const spec=storyOpening(m.id,m.phase);if(!spec)return;
 const live=p=>!p.dead&&!p.down&&p.role==='soldier'&&!TROOPS[p.troop]?.siege;
 const roster=m.own.filter(live),men=[];
 for(const k of spec.crew){const unit=roster.find(p=>p.troop===k&&!men.includes(p));if(unit)men.push(unit);}
 for(const p of roster)if(men.length<4&&!men.includes(p))men.push(p);
 if(men.length!==4)return;
 const occ=new Set(occupied),pass=passFor({side:0,role:'soldier',order:'move'}),points=[];
 // Do not ask the player to march into water, a wall, or an unreachable pocket.
 function reachable(at,from,minDistance){
   for(const d of [[0,0],[0,4],[4,3],[-4,3],[0,8],[7,5],[-7,5]])try{
     const xy=safeStoryGround(at[0]+d[0],at[1]+d[1],occ);
     if(Math.hypot(xy[0]-from[0][0],xy[1]-from[0][1])>=minDistance&&from.every(p=>W.findPath(...p,...xy,pass,2600).reached))return xy;
   }catch{}
   return null;
 }
 for(const [dx,dz] of spec.points){
   const prev=points.at(-1),from=prev?[prev.xy]:men.map(p=>[p.x,p.z]);
   const xy=reachable([home[0]+dx,home[1]+dz],from,prev?4.5:2.6);
   if(!xy)return;
   const slots=[];
   for(const [i,p] of men.entries()){
      const a=i*Math.PI/2,r=1.7,target=[xy[0]+r*Math.cos(a),xy[1]+r*Math.sin(a)];
      try{let slot=safeStoryGround(...target,occ);if(Math.hypot(slot[0]-xy[0],slot[1]-xy[1])>4.2||!W.findPath(...(prev?prev.slots[i]:[p.x,p.z]),...slot,pass,2600).reached)slot=xy;slots.push(slot);}catch{slots.push(xy);}
   }
   points.push({xy,slots});
 }
 const colors={route:'#e8c571',hold:'#8ed8c0',rally:'#92c9fa'};
 for(const [i,point] of points.entries()){
   point.marker=makeFightFlag(m,point.xy);point.marker.userData.openingMarker=true;point.marker.visible=i===0;
   const [pole,ring]=point.marker.children;
   ring.scale.setScalar(1.6);ring.position.y=.26;pole.scale.y=1.45;pole.position.y=1.9;
   const markerCloth=new THREE.Mesh(new THREE.PlaneGeometry(2.45,1.22),new THREE.MeshBasicMaterial({color:colors[spec.kind],side:THREE.DoubleSide}));
   markerCloth.position.set(1.2,3.1,0);markerCloth.rotation.y=-.28;point.marker.add(markerCloth);
   pole.material.color.set(colors[spec.kind]);pole.material.emissive.set(colors[spec.kind]);pole.material.emissiveIntensity=.72;
 }
 m.opener={spec,points,men,j:0,clock:0,settled:0,stage:'ready'};
 $('history-objective').textContent=fightWords(spec.title)+' · '+historyRosterCaption(m,true)+' · '+fightWords(m.def.guide);
 fightButton('history-order',fightWords(spec.action),()=>beginChapterOpening(m));
 fightButton('history-support',bookText('ابدأ من غير التمهيد','Engage without staging'),()=>closeChapterOpening(m,false,true));
}
function openingClearPaths(o){
 for(const p of o.men){pathQ.delete(p);p.path=null;p.pathCells=null;p.pi=0;p.pathWait=null;p.march=null;p.order=null;p.target=null;p.targetB=null;p.post=[p.x,p.z];p.held=false;p.fig.walk=0;p.fig.pose='guard';}
}
function closeChapterOpening(m,done,engage=false){
 if(m!==historicFight||!m.opener||!['ready','opening'].includes(m.status))return;
 const o=m.opener;openingClearPaths(o);o.stage=done?'complete':'skipped';m.status='ready';S.paused=true;
 for(const q of o.points)q.marker.visible=false;
 $('history-objective').textContent=(done?bookText('التمهيد اكتمل. الفرقة في موقعها ومستنية أمرك.','Staging complete. The detachment is in position and awaiting your order.'):
 bookText('الاشتباك جاهز.','Ready to engage.'))+' · '+fightWords(m.def.guide);
 fightButton('history-order',bookText('ابدأ الاشتباك','Engage'),()=>startFightLand(m));
 fightButton('history-support','',null,false);fightButton('history-retreat','',null,false);
 if(engage)startFightLand(m);else $('history-order').focus();
}
function beginChapterOpening(m){
 if(m!==historicFight||m.ready||m.status!=='ready'||m.opener?.stage!=='ready')return;
 const o=m.opener;o.stage='moving';m.status='opening';S.paused=false;
 fightButton('history-order',bookText('ابدأ الاشتباك دلوقتي','Engage now'),()=>closeChapterOpening(m,false,true));
 fightButton('history-support','',null,false);
 marchOpeningPoint(m);
}
function marchOpeningPoint(m){
 const o=m.opener,q=o.points[o.j];o.clock=0;o.settled=0;o.uiClock=0;
 for(const point of o.points)point.marker.visible=point===q;
 for(const [i,p] of o.men.entries()){
    p.order='move';p.target=null;p.march=null;p.held=false;walkTo(p,...q.slots[i],true);
 }
 cam.goal=[q.xy[0],q.xy[1]+3,Math.min(cam.dist,62)];paintChapterOpening(o,0);
}
function paintChapterOpening(o,near){
 const prefix=fightWords(o.spec.title);
 const details=o.spec.kind==='route'?bookText(`علامة ${o.j+1} من ${o.points.length}`,`Marker ${o.j+1} of ${o.points.length}`):
   o.spec.kind==='hold'?bookText(`ثبّت الحرس ${Math.min(3,Math.floor(o.settled))} / 3 ث`, `Hold the post ${Math.min(3,Math.floor(o.settled))} / 3s`):bookText('تجميع الفرقة عند الراية','Rally the detachment at the flag');
 $('history-objective').textContent=prefix+' · '+details+' · '+bookText(`وصل ${near} من ${o.men.length}`,`${near} of ${o.men.length} in position`);
}
function tickChapterOpening(m,dt){
 const o=m.opener;if(!o||o.stage!=='moving')return;
 const q=o.points[o.j],need=o.spec.kind==='rally'?4:3;
 o.clock+=dt;o.uiClock+=dt;
 for(const p of o.men)if(p.path&&p.pi<p.path.length)moveAlong(p,dt);
 const near=o.men.filter(p=>Math.hypot(p.x-q.xy[0],p.z-q.xy[1])<4.7).length;
 o.settled=near>=need?o.settled+dt:0;
 if(o.settled>=(o.spec.kind==='hold'?3:.65)){
   if(o.j+1<o.points.length){o.j++;marchOpeningPoint(m);}else closeChapterOpening(m,true);
 }else if(o.clock>=24)closeChapterOpening(m,false);
 else if(o.uiClock>=.24){o.uiClock=0;paintChapterOpening(o,near);}
}
function spawnHistoryForce(m,side,at,n,occ,plots=null){
 const out=[],roster=storyFormation(n,side,m.wall?.alive?'breach':m.def.kind==='breach'?'push':m.def.kind,m.id);
 for(const [i,type] of roster.entries()){
  const [x,z]=plots?.[i]||safeStoryGround(at[0]+(i%7-3)*2.15,at[1]+Math.floor(i/7)*(side===0?1.9:-1.9),occ);
  const p=addSoldier(side,type,x,z);if(TROOPS[type].siege)addMachine(p);
  if(type==='lord'){p.storyCommander=true;p.fig.size=1.12;p.fig.tint=side===0?1:0;}
  if(side===0&&type==='mangonel'&&!out.some(u=>u.storyMangonelHero))markStoryMangonelHero(p);
  p.held=false;p.rot=side===0?Math.PI:0;out.push(p);m.actors.push(p);
 }
 return out;
}
function loadJerusalemFieldPilot(m){
 const cfg=JP,p=m.def={...m.def,base:JP.base},[x,z]=p.base,occ=new Set();
 for(const t of W.trees)if(t.alive&&Math.abs(t.x-x)<33&&Math.abs(t.z-z)<45){forest.userData.clear(t);W.flags[t.k]&=~W.F_TREE;t.qbCleared=true;}
 for(let side=0;side<2;side++){
  const sd=newSide(side,side?'cr':'ay',false),[bx,bz]=safeStoryGround(x,z+(side?-24:24),occ);
  sd.keep={x:bx,z:bz,y:W.groundHeight(bx,bz),hp:1e9,maxHp:1e9,alive:false,side,kind:'keep',def:DEF.keep};
  sd.team=side;sd.rally=[bx,bz];sd.leader=side?'hattin-franks':'saladin';S.sides[side]=sd;
 }
 m.command={ids:new Set(),mode:'move',oc:occ,points:cfg.goals.map((v,i)=>({xy:safeStoryGround(...v,occ),side:i,secured:0})),wave:0,tallied:0};
 for(const data of m.command.points)data.marker=makeFightFlag(m,data.xy);
 spawnJerusalemWings(m,0,cfg.army[0],19);spawnJerusalemWings(m,1,cfg.army[1],-18);
 m.command.members=formationMembers(scene,W);
 Object.assign(cam,{tx:x,tz:z+23,dist:112,pitch:.79,yaw:.08,ty:undefined,goal:null});
 $('history-fight-title').hidden=false;$('history-fight-title').textContent=bookText('القدس · المدخل الغربي','Jerusalem · The western approach');
 fightButton('history-order','',null,false);fightButton('history-support','',null,false);fightButton('history-retreat','',null,false);
 const panel=$('jerusalem-order-panel');panel.hidden=false;
 const meter=$('jerusalem-scale-toggle');m.command.measure=q.has('scalebench');meter.textContent=bookText('قياس الأداء','Measure performance');meter.setAttribute('aria-pressed',String(m.command.measure));
 meter.onclick=()=>{m.command.measure=!m.command.measure;trialFrames=null;$('jerusalem-scale-sample').hidden=true;meter.setAttribute('aria-pressed',String(m.command.measure));if(m.command.measure)toast(bookText('القياس يبدأ مع القتال على سرعة ١×. سيب اللعبة مفتوحة حوالي ٢٥ ثانية.','The sample runs during combat at 1× speed. Keep the game open for about 25 seconds.'));};
 panel.querySelector('[data-cmd-mode="move"]').textContent=bookText('تحرّك','Move');panel.querySelector('[data-cmd-mode="attack"]').textContent=bookText('هاجم','Attack');panel.querySelector('[data-cmd-mode="hold"]').textContent=bookText('اثبت','Hold');
 const types=panel.querySelector('[data-cmd-types]');types.replaceChildren();
 for(const k of ['*',...cfg.corps]){if(k!=='*'&&!m.own.some(p=>p.troop===k))continue;const b=document.createElement('button');b.type='button';b.dataset.cmdType=k;b.textContent=k==='*'?bookText('الكل','All'):tn(k);b.onclick=()=>{m.command.ids=new Set(m.own.filter(p=>jLive(p)&&(k==='*'||p.troop===k)).map(p=>p.id));paintJerusalemOrders(m);};types.append(b);}
 panel.querySelectorAll('[data-cmd-mode]').forEach(b=>b.onclick=()=>{
   const mode=b.dataset.cmdMode;if(mode==='hold'){const troops=jSelected(m);if(!troops.length)return;startJerusalemPilot(m);for(const p of troops)resetJerusalemPost(p);}
   else m.command.mode=mode;paintJerusalemOrders(m);
 });
 paintJerusalemOrders(m);
}
function resetJerusalemPost(p){
 pathQ.delete(p);Object.assign(p,{order:null,goalB:null,targetB:null,target:null,path:null,pathCells:null,pathWait:null,pi:0,post:[p.x,p.z],held:true,march:null,commandMove:null,thinkT:.38});
}
function spawnJerusalemWings(m,side,n,gap){
 const x=m.def.base[0],z=m.def.base[1],mix=['spear','sword','archer','spear','cav','slinger','archer','spear','sword','cav'];
 for(let i=0;i<n;i++){
  const wing=i%2,a=Math.floor(i/2),[px,pz]=safeStoryGround(x+(wing?14:-14)+(a%11-5)*2.12,z+gap+Math.floor(a/11)*(side?-2.24:2.24),m.command.oc);
  const type=side===0&&!m.own.length?'lord':side===0&&i===13?'ram':mix[i%mix.length];const p=addSoldier(side,type,px,pz);if(TROOPS[type].siege)addMachine(p);
  p.frontWing=wing;p.rot=side?0:Math.PI;resetJerusalemPost(p);(side?m.foes:m.own).push(p);m.actors.push(p);
 }
}
function startJerusalemPilot(m){
 if(m.status==='fight')return;
 m.ready=true;m.status='fight';S.paused=false;
 for(const {side,xy} of m.command.points){const wing=m.foes.filter(p=>p.frontWing===side);order(1,'move',...xy,null,wing);for(const p of wing){p.held=false;p.order='attack';}}
}
function touchJerusalemOrder(m,pos){
 const cmd=m.command;
 if(!cmd||!['ready','fight'].includes(m.status))return;
 const near=m.own.filter(jLive).map(p=>[p,Math.hypot(pos.x-p.x,pos.z-p.z)]).filter(([,d])=>d<2.05).sort((a,b)=>a[1]-b[1])[0]?.[0];
 if(near){cmd.ids=new Set([near.id]);paintJerusalemOrders(m);acknowledgeTroop(1);return;}
 const foe=m.foes.find(p=>jLive(p)&&Math.hypot(p.x-pos.x,p.z-pos.z)<2.7);
 commandJerusalem(m,jSelected(m),pos,cmd.mode==='attack'||foe?'attack':'move',foe);
}
function commandJerusalem(m,troops,pos,kind,foe=null){
 if(!troops.length||W.isWater(pos.x,pos.z))return false;
 const [i,j]=W.cellOf(pos.x,pos.z);if(!W.inGrid(i,j)||passFor(troops[0])(W.idx(i,j))<0)return false;
 startJerusalemPilot(m);
 for(const p of troops)p.held=false;
 if(kind==='attack'){
  order(0,'attack',foe?.x??pos.x,foe?.z??pos.z,null,troops,true);
  focusStoryAttack(troops,[foe?.x??pos.x,foe?.z??pos.z]);
  if(foe)for(const p of troops)if(Math.hypot(p.x-foe.x,p.z-foe.z)<12)p.target=foe;
 }else { order(0,'move',pos.x,pos.z,null,troops);for(const p of troops)p.held=true; }
 marker(pos.x,pos.z,kind==='attack'?'#e05a40':'#f2d27a');paintJerusalemOrders(m);acknowledgeTroop(troops.length);return true;
}
function paintJerusalemOrders(m){
 const cmd=m.command;if(!cmd)return;
 const selected=jSelected(m),panel=$('jerusalem-order-panel');
 const selectLabel=bookText('المحدّد: ','Selected: ')+menN(selected.length);
 const status=panel.querySelector('[data-cmd-status]');if(status.textContent!==selectLabel)status.textContent=selectLabel;
 panel.querySelectorAll('[data-cmd-mode]').forEach(b=>{b.disabled=!selected.length;b.setAttribute('aria-pressed',String(b.dataset.cmdMode===cmd.mode));});
 for(const p of m.own)p.fig.scale=cmd.ids.has(p.id)&&jLive(p)?1.17:1;
 for(const b of panel.querySelectorAll('[data-cmd-type]')){const kind=b.dataset.cmdType,active=m.own.filter(p=>jLive(p)&&(kind==='*'||p.troop===kind));b.disabled=!active.length;b.setAttribute('aria-pressed',String(!!active.length&&active.length===selected.length&&active.every(p=>cmd.ids.has(p.id))));}
 const read=m.status==='ready'?bookText('اختار جنود بلمسة أو بالضغط المطوّل والسحب، وبعدها وجّههم عشان تبدأ.','Tap to select or hold and drag to box-select, then give your first order.'):
 bookText('سيطر على الجبهتين ','Secure both fronts ')+cmd.tallied+' / 2 · '+bookText('قواتك ','Your force ')+menN(m.own.filter(jLive).length)+' · '+bookText('الخصم ','Opposition ')+menN(m.foes.filter(jLive).length)+' · '+bookText('الموجة ','Wave ')+(cmd.wave+1)+' / '+(JP.waves.length+1);
 if($('history-objective').textContent!==read)$('history-objective').textContent=read;
}
function tickJerusalemPilot(m,dt){
 const c=m.command;if(!m.own.some(jLive)||m.t>=JP.limit){c.ids.clear();$('jerusalem-order-panel').hidden=true;failFight(m);return;}
 const wave=JP.waves[c.wave];
 if(wave&&m.t>=wave.at){
   c.wave++;const n=m.foes.length;spawnJerusalemWings(m,1,wave.n,-37);const fresh=m.foes.slice(n);
   for(const point of c.points){const {side,xy}=point,wing=fresh.filter(p=>p.frontWing===side);point.secured=0;order(1,'move',...xy,null,wing);for(const p of wing){p.order='attack';p.held=false;}}
   toast(c.wave===JP.waves.length?bookText('آخر مدد للخصم وصل. ثبّت الجبهتين.','The last enemy wave is here. Hold both fronts.'):bookText('وصل مدد للخصم','Enemy reinforcements arrived'),true);
 }

 c.tallied=0;
 for(const point of c.points){const [x,z]=point.xy,near=p=>jLive(p)&&Math.hypot(p.x-x,p.z-z)<JP.radius;
   const own=m.own.filter(near).length,foe=m.foes.filter(near).length;
   point.secured=own>=3&&own>foe?Math.min(JP.minHold,point.secured+dt):Math.max(0,point.secured-dt*1.5);
   if(point.secured>=JP.minHold)c.tallied++;
   if(point.marker){const mat=point.marker.children[1]?.material,hex=point.secured>=JP.minHold?0x76d397:own>0&&foe>=own?0xf69175:0xebc677;mat?.color.setHex(hex);mat?.emissive.setHex(hex);}
 }
 if(c.wave===JP.waves.length&&c.tallied===2){finishFightPhase(m);return;}
 if(m.uiClock>=.38){m.uiClock=0;paintJerusalemOrders(m);}
}
function makeFightFlag(m,[x,z]){
 const mat=new THREE.MeshStandardMaterial({color:'#ebc677',emissive:'#695018',emissiveIntensity:.5});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.14,.22,2.7,7),mat),ring=new THREE.Mesh(new THREE.TorusGeometry(2,.115,5,21),mat);
 const g=new THREE.Group();g.position.set(x,W.groundHeight(x,z)+.15,z);pole.position.y=1.35;ring.rotation.x=-Math.PI/2;g.add(pole,ring);scene.add(g);m.props.push(g);return g;
}
function makeJaffaCamp(m,[x,z],occ){
 const [a,b]=safeStoryGround(x+3,z+11,occ),y=W.groundHeight(a,b),tent=new THREE.Group();
 const tarp=new THREE.Mesh(new THREE.ConeGeometry(3.05,3.25,4),new THREE.MeshStandardMaterial({color:'#b99865',roughness:.88}));tarp.position.y=1.65;tarp.rotation.y=Math.PI/4;
 const mat=new THREE.MeshStandardMaterial({color:'#46331f',roughness:.94});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,4.6,6),mat);pole.position.set(-2.8,2.3,0);
 const banner=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.80),new THREE.MeshStandardMaterial({color:'#39794d',side:THREE.DoubleSide}));banner.position.set(-1.95,3.8,.03);
 tent.add(tarp,pole,banner);tent.position.set(a,y,b);scene.add(tent);m.props.push(tent);
 m.camp={xy:[a,b],tent,occ:new Set(occ),waves:0,left:2,cool:0,units:[]};
}
function sendJaffaCamp(m){
 const c=m.camp;if(m!==historicFight||m.status!=='fight'||!c?.left||c.cool>0||m.withdraw)return;
 const occ=new Set(c.occ),[x,z]=c.xy,people=m.own.filter(p=>!p.dead&&!p.down);for(const p of people){const [i,j]=W.cellOf(p.x,p.z);if(W.inGrid(i,j))occ.add(W.idx(i,j));}
 let plots;try{plots=Array.from({length:4},(_,i)=>safeStoryGround(x-3+i*2,z-2,occ));}catch{return;}
 const pass=passFor({role:'soldier',side:0,order:'move'});const rallyAt=safeStoryGround(m.front[0]+4,m.front[1]+6);
 if(plots.some(pos=>!W.findPath(...pos,...rallyAt,pass,2500)))return;
 c.left--;c.waves++;c.cool=8;
 for(const [i,type] of ['spear','spear','archer','sword'].entries()){
  const p=addSoldier(0,type,...plots[i]);m.own.push(p);m.actors.push(p);c.units.push(p);p.held=false;p.rot=Math.PI;
  order(0,'move',...rallyAt,null,[p]);
 }
 paintFightLand(m);
}
function showCoastalSetting(m,z){
 if(W.CFG.sea===undefined)return;
 for(let i=0;i<3;i++){
  const tz=z+5+i*10,x=W.seaX(tz)-9-i*3;
  if(!deep(x,tz))continue;
  const s=shipModel('#843729');s.scale.setScalar(1.63);s.position.set(x,W.WATER_Y-.14,tz);s.rotation.y=1.5;scene.add(s);m.props.push(s);
 }
}
function driveHistoryForce(m,side,at,aggressive,leavePosted=null){
 const force=(side?m.foes:m.own).filter(p=>!p.dead&&!p.down&&!leavePosted?.includes(p));
 if(!force.length)return;
 const base=side?m.own:m.foes;
 if(side===0&&aggressive&&m.wall?.alive){
   order(side,'attack',m.wall.x,m.wall.z,m.wall,force,true);
 }else{
   order(side,'move',...at,null,force); // the normal pathfinder does all the actual maneuvering
   for(const p of force){
      if(aggressive){p.order='attack';p.held=false;p.thinkT=0;}
      else{p.target=null;p.thinkT=.48;}
   }
 }
 if(side&&aggressive){for(const p of force){const q=base.find(a=>!a.dead&&!a.down&&Math.hypot(a.x-p.x,a.z-p.z)<18);if(q)p.target=q;}}
}
// Only a real Engage opens the brief ground-level camera view. Orders, clock and save state are independent.
function cancelAlexandriaView(){if(historicFight?.alexView)historicFight.alexView=null;}
function startAlexandriaView(m){
 if(!m.alexandria||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const near=m.own.filter(p=>!p.dead&&!p.down&&!TROOPS[p.troop]?.siege).sort((a,b)=>Math.hypot(a.x-m.front[0],a.z-m.front[1])-Math.hypot(b.x-m.front[0],b.z-m.front[1])).slice(0,7);
 if(!near.length)return;
 const x=near.reduce((v,p)=>v+p.x,0)/near.length,z=near.reduce((v,p)=>v+p.z,0)/near.length;
 m.alexView={t:0,from:[cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw],near:[x,z,innerWidth<innerHeight?28:23,.29,.62]};
}
function tickAlexandriaView(dt){
 const m=historicFight,a=m?.alexView;if(!a||m.status!=='fight'||S.paused)return;
 a.t+=dt;const ramp=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);},k=ramp(a.t/.78)*(1-ramp((a.t-1.95)/1.08));
 const [tx,tz,dist,pitch,yaw]=a.from.map((v,i)=>v+(a.near[i]-v)*k);
 Object.assign(cam,{tx,tz,dist,pitch,yaw,vx:0,vz:0,goal:null});if(a.t>=3.03)m.alexView=null;
}
function startFightLand(m){
 if(m!==historicFight||m.ready)return;m.ready=true;m.status='fight';S.paused=false;
 const p=m.def;driveHistoryForce(m,1,m.front,true);startAlexandriaView(m);
 const opener=m.opener,posted=opener?.stage==='complete'&&opener.spec.kind==='hold'?opener.men:null;
 if(posted)for(const man of posted){man.held=true;man.post=[man.x,man.z];}
 if(p.kind==='breach'||p.kind==='push'){driveHistoryForce(m,0,m.front,true,posted);focusStoryAttack(m.own.filter(p=>!posted?.includes(p)),m.front);}
 const advance=()=>{cancelAlexandriaView();m.withdraw=false;driveHistoryForce(m,0,m.front,true);focusStoryAttack(m.own,m.front);acknowledgeTroop(m.own.filter(p=>!p.dead&&!p.down).length);};
 const rallyAt=()=>{m.withdraw=false;driveHistoryForce(m,0,[m.front[0],m.front[1]+8],false);};
 const withdraw=()=>{m.withdraw=true;driveHistoryForce(m,0,m.exit,false);cam.goal=[m.exit[0],m.exit[1]-4,52];};
 fightButton('history-order',p.kind==='withdraw'?bookText('انسحب للعلامة','Withdraw to marker'):bookText('تقدّم بالقوة','Advance force'),p.kind==='withdraw'?withdraw:advance);
 fightButton('history-support',p.kind==='withdraw'?bookText('غطّي الانسحاب','Cover retreat'):bookText('لمّ الصفوف','Regroup'),p.kind==='withdraw'?()=>{if(!m.withdraw){driveHistoryForce(m,0,m.front,true);}}:rallyAt);
 fightButton('history-retreat',bookText('اطلب مدد','Call reinforcements'),()=>{if(m.camp)sendJaffaCamp(m);else if(!sendStoryReserve(m,0))toast(bookText('المدد ما لقاش طريق للقوات.','Reinforcements could not reach the army.'));},!!m.reserves);paintFightLand(m);
}
function sendStoryReserve(m,side){
 const reserve=m.reserves;if(m!==historicFight||m.status!=='fight'||!reserve?.left[side]||reserve.cool[side]>0||!side&&m.withdraw)return false;
 const force=side?m.foes:m.own,occ=new Set(),[x,z]=reserve.home[side],face=side?-1:1;
 if(m.musterCap&&force.filter(u=>!u.dead&&!u.down).length+(side?3:4)>m.musterCap)return false;
 for(const a of [...m.own,...m.foes])if(!a.dead&&!a.down){const [i,j]=W.cellOf(a.x,a.z);if(W.inGrid(i,j))occ.add(W.idx(i,j));}
 const pass=passFor({role:'soldier',side,order:'move'}),types=side?['spear','sword','archer']:['spear','archer','sword','spear'];
 let plots=null,point=null;
 for(const [lx,lz] of [[0,8],[-6,6],[6,6],[0,0]]){
  try{
   const local=new Set(occ),candidate=Array.from({length:types.length},(_,i)=>safeStoryGround(x+lx+(i-1.5)*2.2,z+(lz+i%2*2)*face,local));
   const aim=safeStoryGround(m.front[0]+side*3,m.front[1]+face*4);
   if(candidate.every(p=>W.findPath(...p,...aim,pass,2600).reached)){plots=candidate;point=aim;break;}
  }catch{}
 }
 if(!plots){reserve.cool[side]=2;return false;}
 for(const [i,t] of types.entries()){
  const p=addSoldier(side,t,...plots[i]);p.rot=side?0:Math.PI;force.push(p);m.actors.push(p);
  order(side,'move',...point,null,[p]);if(side){p.order='attack';p.held=false;p.thinkT=0;}
 }
 reserve.left[side]--;reserve.sent[side]++;reserve.cool[side]=13;
 if(side)toast(bookText('وصل مدد للخصم','Enemy reinforcements arrived'),true);
 paintFightLand(m);return true;
}
function historyRosterCaption(m,opening,own=m.opening[0],foe=m.opening[1]){
 const clean=n=>String(n), live=(n,all)=>`\u2066${clean(n)}/${clean(all)}\u2069`;
 const size=m.largerTrial?bookText('أكبر','Larger'):bookText('عادي','Standard');
 return opening?bookText(`الجيش ${size} · بداية المعركة: قواتك ${own} · الخصم ${foe}`,`${size} army · At the start: yours ${own} · Opponent ${foe}`):bookText(`القوات في الميدان: قواتك ${live(own,m.opening[0]+4*(m.reserves?.sent[0]||0))} · الخصم ${live(foe,m.opening[1]+3*(m.reserves?.sent[1]||0))}`,`Forces in the field: yours ${live(own,m.opening[0]+4*(m.reserves?.sent[0]||0))} · Opponent ${live(foe,m.opening[1]+3*(m.reserves?.sent[1]||0))}`);
}
function paintFightLand(m){
 const c=m.camp,own=m.own.filter(p=>!p.dead&&!p.down&&!c?.units.includes(p)).length,foe=m.foes.filter(p=>!p.dead&&!p.down).length,p=m.def;
 const objective=p.kind==='hold'?bookText('اثبت '+Math.max(0,Math.ceil(m.holdSeconds-m.t))+' ث','Hold '+Math.max(0,Math.ceil(m.holdSeconds-m.t))+'s'):p.kind==='withdraw'?bookText('ارجع للعلامة','Reach the retreat marker'):p.kind==='breach'&&m.wall?.alive?bookText('السور '+Math.ceil(100*m.wall.hp/m.wall.maxHp)+'٪','Wall '+Math.ceil(100*m.wall.hp/m.wall.maxHp)+'%'):bookText('صدّ القوة المقابلة','Drive back the opposing force');
 $('history-objective').textContent=objective+' · '+historyRosterCaption(m,false,own,foe)+(m.reserves?' · '+bookText('فرق المدد المتاحة: ','Reserve squads available: ')+(c?.left??m.reserves.left[0]):'');
 if(m.reserves)$('history-retreat').disabled=!(c?.left??m.reserves.left[0])||(c?.cool??m.reserves.cool[0])>0||!!m.withdraw;
}
function tickHistoryFight(m,dt){
 if(m!==historicFight)return;
 if(m.status==='entry'){tickJerusalemEntry(m,dt);return;}
 if(m.status!=='fight')return;
 if(m.sea){tickAcreSea(m,dt);return;}
 m.t+=dt;m.uiClock+=dt;if(m.camp)m.camp.cool=Math.max(0,m.camp.cool-dt);
 if(m.command){tickJerusalemPilot(m,dt);return;}
 const p=m.def,own=m.own.filter(a=>!a.dead&&!a.down);let foe=m.foes.filter(a=>!a.dead&&!a.down);
 const reserves=m.reserves;if(reserves){
  reserves.cool=reserves.cool.map(c=>Math.max(0,c-dt));
  if(foe.length&&m.t>=(reserves.sent[1]?25:9)&&foe.length<=Math.ceil(m.opening[1]*.78)&&sendStoryReserve(m,1))foe=m.foes.filter(a=>!a.dead&&!a.down);
 }
 if(!own.length){failFight(m);return;}
 if(m.t>=(m.scaleTrial?480:300)){if(own.length>=foe.length&&p.kind!=='withdraw'){finishFightPhase(m);return;}failFight(m);return;}
 if(p.kind==='withdraw'&&m.withdraw){
    // Retreat is a real movement objective. Troops continue toward the marked exit.
    const arrived=own.filter(a=>Math.hypot(a.x-m.exit[0],a.z-m.exit[1])<8).length;
    if(arrived>=Math.ceil(own.length*.57)){finishFightPhase(m);return;}
    if((m.reRoute=(m.reRoute||0)-dt)<=0){m.reRoute=2.8;forceFightRetreat(m,own);}
 }
 if(p.kind==='hold'&&m.t>=m.holdSeconds||p.kind==='push'&&foe.length<=2||p.kind==='breach'&&(!m.wall?.alive)&&foe.length<=(m.fieldGate?0:3)){finishFightPhase(m);return;}
 if(m.uiClock>=.35){m.uiClock=0;paintFightLand(m);}
}
function forceFightRetreat(m,own){
 for(const p of own){if(Math.hypot(p.x-m.exit[0],p.z-m.exit[1])<7)continue;p.target=null;p.thinkT=1.3;p.order='move';if(!p.path||p.pi>=p.path.length)walkTo(p,...m.exit);}
}
function failFight(m){
 m.status='failed';S.paused=true;
 $('history-objective').textContent=bookText('المرحلة ما اكتملتش. جرّب تاني، تقدّمك السابق محفوظ.','Phase not cleared. Retry without losing previous chapter progress.');
 fightButton('history-order',bookText('أعد المحاولة','Retry phase'),()=>loadFightPhase(m));fightButton('history-support',bookText('كتاب التاريخ','History Book'),storyToMenu);fightButton('history-retreat','',null,false);
}
function finishFightPhase(m){
 if(m.status!=='fight')return;
 if(m.def?.kind!=='withdraw'&&m.celebrated!==m.phase){
   // the victors cheer and the takbir is heard for a few seconds, then the story goes on
   m.celebrated=m.phase;m.status='celebrate';$('history-hud').hidden=true;
   playFactionVictory('ay');
   for(const p of m.own)if(!p.dead&&!p.down){p.cheerT=6+Math.random()*2;p.path=null;p.target=null;}
   floatBig(L('filmWin'));
   setTimeout(()=>{if(m!==historicFight||m.status!=='celebrate')return;m.status='fight';finishFightPhase(m);},4200);
   return;
 }m.status='cleared';S.paused=true;$('history-hud').hidden=true;$('jerusalem-order-panel').hidden=true;
 if(m.fieldGate&&m.phase===HISTORIC_FIGHTS[m.id].length-1){
   if(prepareJerusalemEntry(m))offerJerusalemTerms(m);
   else {
     failFight(m);$('history-hud').hidden=false;frontBtns().hidden=false;
     $('history-objective').textContent=bookText('الطريق للبوابة مش آمن للقوات الباقية. أعد المرحلة وحافظ على قوة تقدر تدخل.','The surviving troops could not reach the gate. Retry the phase and keep a force able to enter.');
   }
   return;
 }
 m.phase++;
 if(m.phase<HISTORIC_FIGHTS[m.id].length){
   if(m.phase===1&&m.id!=='syria'&&m.id!=='egypt'&&!EPISODES_1179[m.id]){beginChapterIntro(m.id,()=>loadFightPhase(m),true,()=>resumeFightCheckpoint(m));}
   else loadFightPhase(m);
   return;
 }
 clearFightPhase(m);historicFight=null;S.qb=null;S.paused=true;document.body.classList.remove('history-fight-on');frontBtns().hidden=true;$('history-fight-title').hidden=true;
 if(m.onFinish){m.onFinish();return;}
 S.qb={over:false,t:0,sup:[0,0],raised:[0,0]};
 const old={finished:false,step:0,waypoints:[],markers:[],chapter:m.id,later:chapterMission(m.id)};
 if(m.id!=='jerusalem')playFactionVictory('ay');
 if(m.id==='jerusalem')historyPanel(route('meet'),route('prepDate'),route('terms'),route('accept'),()=>jerusalemCelebrate(old),L('back'));
 else completeLaterVisit(old);
}
// The negotiated result is preserved. The larger Jerusalem route then gives the player a real gate order.
function prepareJerusalemEntry(m){
 const c=W.CFG.cityAt,x=c.x+(cityObj.userData.southEntryX||0),front=c.z+cityObj.userData.southEntry,pass=passFor({side:0,role:'soldier',order:'move'});
 const line=[front+7,front+2.7,front-4.2,front-7.4];
 // Story's city is scenery and normally F_EDGE-blocked. Open just the real south-gate lane after
 // surrounding defenders have been beaten. Restore its original dry collision flags on cleanup.
 const edgeFlags=[],keys=new Set();
 for(let z=front+1.6;z>=front-10;z-=.42)for(const dx of [-.62,0,.62]){
    const [i,j]=W.cellOf(x+dx,z);if(!W.inGrid(i,j))continue;
    const k=W.idx(i,j),f=W.flags[k];if(keys.has(k)||!(f&W.F_EDGE)||f&W.F_WATER||W.isWater(...W.cellCenter(i,j))||W.occ[k]>=0)continue;
    keys.add(k);edgeFlags.push([k,f]);W.flags[k]=f&~W.F_EDGE;
 }
 pathVer++;
 const restore=()=>{for(const [k,f] of edgeFlags)W.flags[k]=f;pathVer++;return false;};
 const dry=(x,z)=>{const [i,j]=W.cellOf(x,z);return W.inGrid(i,j)&&pass(W.idx(i,j))>=0&&!W.isWater(x,z);};
 if(![-.58,0,.58].every(d=>line.every(z=>dry(x+d,z))))return restore();
 const survivors=m.own.filter(p=>!p.dead&&!p.down&&!TROOPS[p.troop]?.siege).sort((a,b)=>Math.hypot(a.x-x,a.z-front)-Math.hypot(b.x-x,b.z-front));
 const squad=survivors.filter(p=>W.findPath(p.x,p.z,x,front+7,pass,3200).reached).slice(0,18);
 if(squad.length<1)return restore();
 m.entry={edgeFlags,x,front,line,squad:squad.map((p,i)=>({p,lane:(i%3-1)*.58,row:Math.floor(i/3),next:0,crossed:false})),arrived:0,goal:Math.min(6,squad.length),t:0,refresh:0};
 for(const p of m.own){p.path=null;p.pi=0;p.pathCells=null;p.pathWait=null;p.target=null;p.targetB=null;p.commandMove=null;p.crossingWait=false;p.crossingStage=null;p.march=null;p.order=null;p.post=[p.x,p.z];p.held=true;pathQ.delete(p);}
 return true;
}
function offerJerusalemTerms(m){
 if(historicFight!==m||!m.entry)return;
 m.status='terms';S.paused=true;$('history-hud').hidden=true;cityObj.userData.setEntryOpen(0);
 toastT=0;$('toast').className='';
 historyPanel(route('meet'),route('prepDate'),route('terms'),route('accept'),()=>readyJerusalemEntry(m),L('back'),storyToMenu);
}
function readyJerusalemEntry(m){
 if(historicFight!==m||m.status!=='terms')return;
 const e=m.entry;m.status='entry-ready';S.paused=true;$('history-panel').hidden=true;$('history-hud').hidden=false;frontBtns().hidden=false;
 cityObj.userData.setEntryOpen(1);
 $('history-fight-title').textContent=bookText('تسليم القدس · الدخول من البوابة','Jerusalem surrenders · Enter the gate');
 $('history-objective').textContent=bookText('المدافعون اتغلبوا والاتفاق تم. ادخل من البوابة بالقوات اللي معاك.','The defenders are defeated and the terms agreed. Lead your surviving troops through the gate.');
 Object.assign(cam,{tx:e.x,tz:e.front+5,dist:49,pitch:.61,yaw:.18,goal:null,ty:undefined});
 fightButton('history-order',bookText('ادخل من البوابة','Enter the gate'),()=>startJerusalemEntry(m));
 fightButton('history-support','',null,false);fightButton('history-retreat','',null,false);$('history-order').focus();
}
function startJerusalemEntry(m){
 if(historicFight!==m||m.status!=='entry-ready')return;
 const e=m.entry;e.t=0;m.status='entry';S.paused=false;
 fightButton('history-order',bookText('تابع دخول الجيش','Army entering'),null);$('history-order').disabled=true;
}
function tickJerusalemEntry(m,dt){
 const e=m.entry;if(!e)return;e.t+=dt;e.refresh+=dt;
 for(const row of e.squad){
   const p=row.p;if(p.dead||p.down||row.next>=e.line.length||e.t<row.row*.48)continue;
   const x=e.x+row.lane,z=e.line[row.next]-(row.next===3?row.row*.36:0);
   if(Math.hypot(p.x-x,p.z-z)<.91){
      if(row.next===2&&p.z<e.front-3.2)row.crossed=true;
      row.next++;p.path=null;p.pi=0;p.pathWait=null;pathQ.delete(p);continue;
   }
   if(!p.pathWait&&(!p.path||p.pi>=p.path.length)){
      p.target=null;p.targetB=null;p.held=false;p.order='move';p.thinkT=12;
      // After reaching the outside muster line, only use the verified straight corridor through the gate.
      if(row.next>0&&clearWay(p,p.x,p.z,x,z)){p.path=[[x,z]];p.pi=0;p.pathCells=null;}
      else walkTo(p,x,z);
   }
   if(p.path&&p.pi<p.path.length)moveAlong(p,dt);else p.fig.walk=0;
 }
 e.arrived=e.squad.filter(row=>row.crossed&&!row.p.dead&&!row.p.down).length;
 if(e.refresh>.25){e.refresh=0;$('history-objective').textContent=bookText(`عبر البوابة ${e.arrived} / ${e.goal} من الطليعة.`,`Vanguard through the gate: ${e.arrived} / ${e.goal}.`);}
 if(e.arrived>=e.goal){
   m.status='entry-secured';S.paused=true;cityObj.userData.setOwner(S.sides[0].col||'#3f9a4e');
   toastT=0;$('toast').className='';
   e.retained=historyProgress.complete('jerusalem');
   $('history-fight-title').textContent=bookText('القدس تحت سيطرتك','Jerusalem is now under your control');
   $('history-objective').textContent=bookText('الطليعة عبرت البوابة ورايتك اترفعت على القلعة.','The vanguard crossed the gate and your banner is over the citadel.');
   Object.assign(cam,{tx:e.x-14,tz:e.front-7,dist:57,pitch:.87,yaw:-.54,goal:null,ty:undefined});
   playFactionVictory('ay');fightButton('history-order',bookText('كمّل','Continue'),()=>closeJerusalemEntry(m));$('history-order').focus();
 }else if(e.t>=55){
   // Keep the legitimate surrender and attempt a fresh in-scene order, not a forced takeover.
   for(const row of e.squad){row.p.path=null;row.p.pi=0;row.p.pathWait=null;pathQ.delete(row.p);}
   m.status='entry-ready';S.paused=true;
   $('history-objective').textContent=bookText('بعض الجنود ما وصلوش للبوابة. ادّي أمر التقدّم تاني.','Some troops did not reach the gate. Order the advance again.');
   fightButton('history-order',bookText('ادخل من البوابة','Enter the gate'),()=>startJerusalemEntry(m));
 }
}
function closeJerusalemEntry(m){
 if(historicFight!==m||m.status!=='entry-secured')return;
 clearFightPhase(m);historicFight=null;S.qb=null;S.paused=true;
 document.body.classList.remove('history-fight-on');frontBtns().hidden=true;$('history-hud').hidden=true;$('history-fight-title').hidden=true;
 showJerusalemSummary();if(!m.entry.retained)$('history-feedback').textContent=route('saveError');
}
function resumeFightCheckpoint(m){
   if(m!==historicFight)return;
   m.status='cleared';S.paused=true;$('history-hud').hidden=true;
   const c=bookCopy(m.id,LANG);
   historyPanel(c.title,c.date,bookText('المرحلة اللي فاتت خلصت. كمّل من المرحلة دي.','The previous phase is clear. Continue from this checkpoint.'),bookText('كمّل','Continue'),()=>{if(m.phase===1&&m.id!=='syria')beginChapterIntro(m.id,()=>loadFightPhase(m),true,()=>resumeFightCheckpoint(m));else loadFightPhase(m);},L('back'));
}
function loadAcreSea(m){
 const z=-30,lanes=[-126,-142,-159],ships=[];
 function vessel(x,z,color,size){const o=shipModel(color);o.scale.setScalar(size);o.position.set(x,W.WATER_Y-.22,z);o.rotation.y=Math.PI;o.userData.setSail(.44);scene.add(o);m.props.push(o);return o;}
 const player=vessel(lanes[1],z,'#427755',2.15),cargo=vessel(lanes[1],z+6,'#8f6c3e',1.40);
 for(const [i,s] of [[0,[-142,-45,-1]],[1,[-159,-63,1]],[2,[-127,-85,-1]]])ships.push({o:vessel(s[0],s[1],'#92372a',1.66),lane:i,z:s[1],dir:s[2],hp:2,t:0});
 const harborZ=-93,harborX=W.seaX(harborZ)-6;
 m.sea={player,cargo,ships,lanes,lane:1,z,health:100,cool:0,hit:0,arrows:[],harborX,harborZ,landfall:false};
 makeAcrePier(m,harborX,harborZ);
 Object.assign(cam,{tx:-143,tz:-49,dist:61,pitch:.69,yaw:-.22,ty:undefined,goal:null});
 $('history-objective').textContent=fightWords(m.def.guide);
 fightButton('history-order',bookText('أبحر','Set sail'),()=>{if(m.status!=='ready')return;m.status='fight';S.paused=false;
   const boat=m.sea;fightButton('history-support',bookText('ناحية الساحل','Toward shore'),()=>boat.lane=Math.max(0,boat.lane-1));
   fightButton('history-retreat',bookText('للبحر المفتوح','Out to sea'),()=>boat.lane=Math.min(2,boat.lane+1));
   fightButton('history-order',bookText('صدّ السفينة','Repel ship'),()=>seaVolley(m));paintAcreSea(m);
 });fightButton('history-support','',null,false);fightButton('history-retreat','',null,false);
}
function makeAcrePier(m,x,z){
 const dock=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:'#80604a'}),beams=new THREE.MeshStandardMaterial({color:'#4e402e'});
 const y=W.WATER_Y+.32;let shore=x+5;
 while(shore<x+29&&W.groundHeight(shore,z)<y+.2)shore+=.5;shore+=1.15;
 const w=shore-x,deck=new THREE.Mesh(new THREE.BoxGeometry(w,.28,3.3),wood);deck.position.set(x+w/2,y,z);dock.add(deck);
 for(let ax=x+.35;ax<shore;ax+=2.2)for(const zz of [z-1.4,z+1.4]){const floor=Math.min(y-.2,W.groundHeight(ax,zz)-.2);const post=new THREE.Mesh(new THREE.BoxGeometry(.23,y-floor,.23),beams);post.position.set(ax,(y+floor)*.5,zz);dock.add(post);}
 scene.add(dock);m.props.push(dock);
}
function seaPulse(sea,from,to,player){
 const o=new THREE.Mesh(new THREE.SphereGeometry(.19,6,6),new THREE.MeshBasicMaterial({color:player?'#f5d591':'#de784f'}));
 scene.add(o);sea.arrows.push({o,a:from.position.clone(),b:to.position.clone(),t:0});sea.owner.props.push(o);
}
function seaVolley(m){
 const s=m.sea;if(s.cool>0||s.landfall)return;
 const target=s.ships.filter(e=>e.hp>0).sort((a,b)=>a.o.position.distanceTo(s.player.position)-b.o.position.distanceTo(s.player.position))[0];
 if(!target||target.o.position.distanceTo(s.player.position)>17){s.hit=.8;return;}
 s.cool=1.65;s.owner=m;seaPulse(s,s.player,target.o,true);target.hp--;if(!target.hp){target.o.rotation.z=.21;target.dir=0;}
}
function paintAcreSea(m){const s=m.sea;$('history-objective').textContent=bookText('سلامة سفينة الإمداد ','Supply ship ')+Math.max(0,Math.ceil(s.health))+'% · '+bookText('المسافة للمينا ','To harbor ')+Math.ceil(s.landfall?Math.max(0,s.harborX-s.player.position.x):Math.max(0,s.z-s.harborZ));$('history-order').disabled=s.cool>0||s.landfall;$('history-support').disabled=s.landfall;$('history-retreat').disabled=s.landfall;}
function tickAcreSea(m,dt){
 const s=m.sea;s.owner=m;m.t+=dt;m.uiClock+=dt;
 s.z=Math.max(s.harborZ,s.z-2.8*dt);s.landfall=s.z===s.harborZ;s.cool=Math.max(0,s.cool-dt);s.hit=Math.max(0,s.hit-dt);
 const x=s.landfall?Math.min(s.harborX,s.player.position.x+dt*7):s.player.position.x+(s.lanes[s.lane]-s.player.position.x)*Math.min(1,dt*2.65);
 if(s.landfall){s.player.rotation.y=Math.PI/2;s.cargo.rotation.y=Math.PI/2;}
 s.player.position.set(x,W.WATER_Y-.20+Math.sin(3.2*m.t)*.13,s.z);
 s.cargo.position.set(s.cargo.position.x+(x-(s.landfall?5:0)-s.cargo.position.x)*Math.min(1,dt*2.1),W.WATER_Y-.2+Math.sin(3.2*m.t-.8)*.14,s.z+(s.landfall?2.5:6));
 s.player.userData.row(m.t,true);s.cargo.userData.row(m.t-.3,true);
 for(const o of s.ships){
   if(o.hp<=0){o.o.position.x+=dt*1.5;continue;}
   o.o.position.x+=o.dir*dt*.68;o.o.position.y=W.WATER_Y-.22+Math.sin(m.t*2.8+o.z)*.10;o.o.userData.row(m.t+o.z,true);
   o.t-=dt;
   if(o.t<=0&&o.o.position.distanceTo(s.cargo.position)<12.5){o.t=1.9;s.health-=10;seaPulse(s,o.o,s.cargo,false);}
 }
 for(let i=s.arrows.length-1;i>=0;i--){const a=s.arrows[i];a.t+=dt*3.8;a.o.position.lerpVectors(a.a,a.b,Math.min(1,a.t));a.o.position.y+=2.2+Math.sin(Math.min(1,a.t)*Math.PI)*1.2;
  if(a.t>=1){scene.remove(a.o);a.o.geometry.dispose();a.o.material.dispose();s.arrows.splice(i,1);m.props=m.props.filter(o=>o!==a.o);}}
 cam.tx=x*(s.landfall?.8:.43)-143*(s.landfall?.2:.57);cam.tz=s.z-(s.landfall?3:12);
 if(s.health<=0){failFight(m);return;}
 if(s.landfall&&x>=s.harborX&&s.cargo.position.x>=s.harborX-6){finishFightPhase(m);return;}
 if(m.uiClock>.2){m.uiClock=0;paintAcreSea(m);}
}

let cancelJerusalemFilm=null;
function showJerusalemSummary(onBack=backStoryPage){
    storyScreen='result';historyPanel(bookText('القدس والأقصى · نهاية الحملة الرئيسية','Jerusalem and Al-Aqsa · Main campaign complete'),route('date'),route('after'),route('finish'),storyToMenu,L('back'),onBack);showChapterNotes('jerusalem');
}
function jerusalemCelebrate(mode){
    if(mode.finished||mode.step!==mode.waypoints.length)return;
    mode.finished=true;S.qb.over=true;S.paused=true;$('history-panel').hidden=true;
    for(const m of mode.markers)scene.remove(m);
    const c=W.CFG.cityAt,gateX=c.x+(cityObj?.userData.southEntryX||0),front=c.z+(cityObj?.userData.southEntry??c.d/2),extras=[],owner=S.sides[0].col||'#3f9a4e';
    for(let i=0;i<27;i++){
        const kind=i===0?'lord':i%4===0?'archer':i%3===0?'sword':'spear';
        const f=crowd.add('ay-'+kind,gateX,W.groundHeight(gateX,front+12),front+12);
        f.rot=Math.PI;extras.push(f);
    }
    const bound=u=>Math.max(0,Math.min(1,u));
    const cityEntry=t=>{
        cityObj?.userData.setEntryOpen?.(smooth(bound((t-.25)/1.85)));
        for(const [i,f] of extras.entries()){
            const row=Math.floor(i/3),lane=i%3-1,start=front+9+row*1.31,end=front-11+row*.54;
            const u=bound((t-1.8-row*.32)/7.5),q=smooth(u);
            f.x=gateX+lane*(.65+2.8*Math.max(0,1-q*3)+1.7*Math.max(0,q*3-2));
            f.z=start+(end-start)*q;f.y=W.groundHeight(f.x,f.z);f.phase=t*9+i*.62;
            f.walk=u>0&&u<1?.93:0;f.pose=u===1?'cheer':f.walk?'stand':'guard';
        }
    };
    cityEntry(0);
    const skip=$('history-skip');skip.hidden=false;skip.dir=LANG==='ar'?'rtl':'ltr';skip.textContent=route('skip');
    let done=false;
    const finish=()=>{
        if(done)return;done=true;FILM=null;cancelJerusalemFilm=null;$('lib').classList.remove('on');document.body.classList.remove('libmode');skip.hidden=true;
        for(const f of extras)crowd.remove(f);cityObj?.userData.setEntryOpen?.(1);cityObj?.userData.setOwner?.(owner);
        const retained=historyProgress.complete('jerusalem');
        showJerusalemSummary(()=>historyPanel(route('meet'),route('prepDate'),route('terms'),route('accept'),()=>jerusalemCelebrate(mode),L('back')));
        if(!retained)$('history-feedback').textContent=route('saveError');
    };
    cancelJerusalemFilm=()=>{if(done)return;done=true;mode.finished=false;FILM=null;cancelJerusalemFilm=null;skip.hidden=true;$('lib').classList.remove('on');document.body.classList.remove('libmode');for(const f of extras)crowd.remove(f);cityObj?.userData.setEntryOpen?.(0);cityObj?.userData.setOwner?.('#923a31');historyPanel(route('meet'),route('prepDate'),route('terms'),route('accept'),()=>jerusalemCelebrate(mode),L('back'));};
    skip.onclick=finish;
    playFactionVictory('ay');
    playFilm([{at:0,x:gateX,z:front+9,d:45,p:.53,y:.15},{at:4,x:gateX,z:front+3,d:44,p:.48,y:.17},{at:8,x:gateX-3,z:front-2,d:46,p:.65,y:-.16},{at:11,x:c.x-14,z:front-8,d:47,p:.89,y:-.62},{at:16,x:c.x-4,z:c.z+5,d:92,p:.82,y:.40}],
        [{at:.1,date:route('date'),h:''},{at:9.6,call:()=>cityObj?.userData.setOwner?.(owner)},{at:12,h:route('celebrate'),p:route('after')}],finish,cityEntry);
    skip.focus();
}

function storyToMenu(){
    hattinScene?.remove();campaignIntro?.destroy(); const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('storybook','1');u.searchParams.set('lang',LANG);u.searchParams.set('storyarmy',storyBookArmy);
    if(STORY_STANDALONE){u.searchParams.set('story','hattin');u.searchParams.set('standalone','1');if(q.has('lang'))u.searchParams.set('lang',q.get('lang'));}
    try{sessionStorage.setItem('introSeen','1');}catch{}
    location.href=u.href;
}
$('mm-story').hidden=!PRIVATE_TEST_APP;$('mm-story').querySelector('i').innerHTML=BOOK_SVG;$('mm-story').querySelector('small').removeAttribute('data-i18n');$('mm-story').querySelector('small').textContent=bookText('كتاب التاريخ: من مصر والشام إلى القدس','History Book: From Egypt and Syria to Jerusalem');$('mm-story').onclick=()=>enterFromMenu('story',showStoryBook);
if(PRIVATE_TEST_APP&&!STORY&&q.has('storybook'))queueMicrotask(openRequestedBook);
function dockHattinWater(on){
    const panel=$('hattin-hud');panel.classList.toggle('water-docked',on);
    document.body.classList.toggle('hattin-water-docked',on);
    if(on)$('mapwrap').after(panel);else $('qbhud').after(panel);
}
function cancelHattinView(){if(S.qb?.engageView)S.qb.engageView=null;}
function startHattinView(Q){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const own=soldiersOf(0).filter(p=>!p.dead&&!p.down&&!TROOPS[p.troop]?.siege&&p.troop!=='lord');
    const mark=Q.waterStage.control[0],goal=mark?[mark.x,mark.z]:[24,-21];
    own.sort((a,b)=>Math.hypot(a.x-goal[0],a.z-goal[1])-Math.hypot(b.x-goal[0],b.z-goal[1]));
    const front=own.slice(0,9);if(!front.length)return;
    const [x,z]=front.reduce(([x,z],p)=>[x+p.x/front.length,z+p.z/front.length],[0,0]);
    Q.engageView={t:0,from:[cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw],near:[x+2,z,innerWidth<innerHeight?30:25,.29,-.65]};
}
function tickHattinView(dt){
    const Q=S.qb,a=Q?.engageView;if(!a||!STORY||S.paused)return;
    a.t+=dt;const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    const k=smooth(a.t/.48)*(1-smooth((a.t-1.54)/.80));
    const [tx,tz,dist,pitch,yaw]=a.from.map((v,i)=>v+(a.near[i]-v)*k);
    Object.assign(cam,{tx,tz,dist,pitch,yaw,vx:0,vz:0,goal:null});
    if(a.t>=2.34)cancelHattinView();
}
function startHattinWater(){
    const Q=S.qb;
    // On the actual level these are dry approaches toward the low pools, not wells moved to a claimed historical site.
    const points=[[24,-21],[23,22]];
    Q.waterStage=makeWaterStage(points);Q.waterSent=new Set();
    const men=soldiersOf(1), screen=men.filter(p=>!TROOPS[p.troop].siege).slice(0,Math.floor(men.length*.28));
    Q.waterReserve=men.filter(p=>!screen.includes(p));
    for(const [i,p] of screen.entries()){
        const a=points[i%2],x=a[0]+9+(i%3)*1.2,z=a[1]+(Math.floor(i/2)%7-3)*2.8;
        p.order='move';p.held=true;p.post=[x,z];walkTo(p,x,z);
    }
    const container=$('hattin-water');container.hidden=false;dockHattinWater(true);
    for(const [i,[x,z]] of points.entries()){
        const mesh=new THREE.Mesh(new THREE.RingGeometry(10.5,12,26),new THREE.MeshBasicMaterial({color:0xe3bc72,transparent:true,opacity:.88,side:THREE.DoubleSide,depthWrite:false}));
        mesh.rotation.x=-Math.PI/2;mesh.position.set(x,W.groundHeight(x,z)+.22,z);scene.add(mesh);
        const buf=mesh.geometry.attributes.position;
        for(let j=0;j<buf.count;j++){const a=buf.getX(j),b=buf.getY(j);buf.setZ(j,W.groundHeight(x+a,z-b)-mesh.position.y+.22);}
        buf.needsUpdate=true;
        Q.waterStage.control[i].marker=mesh;
        const button=container.querySelector(`[data-water="${i}"]`);
        button.textContent=i===0?bookText('ابعت فرقة للشمال','Send squad north'):bookText('ابعت فرقة للجنوب','Send squad south');
        button.onclick=()=>{
            if(Q.waterStage?.stage!=='approach')return;
            const usable=p=>!p.dead&&!p.down&&!TROOPS[p.troop].siege&&p.troop!=='lord';
            let team=(armySel?chosenMen():[]).filter(usable);
            if(!team.length)team=soldiersOf(0).filter(p=>usable(p)&&!Q.waterSent.has(p.id)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).slice(0,14);
            if(!team.length){toast(bookText('اختار مجموعة تانية على الأرض.','Select another squad on the field.'),true);return;}
            const count=order(0,'move',x,z,null,team);if(!count)return;acknowledgeTroop(count);
            for(const p of team)Q.waterSent.add(p.id);
            if(Q.engageView){[, , ,cam.pitch,cam.yaw]=Q.engageView.from;cancelHattinView();}
            Object.assign(cam,{tx:x-18,tz:z,dist:82,goal:null});
        };
    }
    $('hattin-objective').textContent=bookText('اقطع طريق الميه','Cut the route to water');
    const text=hattinWaterCopy(0,WATER_FEATURE.window);$('hattin-water-status').textContent=bookText(text.ar,text.en);
}
function hattinWaterCopy(h,t){
    const n=v=>String(v).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
    return {ar:`ثبّت ٦ مجموعات عند علامة\nالثبات ${n(h)} من ٧ ث\nوصول الصفّ: ${n(t)} ث`,en:`Hold one marker with 6 groups\nHeld ${h} of 7s\nMain line in ${t}s`};
}
function tickHattinWater(Q,dt){
    const w=Q.waterStage;if(!w)return;
    if(w.stage!=='approach'&&w.haze>0){
        w.haze-=dt;w.hazeAt=(w.hazeAt||0)-dt;
        if(w.hazeAt<=0){w.hazeAt=.55;for(const [x,z] of [[44,-24],[48,8],[57,26]]){
            if(Math.abs(x-cam.tx)>66||Math.abs(z-cam.tz)>61)continue;
            const y=W.groundHeight(x,z);puff(x,y+.6,z,3.7,4.5,1.2,1,.8,.18);
        }}
    }
    if(w.stage==='approach'){
        const groups=S.people.filter(p=>!p.dead&&!p.down&&p.role==='soldier'&&!TROOPS[p.troop].siege&&p.troop!=='lord');
        if(stepWaterStage(w,dt,groups)){
            for(const p of Q.waterReserve||[])if(!p.dead)qbSend(p);
            Q.waterReserve=null;w.haze=15;
            if(w.stage==='cut')Q.sup[1]=Math.max(0,Q.sup[1]-24);
            banner(w.stage==='cut'?bookText('اتقطع طريق الميه','The road to water is cut'):bookText('وصل الصفّ الرئيسي','The main line has arrived'),
                w.stage==='cut'?bookText('تعزيزات العدو أبطأ دلوقتي. كمّل الضغط على المعسكر.','Enemy reinforcements slow down. Press the camp.'):bookText('الطريق فضل مفتوح. دلوقتي اضغط على المعسكر.','The road stayed open. Press the camp now.'));
            for(const a of w.control)if(a.marker){scene.remove(a.marker);a.marker.geometry.dispose();a.marker.material.dispose();a.marker=null;}
            $('hattin-water').hidden=true;dockHattinWater(false);
            $('hattin-objective').textContent=L('hattinObjectiveLive',qbCamp(1).length,qbCamp(0).length);
        }else if((w.paint=(w.paint||0)-dt)<=0){
            w.paint=.33;for(const a of w.control) a.marker?.material.color.setHex(a.held>0?0x9fdd94:a.own>0&&a.foe>=a.own?0xf5a28a:0xe3bc72);
            const t=Math.max(0,Math.ceil(WATER_FEATURE.window-w.elapsed)),h=Math.floor(Math.max(...w.control.map(a=>a.held)));
            const text=hattinWaterCopy(h,t);$('hattin-water-status').textContent=bookText(text.ar,text.en);
        }
    }
}
function storyEngage(){
    if(!S.qb?.storyPending)return;
    S.qb.storyPending=false;
    document.body.classList.remove('historical-waiting-player');
    if(STORY_HANDOFF){S.battle={n:1,att:1,men:soldiersOf(1),t:S.t,kills:0};$('hattin-card').dataset.phase='playing';}
    startHattinWater();startHattinView(S.qb);
    $('hattin-engage').hidden=true;
}
function storyBattle(){
    if(S.qb)return;
    $('hattin-card').hidden=true;$('hattin-caption').hidden=true;document.body.classList.remove('hattin-film');
    qbMe='saladin';qbFoes=['hattin-franks'];qbAlly='ffa';diffPick='normal';
    beginQuick();$('hattin-hud').hidden=false;$('hattin-objective').textContent=L(STORY_HANDOFF?'hattinPlayerControl':'hattinObjectiveReady');
    if(STORY_HANDOFF){$('hattin-card').dataset.phase='awaiting-player';document.body.classList.add('historical-waiting-player');selectArmy(false);}
    $('hattin-engage').hidden=false;$('hattin-engage').focus();
}
function setupHattin(){
    $('start').classList.remove('on');$('p-save').hidden=true;
    const sv=(path)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
    const icons=[[$('treebtn'),'M12 3 5 12h3l-4 5h16l-4-5h3L12 3Zm0 14v4',L('treeBtn')],[document.querySelector('#camctl [data-cam=reset]'),'M3 12h18M12 3v18M6 6h12v12H6z',L('hattinView')],[$('cinebtn'),'M3 6h12v12H3zM15 10l6-4v12l-6-4',L('hattinFilmView')]];
    for(const [el,path,label] of icons)if(el){el.innerHTML=sv(path);el.setAttribute('aria-label',label);el.title=label;}
    const root=$('hattin-card'),caption=$('hattin-caption'),narration=$('hattin-narration');
    const onward=$('hattin-jerusalem'),cont=historyProgress.next('tiberias');
    onward.hidden=cont==='hattin';onward.textContent=bookCopy(cont,LANG).title;onward.onclick=()=>openStoryChapter(cont);
    showChapterNotes('hattin',$('hattin-sources'));
    const select=$('hattin-lang');
    for(const l of LANGS)if(TRACKS[l.id]){const o=document.createElement('option');o.value=l.id;o.textContent=l.name;o.lang=l.id;select.append(o);}
    select.value=LANG;select.onchange=()=>{const u=new URL(location.href);u.searchParams.set('lang',select.value);location.replace(u.href);};
    if(STORY_STANDALONE)$('hattin-back').hidden=true;
    hattinScene=makeHattinScene({W,cam,crowd,root,narration,caption,filmFade:$('hattin-film-fade'),filmTitle:$('hattin-film-title'),onReady:storyBattle,locale:()=>LANG,arabicTrack:PRIVATE_TEST_APP&&LANG==='ar'?arabicStoryTracks['opening-hattin']:null});
    hattinEnding=makeHattinEnding({W,cam,crowd,S,root:$('hattin-victory'),title:$('hattin-victory-title'),skip:$('hattin-victory-skip'),hist:$('hattin-history'),histTitle:$('hattin-history-title'),histNote:$('hattin-history-note'),histBody:$('hattin-history-body'),histNext:$('hattin-history-next'),onResult:()=>{$('qbend').classList.add('on');$('qbend-again').focus();},copy:L,call:()=>playFactionVictory('ay'),hasNext:()=>historyProgress.canOpen('tiberias'),openNext:()=>{storyScreen='record';openStoryChapter(historyProgress.next('tiberias'));},nextLabel:bookText('الفصل التالي','Next chapter'),interlude:done=>beginChapterIntro('hattin',done,true)});
    $('hattin-history-open').onclick=()=>{$('qbend').classList.remove('on');storyScreen='record';hattinEnding.history();};
    $('hattin-back').onclick=storyToMenu;
    $('hattin-skip').onclick=()=>hattinScene.finish();
    $('hattin-engage').onclick=storyEngage;
    startTroopArt();
    $('hattin-play').onclick=()=>{if($('settings').classList.contains('on'))$('set-close').click();document.body.classList.add('hattin-film');caption.hidden=false;hattinScene.start();$('hattin-skip').focus();};
    window.addEventListener('pagehide',()=>hattinScene?.remove());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)hattinScene?.suspend();else hattinScene?.resume();});
    root.hidden=false;$('hattin-play').focus();
    if(q.get('storypage')==='record'&&historyProgress.read().done.includes('hattin')){root.hidden=true;storyScreen='record';hattinEnding.history(1);}
}

function beginQuick() {
    const ids = [qbMe, ...qbFoes];
    ids.forEach((id, side) => {
        const ld = LDR[id];
        const sd = newSide(side, ld.style, side > 0);
        const c = QB_SPOTS[side];
        sd.keep = { x: c[0], z: c[1], y: 0, hp: 1e9, maxHp: 1e9, alive: false, side, kind: 'keep', def: DEF.keep };
        sd.rally = c.slice(); sd.leader = id; sd.col = ld.col; sd.plan = 0; sd.aiT = Math.random();
        S.sides[side] = sd;
    });
    // the field and the camps are cleared of trees
    const [cx0, cz0, cx1, cz1] = W.CFG.clear;
    for (const t of W.trees) if (t.alive && t.x > cx0 && t.x < cx1 && t.z > cz0 && t.z < cz1) { forest.userData.clear(t); W.flags[t.k] &= ~W.F_TREE; t.qbCleared = true; }
    S.diff = diffPick;
    S.qb = { t: 0, over: false, sup: ids.map(() => 90), raised: ids.map(() => 0), ally: ids.length > 2 ? qbAlly : 'ffa' };
    if (RESERVE_ONLY) { S.qb.reserve = makeReserve(reserveCap); S.qb.hold = true; }
    else if(TEST_SECTIONS)S.qb.mix={queues:ids.map(()=>[]),tick:0};
    if (STORY) { S.qb.storyPending=true; S.qb.hold=true; S.qb.sup[0]=135; S.qb.storyCap=HATTIN_PROFILES[storyGrade(q,PHONE_VIEW)]; S.qb.storyLargerTrial=storyLargerOpening; }
    const openingTiles=new Set();
    // the alliances: every man for himself, all of them against you, or the first of them at your side
    if (S.qb.ally === 'vsyou') for (let s = 1; s < ids.length; s++) S.sides[s].team = 1;
    if (S.qb.ally === 'ally') { S.sides[0].team = 0; S.sides[1].team = 0; for (let s = 2; s < ids.length; s++) S.sides[s].team = 1; S.qb.betrayT = 150 + Math.random() * 120; }
    for (let side = 0; side < ids.length; side++) {
        const [cx, cz] = S.sides[side].rally;
        // the barracks stand in a line across the way to the middle of the field
        const dx = QB_MID[0] - cx, dz = QB_MID[1] - cz, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl;
        for (const k of [-1, 0, 1]) {
            const sp = findSpot(side, 'barracks', cx - ux * 6 + -uz * k * 12, cz - uz * 6 + ux * k * 12, 14);
            if (!sp) continue;
            const b = addBuilding(side, 'barracks', sp[0], sp[1], true);
            if (b) { b.maxHp = b.hp = 1600; plantFlag(b, S.sides[side].col); }
        }
        if (S.qb.reserve) {
            // Identical starting mix on both sides, with a few real engines. Free pre-enlistment is scenario setup only.
            const types = ['spear','archer','spear','sword','slinger','spear','archer','cav','sword','spear','archer','slinger'];
            for (let i = 0; i < 180; i++) qbRaise(side, i % 60 === 30 ? 'springald' : types[i % types.length], true);
        } else if(STORY) {
            buildStoryFort({W,S,side,addBuilding,placeProblem});
            deployStory({W,S,side,q,TROOPS,addSoldier,addMachine,markMangonelHero:markStoryMangonelHero});
        } else if(TEST_SECTIONS){
            // One ordinary Quick Battle roster: midpoint of Test 159's six and Test 161's optional 144 total.
            const count=Math.round((6+Math.floor(144/ids.length))/2), types=['spear','spear','archer','sword','slinger','cav'];
            const camps=qbCamp(side), queue=S.qb.mix.queues[side];
            for(let i=0;i<count;i++){
                const k=types[i%types.length], spot=camps.length?reservePoint(side,camps,openingTiles):null;
                S.qb.raised[side]++;
                if(!spot){queue.push(k);continue;}
                openingTiles.add(spot.k);const p=addSoldier(side,k,...spot.pos);
                p.rot=Math.atan2(QB_MID[0]-p.x,QB_MID[1]-p.z);
            }
        }
        else for(let i=0;i<4;i++)qbRaise(side,i<3?'spear':'archer',true);
    }
    if(TEST_SECTIONS&&!STORY&&!RESERVE_ONLY)for(const p of S.people)if(!p.dead&&p.role==='soldier')qbSend(p);
    S.paused = false;
    document.body.classList.add('qbmode');
    tab = 'army'; fillTabs(); fillMenu(); refreshBar();
    $('mapwrap').classList.add('on');
    cam.tx = ids.length > 2 ? QB_MID[0] : (QB_SPOTS[0][0] + QB_SPOTS[1][0]) / 2; cam.tz = ids.length > 2 ? QB_MID[1] : (QB_SPOTS[0][1] + QB_SPOTS[1][1]) / 2; cam.dist = ids.length > 2 ? 110 : 90; cam.yaw = 0;
    // 25 Dec 2026: an open battle (Hattin): no castle at either camp
    if(STORY){cam.tx=QB_SPOTS[0][0]+15;cam.tz=QB_SPOTS[0][1]+1;cam.dist=53;cam.yaw=.58;cam.pitch=.86;cam.ty=undefined;}
    if(!STORY){banner(L('mp_' + W.MAP), L('qbStart2'));if(W.CFG.wells)setTimeout(()=>toast(L('thirstHint')),6000);}
    S.t = 528;   // a battle on the field starts on a summer morning
    S.battle = STORY_HANDOFF ? null : { n: 1, att: 1, men: soldiersOf(1), t: S.t, kills: 0 };
    $('qbhud').classList.add('on');if(STORY)storyHud();
    if(!STORY)try { sessionStorage.removeItem('qbgo'); } catch (e) { /* storage off */ }
}
// a banner in the leader's colour over each barracks, so the camps are told apart from far off
function plantFlag(b, col) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 6), new THREE.MeshStandardMaterial({ color: '#5a4028' }));
    pole.position.y = 3; g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(1.1, 5.2, 0); g.add(flag);
    g.position.set(b.def.w * W.CELL / 2 - 0.4, 0, b.def.d * W.CELL / 2 - 0.4);
    b.mesh.add(g);
}
// a ring of the leader's colour under every man on the field
const RING_N = 1600;
const ringMesh = new THREE.InstancedMesh((() => { const r = new THREE.RingGeometry(0.42, 0.62, 16); r.rotateX(-Math.PI / 2); return r; })(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }), RING_N);
ringMesh.count = 0; ringMesh.frustumCulled = false; ringMesh.renderOrder = 3; scene.add(ringMesh);
const ringCol = new THREE.Color(), ringM = new THREE.Matrix4();
function teamRingsTick() {
    if (!S.qb||campaignIntro?.alexandria) {ringMesh.count=0;return;}
    let n = 0;
    for (const p of S.people) {
        if (p.dead || p.role !== 'soldier' || n >= RING_N) continue;
        const sc = TROOPS[p.troop].siege ? 2.2 : TROOPS[p.troop].mounted ? 1.5 : 1;
        ringM.makeScale(sc, 1, sc).setPosition(p.x, p.y + 0.06, p.z);
        ringMesh.setMatrixAt(n, ringM); ringMesh.setColorAt(n, ringCol.set(S.sides[p.side].col)); n++;
    }
    ringMesh.count = n;
    ringMesh.instanceMatrix.needsUpdate = true; if (ringMesh.instanceColor) ringMesh.instanceColor.needsUpdate = true;
}
function qbCamp(side) { return S.buildings.filter(b => b.side === side && b.kind === 'barracks' && b.alive && b.hp > 1); }
// one company comes out of a barracks and makes for the enemy camp
function qbRaise(side, k, free = false) {
    if(STORY_HANDOFF&&S.qb?.storyPending)return false;
    if (!S.qb || S.qb.over) return false;
    const cost = (STORY?HATTIN_COST:QB_COST)[k];
    if(!Number.isFinite(cost)||STORY&&storySlotCount(side,k)<=0)return false;
    if (!free && S.qb.sup[side] < cost) return false;
    const camp = qbCamp(side); if (!camp.length) return false;
    if (S.qb.reserve) {
        if (!free) S.qb.sup[side] -= cost;
        enlist(S.qb.reserve, side, k); S.qb.raised[side]++;
        return true;
    }
    if(S.qb.mix){
        const active=soldiersOf(side), queue=S.qb.mix.queues[side];
        const plan=quickMixPlan(active,queue,quickFieldCap(),k);
        if(!canQuickJoin(plan,k,active.length,quickFieldCap())){
            // Keep the paid recruit counted once. He enters only at a safe barracks exit.
            if(!free)S.qb.sup[side]-=cost;
            queue.push(k);S.qb.raised[side]++;
            if(side===0&&!free&&!STORY)PR.event('raised');
            return true;
        }
    }
    if(!free)S.qb.sup[side]-=cost;
    S.qb.raised[side]++;
    if(side===0&&!free&&!STORY)PR.event('raised');
    quickSpawn(side,k,camp);
    return true;
}
function quickSpawn(side,k,camp){
    const b = camp[Math.random() * camp.length | 0], face = side === 0 ? 1 : -1;
    let x = b.x + face * 4 + (Math.random() - 0.5) * 2, z = b.z + (Math.random() - 0.5) * 4;
    for (let t = 0; t < 10 && W.isWater(x, z); t++) x -= face;
    const p = addSoldier(side, k, x, z);
    p.rot = face > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (TROOPS[k].siege) addMachine(p);
    if (!S.qb.hold || side > 0) qbSend(p);
    else { p.order = 'move'; walkTo(p, S.sides[0].rally[0] + 14, S.sides[0].rally[1] + (Math.random() - 0.5) * 16); }
    return true;
}
function qbSend(p) {
    const foe = S.buildings.filter(b => !sameTeam(b.side, p.side) && b.kind === 'barracks' && b.alive && b.hp > 1);
    if (!foe.length) { if (S.qb.reserve) reservePursue(p); return; }
    let best = foe[0], bd = 1e9;
    for (const b of foe) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = b; } }
    leaveWall(p);
    p.order = 'attack'; p.goalB = best; p.targetB = best; p.target = null; p.thinkT = 0; p.post = null;
    walkTo(p, best.x, best.z);
}
function reservePoint(side, camps, occupied) {
    const [rx, rz] = S.sides[side].rally, dx = QB_MID[0] - rx, dz = QB_MID[1] - rz;
    const mag = Math.hypot(dx, dz) || 1, ux = dx / mag, uz = dz / mag;
    const pass = passFor({ side, role:'soldier', order:'move' });
    // If barracks remain, only sweep their exit areas. With no barracks, use the rear rally edge.
    const bases = camps.length ? camps.map(b => [b.x, b.z, Math.max(b.def.w, b.def.d) * W.CELL / 2 + 2]) : [[rx - 15 * ux, rz - 15 * uz, 0]];
    for (const [x, z, edge] of bases) for (const distance of [0, 2, 4, 6]) for (const lane of [0,-2,2,-4,4,-6,6,-8,8]) {
        const [i,j] = W.cellOf(x + (edge + distance) * ux - lane * uz, z + (edge + distance) * uz + lane * ux);
        const k = W.idx(i,j);
        if (!W.inGrid(i,j) || pass(k) < 0 || occupied.has(k)) continue;
        const forward = Math.abs(ux) >= Math.abs(uz) ? [i+Math.sign(ux),j] : [i,j+Math.sign(uz)];
        if (!W.inGrid(...forward) || pass(W.idx(...forward)) < 0) continue;
        return { k, pos: W.cellCenter(i,j) };
    }
    return null;
}
function reservePursue(p, target) {
    target ||= S.people.find(o => !o.dead && o.role === 'soldier' && o.side !== p.side);
    const pos = target ? [target.x, target.z] : S.sides[1-p.side].rally;
    leaveWall(p); p.order = 'attack'; p.goalB = p.targetB = null; p.target = null; p.post = null;
    walkTo(p, ...pos);
}
function startReserveCombat() {
    const Q = S.qb, R = Q.reserve;
    if (R.phase !== 'forming') return;
    // Early Charge is allowed if there is an army to command; no roster is discarded.
    if (!soldiersOf(0).length) return;
    R.phase = 'combat'; Q.hold = false;
    for (const p of S.people) if (!p.dead && p.role === 'soldier') qbSend(p);
    fillMenu();
}
function quickFieldCap() {
    const cfg=PHONE_VIEW?(PERF.lv>=4?110:PERF.lv>=3?135:PERF.lv>=2?155:190):320;
    return Math.floor((cfg*2)/Math.max(2,S.sides.length));
}
function quickMixPlan(active,waiting,cap,entering=null){
    const on=Object.create(null), demand=Object.create(null);
    for(const p of active)on[p.troop]=(on[p.troop]||0)+1;
    for(const t of [...active.map(p=>p.troop),...waiting,...(entering?[entering]:[])])demand[t]=(demand[t]||0)+1;
    const siege=active.reduce((n,p)=>n+Number(!!TROOPS[p.troop].siege),0);
    const availableSiege=Math.min(SIEGE_FIELD_CAP,SIEGE_MIX_TYPES.reduce((n,t)=>n+(demand[t]||0),0));
    const shares={...fieldShares(Math.max(0,cap-availableSiege),demand,MIX_TYPES),...fieldShares(availableSiege,demand,SIEGE_MIX_TYPES)};
    return {on,shares,siege};
}
function canQuickJoin(plan,k,active,cap){
    return active<cap && (!TROOPS[k].siege||plan.siege<SIEGE_FIELD_CAP) && (plan.on[k]||0)<(plan.shares[k]||0);
}
function quickAdmission(active,plan,type,cap,side,forming,simulationQueue){
    if(canQuickJoin(plan,type,active.length,cap))return {donor:null};
    if(active.length>cap||(plan.on[type]||0)>=(plan.shares[type]||0))return null;
    const siege=!!TROOPS[type].siege;
    if(!forming||!simulationQueue||!qbCamp(side).length)return null;
    const [x,z]=S.sides[side].rally;
    const foes=S.people.filter(p=>!p.dead&&p.role==='soldier'&&!sameTeam(p.side,side));
    const donor=active.find(p=>p.troop!==type&&(plan.on[p.troop]||0)>(plan.shares[p.troop]||0)&&
        (!(siege&&plan.siege>=SIEGE_FIELD_CAP)||TROOPS[p.troop].siege)&&!p.dead&&!p.pinned&&!p.held&&!p.commandMove&&!p.manualPost&&!p.boarded&&
        !p.goalB&&!p.targetB&&!p.target&&!p.onWall&&!p.reserved&&p.hp>=p.maxHp&&Math.hypot(p.x-x,p.z-z)<58&&
        (!p.order||p.order==='move')&&!foes.some(e=>Math.hypot(e.x-p.x,e.z-p.z)<15));
    return donor?{donor}:null;
}
function quickPark(p,queue){
    pathQ.delete(p);if(boxSel)boxSel.delete(p.id);
    queue.push(p.troop);p.dead=true;p.remove=true;p.fig.visible=false;if(p.machine)p.machine.visible=false;
}
function quickWaitingTick(dt){
    const Q=S.qb,M=Q.mix;if(!M||(M.tick-=dt)>0)return;M.tick=.20;
    const cap=quickFieldCap();
    for(let side=0;side<S.sides.length;side++){
        const queue=M.queues[side];if(!queue.length)continue;
        const camps=qbCamp(side);if(!camps.length)continue;
        for(let i=0;i<3&&queue.length;i++){
            const active=soldiersOf(side), plan=quickMixPlan(active,queue,cap);
            let entry=null;const k=queue.findIndex(t=>!!(entry=quickAdmission(active,plan,t,cap,side,side===0&&Q.hold,queue)));
            if(k<0)break;
            const [t]=queue.splice(k,1);if(entry.donor)quickPark(entry.donor,queue);quickSpawn(side,t,camps);
        }
    }
}
function reserveTick(dt) {
    const Q = S.qb, R = Q.reserve;
    const camps = [qbCamp(0), qbCamp(1)];
    const active = [soldiersOf(0), soldiersOf(1)];
    let men = active.map(a => a.length);
    const siege=active.map(a=>a.reduce((n,p)=>n+(TROOPS[p.troop].siege?1:0),0));
    R.deployIn -= dt;
    if (R.deployIn <= 0) {
        R.deployIn = .12;
        const occupied = new Set(S.people.filter(p => !p.dead).map(p => W.idx(...W.cellOf(p.x,p.z))));
        for (let side=0; side<2; side++) for (let i=0; i<4; i++) {
            const roster=active[side], queue=R.queues[side];
            const plan=TEST_SECTIONS?quickMixPlan(roster,queue,R.cap):null;
            // Reserve formation may replace a safe, idle surplus unit without exceeding either cap.
            let slot=null, next=null, spot=null;
            if(plan){
                const at=queue.findIndex(k=>!!(slot=quickAdmission(roster,plan,k,R.cap,side,R.phase==='forming'||(side===0&&Q.hold),queue)));
                if(at<0)break;
                next=queue[at];spot=reservePoint(side,camps[side],occupied);if(!spot)break;
                if(slot.donor){if(TROOPS[slot.donor.troop].siege)siege[side]--;quickPark(slot.donor,queue);roster.splice(roster.indexOf(slot.donor),1);men[side]--;}
            }
            if (!deployNext(R, side, men[side], k => {
                const where = spot || reservePoint(side, camps[side], occupied);
                if (!where) return false;
                occupied.add(where.k);
                const p = addSoldier(side, k, ...where.pos);roster.push(p);
                if (TROOPS[k].siege) { addMachine(p); siege[side]++; } // Reserve Battle has no additional escort entities.
                if (R.phase === 'forming' || (side === 0 && Q.hold)) {
                    const [rx,rz] = S.sides[side].rally, n = R.deployed[side] % 150;
                    const dir = side === 0 ? 1 : -1;
                    p.order = 'move';
                    walkTo(p, rx + dir*(12 + Math.floor(n/19)*2.5), rz + ((n%19)-9)*2.3);
                } else qbSend(p);
                return true;
            }, k=>plan?k===next:!TROOPS[k].siege || siege[side]<SIEGE_FIELD_CAP)) break;
            men[side]++;
        }
    }
    if (R.phase === 'combat' && (R.regroupIn -= dt) <= 0) {
        R.regroupIn = 1.5;
        // Route troops whose original target camp is gone toward the closest remaining enemy group.
        for (let side=0; side<2; side++) {
            if ((side === 0 && Q.hold) || camps[1-side].length) continue;
            let budget = 16;
            const enemies = active[1-side];
            for (const p of active[side]) {
                const walking = p.path && p.pi < p.path.length;
                if (budget <= 0 || p.dead || (p.target && !p.target.dead) || walking) continue;
                let target = null, best = Infinity;
                for (const e of enemies) { const d = (e.x-p.x)**2 + (e.z-p.z)**2; if (d < best) { best = d; target = e; } }
                if (target) { reservePursue(p, target); budget--; }
            }
        }
    }
    if (R.phase === 'combat' && (Q.aiTime = (Q.aiTime || 0) - dt) <= 0) {
        Q.aiTime = 1;
        const sd = S.sides[1], plan = LDR[sd.leader].plan;
        if (camps[1].length) {
            for (let i=0; i<plan.length; i++) {
                const k = plan[(sd.plan+i)%plan.length];
                if (QB_COST[k] <= Q.sup[1] && qbRaise(1,k)) { sd.plan += i+1; break; }
            }
        }
    }
    const end = R.phase === 'combat' ? elimination(R, men) : null;
    if ((Q.hud = (Q.hud || 0) - dt) <= 0 || end) {
        Q.hud = .3;
        const label = reserveText('على الأرض', 'Field'), rest = reserveText('احتياطي', 'Reserve');
        $('qbhud').innerHTML = `<span class="sup">📦 ${Math.floor(Q.sup[0])}</span>` + S.sides.map((sd,i) =>
            `<span class="reserve-side" style="border-color:${sd.col}"><b>${ldrName(sd.leader)}</b> ${label} ${men[i]}/${R.cap} · ${rest} ${R.queues[i].length} · ${L('reserveSiegeSummary',siege[i],SIEGE_FIELD_CAP,R.queues[i].filter(k=>TROOPS[k].siege).length)}</span>`).join('');
        if (!camps[0].length) $('qbhud').insertAdjacentHTML('beforeend', `<span class="reserve-notice">${reserveText('ثكناتك سقطت: احتياطيك يدخل من الخلف', 'Your barracks fell: your reserves enter from the rear')}</span>`);
        fillMenu();
    }
    if (!end) return;
    Q.over = true; R.phase = 'finished'; S.paused = true; S.battle = null;
    if(end==='win')playFactionVictory(0);
    else if(end==='loss')playFactionVictory(1);
    $('qbend-h').textContent = end === 'draw' ? reserveText('تعادل', 'Draw') : end === 'win' ? L('qbWonH') : L('qbLostH');
    $('qbend-p').textContent = reserveText('انتهت المعركة بنفاد الوحدات على الأرض وفي الاحتياطي.', 'The battle ended when an army ran out of both field units and reserves.');
    $('qbend').classList.add('on');
}

function qbTick(dt) {
    if (!S.qb || S.qb.over || S.qb.storyPending) return;
    const Q = S.qb, n = S.sides.length;
    Q.t += dt;
    if(Q.historyFight){tickHistoryFight(Q.historyFight,dt);return;}
    if (Q.reserve) { reserveTick(dt); return; }
    quickWaitingTick(dt);
    if(STORY)tickHattinWater(Q,dt);
    if (W.CFG.wells && (Q.thirst = (Q.thirst || 0) - dt) <= 0) {
        Q.thirst = 1;
        for (const p of S.people) {
            if (p.dead || p.role !== 'soldier') continue;
            let d = 1e9; for (const w of W.PONDS) d = Math.min(d, Math.hypot(p.x - w.x, p.z - w.z) - w.r);
            if (d > 45) { hurt(p, 0.9, -1); p.thirsty = true; } else p.thirsty = false;
        }
    }
    for (let s = 0; s < n; s++) Q.sup[s] = Math.min(QB_CAP, Q.sup[s] + QB_RATE * dt * (STORY ? (s===0?1.4:Q.waterStage?.stage==='cut'?.39:.64) : (isFoe(s)?D().qb:1)));
    // an ally may turn on you when it suits him
    if (Q.ally === 'ally' && Q.betrayT !== undefined && (Q.betrayT -= dt) <= 0) {
        Q.betrayT = undefined;
        const al = S.sides[1];
        if (!al.out && Math.random() < 0.5) {
            al.team = 1;
            for (const p of soldiersOf(1)) { p.target = null; qbSend(p); }
            banner('⚠️ ' + L('betrayH'), L('betray', ldrName(al.leader)));
        } else toast('🤝 ' + L('loyal', ldrName(al.leader)));
    }
    // every computer leader raises men as fast as his supplies allow, in his own manner
    for (let s = 1; s < n; s++) {
        const sd = S.sides[s];
        if (STORY&&Q.waterStage?.stage==='approach')continue;
        if ((sd.aiT -= dt) > 0 || !qbCamp(s).length) continue;
        sd.aiT = (STORY?2.2:.7) + Math.random() * (STORY?1.2:.6);
        if(STORY&&Q.waterStage?.stage==='cut')sd.aiT*=1.35;
        const plan=STORY?hattinAi:LDR[sd.leader].plan,k=plan[sd.plan%plan.length];
        if(qbRaise(s,k))sd.plan++;
        else if(STORY?storySlotCount(s,k)<=0||Q.sup[s]>=HATTIN_COST[k]+14:Q.sup[s]>=QB_COST[k]+30)sd.plan++;
    }
    const men = S.sides.map((_, s) => soldiersOf(s).length), camps = S.sides.map((_, s) => qbCamp(s).length);
    const left = Math.max(0, QB_TIME - Q.t);
    if(STORY&&Q.waterStage?.stage!=='approach') {const label=L('hattinObjectiveLive',camps[1],camps[0]);if($('hattin-objective').textContent!==label)$('hattin-objective').textContent=label;}
    if ((Q.hud = (Q.hud || 0) - dt) <= 0) {
        Q.hud = 0.25;
        if(STORY)storyHud();else $('qbhud').innerHTML = `<span class="sup">📦 ${Math.floor(Q.sup[0])}</span>` + S.sides.map((sd, s) =>
            `<span style="color:${sd.col}" class="${camps[s] ? '' : 'out'}">${s > 0 && sameTeam(s, 0) ? '🤝' : '●'} ${menN(men[s])}·🏚️${camps[s]}${Q.mix?.queues[s]?.length?` · ${reserveText('احتياط','Reserve')} ${menN(Q.mix.queues[s].length)}`:''}</span>`).join('') + `<span>⏱ ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}</span>`;
        fillMenu();
    }
    // every enemy barracks burnt counts toward the missions and medals
    const burnt = camps.slice(1).reduce((a, c) => a + c, 0);
    if (!STORY && Q.lastBurnt !== undefined && burnt < Q.lastBurnt && camps[0]) PR.event('burnt', Q.lastBurnt - burnt);
    Q.lastBurnt = burnt;
    // a leader whose barracks are all down is out of the fight
    for (let s = 1; s < n; s++) if (!camps[s] && !S.sides[s].out) { S.sides[s].out = true; toast(L('qbOut', ldrName(S.sides[s].leader))); }
    let won = null;
    const foeSides = S.sides.map((_, s) => s).filter(s => !sameTeam(s, 0));
    if (foeSides.every(s => !camps[s])) won = true; else if (!camps[0]) won = false;
    else if (left <= 0) won = STORY ? false : men[0] >= Math.max(...foeSides.map(s => men[s]));
    if (won !== null) {
        Q.over = true; S.battle = null;
        if(STORY){S.paused=true;$('qbhud').classList.remove('on');$('toast').className='';$('hattin-hud').hidden=true;$('hattin-water').hidden=true;dockHattinWater(false);cancelHattinView();$('qbend-h').textContent=L(won?'hattinWin':'hattinLoss');$('qbend-p').textContent=L(won?'hattinWonBody':'hattinLostBody');$('qbend-again').textContent=L('hattinRetry');$('hattin-history-open').hidden=false;if(won){historyProgress.complete('hattin');hattinEnding.begin();}else hattinEnding.result();return;}
        if (won) { const nf = foeSides.length; PR.event('qbWin'); PR.event('map', 1, W.MAP); if (nf > 1) PR.event('qbWinMulti'); if (nf > 2) PR.event('qbWin3'); }
        const best = foeSides.reduce((a, s) => men[s] > men[a] ? s : a, foeSides[0]);
        $('qbend-h').textContent = won ? L('qbWonH') : L('qbLostH');
        $('qbend-p').textContent = (won ? L('qbWon3', menN(men[0])) : L('qbLost3', ldrName(S.sides[best].leader), menN(men[best]))) + ' ' + L('qbRaised', menN(Q.raised[0]), menN(Q.raised.slice(1).reduce((a, b) => a + b, 0)));
        setTimeout(() => $('qbend').classList.add('on'), 1500);
        setTimeout(() => adSpot('qb_end'), 3200);
        // Pick one of the two victory recordings, alternating across wins.
        if (won) { playFactionVictory(0); cheer(0, 8); for (const p of S.people) if (p.side === 0 && !p.dead && p.role === 'soldier') p.cheerT = 12; floatBig(L('filmWin')); }
    }
}
// an army advances: the men who fight close go all the way, the archers and engines stop at their range
function advance(men, cx, cz) {
    for (const p of men) {
        leaveWall(p);
        const tr = TROOPS[p.troop], stop = tr.ranged ? tr.range * 0.8 : 0, d = Math.hypot(cx - p.x, cz - p.z);
        if (d <= stop + 2) continue;
        p.order = 'move'; p.post = null;
        walkTo(p, p.x + (cx - p.x) * (1 - stop / d), p.z + (cz - p.z) * (1 - stop / d));
    }
}
$('qbend-again').onclick = () => {
    if (STORY || RESERVE_ONLY) { location.reload(); return; }
    // Same-map Quick Battles can start without a battle URL. Use it on replay so
    // 'Another battle' always opens the setup rather than falling back to the main menu.
    const u = new URL(location.href); u.hash=''; u.searchParams.set('mode','battle');
    u.searchParams.set('lang',LANG); if(W.MAP==='green')u.searchParams.delete('map'); else u.searchParams.set('map',W.MAP);
    try { sessionStorage.removeItem('qbgo'); sessionStorage.setItem('introSeen','1'); } catch(e) { /* storage off */ }
    location.replace(u.href);
};
$('qbend-menu').onclick = () => { if (STORY) {storyToMenu();return;} const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };

// ---------------------------------------------------------------- what to do next
// one line under the buttons that walks him through the castle the first time, then steps aside
const tut = { deferred:[], def: 0, men: [], t: 0, walled: false, sent: false, tr: {}, tabs: 0, status: 'active', defenseTour: 0 };
const CASTLE_TABS = [...CATS.flatMap(c => c.id==='army'?[c.id,'siege']:[c.id]),'up'];
// Test 226: the classic coach was app-only (PRIVATE_TEST_APP is true only inside the Android WebView), so the
// website's Training mode ran the old generic coach with no greeting, no coach lines and no lesson clips.
const classicTraining = () => TRAIN&&!ADVISOR_TEST;
const copyFor=(table,key)=>table[key]?.[Math.max(0,LESSON_LANGS.indexOf(LANG))]||table[key]?.[1]||'';
const trainCopy=key=>copyFor(LESSON_UI,key);
const lessonCopy=key=>copyFor(LESSON_COPY,key);
const trainTabs=()=>classicTraining()&&coachOn&&tut.tabs<CASTLE_TABS.length;
const trainLock=()=>classicTraining()&&coachOn;
const forcedTarget=(el)=>{coachOk=el;coachAim(el,el?.querySelector('span')?.textContent.trim()||el?.textContent.trim());};
const TUT_TROOPS = ['archer', 'sword', 'slinger', 'cav', 'naft', 'assassin'], TUT_SIEGE = ['mangonel', 'ram'];   // the coach's own battle
const GOALS = [
    { key: 'g1', tab: 'res', kind: 'woodcutter', done: () => has('woodcutter') },
    { key: 'g2', tab: 'food', kinds: () => ['farm', 'hunter'], done: () => has('farm') || has('hunter') || has('fisher') },
    { key: 'g3', tab: 'res', kind: 'claypit', done: () => has('claypit') },
    { key: 'g4', tab: 'res', kind: 'kiln', done: () => has('kiln') },
    { key: 'g5', tab: 'castle', kind: 'house', done: () => count('house') >= 2 },
    // soldiers early: the spear workshop, the armoury and the barracks right after the houses
    { key: 'g7', tab: 'arms', kinds: () => [!(has('spearmaker') || has('bowyer')) && 'spearmaker', !has('armory') && 'armory'], done: () => (has('spearmaker') || has('bowyer')) && has('armory') },
    { key: 'g8', tab: () => has('barracks') ? 'army' : 'arms', kind: 'barracks', troops: () => ['spear'].filter(t => (tut.tr[t] || 0) < 2), done: () => has('barracks') && (coachOn ? (tut.tr.spear || 0) >= 2 : soldiersOf(0).length >= 3) },
    { key: 'g6', tab: 'food', kinds: () => [!has('mill') && 'mill', !has('bakery') && 'bakery'], done: () => has('mill')&&has('bakery') },
    { key: 'g9', tab: 'castle', kinds: () => [!wallLessonDone() && 'wall', !towerLessonDone() && 'tower'], done: () => !placing?.trainingCatapult && (trainLock()?autoPerimeterJournal?.status!=='active'&&(wallLessonBuilt()?tut.wallAutoExplained===true&&tut.wallManualSeen===true:wallLessonDone()&&towerLessonDone()):wallLessonDone()&&towerLessonDone()) },
    // Test 222: hands-on defence after the wall: a tower on the wall, the two engine towers, the catapult, the arrow engine, the bridge
    { key: 'g27', tab: 'castle', kind: 'tower', done: () => !classicTraining() || !!tut.wallTower },
    { key: 'g26', tab: 'castle', kinds: () => ['mangtower', 'volleytower'].filter(k => !tut.eng?.[k]).slice(0, 1), done: () => !classicTraining() || !!(tut.eng?.mangtower || tut.eng?.volleytower) },   // built by his own hand: the automatic wall's towers don't count
    { key: 'g24', tab: 'castle', kind: 'mangonel', done: () => !classicTraining() || has('mangonel') },
    { key: 'g25', tab: 'castle', kind: 'ballista', done: () => !classicTraining() || has('ballista') },
    { key: 'g28', tab: 'castle', kind: 'bridge', done: () => !classicTraining() || has('bridge') || !lessonBridgeTile() },
    // every weapon workshop, the mosque, then every kind of soldier and the siege engines
    { key: 'g17', tab: 'arms', kinds: () => ['bowyer', 'smith', 'stable', 'potter'].filter(k => !has(k)), done: () => !coachOn || ['bowyer', 'smith', 'stable', 'potter'].every(k => has(k) || coachSkip.has(k)) },
    { key: 'g18', tab: 'castle', kind: 'worship', done: () => !coachOn || has('worship') },
    { key: 'g19', tab: 'army', swipe: true, done: () => !coachOn || tut.scrolled },
    { key: 'g20', tab: 'army', troops: () => TUT_TROOPS.filter(t => (tut.tr[t] || 0) < 2), done: () => !coachOn || !TUT_TROOPS.some(t => (tut.tr[t] || 0) < 2) },
    { key: 'g21', tab: 'siege', troops: () => TUT_SIEGE.filter(t => (tut.tr[t] || 0) < 1), done: () => !coachOn || !TUT_SIEGE.some(t => (tut.tr[t] || 0) < 1) },
    // up on the walls, pinned there, and let go again, before any enemy comes
    { key: 'g14', tab: 'army', cmd: 'walls', done: () => !coachOn || tut.climbed },
    { key: 'g15', tab: 'army', cmd: 'pin', done: () => !coachOn || tut.pinned },
    { key: 'g16', tab: 'army', cmd: 'unpin', done: () => !coachOn || tut.unpinned },
    // the coach's real battle: a small attack he defends with his men on the walls (only while the coach is on)
    { key: 'g23', tab: 'castle', kind: 'shipyard', done:()=>!classicTraining()||has('shipyard') },
    { key: 'g11', tab: 'army', cmd: 'walls', done: () => !coachOn || tut.walled || tut.def >= 2 },
    { key: 'g12', tab: 'army', wait: true, done: () => !coachOn || tut.def >= 2 },
    { key: 'g13', tab: 'up', up: true, done: () => !coachOn || tut.upgraded },
    { key:'g22', tab:'army', cmd:'guard', done:()=>!classicTraining()||tut.guardSeen },
    { key: 'g10b', tab: 'army', cmd: () => classicTraining()?'home':'attack', done: () => classicTraining()?tut.returned:S.record.attackWins > 0 || tut.sent }
];
const FIRST_WALL_GOAL=GOALS.findIndex(g=>g.key==='g9');
const DEFENCE_LESSONS=new Set(['g27','g26','g24','g25','g28']);   // Test 222: text-only lessons (no recorded voice yet)
// a spot over the player's own wall for a tower or an engine in the defence lessons
function lessonWallSpot(kind){
    const def=DEF[kind];if(!def||!S.sides[0])return null;
    const keep=S.sides[0].keep;let best=null,bd=1e9;
    for(const w of S.buildings){
        if(!w.alive||w.side!==0||w.kind!=='wall')continue;
        for(let dj=-def.d+1;dj<=0;dj++)for(let di=-def.w+1;di<=0;di++){
            const i=w.i0+di,j=w.j0+dj;if(i<1||j<1||i+def.w>=W.N||j+def.d>=W.N)continue;
            const cells=footprintCells(i,j,def.w,def.d);
            if(cells.filter(([a,b])=>byId.get(W.occ[W.idx(a,b)])?.kind==='wall').length<2)continue;
            if(playerPlaceProblem(kind,i,j))continue;
            const [x,z]=centreOf(i,j,def.w,def.d);const d=Math.hypot(x-keep.x,z-keep.z);
            if(d<bd){bd=d;best=[i,j,x,z];}
        }
    }
    return best;
}
// the nearest water a bridge can span, for the bridge lesson
let lessonBridgeMemo=null;
function lessonBridgeTile(){
    if(!S.sides[0]?.keep)return null;
    const stamp=pathVer+':'+S.buildings.length;if(lessonBridgeMemo?.stamp===stamp)return lessonBridgeMemo.tile;
    const keep=S.sides[0].keep,[ki,kj]=W.cellOf(keep.x,keep.z);let tile=null;
    outer:for(let r=2;r<46;r++)for(let a=-r;a<=r;a++)for(const [i,j] of [[ki+a,kj-r],[ki+a,kj+r],[ki-r,kj+a],[ki+r,kj+a]]){
        if(!W.inGrid(i,j)||!(W.flags[W.idx(i,j)]&W.F_WATER))continue;
        const plan=bridgePlan(i,j);if(plan?.spots?.length&&plan.spots.length<=12){tile=[i,j];break outer;}
    }
    lessonBridgeMemo={stamp,tile};return tile;
}
const coachSkip = new Set();   // what he cancelled in the lesson is not asked again
const goTab = go => typeof go.tab === 'function' ? go.tab() : go.tab;
const goCmd = go => typeof go.cmd === 'function' ? go.cmd() : go.cmd;
const trainingCue = go => go.key==='g23'?'shipyard-lesson':go.key==='g22'?'guard-lesson':go.key==='g10b'?'return-advice':go.key==='g1'&&placing?.kind==='woodcutter'?'placement-guide':go.key;
function trainingBuildPan(){
    const go=GOALS[goalI];
    return trainLock()&&!trainTabs()&&!!go&&(placing||!!goKind(go)&&!(go.troops&&has('barracks')));
}
// a step with several things to build points at one he can already pay for first; the others wait their turn
const goKind = go => {
    if(go.key==='g9'&&trainLock()&&wallLessonBuilt())return null;
    if (go.kinds) { const left = go.kinds().filter(k => k && !coachSkip.has(k)); return left.find(k => S.sides[0] && canAfford(0, DEF[k].cost)) || left[0]; }
    return typeof go.kind === 'function' ? go.kind() : go.kind;
};
// a building step whose buildings he all cancelled is passed over
function coachSkipped(go) {
    if (go.kinds) return !go.kinds().filter(k => k && !coachSkip.has(k)).length;
    return !!go.kind && typeof go.kind === 'string' && coachSkip.has(go.kind) && !(go.troops && has('barracks'));
}
// a soldier he cannot train yet: say what to build for it, open that tab and light the card
function guideFor(troop) {
    const tr = TROOPS[troop], mine = k => S.buildings.some(b => b.side === 0 && b.kind === k && b.alive);
    let kind = null;
    if (!mine('barracks')) kind = 'barracks';
    else if (tr.weapon && S.sides[0].res[tr.weapon] < 1) {
        const maker = Object.keys(DEF).find(k => DEF[k].out === tr.weapon);
        if (maker && !mine(maker)) kind = maker;
        else if (!mine('armory')) kind = 'armory';
        else { toast(L('needWait', bn(maker), rn(tr.weapon))); return; }
    }
    if (!kind || !DEF[kind]) return;
    toast(L('needBuild', bn(kind)), true);
    tab = DEF[kind].cat; $('dock').classList.remove('min'); fillTabs(); fillMenu();
    const c = menu.querySelector(`[data-k="${kind}"]`);
    if (c) { c.classList.add('hint', 'flash'); c.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); setTimeout(() => c.classList.remove('flash'), 2400); }
}
function has(k) { return count(k) > 0; }
function count(k) { return S.buildings.filter(b => b.side === 0 && b.kind === k && b.alive).length; }
let goalI = 0;
function tickGoal() {
    const el = $('goal');
    if (ONCASTLE || S.raid?.computerMatch) { el.style.display = 'none'; return; } // first-launch lessons stay in Training
    const before = goalI;
    if(trainTabs()){el.style.display='';el.textContent=trainCopy('tabsTitle');return;}
    if(classicTraining()&&tut.status!=='active'){el.style.display='none';return;}
    if(trainLock()&&$('result').classList.contains('on'))return;
    while (goalI < GOALS.length && !(trainLock()&&GOALS[goalI].key==='g9'&&autoPerimeterJournal?.status==='active') && (GOALS[goalI].done() || (trainLock()&&tut.deferred.includes(GOALS[goalI].key)) || (coachOn && !classicTraining() && coachSkipped(GOALS[goalI])))) goalI++;
    if(trainLock())syncDeferredControls();
    if (coachOn && goalI > before && goalI < GOALS.length) { toast(L('cGood', goalI, GOALS.length)); floatBig('✅'); }
    if (goalI >= GOALS.length) { el.style.display = 'none'; if (coachOn) coachDone(); return; }   // Test 222: skipped tasks don't hold the training open
    if(coachOn&&GOALS[goalI].key==='g11'&&!tut.def&&(!classicTraining()||practiceDefenseReady()))tutWave();
    if (coachOn && !$('coach-why').textContent) $('coach-why').textContent = L(GOALS[goalI].key.replace(/^g/, 'gw'));
    el.style.display = '';
    const recap=trainLock()&&GOALS[goalI].key==='g9'&&wallLessonBuilt();
    el.innerHTML = `<b>${goalI + 1}/${GOALS.length}</b> ${esc(recap?trainCopy('wallAutoWrap').split(/(?<=[.!。！？？]) +/u)[0]:classicTraining()?lessonCopy(trainingCue(GOALS[goalI])).split(/(?<=[.!。！？？]) +/u)[0]||L(GOALS[goalI].key):L(GOALS[goalI].key))}`;
    // Test 223: every hands-on lesson also speaks. The clip is optional: with no file the
    // lesson simply stays silent, so the training never depends on the audio being there.
    speakLesson(recap?'wallAutoWrap':trainingCue(GOALS[goalI]));
    // the tab and the button for the next step glow
    const go = GOALS[goalI], gt = goTab(go), gk = goKind(go);
    tabs.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('hint', b.dataset.c === gt && tab !== gt));
    menu.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('hint', b.dataset.k === gk));
    if (go.cmd) menu.querySelectorAll(`[data-cmd=${goCmd(go)}]`).forEach(b => b.classList.add('hint'));
}
$('goal').onclick = () => { const go = GOALS[goalI]; if (!go) return; tab = goTab(go); $('dock').classList.remove('min'); fillTabs(); fillMenu(); tickGoal(); };
// ---- the coach: the first castle step by step, with why each step matters; it closes itself at the end
let coachOn = false;
const classicVoice = {media:null,welcome:false,used:false,timer:0,lesson:'',arrow:'',arrowAt:0,entryGreeting:false,pendingGreeting:null};
const classicSpeaking=()=>!!classicVoice.media&&!classicVoice.media.paused&&!classicVoice.media.ended;
// Test 225: nothing stopped the coach's own line either when the app was hidden or left.
const hushCoach=()=>{try{classicVoice.media?.pause();}catch{}if(typeof lessonVoiceStop==='function')lessonVoiceStop();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hushCoach();});
addEventListener('pagehide',hushCoach);
function syncClassicVoiceControl(){ $('coach-voice-skip').hidden=!(trainLock()&&(classicVoice.welcome||classicSpeaking())); }
const extraClassicVoice=new Set(['wall-auto-open','wall-manual-next','wait-wood','wait-bricks','wait-iron','wait-clay','resource-ready','defense-types','gate-bridge','catapult-placement','shipyard-lesson']); // Recorded additions enabled only after exact media QA.
const classicGreeting='مرحبا أيها القائد، أنا المستشار الخاص بيك، وهكون معاك خطوة بخطوة.';
function finishClassicGreeting(){
    if(!classicVoice.welcome)return;
    classicVoice.welcome=false;classicVoice.entryGreeting=false;classicVoice.pendingGreeting=null;clearTimeout(classicVoice.timer);
    const media=classicVoice.media;
    if(media){media.onended=media.onerror=null;media.pause();}
    $('coach-why').textContent='';
    $('coach-show').textContent=L('cShow');
    const queued=classicVoice.afterGreeting;classicVoice.afterGreeting=null;
    if(coachOn){tickGoal();coachTick();if(queued?.goal===goalI&&queued.tab===tab){
        if(!queued.key.startsWith('wait-')||resourceCoach&&!resourceCoach.ready)classicExtra(queued.key);
    }}
}
// Test 228: the same line was started twice in one moment (two callers on one step), and a line that had already
// been heard was started again. A line that really started playing in the last 25 s is not started again.
const classicHeard=new Map();
function playClassicLine(clip,done,blocked){
    if(appBackgrounded)return;
    if(muted||document.hidden){done?.();return;}
    const heard=classicHeard.get(clip);
    if(heard&&performance.now()-heard<25000){if(done)setTimeout(done,0);return;}
    if(classicVoice.lastClip===clip&&performance.now()-classicVoice.lastStart<2000)return;   // the same line asked for twice at once
    classicVoice.lastClip=clip;classicVoice.lastStart=performance.now();
    const media=classicVoice.media||(classicVoice.media=new Audio());
    if(!media.dataset.heardWired){media.dataset.heardWired='1';media.addEventListener('playing',()=>{const m=/sfx\/advisor\/(.+)\.ogg/.exec(media.src);if(m)classicHeard.set(decodeURIComponent(m[1]),performance.now());});}
    if(!media.dataset.coachControls){media.dataset.coachControls='1';for(const key of ['playing','pause','ended','error'])media.addEventListener(key,syncClassicVoiceControl);}
    media.pause();media.onended=media.onerror=done||null;
    media.src=`sfx/advisor/${clip}.ogg`;
    media.play().catch(err=>{if(err?.name==='NotAllowedError'&&blocked)blocked();else if(!clip.endsWith('welcome')||err?.name!=='NotAllowedError')done?.();});
}
function startClassicGreeting(firstMode=false){
    classicVoice.welcome=true;classicVoice.used=true;classicVoice.entryGreeting=firstMode;
    $('coach-why').textContent=lessonCopy('welcome')||classicGreeting;
    $('coach-show').textContent=trainCopy('begin');$('coach-defer').hidden=$('coach-deferred').hidden=true;
    // Greeting audio and its skip/listen control do not block the live lesson.
    tickGoal();coachTick();
    function speak(clip,done,max){
        if(!classicVoice.welcome||!coachOn)return;
        clearTimeout(classicVoice.timer);classicVoice.pendingGreeting=null;
        $('coach-show').textContent=trainCopy('begin');
        classicVoice.timer=setTimeout(done,max);
        playClassicLine(clip,done,firstMode?()=>{
            clearTimeout(classicVoice.timer);
            classicVoice.timer=setTimeout(finishClassicGreeting,max);
            classicVoice.pendingGreeting=()=>speak(clip,done,max);
            $('coach-show').textContent=trainCopy('defenseListen');
            $('coach-why').textContent=lessonCopy('entry-training-first');
        }:null);
    }
    const explainMode=()=>{
        if(!classicVoice.welcome||!coachOn)return;
        $('coach-why').textContent=lessonCopy('entry-training-first');
        // Test 222: the recorded line spoke of a Skip button that is gone; the new text is read, not spoken
        classicVoice.timer=setTimeout(finishClassicGreeting,7000);
    };
    const ready=()=>{
        if(!classicVoice.welcome||!coachOn)return;
        if($('loading').style.display!=='none'){classicVoice.timer=setTimeout(ready,120);return;}
        speak(LANG==='ar'?'welcome':`classic/${LANG}/welcome`,firstMode?explainMode:finishClassicGreeting,8200);
    };
    ready();
}
addEventListener('pagehide',()=>classicVoice.media?.pause());
document.addEventListener('visibilitychange',()=>{if(document.hidden)classicVoice.media?.pause();});
function tutDone() { try { return !!localStorage.getItem(onboardingKey('saladin-tut-done')); } catch (e) { return true; } }
function startCoach(force,firstMode=false) {
    if (ONCASTLE || S.qb || S.raid || (!force && tutDone()) || classicTraining()&&tut.status!=='active') return;
    coachOn = true; document.body.classList.add('coach');
    try { localStorage.setItem(onboardingKey('lesson1'), '1'); } catch (e) { /* storage off */ }
    $('coach-show').textContent = L('cShow'); $('coach-skip').textContent = L('cSkip');
    // Test 222: the training has no "skip everything": only the one task can be skipped (the button beside it)
    $('coach-skip').hidden = classicTraining();
    $('coach-voice-skip').textContent=({ar:'تخطّي الصوت',en:'Skip audio',fr:'Passer l’audio',zh:'跳过语音',ja:'音声をスキップ',id:'Lewati audio'})[LANG]||'Skip audio';syncClassicVoiceControl();
    $('coach-defense-types').textContent=trainCopy('defenseExtra');$('coach-gate-bridge').textContent=trainCopy('defenseGate');$('coach-catapult-place').textContent=trainCopy('defenseCatapult');
    if(classicTraining())syncDeferredControls();
    if(classicTraining()){
        $('coach-portrait').src='img/advisor-portrait.jpg';document.body.classList.add('classic-advisor');
        fillMenu();
        if(!classicVoice.used&&goalI===0&&tut.tabs===0)startClassicGreeting(firstMode);else {tickGoal();coachTick();}
    }
    else {tickGoal();setTimeout(() => toast(L(TRAIN ? 'cHelloT' : 'cHello')), 900);}
}
function stopCoach() {
    coachOn = false;bar.classList.remove('coach-resources');menu.classList.remove('coach-swipe');$('coach-show').hidden=false;finishClassicGreeting(); classicVoice.media?.pause(); document.body.classList.remove('coach'); coachAim(null);
    try { localStorage.setItem(onboardingKey('saladin-tut-done'), '1'); } catch (e) { /* storage off */ }
    if (!TRAIN && S.sides[1]) S.sides[1].waveT = 0;   // the enemy's clock starts now, not before
}
function coachDone() {
    if(classicTraining())tut.status='completed';
    stopCoach();if(classicTraining()){fillMenu();saveGame(true,false);}
    if(practiceKey){finishEntryIntoTraining();return;}
    floatBig('🏆');toast(L(TRAIN?'cDoneT':'cDone'));
}
// Test 222: the first training ends in the normal training, with the same castle; Online is his choice later
let entryLeaving=false;
function finishEntryIntoTraining(){
    if(entryLeaving)return;entryLeaving=true;
    floatBig('🏆');toast(trainCopy('entryToTraining'));
    let map=null;
    try{
        const raw=localStorage.getItem(practiceKey);
        if(raw){
            const old=localStorage.getItem('saladin-train-1');
            if(old!==null&&old!==raw)localStorage.setItem('saladin-train-1-before-entry',old);
            localStorage.setItem('saladin-train-1',raw);map=JSON.parse(raw)?.map||null;
        }
        markEntrySeen(localStorage);
    }catch{}
    setTimeout(()=>{
        const u=new URL(location.pathname,location.origin);u.searchParams.set('train','1');u.searchParams.set('lang',LANG);u.searchParams.set('nointro','1');
        if(map)u.searchParams.set('map',map);
        try{sessionStorage.setItem('introSeen','1');}catch{}
        showLoading();location.replace(u.href);
    },3800);
}
$('coach-show').onclick = () => {
    if(classicVoice.welcome){if(classicVoice.pendingGreeting)classicVoice.pendingGreeting();else finishClassicGreeting();return;}
    if(classicTraining()){coachTick(true);const a=aimEl;a?.closest('#tabs,#menu')&&a.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});return;}
    $('goal').click();
    setTimeout(() => { const b = menu.querySelector('.item.hint'); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, 60);
};
$('coach-voice-skip').onclick=()=>{
    resourceBarCueEnd=0;
    if(!trainLock())return;
    if(classicVoice.welcome)finishClassicGreeting();else classicVoice.media?.pause();
    syncClassicVoiceControl();
};
function deferredGoal(key){return key.startsWith('g9-')?'g9':key;}
function deferredName(key){return key==='g9-wall'?bn('wall'):key==='g9-tower'?L('defenseTowerChoice'):lessonCopy(trainingCue(GOALS.find(g=>g.key===key))).split(/(?<=[.!。！？؟]) +/u)[0];}
const isDeferred=(key)=>trainLock()&&tut.deferred.includes(key);
function wallLessonDone(){return wallLessonBuilt()||isDeferred('g9-wall');}
function towerLessonDone(){return (classicTraining()?[...PERIMETER_TOWERS].some(has):has('tower'))||isDeferred('g9-tower');}
function pendingDeferred(){return tut.deferred.filter(key=>key==='g9-wall'?!wallLessonBuilt():key==='g9-tower'?![...PERIMETER_TOWERS].some(has):!GOALS.find(g=>g.key===key)?.done());}
function syncDeferredControls(){
    tut.deferred=pendingDeferred();
    const goal=GOALS[goalI];
    $('coach-defer').hidden=!goal||trainTabs()||classicVoice.welcome||goal.key==='g9'&&autoPerimeterJournal?.status==='active';
    const recap=wallRecapPending(),tour=defenseTourActive();
    $('coach-defer').toggleAttribute('data-wall-next',(recap||tour)&&!placing);
    $('coach-defer').textContent=trainCopy(tour?(tut.defenseTour<DEFENSE_TOUR.length?'defenseNext':'defenseDone'):recap?'wallNextLesson':goal?.key==='g9'&&!wallLessonDone()?'deferWall':'deferLesson');
    $('coach-deferred').hidden=!tut.deferred.length||classicVoice.welcome;
    $('coach-deferred').textContent=trainCopy('deferList')+' ('+tut.deferred.length+')';
    $('coach-show').hidden=!goal;
}
$('coach-defer').onclick=()=>{
    if(wallRecapPending()){defenseTourNext();return;}
    const g=GOALS[goalI];if(!trainLock()||!g||trainTabs()||classicVoice.welcome)return;
    if(g.key==='g9'&&(autoPerimeterJournal?.status==='active'||wallLessonBuilt()&&!tut.wallAutoExplained)){toast(trainCopy('deferBuilding'),true);return;}
    const key=g.key==='g9'?(wallLessonDone()?'g9-tower':'g9-wall'):g.key;
    if(!tut.deferred.includes(key))tut.deferred.push(key);
    if(placing)cancelPlace();coachAim(null);tickGoal();coachTick();saveGame(true,false);
};
$('coach-deferred').onclick=()=>{
    if(!trainLock()||!tut.deferred.length)return;
    if(S.battle||autoPerimeterJournal?.status==='active'){toast(trainCopy('deferBuilding'),true);return;}
    const d=$('training-deferred');$('training-deferred-title').textContent=trainCopy('deferList');
    const list=$('training-deferred-list');list.replaceChildren();
    for(const key of tut.deferred){const b=document.createElement('button');b.type='button';b.dataset.deferred=key;b.textContent=deferredName(key);b.onclick=()=>{
        const i=GOALS.findIndex(g=>g.key===deferredGoal(key));if(i<0)return;
        tut.deferred=tut.deferred.filter(k=>k!==key);d.close();if(placing)cancelPlace();goalI=i;classicVoice.lesson='';
        tickGoal();coachTick();saveGame(true,false);
    };list.append(b);}
    d.showModal();coachAim(null);
};
$('training-deferred-close').onclick=()=>$('training-deferred').close();
$('coach-skip').onclick = () => { if(classicTraining()){$('coach-defer').click();return;} stopCoach(); tickGoal(); if(classicTraining()){fillMenu();saveGame(true,false);} toast(L('cSkipped')); };

// The defense coach suggests positions; the regular editor and its validation still own every build.
function wallLessonBuilt() {
    if(trainLock()&&autoPerimeterJournal?.status==='active')return false;
    if (!coachOn) return count('wall')>=12;
    if (count('wall')>=12) tut.wallLessonBuilt=true;
    return !!tut.wallLessonBuilt;
}
const lessonVoice={key:'',el:null,wired:false};
// Test 225: the lesson clip had no owner, so it kept playing after the app was backgrounded or left.
function lessonVoiceStop(){try{lessonVoice.el?.pause();}catch{}}
function wireLessonVoice(){
    if(lessonVoice.wired)return;lessonVoice.wired=true;
    document.addEventListener('visibilitychange',()=>{if(document.hidden)lessonVoiceStop();});
    addEventListener('pagehide',lessonVoiceStop);
    addEventListener('blur',lessonVoiceStop);
}
function speakLesson(key){
    // Test 226: the lesson clips carried the same app-only gate as the coach, so they never played on the website.
    if(!classicTraining()||!coachOn||!key){lessonVoiceStop();return;}
    // Test 228: only the lessons that have their own clip (the defence lessons) speak here; every other step is
    // spoken by the coach's line. Both used to start together, so each step was heard twice.
    if(!DEFENCE_LESSONS.has(key)){lessonVoiceStop();return;}
    wireLessonVoice();
    if(lessonVoice.key===key)return;
    try{if(localStorage.getItem('saladin-advisor-mute')==='1')return;}catch{}
    lessonVoice.key=key;
    try{
        if(!lessonVoice.el){lessonVoice.el=new Audio();lessonVoice.el.preload='none';}
        // Test 224: the coach's own line was still speaking under the lesson clip, so two voices played
        // at once. One voice at a time: the lesson clip takes over.
        try{classicVoice.media?.pause();}catch{}
        const a=lessonVoice.el;
        a.pause();
        a.src=new URL(`../sfx/lessons/${key}.${LANG}.ogg`,import.meta.url).href;
        a.play().catch(()=>{});
    }catch{}
}
function coachDefenseSpot(moveCamera=true) {
    if (!placing || placing.chain || placing.moving || !(placing.kind==='wall'||PERIMETER_TOWERS.has(placing.kind))) return false;
    const k = S.sides[0]?.keep;
    if (!k) return false;
    const [ci,cj]=W.cellOf(k.x,k.z);
    const foe=S.sides[1]?.keep; const [fx,fz]=foe ? [foe.x-k.x,foe.z-k.z] : [1,0];
    const headings=(Math.abs(fx)>=Math.abs(fz)?[[Math.sign(fx)||1,0],[0,Math.sign(fz)||1]]:[[0,Math.sign(fz)||1],[Math.sign(fx)||1,0]]);
    const directions=[...headings,...headings.map(([x,z])=>[-x,-z])];
    let best=null;
    if (placing.kind==='wall') {
        // Keep the wall several clear tiles beyond the keep footprint, prefer its open front.
        // A straight starter section leaves a route around each end while the player learns gates.
        for (const [rank,[dx,dz]] of directions.entries()) for (const r of [11,10,12,9,13,8,14,7,15,16,17]) for (const off of [0,-2,2,-4,4]) {
            const mi=ci+dx*r-dz*off, mj=cj+dz*r+dx*off;
            const cells=Array.from({length:12},(_,t)=>[mi-dz*(t-5),mj+dx*(t-5)]);
            const valid=cells.every(([i,j])=>!placeProblem(0,'wall',i,j));
            const open=(i,j)=>!placeProblem(0,'wall',i,j);
            if (!valid || !cells.every(([i,j])=>open(i-dx,j-dz)) || !cells.some(([i,j])=>open(i-2*dx,j-2*dz))) continue;
            const score=rank*32+Math.abs(r-11)*3+Math.abs(off);
            if (!best || score<best.score) best={score,a:cells[0],b:cells.at(-1),center:[mi,mj]};
        }
    } else {
        const walls=S.buildings.filter(b=>b.side===0&&b.alive&&b.kind==='wall');
        const towers=S.buildings.filter(b=>b.side===0&&b.alive&&b.kind==='tower');
        const gates=S.buildings.filter(b=>b.side===0&&b.alive&&b.kind==='gate')
            .concat((autoPerimeterJournal?.gates||[]).map(q=>({i0:q.base[0],j0:q.base[1],kind:'gate'})));
        const occupied=new Set(walls.map(w=>w.i0+':'+w.j0));
        let seen=new Set();
        for (const w of walls) for(let j=w.j0-2;j<=w.j0+1;j++) for(let i=w.i0-2;i<=w.i0+1;i++) {
            const key=i+':'+j; if (seen.has(key)) continue;seen.add(key);
            const kind=placing.kind,{w:wide,d:deep}=DEF[kind],cells=footprintCells(i,j,wide,deep);
            if (cells.some(([a,b])=>occupied.has(a+':'+b))||playerPlaceProblem(kind,i,j)||classicTraining()&&!keepNearbyTroopLanes(kind,i,j)) continue;
            const ax=i+.5, az=j+.5, far=Math.hypot(ax-ci,az-cj);
            if(far<6)continue;
            const near=walls.filter(w=>cells.some(([a,b])=>Math.abs(a-w.i0)+Math.abs(b-w.j0)===1));
            if(!near.length)continue;
            const isEnd=near.some(w=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([x,z])=>occupied.has((w.i0+x)+':'+(w.j0+z))).length<=1);
            const inside=(ax-ci)*(w.i0-ci)+(az-cj)*(w.j0-cj)<(w.i0-ci)**2+(w.j0-cj)**2;
            const crowded=towers.some(q=>Math.hypot(q.i0-i,q.j0-j)<5);
            // A tower belongs in a corner of the wall, not in front of a gate: the gate is where
            // his own men walk out and where the enemy pushes in, so keep the suggestion clear of it.
            const gateGap=Math.min(...gates.flatMap(q=>footprintCells(q.i0,q.j0,DEF[q.kind].w,DEF[q.kind].d)).map(([a,b])=>Math.hypot(a-i,b-j)),99);
            const gatePenalty=gateGap<6?(6-gateGap)*22:0;
            const score=(isEnd?0:60)+(inside?0:7)+(crowded?28:0)+Math.abs(far-12)+gatePenalty;
            if (!best || score<best.score) best={score,center:[i,j]};
        }
    }
    if (!best) return false;
    const [i,j]=best.center;
    if (best.a) { placing.wallStart=best.a;[placing.i0,placing.j0]=best.b;placing.resumeTail=false; }
    else { placing.i0=i;placing.j0=j; }
    placing.pinned=true;
    if (moveCamera || !placing.resumeTail) {
        const [x,z]=W.cellCenter(i,j); placing.guideCam=cam.goal=[x,z,Math.min(60,cam.dist)];
    }
    if (moveCamera) { refreshGhost(); if(placing.kind==='wall')frameWallDraft();else snapGhostPreview(); paintDefenseGuide(); }
    return true;
}
function finishStarterWall(){
    if(!trainLock()||GOALS[goalI]?.key!=='g9'||!wallLessonBuilt()||placing?.chain?.gateOn)return false;
    cancelPlace();fillMenu();coachTick();savePlayerIntentSoon();return true;
}
function defensePlacement(kind){
    const j=autoPerimeterJournal,edge=j?.status==='finished'&&j.edge;
    const inside=edge&&sealedInterior(edge,W.N);if(!inside)return null;
    const def=DEF.mangonel,span=(j.gates||[]).flatMap(g=>[...g.cells,g.link.near,g.link.far]);
    const avoid=new Set(span.map(q=>W.idx(...q))),rim=new Set(edge.map(q=>W.idx(...q)));
    const keep=S.sides[0].keep, candidates=new Map();
    for(const [a,b] of edge)for(let j=b-3;j<=b+3;j++)for(let i=a-3;i<=a+3;i++){
        const k=W.idx(i,j);if(candidates.has(k)||i<1||j<1||i+def.w>=W.N||j+def.d>=W.N)continue;
        const pts=footprintCells(i,j,def.w,def.d),keys=pts.map(p=>W.idx(...p)),walls=keys.filter(x=>rim.has(x)&&byId.get(W.occ[x])?.kind==='wall');
        if(keys.some(x=>avoid.has(x)))continue;
        if(kind==='wall'?walls.length!==2:keys.some(x=>inside.has(x)||rim.has(x)))continue;
        if(playerPlaceProblem('mangonel',i,j)||!keepNearbyTroopLanes('mangonel',i,j))continue;
        const [x,z]=centreOf(i,j,def.w,def.d);if(riverBank(keep.x,keep.z)!==riverBank(x,z))continue;
        candidates.set(k,{pt:[i,j,x,z],score:Math.hypot(x-keep.x,z-keep.z)});
    }
    return [...candidates.values()].sort((a,b)=>a.score-b.score)[0]?.pt||null;
}
let defenseAdviceKey='defense-types';
function showDefenseAdvice(key){
    if(!classicTraining()||!['defense-types','gate-bridge','catapult-placement'].includes(key))return;
    defenseAdviceKey=key;const dlg=$('training-defense-detail');
    $('training-defense-title').textContent=trainCopy('defenseExtra');
    $('training-defense-copy').textContent=lessonCopy(key);
    $('training-defense-close').textContent=L('close');
    $('training-defense-play').textContent=trainCopy('defenseListen');
    for(const b of dlg.querySelectorAll('[data-def-placement]')){b.textContent=trainCopy(b.dataset.defPlacement==='wall'?'defenseWallTry':'defenseOutsideTry');b.hidden=key!=='catapult-placement'||!defensePlacement(b.dataset.defPlacement);}
    if(!dlg.open)dlg.showModal();coachAim(null);classicExtra(key);
}
$('training-defense-play').onclick=()=>classicExtra(defenseAdviceKey);
$('training-defense-close').onclick=()=>$('training-defense-detail').close();
$('training-defense-detail').addEventListener('close',()=>{if(coachOn)coachTick();});
document.querySelectorAll('[data-def-placement]').forEach(b=>b.onclick=()=>{
    const found=defensePlacement(b.dataset.defPlacement);if(!found)return;
    $('training-defense-detail').close();startPlace('mangonel');placing.trainingCatapult=b.dataset.defPlacement;useSuggestedSite(found);
    $('place-info').textContent=lessonCopy('catapult-placement');refreshGhost();snapGhostPreview();paintDefenseGuide();coachTick();
});
$('coach-defense-types').onclick=()=>showDefenseAdvice('defense-types');
$('coach-gate-bridge').onclick=()=>showDefenseAdvice('gate-bridge');
$('coach-catapult-place').onclick=()=>showDefenseAdvice('catapult-placement');
function paintDefenseGuide() {
    const active=coachOn && GOALS[goalI]?.key==='g9' && placing && !placing.moving&&!placing.trainingCatapult;
    $('place').classList.toggle('defense-coach',!!active);
    const spot=$('defense-spot'); spot.hidden=!active||!!placing.chain||!(placing.kind==='wall'||PERIMETER_TOWERS.has(placing.kind));
    const auto=$('defense-preview-auto');auto.hidden=!manualAutoWall()||!autoMode()||trainLock()&&!trainingAutoWall();auto.textContent=trainCopy('perimeterButton');
    if(!active)return;
    if(classicTraining()){
        const mode=PERIMETER_TOWERS.has(placing.kind)?'wall-tower':placing.chain?(placing.chain.gateOn?'wall-gate':'wall-chain'):'wall-editor';
        const guide=lessonCopy(mode);
        if(guide){$('place-info').textContent=guide;$('place-legend').hidden=true;classicCue(mode,true);return;}
    }
    if(placing.kind==='wall' && !placing.chain) {
        $('place-info').textContent=L('cDefenseWall');
        $('place-hint').textContent=L($('wall-chain-open').hidden?'cDefenseDesktop':'cDefenseNext');
        $('place-legend').hidden=true; // the short coach copy already explains green
    }
    if(placing.kind==='tower')$('place-info').textContent=L('cDefenseTower');
}
$('defense-spot').onclick=()=>{if(!coachDefenseSpot())toast(L('cDefenseNoSpot'),true);};
$('defense-preview-auto').onclick=()=>openAutoWall(true);
// the coach's battle: a handful of spearmen walk out of the enemy keep towards his castle
const PRACTICE_DEFENSE_WAVES=3;
function alignTrainingWaveStatus(){
    const bottom=Math.round($('bar').getBoundingClientRect().bottom);
    if(bottom<1)return;
    document.body.style.setProperty('--classic-strip-top',`${bottom+5}px`);
    document.body.style.setProperty('--classic-strip-bottom',`${bottom+25}px`);
}

function paintTrainingWaveStatus(){
    if(!classicTraining())return;
    const neutral=entryPage.practice?L('entryTrainingFor',L(entryLabel(entryPage.practice))):L('trBadge');
    const text=tut.defRound&&tut.def===2?trainCopy('waveBadgeEnd'):tut.defNext?trainCopy('waveBadgeRest'):
        S.battle?.att===1&&tut.defRound?trainCopy('waveBadge').replace('$1',tut.defRound).replace('$2',PRACTICE_DEFENSE_WAVES):
        ['g11','g12'].includes(GOALS[goalI]?.key)?trainCopy('waveBadgeReady'):neutral;
    const el=$('trainbadge');if(el.textContent!==text)el.textContent=text;
}
function practiceDefensePrepared(){
    return !!(S.sides[0]?.keep?.alive&&storesOf(0,'barracks').length&&storesOf(0,'wall').length>=12&&[...PERIMETER_TOWERS].some(k=>storesOf(0,k).length)&&soldiersOf(0).filter(p=>!p.down&&!p.civilGuard&&!p.boarded).length>=2&&Object.values(tut.tr).reduce((a,b)=>a+b,0)>=2);
}
function practiceDefenseReady(){
    return !S.over&&!S.paused&&!placing&&!S.battle&&!document.querySelector('dialog[open]')&&practiceDefensePrepared();
}
function tutWave() {
    const classic=classicTraining(), k1=S.sides[1]?.keep,k0=S.sides[0]?.keep;
    if(classic&&(!practiceDefenseReady()||tut.defRound>=PRACTICE_DEFENSE_WAVES))return;
    if(!k1||!k0){tut.def=2;return;}
    const nWave=classic?(tut.defRound||0)+1:1;
    const dx=k0.x-k1.x,dz=k0.z-k1.z,d=Math.hypot(dx,dz)||1;
    let off=Math.min(d-14,46);
    while(off<d-14&&W.isWater(k0.x-dx/d*off,k0.z-dz/d*off))off+=4;
    const sx=k0.x-dx/d*off,sz=k0.z-dz/d*off;
    const edge=classic&&autoPerimeterJournal?.status==='finished'?autoPerimeterJournal.edge:null;
    const sealed=edge&&sealedInterior(edge,W.N),rim=edge&&new Set(edge.map(p=>W.idx(...p))),used=new Set();
    const site=(x,z)=>{const [i,j]=W.cellOf(x,z),k=W.idx(i,j);return W.inGrid(i,j)&&!(W.flags[k]&W.F_EDGE)&&!W.isWater(x,z)&&!solidAt(x,z)&&(!classic||(!sealed?.has(k)&&!rim?.has(k)&&!used.has(k)&&riverBank(x,z)===riverBank(k0.x,k0.z)));};
    const origins=[];
    for(let n=0;n<3+nWave*2;n++){
        const px=sx+(n%3)*1.6,pz=sz+Math.floor(n/3)*1.6;
        const p=ringFind(px,pz,classic?64:8,site)||(!classic?[sx,sz]:null);
        if(!p)return;origins.push(p);used.add(W.idx(...W.cellOf(...p)));
    }
    tut.def=1;tut.defRound=nWave;tut.defNext=0;tut.t=S.t;tut.men=[];if(classic)tut.allDef=false;
    for(let n=0;n<origins.length;n++){
        const [x,z]=origins[n];
        const p=addSoldier(1,n%5===4?'archer':'spear',x,z);
        p.order='attack';p.goalB=p.targetB=k0;walkTo(p,k0.x,k0.z);tut.men.push(p);
    }
    startBattle(1,tut.men.slice());
    if(!classic)setTimeout(cineOn,400);else paintTrainingWaveStatus();
    S.speed=1;$('speed').textContent=L('speed',1);
    toast(classic?trainCopy('waveNow').replace('$1',nWave).replace('$2',PRACTICE_DEFENSE_WAVES):L('tutFoe'),true);
}
function tutCheck() {
    if(tut.def!==1||S.paused||$('result').classList.contains('on'))return;
    if(classicTraining()){
        if(tut.defNext){
            if(S.t>=tut.defNext&&practiceDefenseReady())tutWave();
            return;
        }
        if(S.battle?.att===1&&S.t-tut.t>150)endBattle(0,true);
        return;
    }
    const left=tut.men.filter(p=>!p.dead&&p.hp>0);
    if(!left.length||S.t-tut.t>240){for(const p of left){p.hp=0;p.dead=true;if(p.fig)p.fig.visible=false;}tut.def=2;toast(L('tutWon'));floatBig('🛡️');tickGoal();}
}
function finishPracticeWave(B,winner,withdrawal=false){
    S.battle=null;tut.men=[];cineOff();
    for(const id of ['banner','bigfloat','toast','alert'])$(id).classList.remove('on');
    attackers=[];alertT=0;alignTrainingWaveStatus();
    for(const p of B.men)if(!p.dead)kill(p);
    const home=S.sides[0], defeated=winner!==0;
    // 24 Dec 2026: a wave beaten in the lesson is celebrated like any victory: the cry and the men cheering
    if(!defeated){playFactionVictory(0);cheer(0,6);floatBig(L('filmWin'));}
    if(defeated||tut.defRound>=PRACTICE_DEFENSE_WAVES){
        tut.def=2;tut.defNext=0;
        if(home.keep?.alive)home.keep.hp=Math.max(home.keep.hp,home.keep.maxHp*.5);
        if(home.lord){home.lord.down=false;home.lord.hp=Math.max(home.lord.hp,home.lord.maxHp*.5);}
        classicVoice.media?.pause();coachAim(null);$('coach-why').textContent='';
        const card=()=>{showResult(B,!defeated,false,{}, {},0);$('result').classList.add('practice-wave-result');
        $('res-h').textContent=trainCopy(defeated?'waveStopped':'waveFinished');
        $('res-p').textContent=trainCopy(defeated?'waveStoppedDetail':'waveFinishedDetail');
        $('res-lines').textContent='';$('res-taunt').textContent='';$('res-ads').textContent='';};
        if(defeated)card();else setTimeout(card,2600);   // the cheer is seen before the card covers it
    }else{
        tut.defNext=S.t+12;
        toast(trainCopy(withdrawal?'waveWithdrew':'waveRest'),true);
    }
    paintTrainingWaveStatus();
    saveGame(true,false);
}


// the big pointing hand: it finds the one thing to press next, says so, and nothing else works till then
const finger = document.createElement('div');
finger.id = 'cfinger'; finger.innerHTML = '<i></i><b></b>';
document.body.appendChild(finger);
let aimEl = null, coachOk = null;
let armyDemoToken=0,armyDemoRunning=false;
function demoArmyRow(){
    if(armyDemoRunning)return;
    const token=++armyDemoToken,rtl=getComputedStyle(menu).direction==='rtl',end=(rtl?-1:1)*Math.max(0,menu.scrollWidth-menu.clientWidth);
    let start=0,prior=menu.scrollLeft;armyDemoRunning=true;
    const passes=(t)=>{
        if(token!==armyDemoToken||!trainLock()||GOALS[goalI]?.key!=='g19'||tab!=='army'||document.hidden||$('pause').classList.contains('on')){armyDemoRunning=false;return;}
        if(!start)start=t;
        const elapsed=t-start,ease=x=>(1-Math.cos(Math.PI*Math.max(0,Math.min(1,x))))/2;
        let p=elapsed<260?prior*(1-ease(elapsed/260)):elapsed<1160?end*ease((elapsed-260)/900):elapsed<1460?end:end*(1-ease((elapsed-1460)/950));
        menu.scrollTo({left:p,behavior:'instant'});
        if(elapsed<2440){requestAnimationFrame(passes);return;}
        armyDemoRunning=false;tut.scrolled=true;menu.classList.remove('coach-swipe');tickGoal();saveGame(true,false);
    };
    menu.classList.add('coach-swipe');requestAnimationFrame(passes);
}

// Reveal each new early guide target once. Do not fight manual swipes on the same lesson.
let coachRowEntry='';
const coachRowContacts=new Set();
addEventListener('pointerdown',e=>{if(e.target.closest?.('#tabs,#menu'))coachRowContacts.add(e.pointerId);},true);
for(const k of ['pointerup','pointercancel','lostpointercapture'])addEventListener(k,e=>coachRowContacts.delete(e.pointerId),true);
addEventListener('blur',()=>coachRowContacts.clear());
function coachAim(el, text) {
    aimEl = el || null;
    if(resourceBarCueActive()&&el){el=bar.querySelector('[data-r=wood]')||bar;text=trainCopy('resourceBarPoint');}
    if (!el) { finger.style.display = 'none'; return; }
    let clipped=null;
    if (el.matches('#tabs button,#menu button')) {
        const row=el.parentElement,box=row.getBoundingClientRect();
        const earlyTab=el.matches('#tabs [data-c]')&&trainTabs();
        // 24 Dec 2026: the training's Automatic wall card sat off the end of the row and the hand vanished; the
        // row now slides once to show it, as it does for the early cards
        const earlyCard=(el.matches('#menu [data-k]')&&trainLock()&&!trainTabs()&&goalI<FIRST_WALL_GOAL)||(el.matches('#menu [data-auto-wall]')&&classicTraining());
        let r0=el.getBoundingClientRect();
        if((earlyTab||earlyCard)&&r0.width&&box.width){
            const key=earlyTab?`tour:${tut.tabs}:${box.width}`:`card:${goalI}:${tab}:${el.dataset.k||'auto-wall'}:${box.width}`;
            if(coachRowEntry!==key&&!coachRowContacts.size){
                coachRowEntry=key;
                const delta=r0.left<box.left-.5?r0.left-box.left:r0.right>box.right+.5?r0.right-box.right:0;
                if(delta){row.scrollBy({left:delta,behavior:'instant'});r0=el.getBoundingClientRect();}
            }
        }
        if(r0.left<box.left-.5||r0.right>box.right+.5){
            if(classicTraining()){
                const left=Math.max(r0.left,box.left),right=Math.min(r0.right,box.right);
                if(!(earlyTab||earlyCard)||right-left<2){finger.style.display='none';return;}
                clipped=[left,right];
            }else el.scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
        }
    }
    const r = el.getBoundingClientRect();
    if (!r.width) { finger.style.display = 'none'; return; }
    const low = r.top + r.height / 2 > innerHeight / 2;   // things low on the screen get the hand from above
    finger.style.display = 'flex';
    finger.className = low ? 'down' : 'up';
    finger.querySelector('i').textContent = low ? '👇' : '👆';
    finger.querySelector('b').textContent = text || L('cTap');
    // the hand sits exactly over the thing (never pushed onto its neighbour); only the words slide in from the edge
    const cx = Math.round(clipped?(clipped[0]+clipped[1])/2:r.left+r.width/2);
    finger.style.left = cx + 'px';
    const bub = finger.querySelector('b'), bw = bub.offsetWidth;
    bub.style.transform = `translateX(${Math.round(Math.min(0, innerWidth - 6 - (cx + bw / 2)) + Math.max(0, 6 - (cx - bw / 2)))}px)`;
    finger.style.top = Math.round(low ? r.top - 4 : r.bottom + 4) + 'px';
    if(PRIVATE_TEST_APP&&TRAIN&&!ADVISOR_TEST&&LANG==='ar'&&!classicVoice.welcome&&el.matches('button,[role=button],.item[data-k],.item[data-cmd],.item[data-train],.item[data-up]')&&!el.disabled&&
       (!text||text===L('cTap')||text===L('cPlace'))&&!(Number(el.dataset.coachReady)>performance.now())&&$('loading').style.display==='none'){
        const key=[goalI,el.id,el.dataset.c,el.dataset.k,el.dataset.cmd,el.dataset.fold,el.textContent.trim()].join('|');
        if(key!==classicVoice.arrow&&!muted&&!document.hidden&&(classicVoice.media?.paused??true)&&performance.now()-classicVoice.arrowAt>750){
            classicVoice.arrow=key;classicVoice.arrowAt=performance.now();playClassicLine('arrow');
        }
    }
}
function classicCue(key,detail=false,replay=false){
    if(!classicTraining()||!key||DEFENCE_LESSONS.has(key)||classicVoice.welcome||muted||document.hidden||$('loading').style.display!=='none')return;
    const channel=detail?'arrow':'lesson', signature=LANG+':'+key;
    if(!replay&&(classicVoice[channel]===signature||classicSpeaking()))return;
    if(detail&&!replay&&!classicVoice.media?.paused&&classicVoice.media?.src.includes('/classic/')&&!/\/(troop-|wall-)/.test(classicVoice.media.src))return;
    classicVoice[channel]=signature;if(!detail)classicVoice.arrow='';
    const clip=LANG==='ar'&&!detail&&GOALS.some(g=>g.key===key)?`classic/${key}`:`classic/${LANG}/${key}`;
    playClassicLine(clip);
}
// Use the real price. Assistance remains strictly inside the isolated Classic lesson.
let resourceCoach=null,resourceBarCueEnd=0;
function resourceBarCueActive(){
    return resourceBarCueEnd>performance.now()&&coachOn&&!classicVoice.welcome&&GOALS[goalI]?.key==='g1';
}
function showResourceBarCue(){
    if(!trainLock()||GOALS[goalI]?.key!=='g1'||tut.resourceBarExplained||classicVoice.welcome||$('loading').style.display!=='none')return;
    tut.resourceBarExplained=true;resourceBarCueEnd=performance.now()+(LANG==='ar'&&!muted?12400:5800);
    if(LANG==='ar'&&!muted)playClassicLine('classic/ar/resource-bar-once',()=>{resourceBarCueEnd=0;});
    saveGame(true,false);
}

const lessonTargetId=t=>[goalI,t.id,t.dataset.k,t.dataset.train,t.dataset.up,t.id==='place-ok'?placing?.kind:''].join('|');
function lessonReserved(side,key){
    const c=resourceCoach;
    // Workshops must not take materials already promised to the current Training action.
    return side===0&&c?.ready&&trainLock()&&c.goal===goalI&&(c.placement===placing||!c.placement&&c.kind===placing?.kind)&&c.tab===tab?(c.cost[key]||0):0;
}
const coachWallet=k=>k==='glory'?S.glory||0:S.sides[0].res[k]||0;
function classicExtra(key){if(LANG==='ar'&&extraClassicVoice.has(key)&&!muted&&!document.hidden){
    if(classicVoice.welcome){classicVoice.afterGreeting={key,goal:goalI,tab};return;}
    playClassicLine(`classic/ar/${key}`);
}}
function waitForLessonCost(target,cost,why,replay=false,rerender=null){
    if(!trainLock()||!target||!cost)return false;
    const short=Object.entries(cost).filter(([k,n])=>coachWallet(k)<n);
    const building=target.matches('[data-k],#place-ok');
    if(tut.resourceLessonDone){
        if(!building&&short.length){for(const [k,n] of short){if(k==='glory')S.glory=n;else S.sides[0].res[k]=n;}refreshBar();rerender?.();return true;}
        return false;
    }
    const id=lessonTargetId(target);
    const current=resourceCoach;
    if(current?.goal===goalI&&current.tab===tab&&!current.placement&&target.id==='place-ok'&&current.kind===placing?.kind){current.placement=placing;current.id=id;}
    if(current?.id===id&&current.placement===placing&&current.tab===tab){current.cost={...cost};if(!short.length){current.ready=true;tut.resourceLessonDone=true;saveGame(true,false);}}
    if(!short.length)return false;
    coachOk=null;
    const now=performance.now(),key=short.map(([k])=>k).join(',');
    if(resourceCoach?.id!==id||resourceCoach.placement!==placing||resourceCoach.tab!==tab)resourceCoach={id,key,goal:goalI,tab,placement:placing,kind:target.dataset.k||placing?.kind,cost:{...cost},first:now,last:now,voiceUntil:0,spoken:new Set()};
    const state=resourceCoach;state.key=key;
    const canSpeak=LANG==='ar'&&!muted&&!document.hidden;
    const heard=k=>state.spoken.has(k)||state.announced===true;
    const naming=short.filter(([k])=>canSpeak&&extraClassicVoice.has(`wait-${k}`));
    const next=state.spoken.size?null:naming.find(([k])=>!heard(k));
    const [k,n]=next||naming[0]||short[0];
    const missing=short.map(([r,v])=>`${r==='glory'?(AE('المجد','Glory')):rn(r)}: ${Math.max(0,Math.ceil(v-coachWallet(r)))}`).join(' · ');
    const previewHint={ar:'تقدر تعاين المبنى دلوقتي. للبناء ناقص: $1.',en:'You can preview now. To build, you still need: $1.',fr:'Vous pouvez voir le bâtiment. Pour construire, il manque : $1.',zh:'现在可以预览。建造还需要：$1。',ja:'今すぐプレビューできます。建設に必要：$1。',id:'Pratinjau bisa dibuka sekarang. Untuk membangun, masih perlu: $1.'};
    why.textContent=(building?(previewHint[LANG]||previewHint.en):trainCopy('resourceWait')).replace('$1',missing);
    if(next)state.spoken.add(k); // The concept was taught at Woodcutter. Keep only live shortage text here.
    const counter=bar.querySelector(`[data-r="${k}"]`)||(TROOPS[target.dataset.train]?.weapon?bar.querySelector('[data-r="arms"]'):null);
    coachAim(counter||null,L('cWaitRes',n));
    // The first building shortage has a visual resource hint, but its help no longer waits for speech.
    // Keep the legacy pacing for non-building lessons and preserve real costs until help arrives.
    if(now>=Math.max(state.first+720,!building&&canSpeak?state.voiceUntil:0)&&now-state.last>=240){
        state.last=now;
        for(const [r,v] of short){if(r==='glory')S.glory=v;else S.sides[0].res[r]=v;}
        state.ready=true;tut.resourceLessonDone=true;
        refreshBar();rerender?.();if(building)menu.querySelectorAll('[data-k]').forEach(b=>{const d=DEF[b.dataset.k];if(d)b.classList.toggle('poor',!canBuild(d.cost));});else fillMenu();saveGame(true,false);
    }
    return true;
}
function lessonTargetReady(target,why,explain){
    if(!target||target.disabled||target.classList.contains('poor')){coachOk=null;coachAim(null);return false;}
    if(resourceCoach?.id===lessonTargetId(target)&&resourceCoach.placement===placing&&resourceCoach.tab===tab&&!resourceCoach.announced){
        const name=target.querySelector('span')?.textContent.trim()||target.textContent.trim();
        resourceCoach.announced=true;resourceCoach.ready=true;const label=trainCopy('resourceReady').replace('$1',name);
        why.textContent=label;target.dataset.coachReadyText=label;target.dataset.coachReady=String(performance.now()+3300);
        coachOk=target;coachAim(target,trainCopy('tapName').replace('{0}',name));return true;
    }
    if(Number(target.dataset.coachReady)>performance.now()){why.textContent=target.dataset.coachReadyText;coachOk=target;coachAim(target,trainCopy('tapName').replace('{0}',target.querySelector('span')?.textContent.trim()||target.textContent.trim()));return true;}
    if(resourceCoach?.id!==lessonTargetId(target)||resourceCoach?.placement!==placing||resourceCoach?.tab!==tab)resourceCoach=null;
    why.textContent=explain;return false;
}
// Once a real wall is present, this is just a recap, not a second building task.
let wallReviewClock=null;
function manualWallLesson(why){
    if(manualWallBase===null)manualWallBase=count('wall');
    { const r=S.sides[0].res; for(const [k,v] of Object.entries(DEF.wall.cost||{}))if((r[k]||0)<v*8)r[k]=v*8; }   // enough for a few pieces
    if(count('wall')>manualWallBase){tut.wallManualSeen=true;manualWallBase=null;why.textContent='';tickGoal();saveGame(true,false);return;}
    $('coach-defense-extras').hidden=true;
    const skip=$('coach-defer');skip.hidden=false;skip.toggleAttribute('data-wall-next',!placing);skip.textContent=trainCopy('wallNextLesson');
    if(placing?.kind==='wall'){
        // the lesson's first manual piece starts somewhere it can be built: when the spot after the last wall is
        // blocked (rocks, trees, a building), it turns and slides the short piece until Build here is allowed
        if(!placing.lessonFreed){placing.lessonFreed=true;lessonFreeWall();}
        const t=trainCopy('wallManualPlace');if(why.textContent!==t)why.textContent=t;coachAim($('place-ok'),L('buildHere'));return;
    }
    const t=trainCopy('wallManualIntro');if(why.textContent!==t)why.textContent=t;
    if(tab!=='castle'){coachAim(tabs.querySelector('[data-c="castle"]'),bookText('القلعة','Castle'));return;}
    const card=menu.querySelector('[data-k="wall"]');if(card)coachAim(card,card.querySelector('span')?.textContent||'');
}
let manualWallBase=null;
function lessonFreeWall(){
    const ok=()=>!$('place-ok').disabled;
    refreshGhost();if(ok())return true;
    for(let n=0;n<6&&!ok();n++)wallNudge('shorter');
    for(let t=0;t<4&&!ok();t++)wallNudge('turn');
    const back={up:'down',down:'up',left:'right',right:'left'};
    for(let r=1;r<=8&&!ok();r++)for(const m of ['up','down','left','right']){
        for(let k=0;k<r;k++)wallNudge(m);
        if(ok())return true;
        for(let k=0;k<r;k++)wallNudge(back[m]);
    }
    return ok();
}
const wallRecapPending=()=>trainLock()&&GOALS[goalI]?.key==='g9'&&wallLessonBuilt()&&!tut.wallManualSeen;
// after the automatic wall: gate, tower on the wall, then the mangonel (normal and the heavy tower)
const DEFENSE_TOUR=['defenseTourGate','defenseTourTower','defenseTourMangonel','defenseTourSiegeTowers','defenseTourBridge'];
const defenseTourActive=()=>wallRecapPending()&&tut.defenseTour>0&&tut.defenseTour<=DEFENSE_TOUR.length;
function paintDefenseTour(){
    const step=Math.max(1,Math.min(DEFENSE_TOUR.length,tut.defenseTour||1));
    const why=$('coach-why');const text=trainCopy(DEFENSE_TOUR[step-1]);
    if(why.textContent!==text)why.textContent=text;
    const next=$('coach-defer');next.hidden=false;next.setAttribute('data-wall-next','');
    next.textContent=trainCopy(step<DEFENSE_TOUR.length?'defenseNext':'defenseDone');
    $('coach-show').hidden=true;$('coach-defense-extras').hidden=true;coachOk=null;coachAim(null);
}
function defenseTourNext(){
    if(!wallRecapPending())return;
    const step=tut.defenseTour||0;
    if(step<DEFENSE_TOUR.length){tut.defenseTour=step+1;paintDefenseTour();saveGame(true,false);return;}
    tut.wallAutoExplained=true;tut.wallManualSeen=true;manualWallBase=null;wallReviewClock=null;classicVoice.lesson='';
    if(placing?.kind==='wall')cancelPlace();
    $('coach-defer').removeAttribute('data-wall-next');$('coach-why').textContent='';
    tickGoal();coachTick();saveGame(true,false);
}
function reviewCompletedWall(why){
    const now=performance.now(), r=wallReviewClock||(wallReviewClock={last:now,shown:0,spoken:false});
    r.shown+=Math.min(350,Math.max(0,now-r.last));r.last=now;
    const recap=trainCopy('wallAutoWrap');
    if(why.textContent!==recap)why.textContent=recap;
    if(!r.spoken){
        r.spoken=true;
        if(LANG==='ar')playClassicLine('classic/ar/wall-autowrap-short');   // only «the wall is built»: the manual wall comes next now
    }
    $('coach-show').hidden=$('coach-defense-extras').hidden=true;
    const next=$('coach-defer');next.hidden=false;next.setAttribute('data-wall-next','');next.textContent=trainCopy('wallNextLesson');coachOk=null;coachAim(null);
    tut.wallAutoExplained=true;wallReviewClock=null;classicVoice.lesson='';why.textContent='';
    tickGoal();saveGame(true,false);
}
function coachTick(replay=false) {
    paintTrainingWaveStatus();syncClassicVoiceControl();
    if (appBackgrounded || !coachOn || goalI >= GOALS.length||$('training-deferred').open) { coachAim(null); return; }
    if(!S.sides[0])return;
    tutCheck();
    // the lesson castle never starves while he is learning
    { const r = S.sides[0].res; if (FOODS.reduce((t, f) => t + (r[f] || 0), 0) < 8) r.bread = (r.bread || 0) + 12; }
    const hidden = ['pause', 'result'].some(id => { const e = $(id); return e && e.classList.contains('on'); });
    if (hidden || S.raid || S.qb || (document.getElementById('auto-perimeter-dialog')?.open||$('training-defense-detail').open)) { coachAim(null); return; }
    const go = GOALS[goalI];if(!go){coachAim(null);return;}
    if(defenseTourActive()){paintDefenseTour();return;}
    if(trainLock()&&go.key==='g9'&&wallLessonBuilt()&&!tut.wallAutoExplained&&!placing?.trainingCatapult){reviewCompletedWall($('coach-why'));return;}
    if(trainLock()&&go.key==='g9'&&wallLessonBuilt()&&tut.wallAutoExplained&&!tut.wallManualSeen&&!placing?.trainingCatapult){manualWallLesson($('coach-why'));return;}
    wallReviewClock=null;
    $('coach-defense-extras').hidden=!(classicTraining()&&go.key==='g9'&&tut.wallAutoSeen);
    if($('training-defense-detail').open){coachAim(null);return;}
    const needsBarracks=classicTraining()&&go.troops&&!has('barracks')&&go.key!=='g8';
    const gt = needsBarracks?'arms':goTab(go), gk = needsBarracks?'barracks':goKind(go);
    coachOk = null;
    const why = $('coach-why');
    if(trainTabs()){
        const tour=CASTLE_TABS[tut.tabs];
        why.textContent=(trainCopy('tab-'+tour)||lessonCopy('tabs'))+(tour==='res'?' '+trainCopy('resourceBar'):'');
        bar.classList.toggle('coach-resources',tour==='res');classicCue('tabs',false,replay);
        const target=tabs.querySelector(`[data-c="${CASTLE_TABS[tut.tabs]}"]`);
        forcedTarget(target);return;
    }
    showResourceBarCue();
    bar.classList.toggle('coach-resources',resourceBarCueActive());
    const cue=classicTraining()?trainingCue(go):go.key;
    if(resourceCoach&&!resourceCoach.id.startsWith(`${goalI}|`))resourceCoach=null;
    if(!replay&&!(classicTraining()&&['g11','g12'].includes(go.key)&&!S.battle)&&go.key!=='g10b'&&go.key!=='g9'&&go.key!=='g23'&&!resourceCoach)classicCue(cue);
    const explain=()=>resourceBarCueActive()?trainCopy('resourceBarOnce'):classicTraining()?(go.key==='g9'&&!tut.wallAutoSeen?trainCopy(performance.now()<wallWaysUntil?'wallTwoWays':'autoFirst'):lessonCopy(cue)):L(go.key.replace(/^g/,'gw'));
    const towerChoice=$('defensive-tower-chooser');
    if(classicTraining()&&go.key==='g23'&&!placing&&tab==='castle'){
        if(!guidedResourceSite('shipyard')){why.textContent=trainCopy('shipyardUnavailable');coachAim(null);return;}
        if(!resourceCoach&&(replay||classicVoice.lesson!=='shipyard-lesson')){classicVoice.lesson='shipyard-lesson';classicExtra('shipyard-lesson');}
    }
    if(go.key==='g22'&&$('civil-guard').open){why.textContent=explain();coachAim(null);return;}
    if(towerChoice.open){const opt=PERIMETER_TOWERS.has(gk)&&trainLock()?towerChoice.querySelector(`[data-tower="${gk}"]`):null;if(opt){why.textContent=explain();forcedTarget(opt);}else coachAim(null);return;}
    if(classicTraining()&&go.key==='g9'&&autoPerimeterJournal?.status==='active'){
        const {cursor,ops}=autoPerimeterJournal;
        why.textContent=`${trainCopy('perimeterActive')} (${cursor}/${ops.length})${autoStatus?' '+autoStatus:''}`;
        if(placing){placing.waitingForAutoWall=true;$('place-ok').disabled=true;}
        $('coach-defense-extras').hidden=true;coachOk=menu.querySelector('[data-auto-wall]');coachAim(null);return;
    }
    if(placing?.waitingForAutoWall){delete placing.waitingForAutoWall;refreshGhost();}
    if(classicTraining()&&go.key==='g9'&&!placing&&tab==='castle'){
        if(!tut.wallAutoSeen&&trainingAutoWall()){
            why.textContent=trainCopy(performance.now()<wallWaysUntil?'wallTwoWays':'autoFirst');forcedTarget(menu.querySelector('[data-auto-wall]'));
            if(replay||classicVoice.lesson!=='wall-auto-open'){classicVoice.lesson='wall-auto-open';classicExtra('wall-auto-open');}return;
        }
        if(tut.wallAutoSeen&&gk==='wall'){
            why.textContent=trainCopy('manualAfterAuto');const wall=menu.querySelector('[data-k="wall"]');
            if(replay||classicVoice.lesson!=='wall-manual-next'){classicVoice.lesson='wall-manual-next';classicExtra('wall-manual-next');}
            if(!waitForLessonCost(wall,DEF.wall.cost,why,replay)&&!lessonTargetReady(wall,why,trainCopy('manualAfterAuto'))&&wall&&!wall.disabled&&!wall.classList.contains('poor'))forcedTarget(wall);return;
        }
    }
    if(replay&&!resourceBarCueActive()&&(!placing||cue==='placement-guide')&&!go.troops&&!resourceCoach&&go.key!=='g9'&&go.key!=='g23')classicCue(cue,false,true);
    // 1. he is placing a building: move it, then "build here"
    // enough walls: the endless wall drawing stops and the lesson moves on (to the tower)
    if (placing?.chain && !classicTraining()) { if(go.key==='g9')why.textContent=L('cDefenseChain');coachAim(null);return; }
    if (!classicTraining() && go.key!=='g9' && placing && !placing.moving && gk && placing.kind !== gk && (DEF[placing.kind].line || !placing.pinned)) { cancelPlace(); return; }
    if (placing) {
        const line = DEF[placing.kind] && DEF[placing.kind].line;
        if(placing.trainingCatapult){
            const btn=$('place-ok'),guide=lessonCopy('catapult-placement');why.textContent=guide;
            if(replay)classicExtra('catapult-placement');
            if(!waitForLessonCost(btn,DEF.mangonel.cost,why,replay,refreshGhost)&&!lessonTargetReady(btn,why,guide)&&!btn.disabled)forcedTarget(btn);
            return;
        }
        // An out-of-order preview belongs to the player. Do not fund it, cancel it, or push the hand away.
        if(classicTraining()&&!placing.moving&&placing.kind!==gk&&!(go.key==='g9'&&PERIMETER_TOWERS.has(placing.kind))){
            const b=$('place-ok');coachAim(b.disabled?null:b,L('cPlace'));return;
        }
        if (go.key==='g9'&&!classicTraining()) { why.textContent=L('gw9'); coachAim(null); paintDefenseGuide(); return; }
        if(go.key==='g9'){
            const detail=PERIMETER_TOWERS.has(placing.kind)?'wall-tower':placing.chain?(placing.chain.gateOn?'wall-gate':'wall-chain'):'wall-editor';
            const guide=placing.kind==='wall'?lessonCopy(detail):explain();
            if(why.textContent!==guide)why.textContent=guide;
            paintDefenseGuide();
            const btn=$('place-ok'),size=placing.spots?.length||1;
            const c=placing.chain,gate=c&&gateChainPlan(c,wallChainPlan(c));
            const def=gate&&!gate.pending?DEF.gate:DEF[placing.kind],factor=gate&&!gate.pending?1:size;
            if(waitForLessonCost(btn,Object.fromEntries(Object.entries(def.cost).map(([k,n])=>[k,n*factor])),why,replay,()=>c?refreshWallChain():refreshGhost()))return;
            const hint=!btn.disabled?btn:!$('defense-spot').hidden?$('defense-spot'):null;
            if(!lessonTargetReady(btn,why,guide))forcedTarget(hint);
            if(replay)classicCue(PERIMETER_TOWERS.has(placing.kind)?'wall-tower':c?(c.gateOn?'wall-gate':'wall-chain'):'wall-editor',true,true);
            return;
        }
        if (line && !placing.pinned) { coachAim($('place-hint'), L(placing.wallStart ? 'cWallEnd' : 'cWallStart')); return; }
        // Placement may be blocked for location or resources; never point to a disabled Build button.
        if(trainLock()){
            const btn=$('place-ok'),n=Math.max(1,(placing.ghosts||[]).length),cost=Object.fromEntries(Object.entries(DEF[placing.kind].cost).map(([k,v])=>[k,v*n]));
            if(waitForLessonCost(btn,cost,why,replay,()=>refreshGhost()))return;
            if(lessonTargetReady(btn,why,explain()))return;
            if(btn.disabled){why.textContent=explain();coachAim(null);return;}
        }
        let shortage=false;
        if (!practiceBuildFree()&&$('place-ok').disabled && (placing.cells || []).length !== -1) {
            const r = S.sides[0].res, n = Math.max(1, (placing.ghosts || []).length), c = DEF[placing.kind].cost;
            let short = false;
            for (const [k, v] of Object.entries(c)) if ((r[k] || 0) < v * n) { r[k] = Math.min(v * n, (r[k] || 0) + Math.max(1, Math.ceil(v * n / 12))); short = true; }
            if (short) { shortage=true;refreshBar(); refreshGhost(); }
        }
        why.textContent=explain()+(shortage?' '+trainCopy('resourceBar'):'');
        coachAim($('place-ok'), L(line ? 'cTap' : 'cPlace')); return;
    }
    if(classicTraining()&&['g11','g12'].includes(go.key)&&!S.battle){why.textContent=tut.defNext&&practiceDefensePrepared()?trainCopy('waveRest'):trainCopy('waveNeeds');coachAim(null);return;}
    if (go.wait) {
        why.textContent = classicTraining()&&tut.defNext?trainCopy('waveRest'):explain();
        const ad = $('alert-def');
        if (ad && ad.offsetParent && !tut.allDef) { coachOk = ad; coachAim(ad, L('cDefAll')); return; }
        coachAim(null); return;
    }
    // 2. the right tab first
    if (tab !== gt || $('dock').classList.contains('min')) {
        const b = tabs.querySelector(`[data-c="${gt}"]`);
        if ($('dock').classList.contains('min')) { coachAim(tabs.querySelector('[data-fold]'), L('cTap')); return; }
        why.textContent = explain();
        forcedTarget(b); return;
    }
    // 3. the card: an order, a troop to train, or a building
    let card = null, need = null;
    if(classicTraining()&&go.key==='g10b'){
        if(tut.finalPointAt===undefined||replay){
            // Switch at the start of the return sentence in each recording, after the optional attack cue.
            tut.finalPointAt=performance.now()+(muted?2700:({ar:6150,en:6500,fr:6900,zh:6000,ja:7450,id:6700}[LANG]||6500));
            classicCue('return-advice',false,true);
        }
        if(performance.now()<tut.finalPointAt){
            const attack=menu.querySelector('[data-cmd="attack"]');why.textContent=trainCopy('attackOptional');forcedTarget(attack);return;
        }
        why.textContent=explain();forcedTarget(menu.querySelector('[data-cmd="home"]'));return;
    }
    if (go.cmd) card = menu.querySelector(`[data-cmd="${goCmd(go)}"]`);
    else if (go.up) {
        // the first upgrade he can learn; glory and materials come up quickly in the lesson
        card = menu.querySelector('[data-up]:not(.locked)');
        const key = card && card.dataset.up, c = key && upCost(S.lv[key] || 1);
        if (c&&trainLock()&&waitForLessonCost(card,{glory:c.glory,...c.res},why,replay,()=>{menu.dataset.sig='';fillMenu();}))return;
        if (c && (S.glory < c.glory || !canAfford(0, c.res))) {
            S.glory = Math.min(c.glory, S.glory + Math.max(1, Math.ceil(c.glory / 8)));
            const r = S.sides[0].res; for (const [k, v] of Object.entries(c.res)) if ((r[k] || 0) < v) r[k] = Math.min(v, (r[k] || 0) + Math.max(1, Math.ceil(v / 8)));
            refreshBar(); menu.dataset.sig = ''; fillMenu(); card = menu.querySelector(`[data-up="${key}"]`);
            why.textContent = explain(); coachOk = card;
            const g = bar.querySelector('[data-r="glory"]'); coachAim(g || card, L('cGlory')); return;
        }
    }
    else if (go.swipe) {
        // Demonstrate both directions, then advance without requiring the player to copy the gesture.
        if(classicTraining()){why.textContent=trainCopy('swipeDemo');coachAim(menu,trainCopy('swipeDemo'));demoArmyRow();return;}
        if (!tut.swipeT) tut.swipeT = S.t;
        if (!classicTraining()&&S.t - tut.swipeT > 12) { tut.scrolled = true; setTimeout(tickGoal, 30); }
        why.textContent = explain(); coachAim(menu, L('cSwipe')); return;
    }
    else if (go.troops && has('barracks') && go.troops().length) {
        const t = go.troops()[0], tr = TROOPS[t];
        if(trainLock())fillMenu();  // construction can finish without a stock change; re-evaluate the actual troop card
        card = menu.querySelector(`[data-train="${t}"]`);
        if(classicTraining()&&replay)classicCue(`troop-${t}`,true,true);
        need=card?(tr.cost||{[tr.weapon]:1}):null;
        const progress=`${(tut.tr[t]||0)+1}/${t==='spear'||TUT_TROOPS.includes(t)?2:1}`;
        tut.troopWhy = classicTraining()?`${lessonCopy('troop-'+t)} (${progress})`:L('cTroop', tn(t), L('ti_' + t), (tut.tr[t] || 0) + 1, t === 'spear' || TUT_TROOPS.includes(t) ? 2 : 1);
        const sd0 = S.sides[0], fire = sd0.fire || sd0.keep;
        if (!S.people.some(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving) && S.t - (tut.lastMan || -9) > 3) { tut.lastMan = S.t; addPerson(0, 'peasant', fire.x + 1, fire.z + 1); fillMenu();card=menu.querySelector(`[data-train="${t}"]`); }
    }
    else if (gk) { card = menu.querySelector(PERIMETER_TOWERS.has(gk)?`[data-k="${gk}"],[data-tower-chooser]`:`[data-k="${gk}"]`); if(card&&card.dataset.k)need=DEF[gk].cost; }
    coachOk = card;
    if (!card && go.cmd === 'pin') { why.textContent = L('cClimbing'); coachAim($('coach-why'), L('cWaitClimb')); return; }
    if (!card) { coachAim(null); return; }
    if(trainLock()){
        if(waitForLessonCost(card,need,why,replay,()=>{peekMenu();if(card.dataset.train)fillMenu();}))return;
        if(lessonTargetReady(card,why,card.dataset.train&&tut.troopWhy?tut.troopWhy:explain()))return;
        if(card.disabled||card.classList.contains('poor')){why.textContent=card.querySelector('.miss')?.textContent||explain();return;}
    }
    if (need && !(practiceBuildFree()&&card.dataset.k)) {
        // not enough yet: show him the number up top that has to grow, and tell him to wait for it
        const r = S.sides[0].res;
        const miss = Object.entries(need).find(([k, v]) => (r[k] || 0) < v);
        if (miss) {
            const [k, v] = miss;
            const name = rn(k);
            // in the lesson nobody waits long: the number up top climbs to the price in about three seconds while he
            // watches it, and the coach says where it comes from: the workshop he built for it
            r[k] = Math.min(v, (r[k] || 0) + Math.max(1, Math.ceil(v / 12)));
            const from = OUT_OF[k] || Object.keys(DEF).find(d => DEF[d].out === k);
            why.textContent = (classicTraining()?trainCopy('resourceBar')+' ':'')+L('cNoRes', name, v, Math.floor(r[k] || 0)) + (from && has(from) ? ' ' + L('cFrom', name, bn(from)) : '');
            refreshBar();
            const span = bar.querySelector(`[data-r="${k}"]`) || bar.querySelector('[data-r="arms"]');
            coachAim(span || card, L('cWaitRes', v)); return;
        }
    }
    const troop=card.dataset.train;
    why.textContent = troop&&tut.troopWhy ? tut.troopWhy : explain();
    if(troop&&classicTraining())classicCue(`troop-${troop}`,true,replay);
    coachAim(card,classicTraining()?(troop?trainCopy('tapName').replace('{0}',tn(troop)):card.querySelector('span')?.textContent||card.textContent.trim()):L('cTap'));
}
setInterval(coachTick, 250);
// while the coach teaches, the bottom bar and the top buttons only answer the one thing the hand points at
const COACH_LOCK = '#tabs, #menu, #tools, #goal, #lcol .row, #selbar';
function coachGate(e) {
    if (!coachOn || classicTraining() || S.raid || S.qb || GOALS[goalI]?.key==='g9') return;
    const t = e.target.closest && e.target.closest('button, .item');
    if (!t || !t.closest(COACH_LOCK)) return;
    if (aimEl && (t === aimEl || t.contains(aimEl) || aimEl.contains(t))) return;
    if (coachOk && coachOk.isConnected && (t === coachOk || coachOk.contains(t))) return;
    if (t.dataset.cmd==='guard' || ['mute', 'pausebtn', 'setbtn'].includes(t.id)) return;   // sound, pause (new training, leave) and settings always work
    if (menu.contains(t) && !tabs.contains(t) && e.type === 'pointerdown') return;   // let the row scroll
    e.stopPropagation(); e.preventDefault();
    if (e.type === 'click') { toast(L('cFollow'), true); finger.classList.remove('shake'); void finger.offsetWidth; finger.classList.add('shake'); }
}
function allowedTrainingAction(t){
    if(!t)return false;
    if(t.matches('#coach-show,#coach-skip,#coach-voice-skip,#coach-defer,#coach-deferred,#training-deferred-close,#training-deferred [data-deferred],#mute,#pausebtn,#p-resume,#pause-top-x,#p-exit,#p-mode-entry,#entry-skip,#res-go'))return true;
    const id=el=>el?.matches?.('button')?[el.id,el.dataset.c,el.dataset.k,el.dataset.cmd,el.dataset.train,el.dataset.up,el.dataset.tower,el.hasAttribute('data-tower-chooser'),el.hasAttribute('data-fold')].join('~'):null;
    if(t.matches('#defensive-tower-x'))return true;
    if(t.closest('#training-defense-detail[open]')||t.closest('#coach-defense-extras:not([hidden])'))return GOALS[goalI]?.key==='g9';
    if(t.disabled)return false;
    // The current lesson is a suggestion when browsing. A poor card can still open a preview;
    // the existing Build control remains subject to real stock, valid tiles, and wall rules.
    if(t.matches('#tabs [data-c],#tabs [data-fold]'))return true;
    if(t.matches('#menu [data-auto-wall]'))return trainingAutoWall();
    const defense=t.matches('#menu [data-k=wall],#menu [data-k=gate],#menu [data-tower-chooser]')||t.closest('#defensive-tower-chooser[open]');
    if(defense&&trainingAutoWall()&&(!tut.wallAutoSeen||autoPerimeterJournal?.status==='active'))return false;
    if(t.matches('#menu [data-k],#menu [data-tower-chooser]'))return true;
    if(t.closest('#defensive-tower-chooser[open]'))return PERIMETER_TOWERS.has(t.dataset.tower);
    if(t.classList.contains('poor'))return false;
    if(['g11','g12'].includes(GOALS[goalI]?.key)&&!S.battle&&!practiceDefensePrepared()){
        if(t.matches('#menu [data-train]'))return true;
    }
    if(t.closest('#civil-guard')&&GOALS[goalI]?.key==='g22')return t.matches('#guard-close,#guard-top-x,#guard-assign,[data-amount]');
    if(t.closest('#auto-perimeter-dialog[open]'))return GOALS[goalI]?.key==='g9'&&t.matches('#ap-close,[data-ap]');
    if(placing&&t.closest('#place')){
        if(t.id==='place-ok'&&autoPerimeterJournal?.status==='active')return false;
        return t.matches('#place-ok,#place-no,#place-top-x,#suggested-site,#defense-spot,#defense-preview-auto,#wall-chain-open,[data-wn],[data-chain],[data-chain-dir],#wall-turn');
    }
    const tk=id(t);return !!tk&&(t===aimEl||t===coachOk||tk!=='~~~~~~~false~false'&&(tk===id(aimEl)||tk===id(coachOk)));
}
addEventListener('click',e=>{
    if(!trainLock()||e.target.closest('#intro,#loading'))return;
    if(allowedTrainingAction(e.target.closest('button'))||e.target===guardAmount&&GOALS[goalI]?.key==='g22'||e.target===cv||e.target.closest('#auto-perimeter-dialog #ap-tower-type'))return;
    e.stopImmediatePropagation();e.preventDefault();
    const blocked=e.target.closest('button');
    if(blocked?.matches('#menu [data-k=wall],#menu [data-k=gate],#menu [data-tower-chooser]')&&trainingAutoWall()){explainWallWays();return;}
    if(blocked)toast(L('cFollow'),true);
},true);
// 24 Dec 2026: a tap on Wall before the automatic perimeter explains the two ways to build a wall (it stays on the
// card, it is not a toast that flashes away) and slides the Automatic card into view under the hand
let wallWaysUntil=0;
function explainWallWays(){
    wallWaysUntil=performance.now()+12000;
    $('coach-why').textContent=trainCopy('wallTwoWays');
    const auto=menu.querySelector('[data-auto-wall]');
    if(auto){auto.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});auto.classList.add('flash');setTimeout(()=>auto.classList.remove('flash'),1600);coachAim(auto,trainCopy('perimeterButton'));}
}
addEventListener('pointerdown',e=>{
    if(!trainLock()||e.target.closest('#intro,#loading')||e.target.closest('#menu,#tabs,#place'))return;
    if(e.target===cv&&(placing||trainingBuildPan()))return;
    // 24 Dec 2026: in a training battle the screen was locked (no pan, no zoom) while the camera moved in; now the
    // map answers his fingers whenever there is fighting or the lesson is about the army, not about a building card
    if(e.target===cv&&(S.battle||cine||['g11','g12','g13','g14','g15','g16','g22','g10b'].includes(GOALS[goalI]?.key)||goalI>=GOALS.length))return;
    const t=e.target.closest('button');
    if(allowedTrainingAction(t))return;
    if(e.target===cv||t||e.target.closest('#mini,#bar')){e.stopImmediatePropagation();e.preventDefault();}
},true);
addEventListener('click', coachGate, true);
menu.addEventListener('scroll', () => { if (coachOn && !classicTraining() && GOALS[goalI]?.swipe && tut.swipeT!==undefined && S.t - tut.swipeT > 0.5) { tut.scrolled = true; setTimeout(tickGoal, 30); } }, { passive: true });
window.__coach = { aim: () => aimEl, step: () => GOALS[goalI] && GOALS[goalI].key, on: () => coachOn, tut };


// ---------------------------------------------------------------- battles
// Every wave, and every assault he sends, is a battle with a result. Nobody's game ends: the side
// that loses is looted, its keep left burning, and it rebuilds. Wins bring glory for upgrades.
// An order to march is not combat. Until hostile damage lands, a recall cancels the draft.
function supportsAssaultCancellation(){return PRIVATE_TEST_APP&&!STORY&&!S.qb&&!S.raid&&!PEACE&&!RESERVE_ONLY;}
function cancelPendingAssault(b){
    if(S.battle!==b||!b.pending)return false;
    b.canceled=true;S.battle=null;rally=null;cineOff();
    toast(L('aAttackCanceled'));savePlayerIntentSoon();return true;
}
function startBattle(side,men,pending=false) {
    if(S.battle)return;
    const b=S.battle={n:S.battleN+1,att:side,men:men.slice(),t:S.t,kills:0,pending};
    if(groundCastleAssault()&&S.sides[1]?.keep)b.claim=castleCourt(S.sides[1].keep,1);
    if(!pending&&!ADVISOR_TEST)announceBattle(b);
}
function announceBattle(b){
    const side=b.att,men=b.men, wasPending=b.pending;
    b.pending=false;b.t=S.t;S.battleN=b.n;
    battleStartWall=performance.now();
    renderProbe('START',[performance.now(), S.t, S.battle.n, side, men.length, cam.tx, cam.tz, cam.dist]);
    setTimeout(() => { try { saveGame(); } catch (e) { /* the save never stops a battle */ } }, 0);   // a save as each battle starts
    if(!wasPending)for (const sd of S.sides) { const l = sd && sd.lord; if (l && l.down) { l.down = false; l.hp = Math.max(l.hp, l.maxHp * 0.5); } }   // a new battle: both lords on their feet
    for (const b of S.buildings) if (b.side !== 0) battleDecor.add(b);
    // the cry as they set out
    if (actx) for (let i = 0; i < 4; i++) { const p = men[i % men.length]; setTimeout(() => snd('draw', p.x, p.z, 0.6), i * 140); }
    banner(L('bStart', S.battleN), side === 0 ? L('bStartA', sideName(S.sides[1])) : L('bStartD', sideName(S.sides[1])));
    if (!coachOn) setTimeout(() => counterHint(side === 0 ? S.people.filter(p => p.side !== 0 && !p.dead && p.role === 'soldier') : men), 3200);
    // when the castle is attacked, men from the villages around come in to be armed: more peasants to raise
    if (side !== 0 && S.sides[0] && !S.qb && !coachOn) {
        const n = Math.min(14, 5 + S.battleN * 2), fire = S.sides[0].fire || S.sides[0].keep;
        for (let i = 0; i < n; i++) setTimeout(() => {
            const a = Math.random() * 6.28, x = fire.x + Math.cos(a) * 30, z = fire.z + Math.sin(a) * 30;
            const p = addPerson(0, 'peasant', W.isWater(x, z) ? fire.x : x, W.isWater(x, z) ? fire.z : z);
            walkTo(p, fire.x + (Math.random() - 0.5) * 6, fire.z + (Math.random() - 0.5) * 6);
        }, i * 400);
        setTimeout(() => toast(L('levy', n)), 2500);
    }
}
// A Castle assault is won on the ground, not by ranged fire next to the keep.
// Story objectives and Quick/Reserve do not use this Castle fight state.
function groundCastleAssault(){return S.battle?.att===0&&(captureSupported()||trainLock());}
function castleCourt(k,def){
    const r={west:16,east:16,north:16,south:16};
    // Bound the courtyard on each side using its inner fortifications when present.
    for(const b of S.buildings){
        if(b.side!==def||!b.alive||!(/wall|gate|tower/.test(b.kind)))continue;
        const x=b.x-k.x,z=b.z-k.z,ax=Math.abs(x),az=Math.abs(z);
        if(ax>=8&&az<ax*.73){const side=x<0?'west':'east';r[side]=Math.min(r[side],ax-2);}
        if(az>=8&&ax<az*.73){const side=z<0?'north':'south';r[side]=Math.min(r[side],az-2);}
    }
    const inner=(x,z)=>x>=k.x-r.west&&x<=k.x+r.east&&z>=k.z-r.north&&z<=k.z+r.south;
    const situ=(p)=>Math.hypot(p.x-k.x,p.z-k.z)<=26||inner(p.x,p.z);
    const works=S.buildings.filter(b=>b.side===def&&b.alive&&(/wall|gate|tower/.test(b.kind))&&Math.hypot(b.x-k.x,b.z-k.z)<30);
    return {inner,situ,works,slots:new Map(),retry:0,active:false,heldAt:null};
}
function groundCapture(B,k,def){
    if(!k?.alive||S.over)return false;
    const stage=B.claim||=(castleCourt(k,def));
    const squad=B.men.filter(p=>p.role==='soldier'&&!p.dead&&!p.down&&!p.boarded&&!p.boarding&&!p.onWall&&!p.climb&&!p.civilGuard&&!TROOPS[p.troop]?.siege&&p.order==='attack');
    const pass=passFor({side:0,role:'soldier',order:'move'});
    const ground=p=>{const [i,j]=W.cellOf(p.x,p.z);return W.inGrid(i,j)&&W.occ[W.idx(i,j)]<0&&pass(W.idx(i,j))>=0;};
    const inside=squad.filter(p=>stage.inner(p.x,p.z)&&ground(p));
    if(!stage.active){if(k.hp>1&&!squad.some(p=>stage.situ(p)))return false;stage.active=true;}
    let spread=false;
    for(let i=0;i<inside.length&&!spread;i++)for(let j=0;j<i;j++)if(Math.hypot(inside[i].x-inside[j].x,inside[i].z-inside[j].z)>=7){spread=true;break;}
    const required=Math.min(3,squad.length);
    const guards=S.people.some(p=>p.side===def&&!p.dead&&!p.down&&!p.boarded&&(p.role==='soldier'||p.role==='lord')&&stage.situ(p));
    // Occupation alone is not sufficient. Hold the courtyard once the defenders are out.
    // An army that broke an outer strongpoint secures it faster; an open or undefended
    // place can still be taken, without needlessly destroying civilian buildings or the keep.
    const breach=stage.works.some(b=>!b.alive||b.kind==='gate'&&b.gateMode==='open'||b.hp<=b.maxHp*.4);
    if(required&&inside.length>=required&&(required===1||spread)&&!guards){
        if(stage.heldAt===null)stage.heldAt=S.t;
        const duration=trainLock()?5:breach?8:stage.works.length?16:10;
        if(S.t-stage.heldAt>=duration){
            if(B.pending)announceBattle(B);
            if(!trainLock())S.battle=null;
            castleFalls(def,true);return true;
        }
    }else stage.heldAt=null;
    if(S.t<stage.retry)return false;
    stage.retry=S.t+1.2;
    const [ci,cj]=W.cellOf(k.x,k.z),available=[];
    for(let j=cj-9;j<=cj+9;j++)for(let i=ci-9;i<=ci+9;i++){
        if(!W.inGrid(i,j))continue;
        const id=W.idx(i,j),flags=W.flags[id],[x,z]=W.cellCenter(i,j);
        if(W.occ[id]<0&&!(flags&(W.F_EDGE|W.F_WATER|W.F_FORD|W.F_TREE))&&stage.inner(x,z))available.push({id,x,z});
    }
    const current=new Set(squad);
    for(const [p,s] of stage.slots)if(!current.has(p)||!available.some(v=>v.id===s.id))stage.slots.delete(p);
    const used=Array.from(stage.slots.values()),reserved=new Set(used.map(v=>v.id));
    let budget=8;
    for(const p of squad){
        if(budget<=0)break;
        if(!stage.situ(p)||p.target&&!p.target.dead&&!p.target.down)continue;
        if(!stage.inner(p.x,p.z)&&p.targetB?.alive&&p.targetB!==k&&(/wall|gate|tower/.test(p.targetB.kind)))continue;
        let dest=stage.slots.get(p);
        if(!dest){
            let best=-Infinity;
            for(const cell of available){
                if(reserved.has(cell.id))continue;
                const apart=used.reduce((min,v)=>Math.min(min,Math.hypot(cell.x-v.x,cell.z-v.z)),10);
                const score=apart*3-Math.hypot(p.x-cell.x,p.z-cell.z)*.14;
                if(score>best){best=score;dest=cell;}
            }
            if(!dest)continue;
            // Pick a ground route before overriding siege orders. The approach must actually be open.
            budget--;
            const road=W.findPath(p.x,p.z,dest.x,dest.z,pass,2200);
            if(!road?.reached)continue;
            used.push(dest);reserved.add(dest.id);stage.slots.set(p,dest);
            p.goalB=p.targetB=null;p.march=null;p.pathWait=null;pathQ.delete(p);
            p.post=[dest.x,dest.z];setPath(p,road,dest.x,dest.z);
        }else if(!p.pathWait&&Math.hypot(p.x-dest.x,p.z-dest.z)>1.2&&(!p.path||p.pi>=p.path.length)){
            walkTo(p,dest.x,dest.z);budget--;
        }
    }
    return false;
}
let battleT = 0;
function battleTick(dt) {
    battleT -= dt;
    // a lord struck down outside a battle (a stray arrow, a tower) is back on his feet after a while
    if (!S.battle || S.battle.pending) for (const sd of S.sides) { const l = sd && sd.lord; if (l && l.down && S.t - (l.downAt || 0) > 25) { l.down = false; l.hp = Math.max(l.hp, l.maxHp * 0.5); } }
    const B = S.battle;
    if(ADVISOR_TEST){if(B?.men.every(p=>p.dead||p.hp<=0))S.battle=null;return;}
    if (!B || battleT > 0) return;
    battleT = 0.5;
    if(B.pending){
        const rallyMen=new Set(rally?.men||[]);
        const moving=B.men.filter(p=>!p.dead&&!p.boarded&&(p.order==='attack'||rallyMen.has(p)));
        if(!moving.length){cancelPendingAssault(B);return;}
        if(S.t-B.t>420){
            cancelPendingAssault(B);
            const home=S.sides[0].rally;if(home)order(0,'move',...home,null,moving);
            return;
        }
    }
    const def = 1 - B.att;
    const att = B.men.filter(p => !p.dead);
    const dk = S.sides[def].keep, dl = S.sides[def].lord, al = S.sides[B.att].lord;
    // his own assault: beating the castle (its keep broken, its lord down, or his men holding the keep with no
    // defender left near it) takes it, and the war is won
    const court=groundCastleAssault();
    if(court&&groundCapture(B,dk,def))return;
    if (!court && B.att === 0 && att.length && !S.qb) {
        const near = (p) => (!B.pending||p.side===def||p.order==='attack') && dk && Math.hypot(p.x - dk.x, p.z - dk.z) < 26;
        const holding = att.filter(near).length, defenders = S.people.filter(p => p.side === def && !p.dead && !p.down && p.role === 'soldier' && near(p)).length;
        B.holdT = holding >= 4 && defenders === 0 ? (B.holdT || 0) + 0.5 : 0;
        // the keep must really be broken, or its lord struck down in THIS assault, by men who are at the castle
        const atCastle = att.some(near);
        const lordFell = dl && dl.down && (dl.downAt || 0) >= B.t;
        if (atCastle && ((!B.pending&&((dk&&dk.hp<=1)||lordFell))||B.holdT>=8)) { if(B.pending)announceBattle(B); if(!trainLock())S.battle = null; castleFalls(def); return; }
    }
    if(B.pending)return;
    // morale: an attacking enemy wave that has lost seven men in ten breaks and runs (24 Dec 2026)
    if (B.att === 1 && !B.routed && !S.qb && !S.raid && !classicTraining() && B.men.length >= 6 && att.length && att.length <= B.men.length * 0.3 && S.t - B.t > 20) {
        B.routed = true;
        toast(L('enemyRout')); floatBig(L('enemyRout'));
        endBattle(def);
        for (const p of att) if (!p.dead && !TROOPS[p.troop].siege) { p.routT = 45; p.target = null; p.march = null; }
        return;
    }
    if (!att.length) endBattle(def);
    else if (!court&&((dk && dk.hp <= 1) || (dl && dl.down && (dl.downAt || 0) >= B.t))) endBattle(B.att);
    else if (al && al.down) endBattle(def);
    else if (S.t - B.t > 420 || (!(rally && B.att === 0) && att.every(p => p.order !== 'attack' && Math.hypot(p.x - seatOf(B.att).x, p.z - seatOf(B.att).z) < 40))) endBattle(def);
}
const LOOT_KEYS = ['gold', 'wood', 'bricks', 'clay', 'iron', 'wheat', 'flour', 'bread', 'meat', 'fish', 'bow', 'spear', 'sword'];
function lootList(obj) { return Object.entries(obj).filter(([, v]) => v >= 1).map(([k, v]) => `${RES[k].icon} ${Math.floor(v)}`).join('  '); }
function endBattle(winner,practiceWithdrawal=false) {
    const B = S.battle; if (!B) return;
    if(classicTraining()&&B.att===1&&tut.defRound&&tut.def===1){finishPracticeWave(B,winner,practiceWithdrawal);return;}
    if(B.pending){cancelPendingAssault(B);return;}
    S.battle = null;
    cineOff();
    const loser = 1 - winner, won = winner === 0, attacking = B.att === 0;
    if (won&&!capturePractice&&!trainLock()) PR.event('castleWin');
    if(trainLock()&&!attacking)tut.def=2;
    const W0 = S.sides[winner], L0 = S.sides[loser];
    // the winner of an assault carries off a third of the loser's stores
    const taken = {};
    if (winner === B.att) for (const k of LOOT_KEYS) { const v = Math.floor((L0.res[k] || 0) * 0.35); if (v > 0) { taken[k] = v; L0.res[k] -= v; W0.res[k] += v; } }
    // the attackers who are left go home, the beaten keep is patched up enough to stand
    for (const p of B.men) if (!p.dead) { p.order = 'move'; p.goalB = null; p.targetB = null; const r = S.sides[p.side].rally; walkTo(p, r[0] + (Math.random() - 0.5) * 6, r[1] + (Math.random() - 0.5) * 6); p.post = null; }
    for (const sd of S.sides) {
        if (sd.keep && sd.keep.hp < sd.keep.maxHp * 0.35) sd.keep.hp = sd.keep.maxHp * 0.35;
        if (sd.lord) { sd.lord.down = false; sd.lord.hp = Math.max(sd.lord.hp, sd.lord.maxHp * 0.5); sd.lord.post = [sd.lord.x, sd.lord.z]; }
    }
    // the record and the prize
    const reward = {};
    let gl = 0;
    if (won) {
        playFactionVictory(0); cheer(0, 7);
        S.record.won++; S.record.streak++;
        if (attacking) S.record.attackWins++;
        gl = (attacking ? 2 : 1) + Math.floor(B.n / 4) + (S.record.streak >= 3 ? 1 : 0);
        reward.iron = 4 + B.n; reward.wood = 40 + 10 * B.n;
        S.sides[0].res.iron += reward.iron; S.sides[0].res.wood += reward.wood;
        S.glory += gl;
    } else { S.record.lost++; S.record.streak = 0; }
    // 24 Dec 2026: the victory is seen first: the men cheer and the takbir rises for a few seconds; the result card
    // (which pauses the game) comes after, instead of covering the celebration at once
    if (won) { floatBig(L('filmWin')); const men = (attacking ? B.men : soldiersOf(0)).filter(p => !p.dead && p.side === 0); if (men.length && !cine) { let x = 0, z = 0; for (const p of men) { x += p.x; z += p.z; } cam.goal = [x / men.length, z / men.length, Math.min(cam.dist, 48)]; } setTimeout(() => showResult(B, won, attacking, taken, reward, gl), 3400); }
    else showResult(B, won, attacking, taken, reward, gl);
    saveGame();
}
// the card with the result
const pick = a => a[Math.floor(Math.random() * a.length)];
let resultAd = null;
function showResult(B, won, attacking, taken, reward, gl) {
    if(!capturePractice&&!trainLock())setTimeout(() => adSpot('castle_battle_end'), 1200);
    const foe = sideName(S.sides[1]);
    $('res-h').textContent = won ? L('bWon', B.n) : L('bLost', B.n);
    $('res-card').className = 'card ' + (won ? 'win' : 'loss');
    $('res-ic').textContent = won ? '🏆' : '🔥';
    $('res-p').textContent = won ? (attacking ? L('bAttWon', foe) : L('bDefWon', foe)) : (attacking ? L('bAttLost', foe) : L('bDefLost', foe));
    const lines = [];
    if (won) {
        const got = { ...reward }; if (attacking) for (const [k, v] of Object.entries(taken)) got[k] = (got[k] || 0) + v;
        lines.push(L('bGot', lootList(got) + `  ⭐ ${gl}`));
        if (S.record.streak >= 2) lines.push(L('bStreak', S.record.streak));
    } else if (Object.keys(taken).length) lines.push(L('bTaken', lootList(taken)));
    lines.push(L('bRecord', S.record.won, S.record.lost));
    $('res-lines').innerHTML = lines.map(t => `<li>${esc(t)}</li>`).join('');
    $('res-taunt').textContent = won ? L(pick(['boast1', 'boast2']), foe) : L(pick(['taunt1', 'taunt2', 'taunt3', 'taunt4']), foe);
    $('res-taunt').className = won ? 'boast' : 'taunt';
    // one ad offer: double the prize, or win back half the loot, or five soldiers
    const ads = $('res-ads');
    ads.innerHTML = '';
    const offer = (label, fn) => { const b = document.createElement('button'); b.className = 'ad'; b.textContent = label; b.onclick = () => showAd('battle', () => { fn(); b.remove(); toast(L('adOk')); refreshBar(); }); ads.appendChild(b); };
    if(capturePractice){ /* no account rewards for a disposable captured castle */ }
    else if (won) offer(L('adDouble'), () => { const sd = S.sides[0]; sd.res.iron += reward.iron || 0; sd.res.wood += reward.wood || 0; S.glory += gl; if (attacking) for (const [k, v] of Object.entries(taken)) sd.res[k] += v; });
    else {
        if (!attacking && Object.keys(taken).length) offer(L('adBack'), () => { for (const [k, v] of Object.entries(taken)) { const h = Math.floor(v / 2); S.sides[0].res[k] += h; S.sides[1].res[k] = Math.max(0, S.sides[1].res[k] - h); } });
        offer(L('adArmy'), () => { const r = S.sides[0].rally; for (let n = 0; n < 5; n++) addSoldier(0, n < 3 ? 'spear' : 'archer', r[0] + (n % 3) * 1.4 - 1.4, r[1] + Math.floor(n / 3) * 1.4); });
    }
    resultWasPaused = S.paused; S.paused = true;
    $('result').classList.add('on');
}
let resultWasPaused = false;
$('res-go').onclick = () => { $('result').classList.remove('on','practice-wave-result'); S.paused = resultWasPaused; fillMenu(); refreshBar(); if(trainLock()){tickGoal();coachTick();} };
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------------------------------------------------------------- rewarded ads
// In the Android app the page calls AndroidAds.showRewarded(tag) and the app answers by calling
// window.onAdReward(tag, true/false). In a browser there is no ad: a short stand-in plays instead.
const pendingAds = {};
// ---- ad spots: the game names the moment, the app decides (caps, which ad unit). See android/ADS-PLAN.md.
//   interstitial breaks: castle_battle_end, war_end, qb_end, raid_end
// Test 221: a natural break when he comes back to the main menu after playing a while (a played-minute mark is set
// in the game loop); the app paces every full-screen ad (none in the first minutes, a gap between two).
function markPlayed(){try{if(!capturePractice&&!STORY&&sessionStorage.getItem('saladin-played')!=='1')sessionStorage.setItem('saladin-played','1');}catch{}}
function menuReturnSpot(){try{if(sessionStorage.getItem('saladin-played')==='1'){sessionStorage.removeItem('saladin-played');setTimeout(()=>{if(onAppHome())adSpot('menu_return');},900);}}catch{}}
function adSpot(name) { if (STORY || RESERVE_ONLY || capturePractice) return; try { if (window.AndroidAds && typeof window.AndroidAds.spot === 'function') window.AndroidAds.spot(name); } catch (e) { /* no ads in this build */ } }
function showAd(tag, onReward) {
    if(STORY||capturePractice)return;
    if (window.AndroidAds && typeof window.AndroidAds.showRewarded === 'function') {
        if (Object.keys(pendingAds).length) return;
        pendingAds[tag] = onReward;
        toast(AE('جاري فتح الإعلان…','Opening the ad…'));   // Test 221: the app may wait a few seconds for the ad to load
        try { window.AndroidAds.showRewarded(tag); } catch (e) { delete pendingAds[tag]; toast(L('adFail'), true); }
        return;
    }
    const el = $('adfake'); let n = 3;
    el.querySelector('b').textContent = L('adPlaying') + ' ' + n;
    el.classList.add('on');
    const iv = setInterval(() => { n--; el.querySelector('b').textContent = L('adPlaying') + ' ' + n; if (n <= 0) { clearInterval(iv); el.classList.remove('on'); onReward(); } }, 1000);
}
window.onAdReward = (tag, ok) => {
    const f = pendingAds[tag]; delete pendingAds[tag];
    if (ok && f) f(); else if (!ok) toast(L('adFail'), true);
};
$('gift').onclick = () => {
    if (S.giftT > 0) { const m = Math.floor(S.giftT / 60), s = Math.floor(S.giftT % 60); toast(L('adWait', `${m}:${String(s).padStart(2, '0')}`)); return; }
    showAd('gift', () => { const r = S.sides[0].res; r.iron += 6; r.wood += 60; r.bricks += 40; S.glory += 1; S.giftT = 240; toast(L('adOk')); refreshBar(); fillMenu(); });
};
$('gift').title = L('adGiftText');

// ---------------------------------------------------------------- the battle view
// the camera rides along with the fighting, low and close, slowly circling
const BH = { keep: 16, tower: 11, mangtower: 11, gate: 10, wall: 7, worship: 12, barracks: 7, armory: 7 };
let cineLift = 0, cineCountT = 0;
let cine = false, cineManual = false, cineShot = 0, cineShotT = 0, cineFollow = null, slowT = 0;
function slowMo(sec) { if (trainLock()) return; slowT = Math.max(slowT, sec); }
// the strength of the two armies, on a bar at the top of the screen for as long as a battle lasts
let armyBarT = 0, armyBarEl = null;
function armyBarTick(dt) {
    if ((armyBarT -= dt) > 0) return;
    armyBarT = 0.5;
    const B = S.battle, show = !!(B && !B.pending && !STORY_HANDOFF);
    if (!armyBarEl) { armyBarEl = document.createElement('div'); armyBarEl.id = 'armybar'; armyBarEl.innerHTML = '<b class="ab-us"></b><i><s></s></i><b class="ab-them"></b>'; document.body.append(armyBarEl); }
    armyBarEl.hidden = !show; if (!show) return;
    let us, them;
    if (S.qb || S.raid) { us = armyTotal(); them = soldiersOf(1).length + reserveN(1); }
    else { us = armyTotal(0); them = armyTotal(1); }
    const k = us + them ? us / (us + them) : 0.5;
    armyBarEl.querySelector('.ab-us').textContent = '🛡️ ' + menN(us);
    armyBarEl.querySelector('.ab-them').textContent = menN(them) + ' ⚔️';
    armyBarEl.querySelector('s').style.width = (k * 100).toFixed(1) + '%';
    armyBarEl.style.setProperty('--us', bannerColor(0)); armyBarEl.style.setProperty('--them', bannerColor(1));
}
function takeBattleCamera(){if(cine){cineManual=true;cineFollow=null;}}
function clearBattleCameraInput(){
    if(gesture?.lp)clearTimeout(gesture.lp);
    const ids=[...touches.keys()];touches.clear();gesture=null;dragAt=null;
    $('selbox').style.display='none';
    for(const id of ids)if(cv.hasPointerCapture(id))try{cv.releasePointerCapture(id);}catch{}
    delete mini.dataset.down;
}
function cineOn(){
    if(!S.battle||placing)return;
    clearBattleCameraInput();cine=true;cineManual=false;cam.goal=null;
    cineShot=0;cineShotT=0;cineCountT=0;cineFollow=null;cineLift=0;
    $('cinebar').classList.add('on');
}
function cineOff(){
    if(!cine)return;
    cine=false;cineManual=false;cineFollow=null;cam.goal=null;camMoving=3;
    clearBattleCameraInput();$('cinebar').classList.remove('on');
}
function paintCineTotals(B,x,z,dt){
    if((cineCountT-=dt)>0)return;
    cineCountT=.4;
    if(S.qb||S.raid){const live=new Set(B.men),theirs=soldiersOf(1).filter(p=>live.has(p)||Math.hypot(p.x-x,p.z-z)<40).length;
        $('cine-n').textContent=L('bVs',menN(armyTotal()),menN(theirs+reserveN(1)));
    }else $('cine-n').textContent=L('armyVsTotal',menN(armyTotal(0)),menN(armyTotal(1)));
}
function cineTick(dt) {
    $('cinebtn').style.display = S.battle ? '' : 'none';
    if (!cine) return;
    const B = S.battle;
    if(!B){cineOff();return;}
    if(cineManual||touches.size){paintCineTotals(B,cam.tx,cam.tz,dt);return;}
    // one camera for the whole battle: low behind his own men, looking the way they go (at the enemy, or
    // where they march), gliding after them; a man he taps is followed close until he falls
    const att = B.men.filter(p => !p.dead && !p.boarded);
    if (cineFollow && (cineFollow.dead || cineFollow.boarded)) cineFollow = null;
    let mine = B.att === 0 ? att : soldiersOf(0).filter(p => !p.boarded && att.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 45));
    if (!mine.length) mine = soldiersOf(0).filter(p => !p.boarded);
    const foes = S.people.filter(p => !p.dead && p.side !== 0 && (p.role === 'soldier' || p.role === 'lord'));
    const pool = cineFollow ? [cineFollow] : mine.length ? mine : att;
    if (!pool.length) return;
    // the body of the army (the far stragglers do not drag the camera away)
    let mx = 0, mz = 0; for (const p of pool) { mx += p.x; mz += p.z; } mx /= pool.length; mz /= pool.length;
    if (pool.length > 4) { const near = pool.filter(p => Math.hypot(p.x - mx, p.z - mz) < 25); if (near.length) { mx = 0; mz = 0; for (const p of near) { mx += p.x; mz += p.z; } mx /= near.length; mz /= near.length; } }
    // which way they face: the nearest enemy body, else where they are marching
    let ax = null, az = null, bd = 1e9;
    for (const o of foes) { const d = Math.hypot(o.x - mx, o.z - mz); if (d < bd && d < 70) { bd = d; ax = o.x; az = o.z; } }
    if (ax === null || (rally && bd > 30)) {
        if (rally) { ax = rally.targetB.x; az = rally.targetB.z; }
        else { const gb = pool.find(p => p.goalB && p.goalB.alive), g = pool.find(p => p.march && p.march.g); if (gb) { ax = gb.goalB.x; az = gb.goalB.z; } else if (g) { ax = g.march.g.x; az = g.march.g.z; } else { const w = pool.find(p => p.path && p.pi < p.path.length); if (w) { const e = w.path[w.path.length - 1]; ax = e[0]; az = e[1]; } } }
    }
    const k = 1 - Math.exp(-dt * 1.2);
    let tx = mx, tz = mz;
    if (ax !== null) {
        const dx = ax - mx, dz = az - mz, dl = Math.hypot(dx, dz);
        if (dl > 1) {
            const ahead = Math.min(10, dl * 0.4); tx += dx / dl * ahead; tz += dz / dl * ahead;
            const want = Math.atan2(-dx, -dz); let d = want - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
            cam.yaw += d * Math.min(1, dt * 0.9);
        }
    }
    cam.tx += (tx - cam.tx) * k; cam.tz += (tz - cam.tz) * k;
    const fightNear = bd < 18;
    let wantD = cineFollow ? 15 : fightNear ? 20 : 26, wantP = cineFollow ? 0.4 : fightNear ? 0.42 : 0.5;
    // a building between the camera and the men (the keep, a tower, the walls): rise over it instead
    {
        const cp = camera.position; let hid = false;
        for (let t = 0.15; t < 1 && !hid; t += 0.1) {
            const x = cam.tx + (cp.x - cam.tx) * t, z = cam.tz + (cp.z - cam.tz) * t, h = W.groundHeight(cam.tx, cam.tz) + (cp.y - W.groundHeight(cam.tx, cam.tz)) * t;
            const [i, j] = W.cellOf(x, z); if (!W.inGrid(i, j)) continue;
            const o = W.occ[W.idx(i, j)], ob = o >= 0 ? byId.get(o) : null;
            if (ob && ob.alive && !ob.def.moat && !ob.def.bridge && ob.kind !== 'farm' && ob.kind !== 'garden' && h < ob.y + (ob.mesh?.userData.heightHint || BH[ob.kind] || 5)) hid = true;
        }
        cineLift = Math.max(0, Math.min(1, cineLift + (hid ? dt * 1.5 : -dt * 0.4)));
        wantP += cineLift * 0.5; wantD += cineLift * 8;
    }
    cam.dist += (wantD - cam.dist) * k; cam.pitch += (wantP - cam.pitch) * k;
    paintCineTotals(B,mx,mz,dt);
}
$('cinebtn').onclick = cineOn;
$('cine-x').onclick = cineOff;
$('alert-cine').onclick = cineOn;

// ---------------------------------------------------------------- upgrades
// the tree: the first row is open from the start, each of the second row opens when the one below it is level 2
const UPS = [['keep', '🏰', 'ux_keep'], ['walls', '🧱', 'ux_walls'], ['spear', '🔱', 'ux_troop'], ['archer', '🏹', 'ux_troop'], ['sword', '⚔️', 'ux_troop'], ['work', '⚒️', 'ux_work'], ['lord', '👑', 'ux_lord'],
    ['armor', '🛡️', 'ux_armor', 'sword'], ['horse', '🐎', 'ux_horse', 'spear'], ['fire', '🔥', 'ux_fire', 'archer'], ['siege', '🐏', 'ux_siege', 'walls'], ['drill', '🥁', 'ux_drill', 'keep']];
const UP_REQ = Object.fromEntries(UPS.filter(u => u[3]).map(u => [u[0], u[3]]));
const upCost = lv => ({ glory: lv, res: { iron: 3 * lv, bricks: 10 * lv } });
function upgrade(key) {
    if(key==='harbor'&&(!cityStreetRules()||!S.buildings.some(b=>b.side===0&&b.alive&&b.kind==='shipyard'))){toast(L('ferryNoYard'),true);return;}
    const lv = S.lv[key] || 1;
    if (UP_REQ[key] && (S.lv[UP_REQ[key]] || 1) < 2) { toast(L('upReq', L('u_' + UP_REQ[key])), true); return; }
    if (lv >= MAXLV) return;
    const c = upCost(lv), sd = S.sides[0];
    if (S.glory < c.glory) { toast(L('upNeed'), true); return; }
    if (!canAfford(0, c.res)) { toast(L('pNoRes'), true); return; }
    S.glory -= c.glory; pay(0, c.res);
    if (coachOn) { tut.upgraded = true; setTimeout(tickGoal, 50); }
    const before = (k) => hpMul(0, k, k === 'lord' ? 0.2 : k === 'keep' || k === 'walls' ? 0.25 : 0.15);
    const m0 = before(key);
    S.lv[key] = lv + 1;
    if(key==='harbor'){
        S.lv.harborStrength=(S.lv.harborStrength||1)+1;
        for(const b of S.buildings)if(b.side===0&&b.alive&&b.kind==='shipyard'){
            const max=Math.round(b.def.hp*buildingMul(0,b.kind));b.hp=Math.min(max,b.hp+Math.max(0,max-b.maxHp));b.maxHp=max;
        }
    }
    const m1 = before(key), f = m1 / m0;
    // what stands and who lives now gets stronger too
    for (const b of S.buildings) if (b.side === 0 && b.alive && ((key === 'keep' && b.kind === 'keep') || (key === 'walls' && /wall|gate|tower/.test(b.kind)))) { b.maxHp = Math.round(b.maxHp * f); b.hp = Math.round(b.hp * f); }
    if (!['armor', 'drill', 'work'].includes(key)) for (const p of S.people) if (p.side === 0 && !p.dead && lvKey(troopKey(p)) === key) { p.maxHp = Math.round(p.maxHp * f); p.hp = Math.round(p.hp * f); }
    if (key === 'drill') for (const p of S.people) if (p.side === 0 && !p.dead && p.role === 'soldier') p.speed = TROOPS[p.troop].speed * drillMul(0);
    toast(L('upDone', L('u_' + key), lv + 1));
    // the change shows: the men get their new kit, the castle its banners
    refit(0);
    for (const b of S.buildings) if (b.side === 0) dressBuilding(b);
    if (lv + 1 === 3 || lv + 1 === 5) floatBig(lv + 1 === 5 ? L('eliteNow') : L('vetNow'));
    dust(S.sides[0].keep.x, S.sides[0].keep.y + 6, S.sides[0].keep.z, 10, 2);
    fillMenu(); refreshBar();
}
function rankOf() { const w = S.record.won; return L('rank' + (w >= 10 ? 4 : w >= 6 ? 3 : w >= 3 ? 2 : w >= 1 ? 1 : 0)); }


// ---------------------------------------------------------------- the drama: banners, shakes, rings
function banner(title, sub) {
    const el = $('banner');
    el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub || '';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
function floatBig(text) {
    const el = $('bigfloat');
    el.textContent = text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
let shakeA = 0;
function shake(a) { shakeA = Math.max(shakeA, a); }
function shakeTick(dt) {
    if (shakeA <= 0.001) return;
    camera.position.x += (Math.random() - 0.5) * shakeA; camera.position.y += (Math.random() - 0.5) * shakeA;
    shakeA *= Math.exp(-dt * 7);
}
// a ring under every chosen soldier, and a gold chevron above the lord
const ringGeo = new THREE.RingGeometry(0.5, 0.68, 20); ringGeo.rotateX(-Math.PI / 2);
const RINGS = 900;   // was 200: with a big army the rest (often the engines, made last) had no ring and looked left out
const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0.85, depthWrite: false }), RINGS);
rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 5; scene.add(rings);
const chevGeo = new THREE.ConeGeometry(0.16, 0.3, 4); chevGeo.rotateX(Math.PI);
const chevs = new THREE.InstancedMesh(chevGeo, new THREE.MeshBasicMaterial({ color: '#7dff8a' }), RINGS);
chevs.count = 0; chevs.frustumCulled = false; scene.add(chevs);
function ringsTick() {
    let n = 0;
    const pilot=historicFight?.command?historicFight:null;
    if (armySel||pilot) {
        const pulse = 1 + Math.sin(clock * 6) * 0.08;
        for (const p of (pilot?jSelected(pilot):chosenMen())) {
            if (n >= RINGS) break;
            if (p.boarded) continue;
            const big = TROOPS[p.troop].siege ? 2.4 : 1;   // an engine gets a ring round the whole machine
            const ford=TEST_FIELD_MIX&&!S.qb&&!S.raid&&!TRAIN&&!!(W.flags[W.idx(...W.cellOf(p.x,p.z))]&W.F_FORD);
            const level=ford?Math.max(p.y+.06,W.WATER_Y+.11):p.y+.06;
            const above=ford?(TROOPS[p.troop].siege?3.85:p.troop==='cav'?3.10:2.25):2.25;
            _m.compose(_v.set(p.x, level, p.z), _q.identity(), _s.set(pulse * big, 1, pulse * big)); rings.setMatrixAt(n, _m);
            _m.compose(_v.set(p.x, p.y + above + Math.sin(clock * 4 + p.id) * 0.08, p.z), _q.identity(), _s.set(1, 1, 1)); chevs.setMatrixAt(n, _m);
            n++;
        }
        _s.set(1, 1, 1);
    }
    rings.count = n; chevs.count = n;
    rings.instanceMatrix.needsUpdate = true; chevs.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- the map of the whole land
// north up: the ground drawn once from the cells, then buildings, men and the view on top
const mini = $('mini'), mctx = mini.getContext('2d');
const MS = 160;
mini.width = mini.height = MS;
const miniGround = document.createElement('canvas');
miniGround.width = miniGround.height = W.N;
{
    const c = miniGround.getContext('2d'), img = c.createImageData(W.N, W.N);
    for (let j = 0; j < W.N; j++) for (let i = 0; i < W.N; i++) {
        const f = W.flags[W.idx(i, j)], [x, z] = W.cellCenter(i, j), h = W.groundHeight(x, z);
        let col;
        if (f & W.F_WATER) col = [62, 104, 112];
        else if (f & W.F_FORD) col = [92, 138, 140];   // a ford is shallow water, drawn as water
        else if (f & W.F_TREE) col = [52, 78, 40];
        else if (f & W.F_IRON) col = [118, 112, 100];
        else if (f & W.F_CLAY) col = [160, 96, 62];
        else { const k = Math.max(0, Math.min(1, (h + 1) / 6)); col = [130 + k * 40, 128 + k * 26, 78 + k * 18]; }
        const o = (j * W.N + i) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
}
const toMini = (x, z) => [(x + W.HALF) / (W.HALF * 2) * MS, (z + W.HALF) / (W.HALF * 2) * MS];
const SIDE_COL = { ay: '#3f8f4e', cr: '#c0392b' };
let miniT = 0;
function miniTick(dt) {
    miniT -= dt;
    if (miniT > 0 || !S.sides[0]) return;
    miniT = 0.25;
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(miniGround, 0, 0, MS, MS);
    for (const b of S.buildings) {
        if (!b.alive || b.kind === 'campfire') continue;
        const [x, y] = toMini(b.x, b.z), w = Math.max(2, b.def.w * W.CELL / (W.HALF * 2) * MS), h = Math.max(2, b.def.d * W.CELL / (W.HALF * 2) * MS);
        mctx.fillStyle = S.qb ? S.sides[b.side].col : b.side === 0 ? '#f2d27a' : SIDE_COL[S.sides[1].style];
        if (b.kind === 'keep') { mctx.fillStyle = b.side === 0 ? '#fff2b0' : '#ff7a6a'; }
        mctx.fillRect(x - w / 2, y - h / 2, w, h);
    }
    for (const p of S.people) {
        if (p.dead) continue;
        const [x, y] = toMini(p.x, p.z);
        const war = p.role === 'soldier' || p.role === 'lord';
        mctx.fillStyle = S.qb && war ? S.sides[p.side].col : p.side === 0 ? (war ? '#ffffff' : '#e9dfc0') : (war ? '#ff3b2f' : '#f0a090');
        const r = p.role === 'lord' ? 3 : war ? 1.8 : 1.1;
        mctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // the part of the land on the screen
    // only the part of the screen not covered by the bars, and where the rays really meet the land
    const barR = $('bar').getBoundingClientRect(), dockR = $('dock').getBoundingClientRect();
    const top = Math.min(innerHeight * 0.4, Math.max(0, barR.bottom)), bot = Math.max(innerHeight * 0.6, dockR.top > 0 ? dockR.top : innerHeight);
    const gy = Math.max(0, W.groundHeight(cam.tx, cam.tz));
    const pts = [[0, top], [innerWidth, top], [innerWidth, bot], [0, bot]].map(([cx, cy]) => {
        ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        // a plane at the height of the ground in view: as exact as the minimap needs, and no ray through
        // the whole terrain mesh (that cost a stutter four times a second)
        const d = ray.ray.direction, o = ray.ray.origin;
        const t = d.y < -0.01 ? Math.min(400, (o.y - gy) / -d.y) : 400;
        return toMini(o.x + d.x * t, o.z + d.z * t);
    });
    mctx.strokeStyle = 'rgba(255,255,255,0.9)'; mctx.lineWidth = 1.5;
    mctx.beginPath(); pts.forEach(([x, y], i) => i ? mctx.lineTo(x, y) : mctx.moveTo(x, y)); mctx.closePath(); mctx.stroke();
    // the attackers, ringed in red so they are seen from anywhere
    if (attackers.length) {
        mctx.strokeStyle = '#ff3b2f'; mctx.lineWidth = 2;
        const [x, y] = toMini(attackC[0], attackC[1]);
        mctx.beginPath(); mctx.arc(x, y, 9 + Math.sin(clock * 6) * 2, 0, 6.29); mctx.stroke();
    }
}
function miniGo(e) {
    const r = mini.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W.HALF * 2 - W.HALF, z = (e.clientY - r.top) / r.height * W.HALF * 2 - W.HALF;
    cam.goal = [x, z];
}
mini.addEventListener('pointerdown', e => { cancelAlexandriaView();cancelHattinView();takeBattleCamera();e.stopPropagation(); mini.setPointerCapture(e.pointerId); miniGo(e); mini.dataset.down = '1'; });
mini.addEventListener('pointermove', e => { if (mini.dataset.down) { cam.goal = null; const r = mini.getBoundingClientRect(); cam.tx = (e.clientX - r.left) / r.width * W.HALF * 2 - W.HALF; cam.tz = (e.clientY - r.top) / r.height * W.HALF * 2 - W.HALF; } });
mini.addEventListener('pointerup', () => { if(mini.dataset.down)wallViewChanged(...(cam.goal||[cam.tx,cam.tz])); delete mini.dataset.down; });
mini.addEventListener('pointercancel', () => { delete mini.dataset.down; });
$('see-home').onclick = () => { cancelHattinView();const k = S.sides[0].keep; cam.goal = [k.x + 4, k.z + 4, 52]; };
$('see-foe').onclick = () => { cancelHattinView();const k = S.sides[1].keep; cam.goal = [k.x, k.z, 60]; toast(L('tWatch', sideName(S.sides[1]))); };

// ---------------------------------------------------------------- the alarm
// while enemy soldiers are near the castle a red bar says how many, with a way to look and to answer
let attackers = [], attackC = [0, 0], alertT = 0;
function alertTick(dt) {
    alertT -= dt;
    if (alertT > 0 || !S.sides[1]) return;
    alertT = 0.5;
    const home = S.raid?.computerMatch?S.sides[0].keep:seatOf(0);
    const practice=classicTraining();
    const candidates=practice?(S.battle?.att===1&&tut.def===1?S.battle.men:[]):S.people;
    attackers = candidates.filter(p => p.side === 1 && !p.dead && p.role === 'soldier' && (Math.hypot(p.x - home.x, p.z - home.z) < 55 || p.order === 'attack'));
    if (attackers.length) {
        attackC = [attackers.reduce((a, p) => a + p.x, 0) / attackers.length, attackers.reduce((a, p) => a + p.z, 0) / attackers.length];
        $('alert-text').textContent = L('alertTitle', menN(attackers.length));
    }
    const alert=$('alert'),was=alert.classList.contains('on'),show=attackers.length>0&&!S.over;
    alert.classList.toggle('on',show);if(practice&&show!==was)alignTrainingWaveStatus();
}
$('alert-see').onclick = () => { if (attackers.length) cam.goal = [attackC[0], attackC[1], 46]; };
$('alert-def').onclick = () => {
    tut.allDef = true;
    if (!attackers.length) return;
    const n = order(0, 'move', attackC[0], attackC[1]);
    toast(n ? L('aSent', menN(n)) : L('aNone'), !n);
    cam.goal = [attackC[0], attackC[1], 46];
    if (n) setTimeout(cineOn, 700);   // into the battle view at once; «✕» leaves it, the fight goes on
};

// ---------------------------------------------------------------- saving
// The game is written to the browser's storage: every minute, when he pauses, and when the app
// goes to the background. Men at work come back as peasants and find their jobs again.
// training mode: its own save, no enemy waves, and a way to carry the castle into the real game
const TRAIN = !STORY && q.has('train');
// the online castle: built in peace (no waves), it is the castle the other players see and attack
const ONCASTLE = !STORY && q.has('oncastle');
const ONLINE_SAVE = 'saladin-oncastle-1';
let guardOwnerReady=false,guardLegacyMode=false;
const castleGuard=makeCastleGuard({transport:async (op,payload,body)=>{
    const r=await fetch(ON.API+'/castle-owner/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:payload.id,secret:payload.secret,...body})});
    if(!r.ok)throw Object.assign(Error('Castle check failed'),{status:r.status});
    return r.json();
}});
function guardText(kind){const ar=LANG==='ar';return kind==='conflict'?(AE('حفظ هذا الجهاز مختلف عن القلعة المنشورة. حفظنا النسختين من غير استبدال. افتح من الجهاز اللي عليه آخر حفظ.','This device save differs from the published castle. Neither copy was replaced. Open the device with your latest save.')):(AE('تعذّر التحقق من حفظ القلعة. لم نغيّر أي نسخة. جرّب مرة ثانية.','Could not verify the castle save. Neither copy was changed. Try again.'));}
function guardReturn(kind){sessionStorage.setItem('castle-guard-notice',kind);sessionStorage.setItem('openOnline','1');const u=new URL(location.href);u.search='';u.hash='';location.replace(u.href);}

const SAVE_KEY = ADVISOR_TEST ? ADVISOR_SAVE : TEST_HOME ? testSlotKey(W.MAP) : TRAIN ? (practiceKey||'saladin-train-1') : ONCASTLE ? ONLINE_SAVE : NEXT_CASTLE ? NEXT_CASTLE_KEY : 'saladin-save-1';
const PEACE = TRAIN || ONCASTLE;
function onlineSave() { try { return JSON.parse(localStorage.getItem(ONLINE_SAVE) || 'null'); } catch (e) { return null; } }
let lastSync = 0;
let wiping = false;   // a fresh training castle: nothing may save the old one on the way out
// Persist intent, not live paths or model IDs. Array positions refer only to this checkpoint's own rows.
let intentSaveT = 0;
function savePlayerIntentSoon() {
    if (S.qb || S.raid || loadSaveFence || recovery || intentSaveT) return;
    // Intent checkpoints stay on this device. Existing normal and manual Online sync remains unchanged.
    intentSaveT = setTimeout(() => { intentSaveT = 0; saveGame(true,false); }, 350);
}
const savedXY = (p) => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < W.HALF + 48);
function savePlayerOrders(living, standing) {
    const pi = new Map(living.map((p,i)=>[p,i])), bi = new Map(standing.map((b,i)=>[b,i]));
    const groups = [], keys = new Map(), rows = [];
    const group = p => {
        const g = p.commandMove?.g || p.march?.g;
        if (!g || !savedXY([g.x,g.z])) return -1;
        if (!keys.has(g)) { keys.set(g,groups.length); groups.push([g.x,g.z]); }
        return keys.get(g);
    };
    for (const [i,p] of living.entries()) {
        if (p.side!==0 || p.role!=='soldier' || p.civilGuard || p.gateMount || p.boarded || p.escort || p.order==='ferry') continue;
        const to = p.order==='move' ? p.commandMove?.to || p.post || p.path?.at(-1) : null;
        const type = p.order==='move' ? 1 : p.order==='attack' ? 2 : 0;
        const wall = p.onWall || p.climb, bits = (p.held?1:0) | (p.pinned?2:0) | (p.climb?4:0) | (p.manualPost?8:0) | (wall?16:0);
        if (type || bits || wall) rows.push([i,type,bits,wall ? (bi.get(wall)??-1) : -1,
            type===2 ? (bi.get(p.goalB)??-1) : -1, type===1 && savedXY(to) ? to : null, group(p)]);
    }
    const refs = members => members.flatMap(p => pi.has(p) && !p.civilGuard ? [pi.get(p)] : []);
    const R = rally ? [refs(rally.men),bi.get(rally.targetB)??-1,rally.x,rally.z,rally.t] : null;
    const B = S.battle?.att===0 ? [refs(S.battle.men),S.battle.n,S.battle.t,S.battle.kills,...(S.battle.pending?[1]:[])] : null;
    return { rows, groups, rally:R, battle:B };
}
function restorePlayerOrders(data, people, standing, shift) {
    if (!data || !Array.isArray(data.rows) || shift) return 0;
    const groups = new Map(), active = new Set(); let missing=0;
    const targetAt = i => { const b=Number.isInteger(i) && i>=0 ? standing[i] : null; return b?.alive && !sameTeam(0,b.side) ? b : null; };
    const groupFor = (id, type, p, point) => {
        const key = Number.isInteger(id) && id>=0 ? type+':'+id : type+':one:'+p.id;
        let g = groups.get(key);
        if (g) return g;
        const at = Array.isArray(data.groups) && savedXY(data.groups[id]) ? data.groups[id] : point;
        g={mode:type===1?'move':'attack',men:[], avg:0,t:-1,x:at[0],z:at[1],failureSaid:false};
        groups.set(key,g); return g;
    };
    const staged=[];
    for (const row of data.rows) {
        if (!Array.isArray(row)) continue;
        const [i,type,bits,wi,bi,to,gi]=row, p=people[i];
        if (!Number.isInteger(i) || i<0 || !p || p.dead || p.side!==0 || p.role!=='soldier' || active.has(p)) continue;
        active.add(p);
        p.held=!!(bits&1); p.manualPost=!!(bits&8);
        if ((bits&16) || (Number.isInteger(wi) && wi>=0)) {
            const wall=Number.isInteger(wi) && wi>=0 ? standing[wi] : null;
            if (!wall?.alive || !sameTeam(wall.side,p.side) || !WALL_TOP[wall.kind]) { p.held=true; p.post=[p.x,p.z]; missing++; continue; }
            p.pinned=!!(bits&2);
            if (bits&4) { p.climb=wall; p.pathWait=[wall.x,wall.z]; pathQ.add(p); }
            else { p.onWall=wall; p.y=wall.y+WALL_TOP[wall.kind]; }
            continue;
        }
        if (type===1 && savedXY(to)) {
            p.order='move'; p.post=to.slice();
            const g=groupFor(gi,type,p,to);
            const bank=riverBank(p.x,p.z)===riverBank(...to) ? riverBank(...to) : 0;
            p.commandMove={to:p.post,bank,span:'',attempts:0,after:0,interrupted:false,g};
            staged.push(p); g.men.push(p);
        } else if (type===2) {
            const b=targetAt(bi);
            if (!b) { p.held=true; p.post=[p.x,p.z]; missing++; continue; }
            p.order='attack'; p.goalB=b;p.targetB=b; p.pathWait=[b.x,b.z];
            pathQ.add(p); groupFor(gi,type,p,[b.x,b.z]).men.push(p);
        } else if (type===1 || (bits&6)) { p.held=true; p.post=[p.x,p.z]; missing++; }
    }
    const refs = list => Array.isArray(list) ? [...new Set(list.filter(i=>Number.isInteger(i)&&i>=0).map(i=>people[i]).filter(p=>p?.side===0&&p.role==='soldier'&&!p.dead))] : [];
    if (Array.isArray(data.rally)) {
        const [list,bi,x,z,t]=data.rally, b=targetAt(bi), men=refs(list).filter(p=>p.order==='move');
        if (b && men.length && savedXY([x,z]) && Number.isFinite(t)) {
            for (const p of men) p.held=true;
            rally={targetB:b,men,x,z,t:Math.max(0,t),resumeUntil:S.t+.7};
        } else if (men.length) {
            for (const p of men) {
                p.held=true; p.order=null; p.post=[p.x,p.z];
                p.commandMove.g.men=p.commandMove.g.men.filter(m=>m!==p);
                p.commandMove=null;
            }
            missing++;
        }
    }
    for (const g of groups.values()) {
        if (g.mode==='move' && g.men.length) {
            const span=preferredCrossing(g.men,g.x,g.z,riverBank(g.x,g.z));
            if (span) for (const p of g.men) if (!p.commandMove.bank) p.commandMove.span=span.key;
        }
        g.men=g.men.filter(p=>!TROOPS[p.troop].siege);
        if (g.men.length>1) {
            const v=Math.min(...g.men.map(p=>p.speed));
            for (const p of g.men) p.march={g,v};
        }
    }
    for (const p of staged) if (p.commandMove) queueCommandPath(p);
    if (!S.battle && Array.isArray(data.battle)) {
        const [list,n,t,kills,phase]=data.battle, men=refs(list).filter(p=>p.order==='attack'||p.order==='move');
        if (men.length && Number.isFinite(n) && Number.isFinite(t) && t<=S.t) {
            const pending=phase===1&&supportsAssaultCancellation();
            S.battle={att:0,men,n:pending?S.battleN+1:n,t,kills:Number.isFinite(kills)?kills:0,pending}; battleT=0;
        }
    }
    return missing;
}
// The checkpoint names referenced passengers and their hull by row index. Route waypoints are always rebuilt.
function saveFerries(living,standing) {
    const pi=new Map(living.map((p,i)=>[p,i]));
    const fallback=new Map(), states=[];
    if (!localFerry()) return {fallback,states};
    const refs=men=>men.flatMap(p=>pi.has(p)?[pi.get(p)]:[]);
    for (const [i,yard] of standing.entries()) {
        const sh=yard.ship;
        if (yard.side!==0 || !sh || !savedXY([sh.x,sh.z])) continue;
        const aboard=(sh.aboard||[]).filter(p=>!p.dead&&p.boarded===sh);
        const loading=sh.state==='load'&&sh.loading?safeLoadState(sh.loading):null;
        const sail=sh.state==='sail'&&sh.dest&&savedXY([sh.dest.x,sh.dest.z])
            ? [sh.dest.x,sh.dest.z,!!sh.dest.unload,sh.dest.then==='home'] : null;
        const safe=sh.safeShore&&savedXY(sh.safeShore)?sh.safeShore : ferryDryNear(yard.x,yard.z,17,riverBank(yard.x,yard.z));
        if (safe) for(const p of aboard) fallback.set(p,safe);
        if (!aboard.length&&!loading&&!sail&&Math.hypot(sh.x-sh.home[0],sh.z-sh.home[1])<.15) continue;
        states.push([i,[sh.x,sh.z],refs(aboard),loading,sail,safe,Number.isFinite(sh.mesh.rotation.y)?sh.mesh.rotation.y:0]);
    }
    return {fallback,states};
    function safeLoadState(ld) {
        const waiting=refs(ld.men.filter(p=>!p.dead&&!p.boarded&&p.order==='ferry'));
        const auto=ld.auto&&savedXY([ld.auto.x,ld.auto.z])?[ld.auto.x,ld.auto.z]:null;
        return savedXY(ld.bp)&&Number.isFinite(ld.t)?[ld.bp,waiting,Math.min(Math.max(0,ld.t),45),auto]:null;
    }
}
function restoreFerries(rows,people,standing,shift) {
    if (!localFerry()||!Array.isArray(rows)) return 0;
    let warnings=0;
    const seen=new Set(), usedYards=new Set();
    const refs=indices=>Array.isArray(indices)?[...new Set(indices.filter(i=>Number.isInteger(i)&&i>=0).map(i=>people[i]))]
        .filter(p=>p?.side===0&&p.role==='soldier'&&!p.dead&&!seen.has(p)):[];
    for (const row of rows) {
        if (!Array.isArray(row)) continue;
        const [i,position,cargo,loading,sail,lastShore,heading]=row;
        const yard=Number.isInteger(i)&&i>=0?standing[i]:null, sh=yard?.ship;
        const passengers=refs(cargo), waiting=refs(loading?.[1]).filter(p=>!passengers.includes(p));
        for(const p of [...passengers,...waiting])seen.add(p);
        const keep=S.sides[0]?.keep, safe=savedXY(lastShore)&&!shift?lastShore:null;
        const wet=!shift&&savedXY(position)&&wetCell(...W.cellOf(...position))&&deep(...position);
        const canRecover=!!(yard?.alive&&yard.side===0&&sh&&wet&&!usedYards.has(yard));
        if(!canRecover) { fallback(passengers,waiting,safe,keep); continue; }
        usedYards.add(yard);
        [sh.x,sh.z]=position;
        sh.recoveredAfloat=sh.noBerth;
        sh.safeShore=safe;
        if(Number.isFinite(heading))sh.mesh.rotation.y=heading;
        const bp=Array.isArray(loading)&&Number.isFinite(loading[2])&&waiting.length?ferryBoardingShore(yard,waiting):null;
        if (bp) {
            sh.state='load';
            sh.safeShore=bp.slice();
            sh.loading={men:[...passengers,...waiting],bp,t:Math.max(0,Math.min(36,loading[2]))};
            if(savedXY(loading[3]))sh.loading.auto={x:loading[3][0],z:loading[3][1]};
            for(const p of waiting)ferryApproach(p,sh.loading.bp);
        } else if (sail!==null && (!Array.isArray(sail)||!savedXY(sail.slice(0,2))||!sailShip(yard,sail[0],sail[1],sail[2]===true,sail[3]===true?'home':null,true))) {
            fallback(passengers,waiting,safe,keep);
            [sh.x,sh.z]=sh.home;sh.recoveredAfloat=false; sh.state='dock'; sh.dest=null;
            continue;
        } else if (loading!==null) {
            fallback(passengers,waiting,safe,keep);
            [sh.x,sh.z]=sh.home;sh.recoveredAfloat=false; sh.state='dock'; sh.dest=null;
            continue;
        }
        for(const p of passengers)ferryCarry(p,sh);
    }
    return warnings;
    function fallback(cargo,waiting,safe,keep) {
        if(cargo.length||waiting.length)warnings++;
        for(const p of cargo) {
            const here=[p.x,p.z];
            const loc=(safe&&ferryDryNear(...safe,18,riverBank(...safe)))||ferryDryNear(...here,16,riverBank(...here))||
                (keep?.alive&&ferryDryNear(keep.x+5,keep.z+5,35,riverBank(keep.x,keep.z)));
            if(loc)ferrySetAshore(p,...loc);else { ferryClearUnit(p);p.order=null;p.held=true; }
        }
        for(const p of waiting) { ferryClearUnit(p);p.order=null;p.held=true; }
    }
}
function savePaidSiegeJobs(living,standing) {
    if(!paidSiegeCheckpointMode())return [];
    const index=new Map(standing.map((b,i)=>[b,i]));
    return living.flatMap((p,i)=>{
        const job=p.paidSiege;
        if(!job||!p.reserved||p.role!=='peasant'||!localPaidSiege(p.side,TROOPS[job.troop]||{}))return [];
        const inQueue=a=>!!a&&(p.act===a||p.queue.includes(a));
        const left=inQueue(job.work)?Math.max(0,Math.min(2,job.work.left??job.work.t)):0;
        return [[i,job.troop,index.get(job.bar)??-1,job.at,inQueue(job.walk),left]];
    });
}
function restorePaidSiegeJobs(rows,people,standing,shift,peopleRows) {
    if(!paidSiegeCheckpointMode()||!Array.isArray(rows))return;
    const seen=new Set();
    for(const row of rows){
        if(!Array.isArray(row))continue;
        const [i,t,b,at,walk,left]=row,p=people[i];
        if(!Number.isInteger(i)||i<0||!p||seen.has(p)||p.side!==0||p.role!=='peasant'||p.dead||p.reserved||
            typeof t!=='string'||!Object.hasOwn(TROOPS,t)||!TROOPS[t].siege||typeof walk!=='boolean'||!Number.isFinite(left)||left<0||left>2)continue;
        const barr=Number.isInteger(b)&&b>=0?standing[b]:null;
        const validBarr=barr?.alive&&barr.kind==='barracks'&&barr.side===p.side?barr:null;
        const newAt=(!shift&&savedXY(at)&&!W.isWater(...at)?at:null)||
            (validBarr?doorOf(validBarr):null)||
            (savedXY([p.x,p.z])&&!W.isWater(p.x,p.z)?[p.x,p.z]:S.sides[p.side]?.rally);
        if(!savedXY(newAt))continue;
        const hp=peopleRows[i]?.[5];
        if(Number.isFinite(hp)&&hp>0)p.hp=hp;
        seen.add(p);
        queuePaidRecruit(p,t,validBarr,newAt,walk,left);
    }
}
let restoredOrderWarning=0, restoredFerryWarning=0;
function trainingCheckpoint(living,standing){
    const b=S.battle, active=b&&{att:b.att,t:b.t,n:b.n,kills:b.kills||0,pending:!!b.pending,men:b.men.map(p=>living.indexOf(p)).filter(i=>i>=0)};
    return {v:1,status:tut.status,step:GOALS[goalI]?.key||'',defenseTour:tut.defenseTour||0,resourceLessonDone:tut.resourceLessonDone===true,...(tut.resourceBarExplained?{resourceBarExplained:true}:{}),deferred:tut.deferred.slice(),tabs:tut.tabs,tr:tut.tr,def:tut.def,defRound:tut.defRound||0,defNext:tut.defNext||0,t:tut.t,climbed:!!tut.climbed,pinned:!!tut.pinned,unpinned:!!tut.unpinned,walled:!!tut.walled,scrolled:!!tut.scrolled,upgraded:!!tut.upgraded,guardSeen:!!tut.guardSeen,wallAutoSeen:!!tut.wallAutoSeen,wallAutoExplained:!!tut.wallAutoExplained,wallManualSeen:!!tut.wallManualSeen,sent:!!tut.sent,returned:!!tut.returned,wallTower:!!tut.wallTower,eng:{mangtower:!!tut.eng?.mangtower,volleytower:!!tut.eng?.volleytower},wall:!!tut.wallLessonBuilt,
        men:tut.men.map(p=>living.indexOf(p)).filter(i=>i>=0),active,positions:living.flatMap((p,i)=>{const at=standing.indexOf(p.onWall||p.climb);return at>=0||p.pinned?[[i,at,!!p.pinned]]:[];}),tab};
}
function restoreTrainingCheckpoint(c,people,buildings){
    if(c?.v!==1){
        if(goalI>=GOALS.length)tut.status='completed';
        else {tut.tabs=goalI>0?CASTLE_TABS.length:0;if(goalI>=GOALS.findIndex(g=>g.key==='g11')){tut.climbed=tut.pinned=tut.unpinned=true;tut.def=goalI>GOALS.findIndex(g=>g.key==='g12')?2:0;}}
        return;
    }
    tut.status=['completed','skipped'].includes(c.status)?c.status:'active';
    tut.deferred=Array.isArray(c.deferred)?[...new Set(c.deferred.filter(k=>typeof k==='string'&&(k==='g9-wall'||k==='g9-tower'||k!=='g9'&&GOALS.some(g=>g.key===k))))]:[];
    if(tut.status==='active'&&!c.step&&tut.deferred.length)goalI=GOALS.length;
    const resumeStep=c.step==='g10b'&&!c.guardSeen&&tut.status==='active'?'g22':c.step;
    const index=GOALS.findIndex(g=>g.key===resumeStep);if(index>=0)goalI=index;
    tut.defenseTour=Number.isInteger(c.defenseTour)?Math.max(0,Math.min(DEFENSE_TOUR.length,c.defenseTour)):0;
    tut.resourceBarExplained=c.resourceBarExplained===true;
    tut.resourceLessonDone=c.resourceLessonDone===true||(c.resourceLessonDone===undefined&&(tut.status!=='active'||goalI>=GOALS.findIndex(g=>g.key==='g9')));
    tut.tabs=Number.isInteger(c.tabs)?Math.max(0,Math.min(CASTLE_TABS.length,c.tabs)):0;
    for(const t of ['spear',...TUT_TROOPS,...TUT_SIEGE])if(Number.isInteger(c.tr?.[t]))tut.tr[t]=Math.min(2,Math.max(0,c.tr[t]));
    for(const f of ['climbed','pinned','unpinned','walled','scrolled','upgraded','guardSeen','wallAutoSeen','wallAutoExplained','wallManualSeen','sent','returned','wallTower'])tut[f]=c[f]===true;
    tut.eng={mangtower:c.eng?.mangtower===true,volleytower:c.eng?.volleytower===true};
    tut.wallLessonBuilt=c.wall===true&&count('wall')>=12;
    const members=(a,side)=>Array.isArray(a)?a.filter(Number.isInteger).map(i=>people[i]).filter(p=>p?.side===side&&!p.dead&&p.role==='soldier'):[];
    tut.def=[0,1,2].includes(c.def)?c.def:0;tut.men=members(c.men,1);tut.t=Number.isFinite(c.t)?Math.min(c.t,S.t):S.t;
    tut.defRound=Number.isInteger(c.defRound)?Math.max(0,Math.min(PRACTICE_DEFENSE_WAVES,c.defRound)):0;
    tut.defNext=Number.isFinite(c.defNext)&&tut.defRound<PRACTICE_DEFENSE_WAVES?Math.min(S.t+12,c.defNext):0;
    if(tut.def===1&&!tut.men.length&&!tut.defNext)tut.def=2;
    if(CASTLE_TABS.includes(c.tab))tab=c.tab;
    if(Array.isArray(c.positions))for(const row of c.positions){
        if(!Array.isArray(row)||!row.slice(0,2).every(Number.isInteger))continue;
        const [i,j,pinned]=row,p=people[i],b=buildings[j];if(p?.side!==0||p.role!=='soldier'||p.civilGuard)continue;
        if(b?.side===0&&liveRoof(b)&&roofSpace(b,p)) {p.onWall=b;p.x=b.x;p.z=b.z;p.y=roofH(b);p.post=[b.x,b.z];p.pinned=pinned===true;}
    }
    const a=c.active;
    if(tut.status==='active'&&a?.att===0){
        // Older Training versions could have saved an active practice assault. Do not resume an attack in the recall lesson.
        tut.sent=false;
        for(const p of members(a.men,0)){p.order=null;p.goalB=p.targetB=null;p.post=[p.x,p.z];}
    }
    if(tut.status==='active'&&a?.att===1){
        const men=members(a.men,a.att),k=S.sides[1-a.att]?.keep;
        if(k&&men.length){
            S.battle={att:a.att,t:Number.isFinite(a.t)?Math.min(a.t,S.t):S.t,n:Number.isInteger(a.n)&&a.n>0?a.n:S.battleN+1,kills:Number.isInteger(a.kills)?a.kills:0,pending:a.pending===true,men};
            for(const p of men)if(!p.onWall){p.order='attack';p.goalB=p.targetB=k;walkTo(p,k.x,k.z);}
        } else if(a.att===0)tut.sent=false;
    }
}
function saveGame(quiet = true, syncOnline = true, baselineOnly = false) {
    if(STORY)return false;
    if (TEST_DEFENSE || (ONCASTLE && !guardOwnerReady)) return false;
    if (wiping || RESERVE_ONLY || loadSaveFence || recovery || renderer.getContext().isContextLost()) return false;
    if (!S.sides[0] || S.over || S.qb || S.raid || capturePractice) return false;
    const pendingAllowed=paidSiegeCheckpointMode();
    const living = S.people.filter(p=>!p.dead&&(!p.reserved||(pendingAllowed&&p.paidSiege))&&p.role!=='trader');
    const standing = S.buildings.filter(b => b.alive);
    const ferries=saveFerries(living,standing), paidSiegeJobs=savePaidSiegeJobs(living,standing);
    const civilGuards=civilGuardMode()?living.flatMap((p,i)=>p.civilGuard?[i]:[]):[];
    const guardRoofs=castleGuardMode()?living.flatMap((p,i)=>p.civilGuard&&p.castleGuard?[[i,standing.indexOf(p.onWall)]]:[]):[];
    const mobileGateMounts=gateTransferMode()?living.flatMap((p,i)=>p.gateMount&&p.gateMount.gate.mobileCrew===p&&standing.includes(p.gateMount.gate)?[[i,standing.indexOf(p.gateMount.gate)]]:[]):[];
    const autoDryParts=standing.flatMap((b,i)=>b.autoDry&&b.side===0&&AUTO_DRY_TYPES.has(b.kind)?[i]:[]);
    const fixedRoofMounts=gateTransferMode()?standing.flatMap((b,i)=>b.roofAsset?[[i,b.roofAsset.kind,...b.roofAsset.base,Math.round(b.roofAsset.hp)]]:[]):[];
    const preparedHarbors=standing.flatMap((b,i)=>b.harbor?[[i,...b.harbor.shore,...b.harbor.mooring,...b.harbor.exit]]:[]);
    const chainGates=standing.flatMap((b,i)=>b.kind==='gate'&&b.side===0&&b.chainGateAxis?[[i,b.chainGateAxis]]:[]);
    const data = {
        ...(preparedHarbors.length?{preparedHarbors}:{}),
        ...(TEST_HOME ? {testCastlePlaced} : {}),
        ...(classicTraining()?{classicCheckpoint:trainingCheckpoint(living,standing)}:{}),
        ...(captureReady&&S.fallen===1?{pendingCastleCapture:true}:{}),
        ...(PRIVATE_TEST_APP&&S.warN>1&&S.sides[0]?.keep?{activeKeep:[S.sides[0].keep.i0,S.sides[0].keep.j0]}:{}),
        v: 1, n: W.N, map: W.MAP, waterV: W.DRY_LAND_RIVER ? 2 : 1, warN: S.warN || 1, t: S.t, diff: S.diff, goalI, lang: LANG, glory: S.glory, record: S.record, lv: S.lv, battleN: S.battleN, giftT: S.giftT,
        sides: S.sides.map(sd => ({ leader: sd.leader, col: sd.col, style: sd.style, ai: sd.ai, res: sd.res, popularity: sd.popularity, tax: sd.tax, foodT: sd.foodT, armyT: sd.armyT, waveT: sd.waveT,
            plan: sd.plan, buildT: sd.buildT, waves: sd.waves || 0, towerN: sd.towerN || 0, rally: sd.rally, ring: sd.ring || null, lost: sd.lost, reserve: sd.reserve || null,
            ...(castleSiegeRules() && sd.siegeReserve?.length ? { siegeReserve: sd.siegeReserve } : {}) })),
        buildings: standing.map(b => [b.side, b.kind, b.i0, b.j0, Math.round(b.hp), +b.rise.toFixed(3), +(b.grow || 0).toFixed(3), b.engine || 0, b.gateMode || 0, b.wallUp ? 1 : 0, ...(b.bridgeWork ? [[b.bridgeWork.key, b.bridgeIndex, b.bridgeWork.count, b.bridgeWork.axis, +b.bridgeWork.time.toFixed(3), b.bridgeWork.ready ? 1 : 0]] : [])]),
        people: living.map(p => {
            const moving=p.castleGuard&&p.guardRoofMove;
            const [x,z]=p.gateMount?.ground||ferries.fallback.get(p)||(moving?[moving.fromX,moving.fromZ]:[p.x,p.z]);
            return [p.side,p.role==='worker'?'peasant':p.role,p.troop,+x.toFixed(2),+z.toFixed(2),Math.round(p.hp),p.post?p.post.map(v=>+v.toFixed(1)):null];
        }),
        ...(ferries.states.length?{ferryTrips:ferries.states}:{}),
        ...(paidSiegeJobs.length?{paidSiegeJobs}:{}),
        ...(civilGuards.length?{civilGuards}:{}),
        ...(guardRoofs.length?{castleGuardRoofs:guardRoofs}:{}),
        ...(chainGates.length?{chainGates}:{}),
        ...(mobileGateMounts.length?{mobileGateMounts}:{}),
        ...(fixedRoofMounts.length?{fixedRoofMounts}:{}),
        ...(autoDryParts.length?{autoDryParts}:{}),
        ...(autoPerimeterJournal?{autoPerimeter:autoPerimeterJournal}:{}),
        ...(S.autoWallFreeUsed?{autoWallFreeUsed:true}:{}),
        ...(cityStreetRules()&&streetLayoutRev?{streetLayoutRev}:{}),
        felled: W.trees.filter(t => !t.alive || t.grow !== undefined).map(t => t.id), treeV: W.TREE_LAYOUT,
        groveClosed: [...groveClosed].sort((a,b) => a-b),
        playerOrders: savePlayerOrders(living,standing),
        castleView: [cam.tx,cam.tz,cam.dist,cam.pitch,cam.yaw].map(v=>+v.toFixed(3))
    };
    if (!PEACE) {
        const ids = new Map(standing.map((b, i) => [b, i]));
        const rows = living.flatMap((p, i) => p.side === 1 && p.role === 'soldier' && p.order === 'attack' ? [[i, ids.get(p.goalB) ?? -1]] : []);
        if (rows.length) data.enemyRaidOrders = rows;
    }
    const wave = S.battle;
    if (!PEACE && wave?.att === 1) {
        const members = new Set(wave.men);
        const rows = living.flatMap((p, i) => p.side === 1 && p.role === 'soldier' && members.has(p) ? [[i, p.order === 'attack']] : []);
        if (rows.length) data.enemyWave = { rows, n: wave.n, t: wave.t, kills: wave.kills };
    }
    if (baselineOnly) { if(ONCASTLE&&!PRIVATE_TEST_APP)castleGuard.baseline(data); return true; }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { return false; }
    if (!quiet) toast(guardLegacyMode?(AE('اتحفظت على الجهاز. جاري التحقق من النشر…','Saved on this device. Checking publication…')):L('saved'));
    // signed in to the online game: the world sees his castle as it is now (at most every 3 minutes, or at once on a hand save)
    if (syncOnline && ONCASTLE && !PRIVATE_TEST_APP && ON.profile() && S.sides[0] && (!quiet || guardLegacyMode || Date.now() - lastSync > 180e3)) {
        lastSync=Date.now();
        castleGuard.write(ON.profile(),data,{quiet,leader:S.sides[0].leader,style:S.sides[0].style}).then(o=>{if(o.kind==='conflict'){toast(guardText('conflict'),true);sessionStorage.setItem('castle-guard-notice','conflict');}else if(o.kind==='offline'||o.kind==='storage'){lastSync=0;if(!quiet)toast(AE('اتحفظت القلعة على الجهاز، لكن ما قدرناش نأكد المزامنة. جرّب تاني.','Castle saved on this device. Sync could not be confirmed. Try again.'),true);}else if(!quiet&&guardLegacyMode){const ar=LANG==='ar';if(o.kind==='synced')toast(AE('القلعة اتنشرت أونلاين.','Castle published online.'));else if(o.kind==='unchanged')toast(AE('اتحفظت على الجهاز. مفيش تغيير جديد يتنشر.','Saved on this device. Nothing new to publish.'));else toast(AE('اتحفظت على الجهاز بس. جرّب النشر تاني.','Saved on this device only. Try publishing again.'),true);}});
    }
    // Test 228: a registered player's Online castle is published on every save (at most every 90 s, and at once on
    // a hand save), so it stays online for everyone to see and attack, even while he is away.
    if (syncOnline && TEST_HOME && !TEST_DEFENSE && data.testCastlePlaced === true) autoPublishCastle(data, !quiet);
    return true;
}
let lastAutoPublish=0,autoPublishBusy=false;
function autoPublishCastle(data,now){
    const service=testService();
    if(autoPublishBusy||!service?.profile?.()||typeof service.publish!=='function')return;
    if(!now&&Date.now()-lastAutoPublish<90e3)return;
    lastAutoPublish=Date.now();autoPublishBusy=true;
    service.publish(data).catch(()=>{lastAutoPublish=Date.now()-60e3;}).finally(()=>{autoPublishBusy=false;});
}
function streetCastleUrl(map){
    const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('map',W.MAP_LIST.includes(map)?map:W.MAP);u.searchParams.set('lang',LANG);if(TEST_HOME)u.searchParams.set('oncastle','1');return u.href;
}
function continueStreetCastle(map){
    if(!TEST_HOME)sessionStorage.setItem('loadsave','1');
    sessionStorage.setItem('introSeen','1');sessionStorage.removeItem('openOnline');
    loadSaveFence=true;showLoading();location.replace(streetCastleUrl(map));
}
function readStagedStreet(data){
    if(!cityStreetRules())return data;
    try{
        sessionStorage.removeItem('saladin-local-street-stage-v1');sessionStorage.removeItem('saladin-local-street-stage-v2');
        const raw=sessionStorage.getItem(STREET_STAGE);sessionStorage.removeItem(STREET_STAGE);if(!raw)return data;
        const draft=JSON.parse(raw),old=localStorage.getItem(SAVE_KEY);
        if(old!==draft.original||old!==JSON.stringify(data)||!localStorage.getItem(STREET_BACKUP))return data;
        const buildings=applyStreetRows(data.buildings,draft.moves);if(!buildings)return data;
        const candidate={...data,buildings,streetLayoutRev:draft.remaining===0?STREET_REV:Math.min(1,Number(data.streetLayoutRev)||0)};
        streetApplied={old,candidate,valid:false};return candidate;
    }catch{return data;}
}
function finishStagedStreet(){
    const check=streetApplied;
    try{
        if(!check.valid||localStorage.getItem(SAVE_KEY)!==check.old||!localStorage.getItem(STREET_BACKUP))throw Error('street apply preflight');
        localStorage.setItem(SAVE_KEY,JSON.stringify(check.candidate));streetApplied=null;
        if(streetLayoutRev<STREET_REV)streetContext={data:check.candidate,loadedBuildings:S.buildings.filter(b=>b.alive)};
        return true;
    }catch{
        streetApplied=null;continueStreetCastle(check.candidate.map);return false;
    }
}
function computeOldStreets(){
    if(!streetContext||S.battle||S.raid||S.over)return null;
    const {data,loadedBuildings}=streetContext;
    const keep=S.sides[0].keep;if(!keep?.alive)return null;
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw||raw!==JSON.stringify(data)||data.buildings.length!==loadedBuildings.filter(Boolean).length)return null;
    const reserved=new Set(),ref=new Set();
    const reserve=at=>{if(!Array.isArray(at)||!at.slice(0,2).every(Number.isFinite))return;const [i,j]=W.cellOf(at[0],at[1]);if(W.inGrid(i,j))reserved.add(W.idx(i,j));};
    for(const row of data.people){reserve(row.slice(3,5));reserve(row[6]);}
    for(const row of data.playerOrders?.rows||[]){if(row[3]>=0)ref.add(row[3]);if(row[4]>=0)ref.add(row[4]);reserve(row[5]);}
    for(const row of data.ferryTrips||[]){ref.add(row[0]);reserve(row[1]);reserve(row[3]?.[0]);reserve(row[5]);}
    for(const row of data.paidSiegeJobs||[]){ref.add(row[2]);reserve(row[3]);}
    for(const row of data.enemyRaidOrders||[])if(row[1]>=0)ref.add(row[1]);
    for(const at of data.sides.map(x=>x.rally))reserve(at);
    const struct=streetStructures(),rowDefs=data.buildings;
    const rows=loadedBuildings.map((b,index)=>{
        const attached=streetWallAttached(b,struct),own=b.side===0,kind=b.kind,structural=attached||['wall','gate','moat','bridge','campfire'].includes(kind);
        const openGate=b.def.gate&&own&&b.gateMode!=='shut';
        return {index,i:b.i0,j:b.j0,w:b.def.w,d:b.def.d,owned:own,needsGap:own&&cityGapKind(kind)&&!attached,kind,
            skipGap:!own||['moat','bridge','campfire'].includes(kind),
            blocks:!(kind==='farm'||kind==='campfire'||b.def.moat||openGate||b.def.bridge&&bridgeOpen(b)),passWater:!!(b.def.bridge&&bridgeOpen(b)),
            movable:own&&!structural&&b.rise>=1&&!b.engine&&!b.ship&&!b.boat&&!b.def.need&&!STREET_ANCHORS.has(kind)&&!ref.has(index)&&!rowDefs[index][9]};
    });
    const k0=keep.x,k1=keep.z,bank=riverBank(k0,k1),N=W.N;
    const terrain=k=>!(W.flags[k]&(W.F_WATER|W.F_EDGE|W.F_TREE));
    const groundRoute=c=>{if(!W.inGrid(...c))return -1;return W.idx(...c);};
    const roofs=new Set((data.castleGuardRoofs||[]).map(x=>x[0]));
    const aboard=new Set((data.ferryTrips||[]).flatMap(x=>x[2]||[]));
    const troops=[...new Set(data.people.flatMap((p,i)=>p[0]===0&&(p[1]==='soldier'||p[1]==='lord')&&!roofs.has(i)&&!aboard.has(i)&&riverBank(p[3],p[4])===bank?[groundRoute(W.cellOf(p[3],p[4]))]:[]))];
    const staticRoute=auditWholeDistrict(rows.filter(b=>!b.movable),{N,terrain,bounds:[1,N-2,1,N-2]});
    const legal=(old,p)=>{
        if(p.i===old.i&&p.j===old.j)return true; // existing legal save land remains a candidate
        const [x,z]=centreOf(p.i,p.j,p.w,p.d);if(Math.hypot(x-k0,z-k1)>69||riverBank(x,z)!==bank)return false;
        let lo=1e6,hi=-1e6;
        for(let j=p.j;j<p.j+p.d;j++)for(let i=p.i;i<p.i+p.w;i++){
            const k=W.idx(i,j);if(reserved.has(k)||!terrain(k)||(W.flags[k]&W.F_FORD))return false;
            if(!staticRoute.canReach(k))return false;
            const y=W.groundHeight(...W.cellCenter(i,j));lo=Math.min(lo,y);hi=Math.max(hi,y);
        }
        return hi-lo<2.1;
    };
    const params={N,terrain,units:troops,reference:staticRoute.canReach,legal};
    const before=auditWholeDistrict(rows,params),plan=planWholeDistrict(rows,params);
    return {...plan,initial:before.pairs.length,remaining:plan.audit.pairs.length,missingDoor:plan.audit.access.length,blockedSide:plan.audit.blockedSides.length,unreachable:plan.audit.pockets.length,rows,raw};
}
function maybeAutoStreets(){
    if(!streetLoadPermit||!loadSaveFence||!streetContext||streetLayoutRev>=STREET_REV||!cityStreetRules()||S.battle||restoredFerryWarning||restoredOrderWarning||placing||document.hidden||adHold)return false;
    streetLoadPermit=false;
    try{
        const plan=computeOldStreets();if(!plan?.complete)return false;
        // A blocked layout can retry after a real change, not every frame or every reload.
        const signature=JSON.stringify([W.MAP,plan.rows.map(b=>[b.i,b.j,b.kind,b.movable]),plan.moves.map(m=>m.to)]);
        if(sessionStorage.getItem(STREET_ATTEMPT)===signature)return false;
        sessionStorage.setItem(STREET_ATTEMPT,signature);
        if(!plan.moves.length){
            if(plan.remaining===0&&localStorage.getItem(SAVE_KEY)===plan.raw){
                const data={...streetContext.data,streetLayoutRev:STREET_REV};localStorage.setItem(SAVE_KEY,JSON.stringify(data));streetLayoutRev=STREET_REV;streetContext=null;
            }
            return false;
        }
        if(localStorage.getItem(SAVE_KEY)!==plan.raw)return false;
        // Retain the first pre-migration save. The live key stays unchanged until the candidate renders and validates.
        if(!localStorage.getItem(STREET_BACKUP))localStorage.setItem(STREET_BACKUP,plan.raw);
        if(!localStorage.getItem(STREET_BACKUP))return false;
        sessionStorage.setItem(STREET_STAGE,JSON.stringify({original:plan.raw,moves:plan.moves,remaining:plan.remaining}));
        continueStreetCastle(streetContext.data.map||W.MAP);return true;
    }catch{try{sessionStorage.removeItem(STREET_STAGE);}catch{}return false;}
}
function savedGame() { if(STORY)return null;try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
// Only ordinary offline Castle save slots may enter this local legacy recovery.
const LEGACY_CAPTURE_BACKUP='-before-legacy-capture-recovery-v1';
const LEGACY_CAPTURE_BYPASS='saladin-legacy-capture-recovery-bypass';
let legacyCaptureStage=null;
function stageLegacyCastleCapture(data){
    if(!PRIVATE_TEST_APP||STORY||TRAIN||QB||RAID||ONCASTLE||isolatedEntry||RESERVE_ONLY||ADVISOR_TEST||TEST_DEFENSE||
       S.qb||S.raid||!['saladin-save-1',NEXT_CASTLE_KEY].includes(SAVE_KEY))return data;
    try{
        if(sessionStorage.getItem(LEGACY_CAPTURE_BYPASS)===SAVE_KEY){sessionStorage.removeItem(LEGACY_CAPTURE_BYPASS);return data;}
        if(!Array.isArray(data.activeKeep))return data;
        const expected=localStorage.getItem(SAVE_KEY),historical=localStorage.getItem(SAVE_KEY+'-before-capture');
        if(expected!==JSON.stringify(data)||!historical)return data;
        const repairBackup=localStorage.getItem(SAVE_KEY+LEGACY_CAPTURE_BACKUP);
        if(repairBackup!==null&&repairBackup!==expected)return data;
        const loc=b=>centreOf(b[2],b[3],DEF.keep.w,DEF.keep.d);
        const plan=legacyCapturePlan(data,JSON.parse(historical),{
            map:W.MAP,n:W.N,
            sameHomeRally:(b,r)=>savedXY(r)&&Math.hypot(r[0]-loc(b)[0],r[1]-loc(b)[1])<55&&riverBank(...r)===riverBank(...loc(b)),
            inFormerDistrict:(b,x,z)=>Math.hypot(x-loc(b)[0],z-loc(b)[1])<=60,
            homeSlots:(home,rally,buildings,people,returning)=>{
                const solid=new Set(),keptUnits=new Set();
                for(const [,kind,i,j] of buildings){const def=DEF[kind];if(!def)return [];for(const [a,b] of footprintCells(i,j,def.w,def.d))solid.add(W.idx(a,b));}
                for(const [i,row] of people.entries())if(!returning.has(i)&&Array.isArray(row)&&savedXY(row.slice(3,5))){const c=W.cellOf(row[3],row[4]);if(W.inGrid(...c))keptUnits.add(W.idx(...c));}
                const [ci,cj]=W.cellOf(...rally),[hx,hz]=loc(home),bank=riverBank(hx,hz),spots=[];
                for(let r=0;r<=28&&spots.length<Math.max(1,returning.size);r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
                    if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
                    const i=ci+dx,j=cj+dz;if(!W.inGrid(i,j)||i<2||j<2||i>=W.N-2||j>=W.N-2)continue;
                    const k=W.idx(i,j),xy=W.cellCenter(i,j),[x,z]=xy;
                    if(solid.has(k)||keptUnits.has(k)||W.occ[k]>=0||W.flags[k]&(W.F_EDGE|W.F_WATER|W.F_FORD|W.F_TREE)||W.isWater(x,z)||
                       Math.hypot(x-hx,z-hz)>56||riverBank(x,z)!==bank)continue;
                    spots.push(xy);
                }
                return spots;
            }
        });
        if(!plan)return data;
        legacyCaptureStage={...plan,expected,historical,oldMap:data.map,valid:false};
        return plan.data;
    }catch{return data;}
}
function abortLegacyCastleCapture(){
    const stage=legacyCaptureStage;
    if(!stage)return false;
    legacyCaptureStage=null;
    try{
        sessionStorage.setItem(LEGACY_CAPTURE_BYPASS,SAVE_KEY);sessionStorage.setItem('loadsave','1');sessionStorage.setItem('introSeen','1');
        const u=new URL(streetCastleUrl(stage.oldMap));if(NEXT_CASTLE)u.searchParams.set('camp','next');
        showLoading();location.replace(u.href);
    }catch{recoveryScreen(4,'graphicsFailed');}
    return true;
}
function finishLegacyCastleCapture(){
    const stage=legacyCaptureStage;
    if(!stage)return 0;
    try{
        if(stage.valid&&localStorage.getItem(SAVE_KEY+'-before-capture')===stage.historical&&
           commitLegacyCapture(localStorage,SAVE_KEY,SAVE_KEY+LEGACY_CAPTURE_BACKUP,stage.expected,JSON.stringify(stage.data))){
            legacyCaptureStage=null;return 1;
        }
    }catch{}
    abortLegacyCastleCapture();return -1;
}
function loadGame(data,fromContinue=false) {
    streetLoadPermit=fromContinue&&!TRAIN&&cityStreetRules();streetContext=null;
    legacyCaptureStage=null;
    data=readStagedStreet(data);
    if(!streetApplied)data=stageLegacyCastleCapture(data);
    if(streetApplied||legacyCaptureStage)streetLoadPermit=false;
    const dryJournal=data.autoPerimeter;
    autoPerimeterJournal=PRIVATE_TEST_APP&&cityStreetRules()&&!TEST_DEFENSE&&dryJournal?.v===1&&dryJournal.n===W.N&&dryJournal.map===W.MAP&&Array.isArray(dryJournal.ops)&&dryJournal.ops.length<=800&&['active','finished','stopped'].includes(dryJournal.status)?dryJournal:null;
    S.autoWallFreeUsed=data.autoWallFreeUsed===true||!!dryJournal;   // a castle that already had a ring used its free one
    wallViewPick=null;lastWallTail=null;
    loadSaveFence = true; loadPrepared = false; showLoading();
    renderProbe('LOAD', [performance.now(), 1, data.people?.length || 0, data.buildings?.length || 0]);
    streetLayoutRev=Number.isInteger(data.streetLayoutRev)?data.streetLayoutRev:0;S.t = data.t;
    S.diff = data.diff || 'normal';
    S.warN = data.warN || 1;
    if (data.lv) { S.glory = data.glory; S.record = data.record; S.lv = {...data.lv}; S.battleN = data.battleN; S.giftT = data.giftT || 0; }
    if(cityStreetRules()&&S.lv.harbor===undefined&&data.buildings?.some(b=>b[0]===0&&b[1]==='shipyard'))S.lv.harbor=Math.max(1,Math.min(5,Number(S.lv.keep)||1));
    data.sides.forEach((o, side) => {
        const sd = newSide(side, o.style, o.ai);
        for (const k of Object.keys(RES)) if (typeof o.res[k] !== 'number' || !isFinite(o.res[k])) o.res[k] = 0;
        Object.assign(sd, { res: o.res, popularity: o.popularity, tax: o.tax, foodT: o.foodT, armyT: o.armyT, waveT: o.waveT, plan: o.plan, buildT: o.buildT,
            waves: o.waves, towerN: o.towerN, rally: o.rally, ring: o.ring, lost: o.lost, leader: o.leader, col: o.col, reserve: o.reserve && typeof o.reserve === 'object' ? o.reserve : null });
        if (castleSiegeRules() && Array.isArray(o.siegeReserve)) sd.siegeReserve=o.siegeReserve.filter(row=>Array.isArray(row)
            && typeof row[0]==='string' && Object.hasOwn(TROOPS,row[0]) && TROOPS[row[0]].siege
            && (row[1]===null || (Number.isFinite(row[1]) && row[1]>0))).map(([kind,hp,crew])=>[kind,hp,crew===true]);
        S.sides[side] = sd;
    });
    siegeReserveT=0;
    const shift = (W.N - (data.n || 96)) / 2, mapShift = shift * W.CELL;
    groveClosed.clear(); groveArmy.clear(); groveZoneT = 0;
    if (!shift && data.treeV === W.TREE_LAYOUT && Array.isArray(data.groveClosed)) {
        for (const k of data.groveClosed) if (Number.isInteger(k) && k >= 0 && W.treeAt[k] >= 0) groveClosed.add(k);
    }
    if (!shift && data.felled && data.treeV === W.TREE_LAYOUT) for (const id of data.felled) { const t = W.trees[id]; if (t && t.alive) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; } }
    bridgeWorks.clear();
    const loadedBuildings = [];
    const noLevelRows=PRIVATE_TEST_APP&&cityStreetRules()&&!TEST_DEFENSE&&Array.isArray(data.autoDryParts)?new Set(data.autoDryParts.filter(i=>Number.isInteger(i)&&i>=0&&i<data.buildings.length)):null;
    const harborRows=new Map(!shift&&Array.isArray(data.preparedHarbors)?data.preparedHarbors.filter(a=>Array.isArray(a)&&a.length===7&&a.every(Number.isFinite)).map(a=>[a[0],a.slice(1)]):[]);
    for (let [bi, [side, kind, i0, j0, hp, rise, grow, engine, gmode, wup, bridgeMeta]] of data.buildings.entries()) {
        i0 += shift; j0 += shift;
        const dry=noLevelRows?.has(bi);
        if (placeProblem(side, kind, i0, j0) === L('pBuilding')) { if(dry)throw new Error('Cannot restore a dry perimeter piece; local save is fenced'); continue; }
        // Do not show a partial castle or allow autosave when a committed dry piece cannot be restored.
        const h=kind==='shipyard'?harborRows.get(bi):null;
        const harbor=h&&W.inGrid(h[0],h[1])&&h.slice(2).every(v=>Math.abs(v)<W.HALF)&&Math.hypot(h[4]-h[2],h[5]-h[3])<=14?{shore:h.slice(0,2),mooring:h.slice(2,4),exit:h.slice(4,6)}:null;
        const b = addBuilding(side, kind, i0, j0, true,dry?{dry:true,load:true}:harbor?{harbor}:null);
        if(!b)throw new Error('Cannot restore a dry perimeter piece; local save is fenced');
        loadedBuildings[bi] = b;
        b.hp = hp; b.rise = rise; b.grow = grow;
        if (b.def.bridge && Array.isArray(bridgeMeta)) setBridgePart(b, bridgeMeta);
        if (engine && DEF[engine]) mountEngine(b, engine);
        if (gmode) b.gateMode = gmode;
        if (wup) raiseOnWall(b);
        if (rise < 1) b.mesh.scale.y = 0.02 + rise * 0.98;
        if (kind === 'keep') S.sides[side].keep = b;
        if (kind === 'campfire') S.sides[side].fire = b;
    }
    if(Array.isArray(data.chainGates))for(const row of data.chainGates){
        if(!Array.isArray(row)||!Number.isInteger(row[0])||!([1,2].includes(row[1])))continue;
        const b=loadedBuildings[row[0]];if(b?.kind==='gate'&&b.side===0)b.chainGateAxis=row[1];
    }
    if(!shift&&gateTransferMode()&&Array.isArray(data.fixedRoofMounts))for(const r of data.fixedRoofMounts){
        if(!Array.isArray(r)||r.length!==5)continue;const [id,kind,i,j,hp]=r,b=loadedBuildings[id],d=DEF[kind];
        if(!gateTransferLive(b)||b?.engine!==kind||!FIXED_ROOF_TYPES.has(kind)||!Number.isInteger(i)||!Number.isInteger(j)||!W.inGrid(i,j)||!W.inGrid(i+d.w-1,j+d.d-1)||!Number.isFinite(hp)||hp<=0)continue;
        b.roofAsset={kind,base:[i,j],hp};
    }
    for (const b of S.buildings) if (b.kind === 'wall') b.mesh.rotation.y = wallTurn(b.i0, b.j0); else if (b.kind === 'gate') b.mesh.rotation.y = b.chainGateAxis?(b.chainGateAxis===1?0:Math.PI/2):gateTurn(b.i0, b.j0, b.def.w, b.def.d);
    if(Array.isArray(data.activeKeep)&&data.activeKeep.length===2){const [x,z]=data.activeKeep,k=S.buildings.find(b=>b.side===0&&b.kind==='keep'&&b.i0===x+shift&&b.j0===z+shift);if(k)S.sides[0].keep=k;}
    for (const sd of S.sides) if (!sd.keep) {   // the keep had fallen: a stand-in so the AI and the camera still have a centre
        const [x, z] = [W.SEATS[sd.id].x, W.SEATS[sd.id].z]; sd.keep = { x, z, y: 0, alive: false, side: sd.id, kind: 'keep', def: DEF.keep };
    }
    const resumeRaids = !PEACE && !S.qb && !S.raid;
    const wave = resumeRaids ? data.enemyWave : null;
    const raidRows = resumeRaids && Array.isArray(data.enemyRaidOrders)
        ? new Map(data.enemyRaidOrders.filter(row => Array.isArray(row) && Number.isInteger(row[0]) && row[0] >= 0 && row[0] < data.people.length && Number.isInteger(row[1]))) : null;
    const resumeRows = Array.isArray(wave?.rows) && Number.isFinite(wave.n) && Number.isFinite(wave.t) && wave.t <= S.t
        ? new Map(wave.rows.filter(row => Array.isArray(row) && Number.isInteger(row[0]) && row[0] >= 0 && row[0] < data.people.length && typeof row[1] === 'boolean')) : null;
    const waveMen = [], raidOrders = [], loadedPeople = [];
    const savedActive=new Set(Array.isArray(data.playerOrders?.rows) ? data.playerOrders.rows.flatMap(r=>Array.isArray(r)&&Number.isInteger(r[0])?[r[0]]:[]) : []);
    const keepIdleOrder = new Set(), parkedSiege=new Set();
    const modernGuardRows=new Set(castleGuardMode()&&Array.isArray(data.castleGuardRoofs)?data.castleGuardRoofs.filter(row=>Array.isArray(row)&&Number.isInteger(row[0])).map(row=>row[0]):[]);
    const loadGuardEligible=(p,i)=>modernGuardRows.has(i)?castleGuardEligible(p):civilGuardEligible(p);
    const guardRows=new Set(civilGuardMode()&&Array.isArray(data.civilGuards)?data.civilGuards.filter(i=>Number.isInteger(i)&&i>=0):[]);
    const passengers=new Set(Array.isArray(data.ferryTrips)?data.ferryTrips.flatMap(r=>Array.isArray(r?.[2])?r[2]:[]):[]);
    if (castleSiegeRules()) {
        for (const sd of S.sides) {
            const ids=data.people.flatMap(([side,role,troop],i)=>side===sd.id&&role==='soldier'&&TROOPS[troop]?.siege?[i]:[]);
            const priority=i=>sd.id===0 ? passengers.has(i)?2:Number(savedActive.has(i)) : Number(resumeRows?.has(i)||raidRows?.has(i));
            ids.sort((a,b)=>priority(b)-priority(a)||a-b);
            for(const i of ids.slice(SIEGE_FIELD_CAP)) {
                const row=data.people[i], hp=row[5];
                parkedSiege.add(i); siegeQueue(sd).push([row[2],Number.isFinite(hp)&&hp>0?hp:null,false]);
            }
        }
    }
    for (const [i, [side, role, troop, x, z, hp, post]] of data.people.entries()) {
        if (parkedSiege.has(i)) continue;
        const sd = S.sides[side];
        if (role === 'soldier') {
            const p = addSoldier(side, troop, x, z); p.hp = hp; if (post) p.post = post; if (TROOPS[troop].siege) addMachine(p);
            loadedPeople[i]=p; if (side===0 && (savedActive.has(i) || (guardRows.has(i)&&loadGuardEligible(p,i)))) keepIdleOrder.add(p);
            if (side === 1 && resumeRows?.has(i)) waveMen.push(p);
            if (side === 1 && (raidRows?.has(i) || (!raidRows && resumeRows?.get(i) === true))) {
                raidOrders.push([p, loadedBuildings[raidRows?.get(i)]]);
            }
        }
        else if (role === 'lord') {
            const p = addPerson(side, 'lord', x, z, TROOPS.lord.fig[sd.style]);
            p.troop = 'lord'; p.maxHp = Math.round(TROOPS.lord.hp * hpMul(side, 'lord', 0.2)); p.hp = hp; p.speed = TROOPS.lord.speed; p.post = post || [x, z]; sd.lord = p;
        } else { const p=addPerson(side,'peasant',x,z); loadedPeople[i]=p; }
    }
    const target = S.sides[0].keep;
    if (waveMen.length && target.alive && !S.sides[1].lost) {
        // Continue the same battle, not a new wave: no levy, banner, save, or counter increment.
        S.battle = { n: wave.n, att: 1, men: waveMen, t: wave.t, kills: Number.isFinite(wave.kills) ? wave.kills : 0 };
        battleT = 0;
    }
    if (target.alive && !S.sides[1].lost) for (const [p, savedGoal] of raidOrders) {
        const goal = savedGoal?.alive && savedGoal.side === 0 ? savedGoal : target;
        p.order = 'attack'; p.goalB = goal; p.targetB = goal;
        walkTo(p, goal.x, goal.z);
    }
    // a game saved before the reserves (or on a bigger screen) may hold more foot soldiers than this device
    // draws: the extra ones go to the reserve at once, the men at home first (never a wave on its way), so the
    // army keeps its full number and the field its limit
    if (!ONCASTLE && !S.qb && !S.raid) for (let side = 0; side < S.sides.length; side++) {
        if (!S.sides[side]) continue;
        const ferryPeople=playerFieldMix(side)?new Set([...passengers].map(i=>loadedPeople[i]).filter(Boolean)):null;
        const foot = S.people.filter(p => p.side === side && p.role === 'soldier' && !p.dead && !TROOPS[p.troop].siege && !p.escort);
        // Preserve 178's restore budget. Lowering the enlistment/arrival cap is not a save migration.
        const restoreCap = PHONE_VIEW&&PERF.lv<2&&playerFieldMix(side)?190:fieldCapNow(side);
        let extra = foot.length - restoreCap;
        if (extra <= 0) continue;
        const k = S.sides[side].keep;
        const busy = new Set([...(S.battle ? S.battle.men : []), ...keepIdleOrder]);
        const protectedGuards=new Set([...guardRows].flatMap(i=>{const p=loadedPeople[i];return p&&loadGuardEligible(p,i)?[p]:[];}).slice(0,CIVIL_GUARD_MAX));
        const savePriority=p=>protectedGuards.has(p)?2:busy.has(p)?1:0;
        foot.sort((a, b) => savePriority(a)-savePriority(b) || (k ? Math.hypot(a.x - k.x, a.z - k.z) - Math.hypot(b.x - k.x, b.z - k.z) : 0));
        const r = reserveOf(side);
        for (const p of foot) { if(ferryPeople?.has(p))continue; if (extra-- <= 0) break; r[p.troop] = (r[p.troop] || 0) + 1; p.dead = true; p.remove = true; p.fig.visible = false; }
    }
    rally=null;
    restoredOrderWarning=restorePlayerOrders(data.playerOrders,loadedPeople,loadedBuildings,shift);
    restoredFerryWarning=restoreFerries(data.ferryTrips,loadedPeople,loadedBuildings,shift);
    restorePaidSiegeJobs(data.paidSiegeJobs,loadedPeople,loadedBuildings,shift,data.people);
    if(!shift&&gateTransferMode()&&Array.isArray(data.mobileGateMounts)){for(const row of data.mobileGateMounts){
      if(!Array.isArray(row)||row.length!==2||!row.every(Number.isInteger))continue;
      const [a,c]=row,p=loadedPeople[a],b=loadedBuildings[c];if(p&&b&&!p.gateMount&&!loadGateMobile(b,p)){p.order=null;p.held=true;p.post=[p.x,p.z];}
    }}
    let restoredGuards=0;
    const guardRoofs=new Map(castleGuardMode()&&Array.isArray(data.castleGuardRoofs)?data.castleGuardRoofs.filter(row=>Array.isArray(row)&&row.length===2&&Number.isInteger(row[0])&&Number.isInteger(row[1])):[]);
    const roofCounts=new Map();
    for(const i of guardRows){
        const p=loadedPeople[i],modern=guardRoofs.has(i);
        if(!p||restoredGuards>=CIVIL_GUARD_MAX||!(modern?castleGuardEligible(p):civilGuardEligible(p)))continue;
        setCivilGuard(p,true,modern);restoredGuards++;
        const b=loadedBuildings[guardRoofs.get(i)];
        if(modern&&TROOPS[p.troop].ranged&&liveRoof(b)&&roofSpace(b,p)&&(roofCounts.get(b)||0)<roofCap(b)){
            if(Math.hypot(p.x-b.x,p.z-b.z)>1.3){p.x=b.x;p.z=b.z;}
            p.onWall=b;p.y=roofH(b);p.post=[p.x,p.z];roofCounts.set(b,(roofCounts.get(b)||0)+1);
        }
    }
    spawnDeer();
    goalI = Number.isInteger(data.goalI)?Math.max(0,Math.min(GOALS.length,data.goalI)):0;
    if(classicTraining())restoreTrainingCheckpoint(data.classicCheckpoint,loadedPeople,loadedBuildings);
    $('start').classList.remove('on');
    S.paused = false;
    fillTabs(); fillMenu(); refreshBar();
    $('mapwrap').classList.add('on');
    const k = S.sides[0].keep; cam.tx = k.x + 6; cam.tz = k.z + 6; cam.goal=null;
    const view=data.castleView;
    if (!shift && Array.isArray(view) && view.length===5 && view.every(Number.isFinite) && savedXY(view.slice(0,2))) {
        [cam.tx,cam.tz]=view; cam.dist=Math.max(18,Math.min(260,view[2])); cam.pitch=Math.max(.5,Math.min(1.35,view[3])); cam.yaw=view[4];
    }
    if(legacyCaptureStage){
        const plan=legacyCaptureStage,k=S.sides[0]?.keep;
        plan.valid=!shift&&!restoredOrderWarning&&!restoredFerryWarning&&k?.alive&&k.i0===plan.home[0]&&k.j0===plan.home[1]&&
            data.buildings.length===loadedBuildings.filter(Boolean).length&&loadedBuildings.every((b,i)=>b&&b.side===data.buildings[i][0]&&b.kind===data.buildings[i][1]&&
                b.i0===data.buildings[i][2]&&b.j0===data.buildings[i][3]&&b.hp===data.buildings[i][4]);
    }
    if(cityStreetRules()&&!shift&&!legacyCaptureStage){
       if(streetApplied){const ok=data.buildings.length===loadedBuildings.filter(Boolean).length&&loadedBuildings.every((b,i)=>b&&b.i0===data.buildings[i][2]&&b.j0===data.buildings[i][3]&&b.hp===data.buildings[i][4]);
          streetApplied.valid=ok&&!restoredFerryWarning&&!restoredOrderWarning;
       }else if(streetLayoutRev<STREET_REV)streetContext={data,loadedBuildings};
    }
    loadPrepared = true;
    if(data.pendingCastleCapture===true&&captureSupported()&&S.sides[1]?.keep?.alive){
        streetLoadPermit=false;streetContext=null;captureReady=true;S.fallen=1;S.over=true;S.paused=true;S.sides[1].lost=true;
        const el=$('end');el.querySelector('h2').textContent=L('won');el.querySelector('p').textContent=L('captureWon',sideName(S.sides[1]));$('end-pic').style.display='none';$('again').style.display='none';showCaptureActions();el.classList.add('on');
    }
    renderProbe('LOAD', [performance.now(), 2, S.people.length, S.buildings.length]);
}
let autoT = 60;
// leaving the game (home button, another app, screen off) silences it and stops it; coming back carries on.
// A game that was running is paused, so nothing happens while he is away.
let awayPaused = false, awayClassicGreeting=false, awayOpeningVideo=null;
function goAway(save=true) {
    if(appBackgrounded)return;
    appBackgrounded=true;
    // Backgrounding can lose a touch release. Never leave a phantom finger behind.
    if(placing?.kind==='wall'||PRIVATE_TEST_APP&&touches.size){if(gesture?.lp)clearTimeout(gesture.lp);touches.clear();gesture=null;dragAt=null;$('selbox').style.display='none';}
    if(classicVoice.welcome){awayClassicGreeting=true;clearTimeout(classicVoice.timer);}
    classicVoice.media?.pause();unitVoice.stop();victoryAudio.stop();advisorUI?.stop();
    campaignIntro?.suspend();hattinScene?.suspend();
    const movie=$('intro-opening-film');
    awayOpeningVideo=movie&&!movie.paused?movie:null;
    for(const el of document.querySelectorAll('audio,video'))if(!el.muted)el.pause();
    try { if (actx && actx.state === 'running') actx.suspend().catch(()=>{}); } catch (e) { /* no sound */ }
    if (S.sides[0] && !S.over && !S.paused) { awayPaused = true; S.paused = true; }
    if(save)saveGame();
}
function comeBack() {
    if(document.hidden||!appBackgrounded)return;
    appBackgrounded=false;
    try { if (actx && actx.state !== 'running') actx.resume().catch(()=>{}); } catch (e) { /* no sound */ }
    if (awayPaused) { awayPaused = false; pause(true); } // explicit resume for gameplay
    campaignIntro?.resume();hattinScene?.resume();
    if(awayOpeningVideo){const movie=awayOpeningVideo;awayOpeningVideo=null;if(movie.isConnected&&!movie.ended&&$('intro').classList.contains('playing'))movie.play().catch(()=>{});}
}
addEventListener('visibilitychange', () => { if (document.hidden) goAway(); else comeBack(); });
addEventListener('blur', () => { if (document.hidden) goAway(); });
window.__appPause=goAway;
window.__appResume=comeBack;
// The only exit affordance lives on the main menu. Back always consumes the hardware event.
const exitDialog=$('game-exit-confirm');let exitApprovedUntil=0;
function onAppHome(){
    const shown=id=>$(id)?.classList.contains('on');
    return !STORY&&!QB&&!RAID&&!TRAIN&&!ONCASTLE&&!loadSaveFence&&!loadingHeld&&!recovery&&!adHold&&!intro&&!FILM
       &&$('loading').style.display==='none'&&shown('start')&&$('mm').style.display!=='none'&&$('newgame').style.display==='none'
       &&!document.querySelector('dialog[open]')&&!['settings','medals','tut','online','qbend','qb','result','end','pause','info','intro'].some(shown);
}
function showExitConfirm(){
    if(!onAppHome()||!window.AndroidApp?.requestConfirmedExit)return;
    exitApprovedUntil=0;exitDialog.dir=LANG==='ar'?'rtl':'ltr';
    $('game-exit-title').textContent=bookText('عايز تخرج من اللعبة تمامًا؟','Do you want to exit the game completely?');
    $('game-exit-hint').textContent=bookText('تقدر ترجع تفتح اللعبة وتكمّل من آخر حفظ.','You can reopen the game and continue from your last save.');
    $('game-exit-cancel').textContent=bookText('كمّل اللعب','Keep playing');$('game-exit-yes').textContent=bookText('اخرج من اللعبة','Exit game');
    exitDialog.showModal();$('game-exit-cancel').focus();
}
$('game-exit-cancel').onclick=()=>{exitApprovedUntil=0;exitDialog.close();};
$('game-exit-yes').onclick=e=>{
    if(!e.isTrusted||!exitDialog.open)return;
    exitDialog.close();if(!onAppHome())return;
    exitApprovedUntil=performance.now()+2000;try{window.AndroidApp.requestConfirmedExit();}catch{exitApprovedUntil=0;}
};
window.__consumeConfirmedExit=()=>{
    const approved=exitApprovedUntil>0&&performance.now()<exitApprovedUntil&&onAppHome();exitApprovedUntil=0;return approved;
};
window.__appBack = () => {
    const open = id => $(id)?.classList.contains('on');
    const use = id => { const el = $(id); if (el && !el.disabled) el.click(); return true; };
    if(exitDialog.open)return use('game-exit-cancel');
    // Close the top layer first. A sheet above Home is never Home.
    const dialogs=[...document.querySelectorAll('dialog[open]')];
    const d=dialogs.at(-1);
    if(d){if(d.id==='delete-account'){const cancel=d.querySelector('.delete-cancel');if(cancel&&!cancel.disabled)cancel.click();}
          else{d.close();if(d.id==='campaign-book')$('mm-story').focus();}return true;}
    if(loadSaveFence||loadingHeld||recovery||adHold)return true;
    const line=document.querySelector('.linepick');if(line){line.querySelector('.x')?.click();return true;}
    if(open('settings'))return use('set-close');
    if(open('medals'))return use('md-close');
    if(open('tut')){if(lessonI>0){showLesson(lessonI-1);return true;}return use('tut-skip');}
    if(open('online'))return use('on-back');
    if(open('pause'))return use('p-exit');
    if(STORY&&backStoryScreen())return true;
    if(FILM)return true;
    if(open('qbend'))return use('qbend-menu');
    if(open('qb'))return use('qb-back');
    if(open('intro'))return use('intro-skip');
    if(open('result'))return use('res-go');
    if(open('end'))return use('end-menu');
    if(open('start')&&$('newgame').style.display!=='none')return use('new-back');
    if(placing&&!trainLock()){cancelPlace();return true;}
    if(open('info')){hidePanels();return true;}
    if(cine)return use('cine-x');
    if(S.sides[0]&&!S.over&&!open('start')){pause(true);return true;}
    showExitConfirm();return true;
};
addEventListener('pagehide', () => { goAway(false); saveGame(); });
// the pause card
// the dark «preparing the land» card: shown over a heavy step so the screen never goes blank or white
let arriving = false;
try { arriving = RAID||(!isolatedEntry&&!QB&&!!(sessionStorage.getItem('castlego')||sessionStorage.getItem('loadsave'))); } catch (e) { /* storage off */ }
function showLoading() { const el = $('loading'); if (el) el.style.display = ''; window.__saladinLoadCover?.show(); }
function hideLoading() { if (loadSaveFence) return; try { warmAll(); } catch (e) { /* the world is drawn bit by bit instead */ } const el = $('loading'); window.__saladinLoadCover?.done(); if (el) el.style.display = 'none'; }
let loadingHeld = false;   // a castle is opening behind the card: it lifts the card itself
function withLoading(fn) {
    loadingHeld = true;
    showLoading();
    requestAnimationFrame(() => requestAnimationFrame(() => {   // let the card paint first
        try { fn(); } catch (e) { softErr(e); if(!abortLegacyCastleCapture())recoveryScreen(4, 'graphicsFailed'); }
        finally { requestAnimationFrame(() => requestAnimationFrame(hideLoading)); }
    }));
}
function pause(on) {
    if (!S.sides[0] || S.over) return;
    S.paused = on;
    $('pause').classList.toggle('on', on);
    if(classicTraining())for(const id of ['p-move','p-moveon'])$(id).hidden=!!practiceKey||tut.status!=='completed';
    if(practiceKey)paintEntryPractice();
    if(STORY)$('p-exit').textContent=historicFight?.routeArgs?.onBack?bookText('ارجع لصفحة المعركة','Back to the battle page'):L('mainMenu');
    if (on){classicVoice.media?.pause();saveGame();}
    else if(awayClassicGreeting){awayClassicGreeting=false;if(classicVoice.welcome)startClassicGreeting(classicVoice.entryGreeting);}
    else if(classicVoice.welcome&&classicVoice.entryGreeting&&!classicVoice.pendingGreeting){classicVoice.media?.play().catch(()=>{});}
    else if(trainLock()) {classicVoice.lesson='';classicVoice.arrow='';coachTick();}
}
$('pausebtn').onclick = () => { const opening=!$('pause').classList.contains('on'); pause(opening);
    // Test 221: opening ⏸ by hand is a natural stop; the app paces it (not in the first minutes, a gap between two), never in a live duel or a lesson
    if(opening&&!trainLock()&&!entryPage.practice&&!S.raid?.live&&!S.battle)setTimeout(()=>{if($('pause').classList.contains('on'))adSpot('pause_open');},400); };
// a stopped game must always show why: if it is paused with no card, menu, lesson or ad on the screen
// (a card closed over another one, the lesson opened from the pause card…), it carries on by itself
setInterval(() => {
    if (!S.paused || !S.sides[0] || S.over || captureReady || S.qb?.over || appBackgrounded || document.hidden) return;
    const shown = ['pause', 'result', 'settings', 'tut', 'online', 'adfake'].some(id => { const e = $(id); return e && (e.classList.contains('on') || (id === 'adfake' && e.style.display && e.style.display !== 'none')); });
    if(shown||campaignIntro||STORY&&(!$('history-panel').hidden||historicFight?.status&&historicFight.status!=='fight')||Object.keys(pendingAds).length)return;
    if (awayPaused) { awayPaused = false; pause(true); return; }
    S.paused = false;
}, 700);
$('pause-top-x').onclick = () => $('p-resume').click();
$('p-resume').onclick = () => pause(false);
$('p-save').onclick = () => { saveGame(false); };
$('p-move').onclick = () => {
    if (practiceKey||classicTraining()&&tut.status!=='completed')return;
    if (!saveGame()) return;
    let real = null; try { real = localStorage.getItem('saladin-save-1'); } catch (e) { /* storage off */ }
    if (real && !confirm(L('trMoveQ'))) return;
    try {
        const d = JSON.parse(localStorage.getItem('saladin-train-1'));
        delete d.classicCheckpoint;
        d.sides[1].waveT = 0; d.sides[1].waves = 0;
        localStorage.setItem('saladin-save-1', JSON.stringify(d));
        sessionStorage.setItem('loadsave', '1'); sessionStorage.setItem('introSeen', '1');
    } catch (e) { return; }
    toast(L('trMoved'));
    const u = new URL(location.href); u.search = ''; u.hash = ''; setTimeout(() => location.replace(u.href), 700);
};
$('p-moveon').onclick = () => {
    // Test 227: this was a dead button that only showed a conflict toast. It now takes this castle into the
    // online game the same way «انقل القلعة للعبة» does, then opens the online screen so it can be published.
    if (practiceKey||classicTraining()&&tut.status!=='completed')return;
    if (!saveGame()) return;
    let real = null; try { real = localStorage.getItem('saladin-save-1'); } catch (e) { /* storage off */ }
    if (real && !confirm(L('trMoveQ'))) return;
    try {
        const d = JSON.parse(localStorage.getItem('saladin-train-1'));
        delete d.classicCheckpoint;
        d.sides[1].waveT = 0; d.sides[1].waves = 0;
        localStorage.setItem('saladin-save-1', JSON.stringify(d));
    } catch (e) { toast(guardText('conflict'),true); return; }
    toast(L('trMoved'));
    setTimeout(() => { try { openOnline(); } catch (e) { /* the online screen can fail to open; the save is already moved */ } }, 600);
};
// Test 225: an updating player can jump straight to the lessons a new build changed, instead of
// replaying the whole chain (or never seeing them because the first training already ran).
$('p-trlessons').onclick = () => {
    if(!classicTraining())return;
    const i=GOALS.findIndex(g=>g.key==='g27');
    if(i<0)return;
    goalI=i;coachOn=true;tut.status='active';pause(false);tickGoal();coachTick();saveGame(true,false);
};
$('p-trnew').onclick = () => { if (!confirm(L('trNewQ'))) return; wiping = true; try { localStorage.removeItem(practiceKey||'saladin-train-1'); sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } location.reload(); };
$('p-exit').onclick = () => { if(entryPage.practice){leaveEntryPractice(false);return;} if(TEST_DEFENSE){goTestCastle(testHomeData());return;} if(S.raid?.arenaMatch||S.raid?.computerMatch){const lv=S.raid.live;if(lv&&!lv.done)liveDuel.state(lv.ticket,lv.match,{prog:liveProg(),out:true,men:liveMen()}).catch(()=>{});goTestCastle(testHomeData(S.raid.homeMap||W.MAP),false,S.raid.homeMap||W.MAP);return;} if (STORY) { const m=historicFight;if(m?.routeArgs?.onBack){$('pause').classList.remove('on');clearFightPhase(m);historicFight=null;S.qb=null;m.routeArgs.onBack();}else storyToMenu();return; } if (!S.qb&&!S.raid&&!S.over&&S.sides[0]&&!saveGame(true,false)){toast(bookText('ما قدرناش نحفظ التقدّم. ما خرجناش من القلعة.','Progress could not be saved. You are still in the castle.'),true);return;} try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };
// The crown/how-to cards teach Castle, not Story. A Story victory can advance
// on a timer, so the Castle sheet must never open over a Story battle or film.
if(STORY){$('p-help').hidden=true;$('help').hidden=true;}
$('p-help').onclick = () => { if(STORY)return; $('pause').classList.remove('on'); openLesson(); lessonWasPaused = false; };
{
    const sv = savedGame();
    if (sv && sv.sides) {
        $('cont').style.display = '';
        $('cont-sub').textContent = L('savedAt', Math.max(1, Math.round(sv.t / 60))) + ' · ' + L('df_' + savedDifficulty(sv.diff));
        $('cont').onclick = () => {
            audio();
            // the save as it is now (a war won or lost since the page opened has removed it)
            const sv = savedGame();
            if (!sv || !sv.sides) { $('cont').style.display = 'none'; return; }
            const m = sv.map || 'green';
            if (m !== W.MAP || S.sides[0] || S.buildings.length) {   // another land, or a game already on this page: a clean page first, then the save
                try { sessionStorage.setItem('loadsave', '1'); sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('mapgo', m);sessionStorage.setItem('continue-street-once','1'); } catch (e) { /* storage off */ }
                const u = new URL(location.href); u.hash = ''; u.searchParams.delete('mode');
                u.searchParams.set('map', m);
                showLoading(); location.replace(u.href); return;
            }
            $('start').classList.remove('on');
            withLoading(() => loadGame(sv,true));
        };
        try { if(!isolatedEntry&&!QB&&!RAID&&!legacyPracticeLink&&!TEST_HOME&&sessionStorage.getItem('loadsave')){sessionStorage.removeItem('loadsave');const fromContinue=sessionStorage.getItem('continue-street-once')==='1';sessionStorage.removeItem('continue-street-once');if((sv.map||'green')===W.MAP){arriving=true;$('start').classList.remove('on');withLoading(()=>loadGame(sv,fromContinue));}}  } catch (e) { /* storage off */ }
    }
}

// ---------------------------------------------------------------- the lesson
const LESSON = [['h1t', 'h1', '👑'], ['h2t', 'h2', '🗺️'], ['h3t', 'h3', '🏗️'], ['h4t', 'h4', '📦'], ['h5t', 'h5', '🍞'], ['h6t', 'h6', '⚔️'], ['h7t', 'h7', '🛡️']];
let lessonI = 0, lessonWasPaused = false;
function showLesson(i) {
    lessonI = i;
    const [t, b, ic] = LESSON[i];
    $('tut-ic').textContent = ic;
    $('tut-h').textContent = L(t);
    $('tut-p').textContent = L(b);
    $('tut-dots').innerHTML = LESSON.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    $('tut-next').textContent = i === LESSON.length - 1 ? L('letsGo') : L('next');
    $('tut-skip').textContent = L('skip');
    $('tut').classList.add('on');
}
function openLesson() { if(STORY)return; lessonWasPaused = S.paused; S.paused = true; showLesson(0); }
function closeLesson() { $('tut').classList.remove('on'); S.paused = lessonWasPaused; try { localStorage.setItem(onboardingKey('lesson1'), '1'); } catch (e) { /* storage may be off */ } }
$('tut-next').onclick = () => lessonI < LESSON.length - 1 ? showLesson(lessonI + 1) : closeLesson();
$('tut-skip').onclick = closeLesson;
$('help').onclick = openLesson;

// ---------------------------------------------------------------- camera buttons
// for when fingers and the wheel will not do: closer, farther, turn, and back to a steady view
function camStep(k) {
    cancelAlexandriaView();cancelHattinView();takeBattleCamera();cam.goal = null;
    if (k === 'in') cam.dist = Math.max(14, cam.dist * 0.8);
    if (k === 'out') cam.dist = Math.min(MAX_DIST, cam.dist * 1.25);
    if (k === 'left') cam.yaw += 0.35;
    if (k === 'right') cam.yaw -= 0.35;
    if (k === 'reset') { const kp = S.sides[0] && S.sides[0].keep; cam.yaw = 0.55; cam.pitch = 0.92; cam.goal = kp ? [kp.x + 6, kp.z + 6, 52] : [cam.tx, cam.tz, 52]; }
}
// the trees: all hidden with one press (and back again); otherwise the ones in the way of a close view step aside
let treesOff = false, seeT = 0;
$('treebtn').title = L('treeBtn');
$('treebtn').onclick = () => { treesOff = !treesOff; forest.visible = !treesOff; $('treebtn').classList.toggle('off', treesOff); toast(L(treesOff ? 'treesOff' : 'treesOn')); };
function seeTick(dt) {
    seeT -= dt; if (seeT > 0) return; seeT = 0.3;
    forest.userData.see(cam.tx, cam.tz, camera.position.x, camera.position.z, !treesOff && (cine || (!!S.battle && cam.dist < 42)));
}
document.querySelectorAll('#camctl [data-cam]').forEach(b => {
    let hold = null;
    const go = () => camStep(b.dataset.cam);
    b.addEventListener('pointerdown', e => { e.preventDefault(); go(); if (b.dataset.cam !== 'reset') hold = setInterval(go, 140); });
    const stop = () => { clearInterval(hold); hold = null; };
    b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
});

// ---------------------------------------------------------------- the main loop
let last = performance.now(), barT = 0, ecoT = 0;
const FIXED = 1 / 30;
let simN = 0;
let acc = 0;
// Smoothness: the sun's shadow is redrawn every other frame, and if the phone still cannot keep up the
// picture steps down by itself (sharper shadows less often, then fewer pixels, then no shadows), never back up
// in the same session, so it does not flicker between levels.
renderer.shadowMap.autoUpdate = false;
const PERF = { lv: 0, ema: 0, slowT: 0, n: 0, every: 2 };
let probeUntil = 0, probeFar = false, probeLevel = -1;
function probeFrame(now) {
    if (!S.sides[0] || S.paused || document.hidden) return;
    const far = !cine && cam.dist >= 145 && S.people.length > 140;
    const kind = PERF.lv !== probeLevel ? 'QUALITY' : far !== probeFar ? 'LOD' : now >= probeUntil ? 'BATTLE' : '';
    if (!kind) return;
    if (kind !== 'QUALITY' && kind !== 'LOD') probeUntil = now + 15000;
    probeLevel = PERF.lv; probeFar = far;
    const info = renderer.info;
    renderProbe(kind, [now, S.t, S.battle?.n || 0, S.people.length, crowd.figures.size, far ? 1 : 0, cam.dist, PERF.lv,
        renderer.getPixelRatio()*100, sun.shadow.mapSize.x, renderer.shadowMap.enabled ? 1 : 0,
        info.memory.geometries, info.memory.textures, info.programs?.length || 0, info.render.calls, info.render.triangles, PERF.ema,
        camera.position.x, camera.position.z, cam.tx, cam.tz, probeNewGeometry, probeNewTexture]);
}
function perfTick(dtMs) {
    PERF.n++;
    if (recoveryGraphics) return; // keep the lowered GPU load for the rest of this browser session
    // shadows are refreshed every frame while the view moves (else they lag and jump), every few frames when it is still
    if (camMoving > 0) camMoving--;
    // the battle view moves the camera every frame: on a phone that redrew every shadow every frame, so there
    // the shadows keep their own pace while it follows the battle
    const harborFilm=!!campaignIntro?.alexandria;
    const shadowEvery=harborFilm&&PHONE_VIEW?Math.max(8,PERF.every):PERF.every;
    if (renderer.shadowMap.enabled && ((camMoving > 0 && !PERF.lazyShadow && !(cam.dist >= 145 && S.people.length > 140) && !((cine||harborFilm) && PHONE_VIEW)) || PERF.n % shadowEvery === 0)) renderer.shadowMap.needsUpdate = true;
    // a very slow frame counts too (it was skipped as a hiccup over 400 ms, so a phone at 1–2 frames a second
    // never stepped its quality down); only a gap of seconds (the app in the background) is left out
    if (loadSaveFence || !S.sides[0] || S.paused || document.hidden || dtMs > 4000) return;
    dtMs = Math.min(dtMs, 1000);
    const target = 1000 / fpsCap;
    PERF.ema = PERF.ema ? PERF.ema * 0.95 + dtMs * 0.05 : dtMs;
    PERF.slowT = PERF.ema > target * 1.3 ? PERF.slowT + dtMs / 1000 : Math.max(0, PERF.slowT - dtMs / 2000);
    PERF.fastT = PERF.ema < target * 1.05 ? (PERF.fastT || 0) + dtMs / 1000 : 0;
    if (PERF.fastT > 25 && PERF.lv > 0 && !S.battle && (PERF.ups || 0) < 2) { PERF.fastT = 0; PERF.ups = (PERF.ups || 0) + 1; perfUp(); return; }
    if (PERF.slowT < (S.battle ? 2.5 : 4) || PERF.lv >= 4) return;
    PERF.lv++; PERF.slowT = 0; PERF.ema = 0;
    if (PERF.ratio0 === undefined) { PERF.ratio0 = renderer.getPixelRatio(); PERF.shadow0 = sun.shadow.mapSize.x; }
    if (PERF.lv === 1) { PERF.every = 3; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.15)); }
    else if (PERF.lv === 2) { renderer.setPixelRatio(1); sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } PERF.every = 4; }
    else if (PERF.lv === 4) renderer.setPixelRatio(0.75);   // the last step: a slightly softer picture, drawn much faster
    // level 3: the shadows are no longer switched off (that rebuilt every material's shader at once and froze a
    // weak phone for seconds in the middle of a battle); they are drawn small and refreshed only now and then
    else { PERF.every = 30; PERF.lazyShadow = true; sun.shadow.mapSize.set(512, 512); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    renderer.setSize(innerWidth, innerHeight);
}
// a long smooth spell (and no battle on) gives one level of the detail back
function perfUp() {
    const lv = PERF.lv; PERF.lv--; PERF.slowT = 0; PERF.ema = 0;
    if (lv === 4) renderer.setPixelRatio(1);
    else if (lv === 3) { PERF.lazyShadow = false; PERF.every = 4; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    else if (lv === 2) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15)); sun.shadow.mapSize.set(PERF.shadow0 || 2048, PERF.shadow0 || 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } PERF.every = 3; }
    else { renderer.setPixelRatio(PERF.ratio0 || renderer.getPixelRatio()); PERF.every = 2; }
    renderer.setSize(innerWidth, innerHeight);
}
// every building model is drawn once into the shader cache while the land is being prepared, so the first
// house or wall he builds does not freeze the game for a moment while the phone compiles its shaders
function warmShaders() {
    const g = new THREE.Group();
    for (const st of ['ay', 'cr']) for (const k of Object.keys(DEF)) { try { const m = makeBuilding(k, st); m.position.set(cam.tx, -50, cam.tz); g.add(m); } catch (e) { /* a kind with no model */ } }
    scene.add(g);
    const done = () => { scene.remove(g); };
    try { if (renderer.compileAsync) return renderer.compileAsync(scene, camera).then(done, done); renderer.compile(scene, camera); done(); } catch (e) { done(); }
    return Promise.resolve();
}
applyRecoveryGraphics();
function drawBattlefield() {
    const limit = PHONE_VIEW ? { remaining: 64, viewDeferred: false } : null;
    const warmed = PHONE_VIEW ? [] : warmTake();
    renderer.coldSceneGeometryLimit = limit;
    try {
        renderer.render(scene, camera);
        return !renderer.getContext().isContextLost() && renderer.info.render.calls > 0 && !limit?.viewDeferred;
    } finally {
        renderer.coldSceneGeometryLimit = null;
        for (const o of warmed) o.frustumCulled = true;
    }
}
// Opt-in, local-only rehearsal measurement. No network, file creation or saved settings.
let trialFrames=null;
function collectJerusalemTrial(gap,sim,prep,gpu){
    const mode=historicFight;
    if(!mode?.command?.measure)return;
    if(mode?.id!=='jerusalem'||mode.status!=='fight'||!mode.command?.members||document.hidden||S.paused||S.speed!==1||adHold){if(trialFrames&&!trialFrames.done)trialFrames=null;return;}
    if(!trialFrames||trialFrames.mode!==mode){trialFrames={mode,activeMs:0,values:[],done:false};return;}
    const b=trialFrames;if(b.done||gap<0||!Number.isFinite(gap))return;
    b.activeMs+=gap;b.values.push([gap,sim,prep,gpu]);
    if(b.activeMs<25000)return;
    b.done=true;
    const qn=(i,f)=>{const a=b.values.map(v=>v[i]).sort((x,y)=>x-y);return a[Math.floor((a.length-1)*f)].toFixed(1);};
    const e=$('jerusalem-scale-sample');e.hidden=false;
    e.textContent=`25s · FPS ${(b.values.length*1000/b.values.reduce((a,v)=>a+v[0],0)).toFixed(1)} · p50 ${qn(0,.5)}ms · p95 ${qn(0,.95)}ms · ${mode.own.length}+${mode.foes.length} · cap ${fpsCap}`;
}
// a small Test-only readout so the frame rate can be read on a real phone: tap it to dim or restore
let fpsEl=null, fpsFrames=0, fpsSince=0, fpsWorst=0, fpsLast=0;
// Test 222: hidden unless asked for with ?fps=1 — on the phone it sat over the top buttons
const FPS_ON=new URLSearchParams(location.search).get('fps')==='1';
function fpsTick(now){
    if(!PRIVATE_TEST_APP||!FPS_ON)return;
    if(!fpsEl){
        fpsEl=document.createElement('div');fpsEl.id='fps-readout';
        fpsEl.style.cssText='position:fixed;top:4px;left:4px;z-index:2147483000;font:600 12px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff;background:rgba(0,0,0,.62);padding:3px 7px;border-radius:7px;pointer-events:auto;direction:ltr;text-align:left';
        fpsEl.onclick=()=>{fpsEl.dataset.off=fpsEl.dataset.off==='1'?'0':'1';fpsEl.style.opacity=fpsEl.dataset.off==='1'?'0.25':'1';};
        document.body.appendChild(fpsEl);
    }
    if(fpsLast){const d=now-fpsLast;if(d>1500){fpsLast=now;fpsSince=now;fpsFrames=0;fpsWorst=0;return;}if(d>fpsWorst)fpsWorst=d;}
    fpsLast=now;
    if(!fpsSince){fpsSince=now;fpsWorst=0;fpsFrames=0;return;}
    fpsFrames++;
    const dt=now-fpsSince;
    if(dt<500)return;
    const fps=Math.round(fpsFrames*1000/dt);
    const men=S?.people?S.people.filter(p=>p.role==='soldier'&&!p.dead).length:0;
    fpsEl.textContent=`${fps} fps · ${Math.round(fpsWorst)} ms worst · ${men} men · lv${PERF.lv}`;
    fpsSince=now;fpsFrames=0;fpsWorst=0;
}
function frame(now) {
    fpsTick(now);
    if(!recovery && renderer.getContext().isContextLost())noteBattlefieldLoss(now);
    if (recovery) {
        if (now - last < 1000 / fpsCap - 2) { requestAnimationFrame(frame); return; }
        last = now;
        if(recovery===1&&recoveryLostAt!==null&&now-recoveryLostAt>12000&&!document.hidden)recoveryScreen(4,'graphicsFailed');
        if (recovery === 2 && !document.hidden) {
            try {
                renderer.shadowMap.needsUpdate = true;
                if (drawBattlefield()) recoveryScreen(3, 'graphicsReady');
                else if (++recoveryAttempts >= 90) recoveryScreen(4, 'graphicsFailed');
            } catch (e) { softErr(e); recoveryScreen(4, 'graphicsFailed'); }
        }
        requestAnimationFrame(frame); return;
    }
    if (now - last < 1000 / fpsCap - 2) { requestAnimationFrame(frame); return; }
    const frameGap = now - last, frameT0 = performance.now();
    // The pre-rendered disembarkation plays without competing live WebGL work.
    // Keep advancing the scene clock so the cut back to playable posts is seamless.
    if(campaignIntro?.alexandria&&campaignIntro.movieActive()){
        last=now;campaignIntro.tick();requestAnimationFrame(frame);return;
    }
    let simSteps = 0, simMs = 0, prepMs = 0, renderMs = 0;
    try { refreshBattleDecor(); } catch (e) { softErr(e); }
    perfTick(now - last);
    probeFrame(now);
    const real = Math.min(0.1, (now - last) / 1000), wall = Math.min(1, (now - last) / 1000);   // wall: the clock on the wall, for the messages
    last = now;
    if (!adHold && !loadSaveFence && !S.paused && !S.over) {
        acc += real * S.speed;
        let steps = 0;
        // a slow phone runs at most four steps a frame and lets the rest go, instead of falling further behind
        const maxSteps = 4 + Math.ceil(S.speed * 1.2);
        // one fault in a step must never stop the whole game (it used to freeze the screen): note it and go on
        pathFrame = true;
        const simT0 = performance.now();
        // A battle step can pause the game for a result, film or checkpoint.
        // Do not run the next fixed step on that screen or carry leftover time into Resume.
        while (acc >= FIXED && steps < maxSteps && !S.paused && !S.over) { try { simulate(FIXED); } catch (e) { softErr(e); } acc -= FIXED; steps++; }
        if (S.paused || S.over) acc = 0;
        simMs = performance.now() - simT0; simSteps = steps;
        if (steps >= maxSteps) acc = 0;
    }
    const prepT0 = performance.now();
    try { animate(real); placeCamera(); shakeTick(real); } catch (e) { softErr(e); }
    prepMs = performance.now() - prepT0;
    // nothing to draw anew while a full-screen ad is up; with the game paused and the view still, a few frames
    // a second are enough (the phone's graphics rest under the result card and the menus)
    // Alexandria pauses combat, not the landing animation. A steady final
    // camera must still draw the moving crew instead of dropping to idle FPS.
    const idle = S.paused && camMoving <= 0 && !intro && !FILM && !placing && !campaignIntro?.alexandria;
    if (!adHold && (loadSaveFence || !idle || PERF.n % 8 === 0)) {
        const registr = renderer.info.registrations || { geometries: 0, textures: 0 }, g = registr.geometries, t = registr.textures;
        const renderT0 = performance.now();
        try {
            if (drawBattlefield() && loadSaveFence && loadPrepared) {
                const recoveredLegacy=finishLegacyCastleCapture();
                if(recoveredLegacy<0){requestAnimationFrame(frame);return;}
                if(streetApplied&&!finishStagedStreet()){requestAnimationFrame(frame);return;}
                if(streetContext&&streetLayoutRev<STREET_REV&&maybeAutoStreets()){requestAnimationFrame(frame);return;}
                streetLoadPermit=false;streetContext=null;loadSaveFence=false; if(ONCASTLE)saveGame(true,false,true); hideLoading();
                if (restoredFerryWarning) { toast(L('shipSaveRecovered'),true); restoredFerryWarning=0; restoredOrderWarning=0; }
                else if (restoredOrderWarning) { toast(L('saveOrdersHeld'),true); restoredOrderWarning=0; }
                else if(recoveredLegacy>0)toast(AE('القلعة المستولى عليها اتشالت، والجنود رجعوا لقلعتك الأساسية.','The former captured castle is gone. Its troops are back at your main castle.'));
                renderProbe('LOAD', [performance.now(), 3, renderer.info.registrations.geometries - g]);
            }
        } catch (e) {
            softErr(e); recoveryScreen(4, 'graphicsFailed');
            requestAnimationFrame(frame); return;
        }
        renderMs = performance.now() - renderT0;
        // Last completed main scene render only; excludes portraits and measures registrations, not bytes.
        probeNewGeometry=registr.geometries-g; probeNewTexture=registr.textures-t;
    }
    // tell the brand screen the opening film is on screen (two frames drawn), so it can step aside
    if (!window.__introDrawn) { const io = document.getElementById('intro'); if (!io || io.classList.contains('on') || S.sides[0]) { introFrames++; if (introFrames >= 2) window.__introDrawn = true; } }
    barT -= real;
    if (barT <= 0 && S.sides[0]) { barT = 0.5; fitBar(); refreshBar(); tickGoal(); if (!S.qb && !S.raid && !TEST_DEFENSE && !classicTraining() && PR.bank() > 0) { const gl = PR.takeBank(); S.glory += gl; toast(L('bankIn', gl)); } }
    if (!loadSaveFence && !S.paused && !S.over && S.sides[0]) { autoT -= real; if (autoT <= 0) { autoT = 30; saveGame(); } }
    toastT -= wall; if (toastT <= 0) $('toast').className = '';
    const frameEnd = performance.now();
    const measure = !!S.sides[0] && !document.hidden && !adHold;
    if (measure) {
        const frameMs = frameEnd - frameT0;
        const gap = prevMeasured ? frameGap : 0;
        if ((gap > 80 || frameMs > 50) && now - lastSlowProbe >= 250) {
            lastSlowProbe = now;
            const recent = t => frameEnd - t <= 2500 ? 1 : 0;
            // The gap precedes this frame. Previous phase durations are separate from the current ones.
            renderProbe('SLOW', [now, S.t, S.battle?.n || 0, gap, frameMs, simSteps, simMs, prepMs, renderMs,
                prevMeasured ? prevFrameMs : -1, prevMeasured ? prevSteps : -1, prevMeasured ? prevSimMs : -1,
                prevMeasured ? prevPrepMs : -1, prevMeasured ? prevRenderMs : -1,
                recent(lastPanProbe), recent(battleStartWall), recent(contactWall), probeNewGeometry, probeNewTexture]);
        }
        prevFrameMs=frameMs; prevSteps=simSteps; prevSimMs=simMs; prevPrepMs=prepMs; prevRenderMs=renderMs;
    }
    prevMeasured=measure;
    collectJerusalemTrial(frameGap,simMs,prepMs,renderMs);
    requestAnimationFrame(frame);
}
let adHold = false;
let adHoldT = 0;
window.__adHold = (on) => { adHold = !!on; if(adHold)unitVoice.stop();clearTimeout(adHoldT); if (adHold) adHoldT = setTimeout(() => { adHold = false; }, 90000); };   // never stuck dark if the ad's close is missed
const softSeen = new Set();
function softErr(e) { const k = String(e && e.message); if (softSeen.has(k)) return; softSeen.add(k); console.error(e); try { if (window.__crash) window.__crash(e); } catch (_) {} }
function simulate(dt) {
    const storyFight=S.qb?.historyFight;
    if(storyFight?.status==='opening'){tickChapterOpening(storyFight,dt);return;}
    if(storyFight?.status==='entry'){pathTick();tickJerusalemEntry(storyFight,dt);return;}
    if((STORY_HANDOFF&&S.qb?.storyPending)||(storyFight&&storyFight.status!=='fight'))return;
    S.t += dt; simN++;
    if(S.t>60&&S.t-dt<=60)markPlayed();
    raidTick();
    pathTick();
    abilityAI(dt);
    siegeReserveTick(dt);
    if (!S.qb) battleTick(dt);
    if(S.over||S.paused)return;
    if (S.giftT > 0) S.giftT -= dt;
    ecoT += dt;
    if (ecoT >= 0.25) { if(S.raid?.fullHome)economyTick(0,ecoT);else if (!S.qb&&!S.raid?.computerMatch) { for (let s = 0; s < 2; s++) economyTick(s, ecoT); if(!TEST_HOME&&!ADVISOR_TEST&&!trainLock())aiTick(1, ecoT); } ecoT = 0; }
    qbTick(dt);
    autoWallTick();
    // buildings rise, crops grow, workshops burn
    bridgeTick(dt);
    for (const b of S.buildings) {
        if (b.rise < 1 && !b.bridgeWork && (!S.raid?.fullHome||b.side===0)) {
            b.rise = Math.min(1, b.rise + dt / (b.kind === 'wall' ? 1.2 : 3.5));
            b.mesh.scale.y = 0.02 + b.rise * 0.98;
            if (Math.random() < dt * 6) dust(b.x + (Math.random() - 0.5) * b.def.w * 2, b.y + 0.3, b.z + (Math.random() - 0.5) * b.def.d * 2, 1, 0.5);
        }
        if (b.kind === 'sheepfold' && b.worker && b.grow < 1) b.grow = Math.min(1, b.grow + dt / 30);
        if ((b.kind === 'farm' || b.kind === 'garden') && b.worker && b.worker.fig.name === 'farmer' && b.grow < 1) b.grow = Math.min(1, b.grow + dt / (b.kind === 'garden' ? 26 : 32));
        if (b.busy > 0) b.busy -= dt;
    }
    const foes = S.sides.map((_, i) => enemiesOf(i)),contacts=buildMeleeContacts(S.people);
    for (const b of S.buildings) { if (b.kind === 'tower' || b.kind === 'keep') towerTick(b, dt, foes); else if (b.def.heavy || b.engine) heavyTick(b, dt, foes); if (b.def.gate) gateTick(b, dt, foes); }
    for (let sdI = 0; sdI < S.sides.length; sdI++) {
        const lord = S.sides[sdI].lord;
        if (!lord || lord.dead) continue;
        const close = foes[sdI].some(o => Math.hypot(o.x - lord.x, o.z - lord.z) < 11);
        if (!close) lord.hp = Math.min(lord.maxHp, lord.hp + 6 * dt);
        if (sdI === 0 && lord.hp < lord.maxHp * 0.4 && S.t - (S.lordNote || -99) > 25) { S.lordNote = S.t; toast(L('lordLow'), true); }
    }
    const lodOn = S.speed >= 2 || S.people.length > 160, dt0 = dt, lodR = cam.dist * 1.5 + 45;
    for (const p of S.people) {
        let dt = dt0;
        if (lodOn && !p.dead && !p.target && !p.onWall && !p.boarded && Math.abs(p.x - cam.tx) + Math.abs(p.z - cam.tz) > lodR) {
            p.lodAcc = (p.lodAcc || 0) + dt0;
            if (p.lodK === undefined) p.lodK = Math.random() < 0.5 ? 0 : 1;
            if ((simN + p.lodK) % 2) continue;
            dt = Math.min(p.lodAcc, 0.12); p.lodAcc = 0;
        } else if (p.lodAcc) { dt = dt0 + Math.min(p.lodAcc, 0.1); p.lodAcc = 0; }
        if (p.dead) {
            p.deadT += dt;
            p.fig.fallen = Math.min(1, p.deadT * 2);
            if (p.gone || p.deadT > (PERF.lv >= 3 ? 12 : 22)) p.remove = true;
            continue;
        }
        if (p.burn > 0) { p.burn -= dt; hurt(p, 5 * dt, p.burnBy); if (Math.random() < dt * 6) puff(p.x, p.y + 1.2, p.z, 0.6, 1, 0.6, 1); if (p.dead) continue; }
        if (p.role === 'soldier' || p.role === 'lord') soldierTick(p, dt, foes[p.side], contacts);
        else if (p.role === 'worker') {
            if (!stepPerson(p, dt)) {
                if (p.fig.name === 'peasant' && p.home) setFig(p, p.home.def.job);
                planJob(p);
            }
            // a worker caught by an enemy runs for home
            fleeCheck(p, foes[p.side], dt);
        } else if (p.role === 'trader') traderTick(p, dt);
        else { peasantTick(p, dt); fleeCheck(p, foes[p.side], dt); }
    }
    if (S.people.some(p => p.remove)) {
        for (const p of S.people) if (p.remove) { crowd.remove(p.fig); if (p.machine) { scene.remove(p.machine); releaseBuildingAssets(p.machine); p.machine = null; } }
        S.people = S.people.filter(p => !p.remove);
    }
    // at high speed or with a great crowd the men are kept apart every other step (with a firmer push)
    const sepHalf = S.speed >= 2 || S.people.length > 200;
    if (!sepHalf || simN % 2 === 0) separate(sepHalf ? 1.5 : 1);
    tickDeer(dt);
    tickArrows(dt);
}
function fleeCheck(p, foes, dt) {
    p.fleeT = (p.fleeT || 0) - dt;
    if (p.fleeT > 0) return;
    p.fleeT = 1;
    for (const o of foes) {
        if (o.role !== 'soldier') continue;
        if (Math.hypot(o.x - p.x, o.z - p.z) < 6) {
            const k = S.sides[p.side].keep;
            const job=p.paidSiege;
            if(job&&p.act){
                if(p.act===job.walk)p.queue.unshift(job.walk);
                else if(p.act===job.work){job.walk=A.walk(...job.at);p.queue.unshift(job.walk,job.work);}
            }
            p.queue.unshift(A.walk(k.x + (Math.random() - 0.5) * 6, k.z + 8 * (p.side ? -1 : 1)));
            p.act = null;
            return;
        }
    }
}
// A ford, bridge or gate is a single lane for clustered ground troops. Mark the
// approach as well as the deck, since engines used to jam on the last dry point.
function crossingCell(k) {
    // 24 Dec 2026: the fords are wide now and are crossed in ranks, not one man at a time; bridges and gates stay single lanes
    const b = W.occ[k] >= 0 ? byId.get(W.occ[k]) : null;
    return !!(b?.alive && b.rise >= 1 && (bridgeOpen(b) || (b.def.gate && b.gateMode !== 'shut')));
}
function waterLane(k) {
    const span = crossingSpanAt.get(k);
    if (span) return span.key;
    return '';   // fords are no longer a queue (24 Dec 2026): only bridge spans above have a lane
    const x = W.cellCenter(k%W.N,k/W.N|0)[0]; let best=0;
    for (let i=1;i<W.FORDS.length;i++) if (Math.abs(x-W.FORDS[i].x)<Math.abs(x-W.FORDS[best].x)) best=i;
    return 'ford:'+best;
}
function crossingIntent(p, cell) {
    p._lane = -1; p._laneNow = false; p._waterKey = ''; p._waterNow = false; p.crossingStage=null; p._dryGatePriority=Infinity;
    if (p.side !== 0 || p.boarded || p.docked || p.down || p.target ||
        (p.order !== 'move' && p.order !== 'attack') || !p.path || p.pi >= p.path.length) return;
    const here = crossingCell(cell);
    p._laneNow = here;
    let wet = waterLane(cell);
    p._waterNow = !!wet;
    if (!wet && p._entryK >= 0) wet = waterLane(p._entryK);
    for (let j = p.pi; j < Math.min(p.pi + 5, p.path.length); j++) {
        const q = p.path[j];
        if ((p.x-q[0])**2 + (p.z-q[1])**2 > 6.5**2) break;
        const k = p.pathCells?.[j] ?? W.idx(...W.cellOf(...q));
        if (crossingCell(k)) { p._lane = k; if (!wet) wet=waterLane(k); break; }
    }
    if (p._lane<0 && here) p._lane = cell;
    if (!p.commandMove?.bank) p._waterKey=wet;
    if (waterEdgeQueue(p,wet)) p._fordEntry=p._entryK>=0&&waterLane(p._entryK)===wet; else p._fordEntry=false;
    if((TEST_FIELD_MIX&&!S.raid||S.raid?.fullHome)&&!S.qb&&p.commandMove&&!wet&&p._lane>=0&&byId.get(W.occ[p._lane])?.def.gate){
        // Pairwise heading comparisons at a turn can create a ring of men
        // each waiting for the next. Give this dry approach a single order.
        let px=p.x,pz=p.z,left=0;
        for(let j=p.pi;j<Math.min(p.pi+5,p.path.length);j++){
            const [x,z]=p.path[j];left+=Math.hypot(x-px,z-pz);px=x;pz=z;
            if((p.pathCells?.[j]??W.idx(...W.cellOf(x,z)))===p._lane)break;
        }
        p._dryGatePriority=(here?-16:0)+Math.min(left,15);
    }
}
// Castle groups can walk up to a ford's actual boundary. Do not spend the
// entrance reservation on a unit still a few metres from water.
function castleFordGroup(p,key){
    return TEST_FIELD_MIX&&!S.qb&&!S.raid&&!TRAIN&&key.startsWith('ford:')&&p.order==='move'&&p.commandMove?.g.mode==='move';
}
// A player assault uses the same real water-edge admission as a ground
// march. Horses or engines outside the entrance must not reserve the lane.
function castleAssaultQueue(p,key){
    return !!key&&PRIVATE_TEST_APP&&!TRAIN&&!S.qb&&!S.raid&&p.side===0&&p.order==='attack'&&S.battle?.att===0;
}
function assaultNeedsDryExit(p,building){
    if(!castleAssaultQueue(p,p._waterKey||p.crossingMark?.key)||!p.path||p.pi>=p.path.length)return false;
    // The first unmarked shore cell can still have water over its sloped edge.
    return p._waterNow||W.isWater(p.x,p.z)||riverBank(p.x,p.z)!==riverBank(building.x,building.z);
}
const waterEdgeQueue=(p,key)=>castleFordGroup(p,key)||castleAssaultQueue(p,key);
let crossingSerial=0;
const crossingQueues=new Map();
function advanceWaterQueues(lanes) {
    for (const key of crossingQueues.keys()) if (!lanes.has(key)) crossingQueues.delete(key);
    for (const [key,list] of lanes) {
        let gate=crossingQueues.get(key);
        if (!gate) { gate={head:null,dir:0,batch:0}; crossingQueues.set(key,gate); }
        const now=S.t;
        for (const p of list) {
            let m=p.crossingMark;
            if (!m || m.key!==key || now-m.seen>.7 || (m.out && p._entryK>=0)) {
                const q=p.commandMove?.to || (p.goalB ? [p.goalB.x,p.goalB.z] : p.path.at(-1));
                m=p.crossingMark={key, ticket:++crossingSerial, dir:riverBank(...q)||1, seen:now,
                    x:p.x,z:p.z,progress:now, pass:p._waterNow, at:null, out:false};
            }
            m.seen=now;
            if (p._waterNow && m.pass && !m.at) m.at=[p.x,p.z];
            if (m.at && !p._waterNow) {
                if (!waterEdgeQueue(p,key) || (p.z-W.riverZ(p.x))*m.dir>0) m.out=true;
                else {
                    // Coming off a stepped water tile on the near bank is not crossing it.
                    // Rejoin the same queue if his legal path still enters the ford.
                    if(gate.head===p)gate.head=null;
                    m.pass=false;m.at=null;m.progress=now;m.ticket=++crossingSerial;
                }
            }
            if ((p.x-m.x)**2+(p.z-m.z)**2>.25**2) { m.x=p.x;m.z=p.z;m.progress=now; }
            if (m.pass && !m.out && now-m.progress>4.5) {
                if (gate.head===p) gate.head=null;
                if (p.order==='move' && p.commandMove && !p.pathWait) {
                    if (p.commandMove.attempts<3) queueCommandPath(p);
                    else { p.path=[];p.pi=0; settleGroundMove(p); }
                } else p.repath=0;
                m.pass=false;m.at=null;m.ticket=++crossingSerial;m.progress=now;m.retryAt=now+1.2;
            }
        }
        const head=gate.head;
        if (head) {
            const m=head.crossingMark;
            if (head._waterKey!==key || !list.includes(head) || m.out || (m.at && Math.hypot(head.x-m.at[0],head.z-m.at[1])>=1.15)) gate.head=null;
        }
        const inside=list.filter(p=>p.crossingMark.pass&&!p.crossingMark.out);
        if (!gate.dir && inside.length) gate.dir=inside[0].crossingMark.dir;
        const span=crossingSpans.get(key), canStage=!S.raid && !!span?.through && list.length>=5;
        const a=[], b=[];
        for (const p of list) {
            const m=p.crossingMark;
            if (m.pass || m.out || (m.retryAt||0)>now || p.pathWait || (waterEdgeQueue(p,key)&&!p._fordEntry&&!p._waterNow)) continue;
            (m.dir===gate.dir?a:b).push(p);
        }
        const sorted=q=>q.sort((p,r)=>p.crossingMark.ticket-r.crossingMark.ticket);
        const dock=d=>{const k=span.cells[span.banks[0]===d?span.cells.length-1:0];return W.cellCenter(k%W.N,k/W.N|0);};
        const ready=q=>{
            sorted(q);
            if (!canStage || q.length<2) return q[0]||null;
            const [x,z]=dock(q[0].crossingMark.dir);
            const front=q.slice(0,8).find(p=>Math.hypot(p.x-x,p.z-z)<=2.1 || p._entryK>=0);
            // Only the first eight can trade places at this entrance. The tail cannot jump the queue.
            return front || q[0];
        };
        let next=ready(a), other=ready(b);
        if (!gate.head && (!other || gate.batch<8 || !inside.length)) {
            if (other && !inside.length && (!next || gate.batch>=8 || !gate.dir)) {
                gate.dir=other.crossingMark.dir; gate.batch=0; next=other;
            }
            if (next) {
                const m=next.crossingMark;
                m.pass=true; m.progress=now; m.at=next._waterNow?[next.x,next.z]:null;
                gate.head=next; gate.batch++;
            }
        }
        if (canStage) for (const q of [a,b]) {
            if (!q.length) continue;
            const [x,z]=dock(q[0].crossingMark.dir);
            let gap=1.65, n=0;
            for (const p of q) {
                if (p.crossingMark.pass || p._waterNow || p.order!=='move') continue;
                if (n++>=5) break;
                p.crossingStage={x,z,gap};
                gap+=TROOPS[p.troop].siege?1.05:.74;
            }
        }
        for (const p of list) {
            const m=p.crossingMark;
            if (!m.pass && !m.out) {
                p.crossingWait=!waterEdgeQueue(p,key)||p._fordEntry||p._waterNow;
                const g=p.commandMove?.g;
                if (canStage && g && !g.bridgeNotice && !g.failureSaid && !g.partialDest && list.length>=16 && inside.length && gate.batch>=3) {
                    g.bridgeNotice=true;
                    toast(L('armyMoveBridgeQueue'));
                }
            }
        }
    }
}
function safeWaterCell(k) {
    const b = W.occ[k] >= 0 ? byId.get(W.occ[k]) : null;
    if (b?.alive && b.def.bridge) return !!bridgeOpen(b);
    return !(W.flags[k] & W.F_WATER);
}
function dryPush(p, x, z) {
    const [i, j] = W.cellOf(x, z), k = W.idx(i,j), old = W.idx(...W.cellOf(p.x,p.z));
    // A collision push may separate shapes within a lane, but it must never put
    // a waiting unit on the deck or dislodge a unit from its crossing lane.
    if (k!==old && (waterLane(k)!==waterLane(old) || (TEST_FIELD_MIX&&p.commandMove&&p.order==='move'&&!moveGridClear(p,p.x,p.z,x,z)))) return false;
    return W.inGrid(i, j) && safeWaterCell(k) &&
        !(p.order === 'ferry' && localFerry() && W.isWater(x,z)) &&
        (!p.commandMove?.bank || riverBank(x, z) === p.commandMove.bank);
}
function returnToBank(p, k) {
    if (safeWaterCell(k) || p.order === 'ferry' || (p.bankRetry || 0) > S.t) return;
    const bank = p.commandMove?.bank || riverBank(p.x, p.z), pass = p._pass || (p._pass = passFor(p));
    const q = ringFind(p.x, p.z, 18, (x, z) => (!bank || riverBank(x, z) === bank) &&
        dryPush(p, x, z) && !W.isWater(x, z) && pass(W.idx(...W.cellOf(x, z))) >= 0 && !solidFor(p, x, z));
    if (!q) { p.bankRetry = S.t + 1.5; return; }
    p.x = q[0]; p.z = q[1]; p.y = W.groundHeight(...q);
    if (p.commandMove && p.order === 'move' && !p.target && p.commandMove.attempts < 3) queueCommandPath(p);
    else if (p.order !== 'attack' && !p.commandMove && !p.target) {
        p.path = null; p.pathCells = null; p.pathWait = null; pathQ.delete(p); p.post = q;
    }
}
// men do not stand inside each other
function separate(kp = 1) {
    const list = S.people.filter(p => !p.dead && !p.boarded && !p.onWall && !p.climb && (p.role === 'soldier' || p.role === 'lord'));
    // men are sorted into metre squares and only neighbours are compared (all pairs grew with the square of the army)
    refreshCrossingSpans();
    const grid = new Map(), lanes=new Map(), cells = new Int32Array(list.length * 2);
    for (let i = 0; i < list.length; i++) {
        const p = list[i];
        returnToBank(p, W.idx(...W.cellOf(p.x, p.z)));
        const x = (p.x + 512) | 0, z = (p.z + 512) | 0;
        cells[i * 2] = x; cells[i * 2 + 1] = z;
        const k = x * 4096 + z, c = grid.get(k);
        if (c) c.push(p); else grid.set(k, [p]);
        const [ci, cj] = W.cellOf(p.x, p.z);
        p._wade = W.inGrid(ci, cj) && !!(W.flags[W.idx(ci, cj)] & (W.F_FORD | W.F_WATER));
        p.laneBrake = false; p.crossingWait = false;
        crossingIntent(p, W.inGrid(ci, cj) ? W.idx(ci, cj) : -1);
        if (p._waterKey) { const bin=lanes.get(p._waterKey); if (bin) bin.push(p); else lanes.set(p._waterKey,[p]); }
        const occ = p.march?.g.mode === 'move' && W.inGrid(ci, cj) ? byId.get(W.occ[W.idx(ci, cj)]) : null;
        p._narrow = p._wade || !!(occ?.alive && (occ.def.bridge || occ.def.gate));
    }
    advanceWaterQueues(lanes);
    for (let i = 0; i < list.length; i++) {
        const a = list[i], ax0 = cells[i * 2], az0 = cells[i * 2 + 1];
        for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
            const c = grid.get((ax0 + u) * 4096 + az0 + v);
            if (!c) continue;
            for (const b of c) {
                if (!(b.id > a.id)) continue;
                if (a._waterKey && a._waterKey===b._waterKey) {
                    // In a ford, keep moving ranks separated without shoving through a bank.
                    // Yield only behind a unit that's already entered, not behind one still queued.
                    if(waterEdgeQueue(a,a._waterKey)&&waterEdgeQueue(b,b._waterKey)&&a.crossingMark?.pass&&b.crossingMark?.pass&&a._waterNow&&b._waterNow&&a.crossingMark.dir===b.crossingMark.dir){
                        const dx=b.x-a.x,dz=b.z-a.z,along=dz*a.crossingMark.dir;
                        if(dx*dx+dz*dz<1.40**2&&Math.abs(along)>.18){if(along>0)a.laneBrake=true;else b.laneBrake=true;}
                    }
                    continue;
                }
                if (a.side === b.side && a._lane >= 0 && b._lane >= 0 &&
                    (a._lane === b._lane || a._laneNow || b._laneNow)) {
                    const dx = b.x - a.x, dz = b.z - a.z;
                    const gap = (TROOPS[a.troop]?.siege || TROOPS[b.troop]?.siege) ? 1.1 : 0.68;
                    if (dx*dx + dz*dz < gap*gap) {
                        // Two units converging on one dry approach point, or
                        // one unit already in the crossing, must not shove.
                        const av = a.path[a.pi], bv = b.path[b.pi];
                        const ix = av[0]-a.x, iz = av[1]-a.z, jx = bv[0]-b.x, jz = bv[1]-b.z;
                        const samePoint = Math.abs(av[0]-bv[0]) < 0.21 && Math.abs(av[1]-bv[1]) < 0.21;
                        if (samePoint || ix*jx + iz*jz > 0 || a._laneNow !== b._laneNow) {
                            let bAhead;
                            if (Number.isFinite(a._dryGatePriority)&&Number.isFinite(b._dryGatePriority)) {
                                const ap=Math.round(a._dryGatePriority*16),bp=Math.round(b._dryGatePriority*16);
                                bAhead=bp<ap||(bp===ap&&b.id<a.id);
                            } else if (a._laneNow !== b._laneNow) bAhead = b._laneNow;
                            else if (samePoint) {
                                const da = ix*ix + iz*iz, db = jx*jx + jz*jz;
                                bAhead = db < da - 0.005;
                            } else bAhead = dx*(ix+jx) + dz*(iz+jz) > 0;
                            if (bAhead) a.crossingWait = true; else b.crossingWait = true;
                            continue;
                        }
                    }
                }
                // men wading a ford or crossing a bridge file through close together instead of shoving each other
                // sideways into the deep water (that was the jostling at every crossing)
                if (a.side === b.side && (a._narrow || b._narrow) && a.march?.g.mode === 'move' && a.march.g === b.march?.g) {
                    const dx = b.x - a.x, dz = b.z - a.z;
                    if (dx*dx + dz*dz < 0.92 ** 2 && Math.cos(a.rot - b.rot) > 0.78) {
                        const along = dx * Math.sin(a.rot) + dz * Math.cos(a.rot);
                        if (along > 0.28) a.laneBrake = true;
                        if (along < -0.28) b.laneBrake = true;
                        if (Math.abs(along) > 0.28) continue;
                    }
                }
                if ((a._wade || b._wade) && a.side === b.side) continue;
                const dx = b.x - a.x, dz = b.z - a.z;
                if (Math.abs(dx) > 0.75 || Math.abs(dz) > 0.75) continue;
                const d = Math.hypot(dx, dz);
                if (d > 0.001 && d < 0.75) {
                    // two men on the move slip past each other sideways instead of shoving to a stop
                    const am = a.fig.walk > 0.5, bm = b.fig.walk > 0.5;
                    const push = Math.min(0.3, (0.75 - d) * (am && bm ? 0.18 : 0.4) * kp);
                    let nx = dx / d, nz = dz / d;
                    // only two men walking head-on into each other step aside; men going the same way just keep apart
                    const headOn = Math.cos(a.rot - b.rot) < -0.4;
                    if (am && bm && a.side === b.side && headOn) { const sx = -Math.cos(a.rot), sz = Math.sin(a.rot); const s = Math.sign(nx * sx + nz * sz) || 1; nx = sx * s; nz = sz * s; }
                    const wa = am && !bm ? 0.3 : 1, wb = bm && !am ? 0.3 : 1;
                    const ax = a.x - nx * push * wa, az = a.z - nz * push * wa, bx = b.x + nx * push * wb, bz = b.z + nz * push * wb;
                    if (!(a.dryCentering&&a.commandMove) && (!solidFor(a, ax, az) || solidFor(a, a.x, a.z)) && dryPush(a, ax, az)) { a.x = ax; a.z = az; }
                    if (!(b.dryCentering&&b.commandMove) && (!solidFor(b, bx, bz) || solidFor(b, b.x, b.z)) && dryPush(b, bx, bz)) { b.x = bx; b.z = bz; }
                }
            }
        }
    }
}
let clock = 0, stockT = 0, regrowT = 6, wetNow = 0, coverNow = 0.4, wasNight = false, wasWet = false;
function tickGrove(dt) {
    if (dt > 0) refreshGroveArmy(dt);
    // Cancel existing saplings before their next growth or maturity update.
    forest.userData.tick(dt, groveEligible, t => { W.flags[t.k] &= ~W.F_TREE; });
    regrowT -= dt;
    if (regrowT > 0) return;
    regrowT = 6;
    if (QB || RAID || S.qb || S.raid) return;
    for (const t of W.trees) {
        if (t.alive || t.grow !== undefined || t.claimed || groveClosed.has(t.k)) continue;
        t.downT = (t.downT || 0) + 6;
        if (t.downT < 200 || Math.random() > 0.15 || !groveEligible(t)) continue;
        t.downT = 0; forest.userData.regrow(t);
    }
    for (const t of forest.userData.growing) if (!t.alive && t.grow > 0.6 && groveEligible(t)) { t.alive = true; W.flags[t.k] |= W.F_TREE; }
}
let districtRoad=null,districtRoadMat=null,districtRoadTime=0,districtRoadVersion=-1;
function drawDistrictRoad(dt){
    if((!districtMode()&&!cityStreetRules()&&!ADVISOR_TEST)||!S.sides[0]?.keep?.alive)return;
    districtRoadTime-=dt;if(districtRoadTime>0||districtRoadVersion===pathVer)return;
    districtRoadTime=.4;districtRoadVersion=pathVer;
    const keep=S.sides[0].keep,
        homes=S.buildings.filter(b=>b.alive&&b.side===0&&b!==keep&&b.def.cat&&!b.def.line&&!['gate','tower','mangtower','volleytower','mangonel','ballista'].includes(b.kind));
    const all=[keep,...homes],bounds=all.reduce((a,b)=>[Math.min(a[0],b.i0-8),Math.max(a[1],b.i0+b.def.w+8),Math.min(a[2],b.j0-8),Math.max(a[3],b.j0+b.def.d+8)],[W.N,0,W.N,0]);
    const walk=k=>{const i=k%W.N,j=(k/W.N)|0;return i>=bounds[0]&&i<=bounds[1]&&j>=bounds[2]&&j<=bounds[3]&&!(W.flags[k]&(W.F_TREE|W.F_EDGE|W.F_WATER|W.F_FORD))&&W.occ[k]<0;};
    function approaches(b){
        const [x,z]=doorOf(b),[i0,j0]=W.cellOf(x,z),out=[];
        const add=(i,j)=>{if(W.inGrid(i,j)&&walk(W.idx(i,j)))out.push(W.idx(i,j));};
        for(const [dx,dz] of [[0,0],[-1,0],[1,0],[0,1],[-1,1],[1,1],[0,2]])add(i0+dx,j0+dz);
        for(let n=0;n<b.def.w;n++){add(b.i0+n,b.j0-1);add(b.i0+n,b.j0+b.def.d);}
        for(let n=0;n<b.def.d;n++){add(b.i0-1,b.j0+n);add(b.i0+b.def.w,b.j0+n);}
        return out;
    }
    const cells=districtRoadNetwork(W.N,all.map(approaches),walk);
    if(districtRoad){scene.remove(districtRoad);districtRoad.geometry.dispose();districtRoad=null;}
    if(!cells.length)return;
    if(!districtRoadMat){
        const cv=document.createElement('canvas');cv.width=cv.height=128;const p=cv.getContext('2d');p.fillStyle='#9e8a6c';p.fillRect(0,0,128,128);
        for(let j=0;j<8;j++)for(let i=-1;i<9;i++){const t=(i*31+j*137+13)%22-8,r=196+t,g=177+t,b=142+t;p.fillStyle=`rgb(${r},${g},${b})`;p.fillRect((i+(j%2)*.5)*16+.5,j*16+.5,15,15);}
        const tex=new THREE.CanvasTexture(cv);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;
        districtRoadMat=new THREE.MeshStandardMaterial({map:tex,color:'#fff5df',roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    }
    const verts=[],uv=[],idx=[];let n=0;const s=W.CELL*.5,r=s*.70, set=new Set(cells);
    const square=(l,t,u,v)=>{
        for(const [X,Z] of [[l,t],[l,v],[u,t],[u,v]]){verts.push(X,W.groundHeight(X,Z)+.12,Z);uv.push(X/3.6,Z/3.6);}
        idx.push(n,n+1,n+2,n+2,n+1,n+3);n+=4;
    };
    for(const k of cells){const i=k%W.N,j=(k/W.N)|0,[x,z]=W.cellCenter(i,j);
        // Four draped patches in the center follow uneven ground; the connector strips meet edge-to-edge.
        for(const [l,u] of [[x-r,x],[x,x+r]])for(const [t,v] of [[z-r,z],[z,z+r]])square(l,t,u,v);
        if(i>0&&set.has(k-1))square(x-s,z-r,x-r,z+r);
        if(i+1<W.N&&set.has(k+1))square(x+r,z-r,x+s,z+r);
        if(j>0&&set.has(k-W.N))square(x-r,z-s,x+r,z-r);
        if(j+1<W.N&&set.has(k+W.N))square(x-r,z+r,x+r,z+s);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    districtRoad=new THREE.Mesh(g,districtRoadMat);districtRoad.name='district-pedestrian-road';districtRoad.userData.cells=cells;districtRoad.receiveShadow=true;scene.add(districtRoad);
}
function animate(dt) {
    if(S.raid?.arenaMatch&&S.raid.live&&!S.over&&!S.raid.live.done)liveTick();
    drawDistrictRoad(dt);
    if(castleInspectionBuilding&&!castleInspectionBuilding.alive)hidePanels();
    if(HOME_TEST_TROOP_ART&&PERF.lv>=2)homeArtFallback=true;
    if(S.sides[0]&&!S.raid)startTroopArt();
    // 24 Dec 2026: the battle view no longer swaps the soldiers' look (that swap built new models and shadows at the
    // moment the camera dived in, and the screen froze on the phone); it shows the same men as a manual zoom does
    const troopArtOn=TEST_TROOP_ART&&(!HOME_TEST_TROOP_ART||!homeArtFallback&&troopArtState==='ready')&&!S.raid&&!recoveryGraphics&&pref('quality','high')!=='low';
    if(STORY){hattinScene?.tick();hattinEnding?.tick(dt);campaignIntro?.tick();tickAlexandriaView(dt);tickHattinView(dt);}
    clock += dt;
    water.userData.tick(clock);
    tickGrove(dt * (S.paused ? 0 : S.speed));
    if(STORY&&(hattinScene?.active()||hattinEnding?.playing())){
        const r=Math.cos(cam.pitch)*cam.dist;
        forest.userData.see(cam.tx,cam.tz,cam.tx+Math.sin(cam.yaw)*r,cam.tz+Math.cos(cam.yaw)*r,true);
        seeT=0;
    }else seeTick(dt);
    if (S.sides[0] && !S.paused && !S.qb && (!S.raid?.computerMatch||S.raid.fullHome) && !loadSaveFence) { chopTick(dt * S.speed); patrolTick(dt * S.speed); prodTick(dt * S.speed); }
    seasonTick(dt);
    for (const p of S.people) {
        const f = p.fig;
        f.x = p.x; f.y = p.y; f.z = p.z; f.rot = p.rot; f.carry = p.carry;
        if(troopArtOn&&p.troop==='cav'){
            const opponent=p.target&&!p.target.dead&&!p.target.down?p.target:p.targetB?.alive?p.targetB:null;
            const distance=opponent?Math.hypot(p.x-opponent.x,p.z-opponent.z):Infinity;
            const want=p.dead||p.boarded?0:f.pose==='strike'?1:Math.max(0,Math.min(1,(TROOPS.cav.range+8-distance)/6));
            f.lanceReady=want>(f.lanceReady||0)&&f.pose==='strike'?1:(f.lanceReady||0)+(want-(f.lanceReady||0))*Math.min(1,dt*9);
        }
    }
    syncMachines(dt);
    crowd.update(camera, !cine && cam.dist >= 145 && S.people.length > 140);
    heroes.enabled = pref('quality', 'high') !== 'low';
    const introRoster=STORY_HANDOFF&&hattinScene?.active()?hattinScene.roster():null;
    const renderPeople=introRoster||S.people,renderSides=introRoster?HATTIN_PREVIEW_SIDES:S.sides;
    troopFoot?.prepareNear?.(renderPeople,renderSides,cam,troopArtOn);
    heroes.tick(crowd,{x:cam.tx,z:cam.tz},cam.dist,troopArtOn?troopFoot?.skipHero:undefined);
    troopMounts?.sync(renderPeople,renderSides,camera,cam.dist,troopArtOn,crowd.figures,S.t);
    troopFoot?.sync(renderPeople,renderSides,cam.dist,troopArtOn,crowd.figures);
    fieldBanners.update(introRoster ? [] : S.people, bannerColor, clock, cam.tx, cam.tz, Math.max(60, cam.dist * 1.3), !introRoster && cam.dist < 230);
    armyBarTick(dt);
    beasts.deer(S.deer, dt);
    if (slowT > 0) slowT -= dt;
    const sdt = dt * (S.paused || adHold || STORY_HANDOFF&&S.qb?.storyPending ? 0 : S.speed) * (slowT > 0 ? 0.3 : 1);
    graze(sheep, sdt, W); graze(camels, sdt, W);
    beasts.sheep(sheep, dt); beasts.camel(camels, dt);
    fishes.tick(sdt, (x, z) => { if (Math.abs(x - cam.tx) < 40 && Math.abs(z - cam.tz) < 40) { for (let i = 0; i < 4; i++) puff(x, W.WATER_Y + 0.15, z, 0.35, 0.7, 0.8, 0); if (actx && Math.random() < 0.4) SND.splash(x, z); } });
    boatsTick(sdt);
    ferryTick(sdt);
    rallyTick(sdt); if (!S.qb && !S.raid) reserveTickWar(sdt);
    caravanTick(sdt);
    for (let i = 0; i < harbour.length; i++) { harbour[i].position.y = W.WATER_Y - 0.3 + Math.sin(clock * 0.9 + i) * 0.12; harbour[i].rotation.z = Math.sin(clock * 0.7 + i * 2) * 0.03; }
    // the weather follows the season: clear summers, rain in the winter
    const season = STORY ? 1 : Math.floor(S.t / 300) % 4;
    const wetWant = W.CFG.dust ? 0 : season === 3 ? 0.85 : season === 2 ? 0.15 : 0, coverWant = [0.45, 0.2, 0.7, 1][season];
    wetNow += (wetWant - wetNow) * Math.min(1, dt * 0.3); coverNow += (coverWant - coverNow) * Math.min(1, dt * 0.3);
    weather.tick(dt, cam.tx, cam.tz, S.sides[0] ? wetNow : 0, coverNow);
    // a sandstorm now and then on the dry fields, and once in a while in the summer of the castle game
    if (S.sides[0] && !S.paused) {
        const dry = W.CFG.dust || (!S.qb && season === 1);
        if (stormLeft > 0) { stormLeft -= sdt; if (stormLeft <= 0) toast(L('stormEnd')); }
        else if (dry && (stormT -= sdt) <= 0) { stormT = (W.CFG.dust ? 110 : 400) + Math.random() * 120; if (W.CFG.dust || Math.random() < 0.4) { stormLeft = 35; banner('🌪️ ' + L('storm'), L('stormSub')); } }
    }
    stormK += ((stormLeft > 0 ? 1 : 0) - stormK) * Math.min(1, dt * 0.5);
    // dusk and dawn are told once each, the rain too: they change the battle
    if (S.sides[0] && !S.paused) {
        const isNight = nightK > 0.5, isWet = wetNow > 0.5;
        if (isNight !== wasNight) { wasNight = isNight; if (S.t > 5) toast(isNight ? L('nightOn') : L('dayOn')); }
        if (isWet !== wasWet) { wasWet = isWet; if (S.t > 5 && isWet) toast(L('rainOn')); }
    }
    dustStorm.tick(dt, stormK, cam.tx, cam.tz, Math.max(0, W.groundHeight(cam.tx, cam.tz)));
    if (stormK > 0.01) { scene.fog.color.lerp(SAND, stormK * 0.85); scene.background = scene.fog.color; }
    // the stores show what is in them: each side's goods shared out over its stores of that kind
    stockT -= dt;
    if (stockT <= 0) {
        stockT = 0.4;
        for (let side = 0; side < S.sides.length; side++) {
            const sd = S.sides[side];
            for (const kind of ['stockpile', 'granary', 'armory']) {
                const list = S.buildings.filter(b => b.side === side && b.kind === kind && b.alive);
                if (!list.length) continue;
                for (const [r, st] of Object.entries(STORE_OF)) if (st === kind) {
                    const each = Math.max(0, sd.res[r] || 0) / list.length;
                    for (const b of list) setStock(b.mesh, r, each);
                }
            }
        }
    }
    // fires flicker, sails turn, flags stir, chimneys smoke while the work is on
    for (const b of S.buildings) {
        const u = b.mesh.userData;
        if (b.hp < b.maxHp * 0.5 && b.rise >= 1 && Math.random() < dt * 4 && cam.dist < 120) puff(b.x + (Math.random() - 0.5) * b.def.w, b.y + 2.5 + Math.random() * 2, b.z + (Math.random() - 0.5) * b.def.d, 1.3, 5, 0.85, 0, 0.2, 0);
        const working = b.busy > 0 || b.kind === 'campfire' || (b.kind === 'house' && Math.random() < 0.3);
        if (u.fire) { u.fire.visible = working || b.kind === 'campfire'; u.fire.scale.setScalar(0.85 + Math.sin(clock * 17 + b.id) * 0.12 + Math.random() * 0.06); }
        if (u.arm) { b.fireT = Math.max(0, (b.fireT || 0) - dt * 0.7); const f = b.fireT; u.arm.rotation.x = f > 0.75 ? -0.55 + (1 - f) * 4 * 1.75 : -0.55 + f / 0.75 * 1.75; u.ammo.visible = !(f > 0.1 && f < 0.95); if (b.aimRot !== undefined) { const tm = u.turn || b.mesh, want = b.aimRot + Math.PI - (u.turn ? b.mesh.rotation.y : 0), dd = Math.atan2(Math.sin(want - tm.rotation.y), Math.cos(want - tm.rotation.y)); tm.rotation.y += dd * Math.min(1, dt * 3); } }
        if (u.aim && b.aimRot !== undefined) { const want = b.aimRot - b.mesh.rotation.y; const dd = Math.atan2(Math.sin(want - u.aim.rotation.y), Math.cos(want - u.aim.rotation.y)); u.aim.rotation.y += dd * Math.min(1, dt * 5); b.fireT = Math.max(0, (b.fireT || 0) - dt); u.ammo.visible = b.fireT < 0.5; }
        if (u.sails && b.busy > 0) u.sails.rotation.z -= dt * 1.6 * S.speed;
        if (u.flags) for (const fl of u.flags) fl.rotation.y = Math.sin(clock * 1.7 + b.id) * 0.25;
        if (u.smoke && working && Math.random() < dt * 3.5 && cam.dist < 120) {
            for (const s of u.smoke) { _v.copy(s).applyMatrix4(b.mesh.matrixWorld); puff(_v.x, _v.y, _v.z, 1.0, 4.5, 0.9, 0, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2); }
        }
        if (u.crop) {
            const g = b.grow;
            if (u.leafy) {
                u.crop.scale.set(0.3 + g * 0.7, 0.15 + g * 0.85, 0.3 + g * 0.7);
                u.fruit.visible = g > 0.45; u.fruit.scale.setScalar(Math.max(0.01, (g - 0.45) / 0.55));
                u.fruitMat.color.setRGB(0.35 + g * 0.45, 0.55 - g * 0.33, 0.15);
            } else {
                u.crop.scale.set(1, 0.08 + g * 0.92, 1);
                u.cropMat.color.setRGB(0.42 + g * 0.36, 0.5 + g * 0.17, 0.22 + g * 0.08);
            }
        }
    }
    // Ruins are no longer live buildings or save rows, but retain their visual for the fall only.
    for (const b of ruins) {
        b.fallT += dt;
        b.mesh.position.y = b.y + (b.lift || 0) - b.fallT * 2.2;
        b.mesh.rotation.z = Math.sin(b.id) * b.fallT * 0.05;
        if (b.fallT >= 3) { ruins.delete(b); retireBuildingVisual(b); b.fallT = undefined; }
    }
    tickSmoke(dt);
    tickFloaters(dt);
    if (markerT > 0) { markerT -= dt; markerMesh.material.opacity = Math.min(1, markerT); markerMesh.scale.setScalar(1 + (1.2 - markerT) * 0.4); if (markerT <= 0) markerMesh.visible = false; }
    smokeMat.uniforms.uH.value = innerHeight;
    if (placing && placing.ghosts.length && !DEF[placing.kind].line) {
        const g = placing.ghosts[0], k = 1 - Math.exp(-dt * 16);
        g.position.lerp(ghostAim, k);
    }

    if (arrow.visible) {
        const base = placing && placing.ghosts.length && !DEF[placing.kind].line ? placing.ghosts[0].position : ghostAim;
        arrow.position.set(base.x, base.y + ghostTop + 0.8 + Math.abs(Math.sin(clock * 3.2)) * 0.9, base.z);
        arrow.rotation.y += dt * 1.5;
        foot.position.set(base.x, base.y + 0.12, base.z);
    }
    // a building dragged to the edge of the screen moves the view along
    if (dragAt) {
        const m = 46, sp = cam.dist * 0.9 * dt;
        let ex = 0, ey = 0;
        if (dragAt[0] < m) ex = -1; else if (dragAt[0] > innerWidth - m) ex = 1;
        if (dragAt[1] < m + 40) ey = -1; else if (dragAt[1] > innerHeight - m - 120) ey = 1;
        if (ex || ey) {
            const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
            cam.tx += (ex * cy + ey * sy) * sp; cam.tz += (-ex * sy + ey * cy) * sp;
            const p = groundAt(dragAt[0], dragAt[1] - 34); if (p) aimAt(p);
        }
    }
    if (filmTick(dt)) { /* the film holds the camera */ }
    else if (cam.goal) {
        const k = 1 - Math.exp(-dt * 4);
        cam.tx += (cam.goal[0] - cam.tx) * k; cam.tz += (cam.goal[1] - cam.tz) * k;
        if (cam.goal[2]) cam.dist += (cam.goal[2] - cam.dist) * k;
        if (Math.hypot(cam.tx - cam.goal[0], cam.tz - cam.goal[1]) < 0.3 && (!cam.goal[2] || Math.abs(cam.dist - cam.goal[2]) < 0.25)) {
            cam.tx = cam.goal[0]; cam.tz = cam.goal[1]; if (cam.goal[2]) cam.dist = cam.goal[2]; cam.goal = null;
        }
    }
    suggestTick(dt);
    miniTick(dt);
    alertTick(dt);
    cineTick(dt);
    soundTick(dt);
    if(historicFight?.command?.members){const m=historicFight;m.command.members.tick(dt,[m.own,m.foes]);}
    ringsTick(); teamRingsTick();
}
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
placeCamera();
await W.loadStep(0.95);
// the loading card stays up until the shaders are built and two frames are drawn, so he never sees a dark,
// half-built scene, and it never drops and comes back when the game opens straight into a castle
{
    const lift = () => { if (!arriving && !loadingHeld) requestAnimationFrame(() => requestAnimationFrame(hideLoading)); };
    Promise.race([warmShaders(), new Promise(r => setTimeout(r, 1500))]).then(lift, lift);
}
requestAnimationFrame(frame);
window.__gameReady = true;
if(PRIVATE_TEST_APP&&!STORY&&!QB&&!TRAIN&&!RAID&&!ONCASTLE&&!q.has('mode')){
    // Native code confirms this is the ordinary Test Castle and records one permission request.
    try{window.AndroidNotify?.prepareStoryReminder?.();}catch{}
}
// ---------------------------------------------------------------- the opening
// Play the bundled opening once on entry, or when selected explicitly from the menu.
// Direct mode transitions and resumes keep their existing no-intro behaviour.
let intro = null, introFrames = 0;
function introWanted() {
    if (QB || RAID || q.has('auto') || q.has('nointro')) return false;
    try { if (sessionStorage.getItem('resume') || sessionStorage.getItem('introSeen')) return false; } catch (e) { return false; }
    return true;
}
function startIntro() {
    const root = $('intro'), movie = $('intro-opening-film'), portraitTitle=$('intro-portrait-title');
    // Test 226: the intro title was hardcoded Arabic in every language.
    if(portraitTitle){portraitTitle.textContent=L('introTitle');portraitTitle.removeAttribute('dir');portraitTitle.removeAttribute('lang');}
    if (!root || !movie || intro || root.classList.contains('done')) return;
    const state = {timer: 0};
    intro = state;
    movie.muted = muted;
    movie.ontimeupdate=()=>{portraitTitle.hidden=movie.currentTime<3.36;};
    movie.onended = endIntro;
    movie.onerror = endIntro;
    movie.onplaying = () => {
        if (intro !== state) return;
        document.body.classList.add('intro');
        root.classList.add('playing');
        $('intro-tap').classList.add('gone');
        clearTimeout(state.timer);
        state.timer = setTimeout(endIntro, 8500);
    };
    if (!movie.getAttribute('src')) movie.src = 'img/opening-liberation-film.mp4';
    state.timer = setTimeout(endIntro, 2800);
    Promise.resolve(movie.play()).catch(error => {
        if (intro !== state) return;
        if (error?.name !== 'NotAllowedError') { endIntro(); return; }
        // Autoplay with audio can require a tap. Keep the existing tap screen available.
        clearTimeout(state.timer);
        movie.onerror = movie.onplaying = movie.onended = movie.ontimeupdate = null;
        intro = null;
    });
}
function endIntro() {
    const root = $('intro'), movie = $('intro-opening-film');
    if (!root || root.classList.contains('done')) return;
    clearTimeout(intro?.timer);
    intro = null;
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ }
    if (movie) { movie.onerror = movie.onplaying = movie.onended = movie.ontimeupdate = null; movie.pause(); }
    document.body.classList.remove('intro');
    root.classList.add('done');
    setTimeout(() => root.remove(), 900);
    if (!firstTimeTraining()) {paintNextCastle();$('start').classList.add('on');}
}
$('intro-skip').onclick = (e) => { e.stopPropagation(); endIntro(); };
$('intro-tap').onclick = () => startIntro();
if (introWanted()) {
    if (window.__boxgamesSplash) {
        const begin0 = () => { const root = $('intro'); if (!root) return; root.classList.add('on'); startIntro(); };
        if (window.__boxgamesSplash === 'done') begin0();
        else document.addEventListener('boxgames-splash-done', begin0, { once: true });
    } else $('intro').classList.add('on');
}
else { $('intro').remove(); if (!arriving && !(QB || legacyPracticeLink || q.has('auto')) && firstTimeTraining()) { /* off to the lesson */ } else if (!arriving) {paintNextCastle();$('start').classList.add('on');} }
if (QB) document.body.classList.add('qbmode');
if (q.has('auto') && !QB && !TEST_HOME) begin(q.get('auto') === 'cr' ? 'cr' : 'ay');
if (!isolatedEntry && !QB && !TEST_HOME && !legacyPracticeLink && !q.has('auto')) { try { const cg = JSON.parse(sessionStorage.getItem('castlego') || 'null'); if (cg) { sessionStorage.removeItem('castlego'); castleMe = cg.me; castleFoe = cg.foe; castleMap = W.MAP; $('start').classList.remove('on'); withLoading(() => {begin(null,cg.me,cg.foe);if(NEXT_CASTLE&&!saveGame(true,false))toast(L('captureSaveFailed'),true);}); } } catch (e) { /* a broken note */ } }
if(LATER_STORY)setupLaterStory();
else if (PROLOGUE) setupPrologue();
else if (JERUSALEM) setupJerusalem();
else if (STORY) setupHattin();
else if (QB) { try { const go = RESERVE_ONLY ? null : JSON.parse(sessionStorage.getItem('qbgo') || 'null'); if (!go) { $('start').classList.remove('on'); openArmyPick(); } if (go) { qbMe = go.me; qbFoes = go.foes; qbAlly = go.ally || 'ffa'; $('start').classList.remove('on'); beginQuick(); } } catch (e) { /* a broken note: the start card stays */ } }
else if (RAID) {
    let r = null; try { r = JSON.parse(sessionStorage.getItem('raid') || 'null'); } catch (e) { r = null; }
    if (r && r.data && (!PRIVATE_TEST_APP||r.testGuest===true)) { try { sessionStorage.removeItem('raid'); } catch (e) { /* storage off */ } withLoading(() => raidBegin(r)); }
    else { const u = new URL(location.href); u.search = ''; location.replace(u.href); }
}
else if(!isolatedEntry&&!legacyPracticeLink&&!TEST_HOME) { let r = null; try { r = sessionStorage.getItem('resume'); sessionStorage.removeItem('resume'); } catch (e) { /* storage may be off */ } if (r) { const sv = savedGame(); if (sv) withLoading(() => loadGame(sv)); } }
try { if (!isolatedEntry && !STORY && sessionStorage.getItem('openOnline') && !QB && !RAID && !TEST_HOME) { sessionStorage.removeItem('openOnline'); setTimeout(openOnline, 0); } } catch (e) { /* storage off */ }

// a test hook: lets a script look at the state and step the clock
window.__game = {storyFight:(id,phase=0)=>{if(historicFight)return null;gameFightIn(id,()=>{});if(phase&&historicFight&&HISTORIC_FIGHTS[id][phase]){historicFight.phase=phase;loadFightPhase(historicFight);}return !!historicFight;},get historicCount(){const m=historicFight;return m?{own:m.own.filter(p=>!p.dead).length,foe:m.foes.filter(p=>!p.dead).length,props:m.props.length,citadels:m.props.filter(p=>p.userData?.storyCitadel).length,status:m.status,kind:m.def?.kind,phase:m.phase,t:Math.round(m.t||0)}:null;},get aim(){return aimEl;},get fight(){return historicFight?{id:historicFight.id,phase:historicFight.phase,scale:historicFight.scaleTrial,larger:historicFight.largerTrial,opening:historicFight.opening,why:historicFight.scaleWhy,perf:PERF.lv,rec:recoveryGraphics}:null;},get goal(){return {i:goalI,n:GOALS.length,key:GOALS[goalI]?.key,coach:coachOn,tut:JSON.parse(JSON.stringify({wallAutoSeen:tut.wallAutoSeen,wallAutoExplained:tut.wallAutoExplained,def:tut.def,defRound:tut.defRound}))};},get placing(){return placing?{kind:placing.kind}:null;},get troopArt(){return {state:troopArtState,foot:troopFoot?.information(),mount:troopMounts?.information(),mountRunning:troopMounts?.running?.(),near:troopFoot?.nearInfo?.()};}, saveGame, passFor, animate, camera, startFerry, loadShip, sailShip, unloadShip, cineOn, get rally() { return rally; }, get cine() { return cine; }, filmT: () => (FILM ? FILM.t : -1), filmSkip: (s) => { if (FILM) FILM.t += s; }, continueWar, renderer, scene, troopPortrait, TROOPS, reserveQA: (location.hostname === '127.0.0.1' && q.has('qa')) ? { qbRaise, reserveTick, kill, hurt, step: (dt) => { pathFrame = true; simulate(dt); }, occupied: reservePoint, bridgePlan, defenseCoach: { go: () => { startCoach(true); goalI=GOALS.findIndex(x=>x.key==='g9'); tickGoal(); }, preview: () => placing && ({kind:placing.kind,spots:placing.spots?.map(x=>x.slice()),chain:!!placing.chain}), hint:coachDefenseSpot }, grove: { step: tickGrove, eligible: groveEligible, closed: groveClosed, fell(t) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; } }, removeBuilding } : null, upgrade, castleFalls, S, cam, begin, simulate, stepSim:(dt=1/30)=>{pathFrame=true;simulate(dt);rallyTick(dt);}, order, train, addSoldier, addMachine, useAbility, startPlace, commitPlace, placeProblem, addBuilding, findSpot, W, frameOnce: (dt=0.016, draw=true) => { animate(dt); placeCamera(); if(draw)renderer.render(scene, camera); } };
window.__game.placeProbe=()=>{if(!placing)return null;const d=DEF[placing.kind];const cells=footprintCells(placing.i0,placing.j0,d.w,d.d);return {kind:placing.kind,guided:!!placing.guided,pinned:!!placing.pinned,miss:!!placing.guideMiss,clay:cells.filter(([i,j])=>W.flags[W.idx(i,j)]&W.F_CLAY).length,cells:cells.length,problem:playerPlaceProblem(placing.kind,placing.i0,placing.j0)||'ok'};};
window.__game.siteProbe=k=>{try{const r=guidedResourceSite(k);const kp=S.sides[0]?.keep;const d=DEF[k];const f=d?.need==='clay'?W.F_CLAY:d?.need==='iron'?W.F_IRON:0;const n=f&&kp?nearestFlag(kp.x,kp.z,f):null;const why=n?(()=>{const [i,j]=W.cellOf(...n);const c={};for(let dj=-3;dj<=3;dj++)for(let di=-3;di<=3;di++){const w=playerPlaceProblem(k,i+di,j+dj)||'ok';c[w]=(c[w]||0)+1;}return c;})():null;return {why,site:r?r.slice(0,2):null,near:n?Math.round(Math.hypot(n[0]-kp.x,n[1]-kp.z)):null,need:d?.need||null};}catch(e){return String(e);}};

// ---- news from the online world when the game opens, and the phone's reminders
(async () => {
    if(STORY || RESERVE_ONLY || entryPage.practice)return;
    const p = ON.profile();
    updateStorySettings();
    if (RESERVE_ONLY || PRIVATE_TEST_APP) return;
    try { if (window.AndroidNotify) window.AndroidNotify.setup(p ? p.id : '', JSON.stringify({ title: L('ntTitle'), attacked: L('ntAttacked'), held: L('ntHeld') })); } catch (e) { /* an old app */ }
    if (!p) return;
    const m = await ON.me().catch(e => { if (e.httpStatus === 404 && e.message === 'no such player') ON.forgetDeleted(p.id); return null; }); if (!m || !m.attacks) return;
    let seen = 0; try { seen = +localStorage.getItem('saladin-att-seen') || 0; } catch (e) { /* storage off */ }
    const fresh = m.attacks.filter(a => a.at > seen);
    if (!fresh.length) return;
    try { localStorage.setItem('saladin-att-seen', String(fresh[0].at)); } catch (e) { /* storage off */ }
    fresh.slice(0, 3).reverse().forEach((a, n) => setTimeout(() => toast(a.won ? L('ntAttacked', a.name) : L('ntHeld', a.name)), 1500 + n * 3500));
})();

if(legacyPracticeLink)queueMicrotask(()=>openOnline());

// The voice advisor always starts a disposable practice map. The save key is private to this exercise
// because the real perimeter builder checkpoints each piece. No other save is removed or reused.
function openAdvisorTraining(){
    audio();
    try{sessionStorage.setItem('introSeen','1');}catch{}
    const u=new URL(location.pathname,location.origin);u.search='lang=ar&map=green&train=1&advisor=1&nointro=1';
    showLoading();location.replace(u.href);
}
function bootVoiceAdvisor(){
    document.body.classList.add('advisor-training');
    try{localStorage.removeItem(ADVISOR_SAVE);}catch{}
    $('start').classList.remove('on');
    begin('ay');
    $('toast').className='';
    Object.assign(S.sides[0].res,{gold:4000,wood:600,bricks:2400,iron:80});
    // The army on a training map starts with enough archers to learn the genuine man-walls order.
    const [x,z]=S.sides[0].rally;
    for(let i=0;i<4;i++)addSoldier(0,'archer',x-2+i*1.15,z+3.3);
    tab='castle';fillTabs();fillMenu();refreshBar();
    let panned=false,wavePeople=null;
    const view0=[cam.dist,cam.yaw,cam.tx,cam.tz];
    const state=()=>{
        const own=S.buildings.filter(b=>b.side===0&&b.alive),tower=own.find(b=>b.kind==='tower'&&b.rise>=1);
        const archers=soldiersOf(0).filter(p=>p.troop==='archer'),towerArchers=archers.filter(p=>p.onWall?.kind==='tower');
        const wall=autoPerimeterJournal?.status==='finished'&&own.some(b=>b.autoDry&&b.kind==='gate'&&b.rise>=1)&&own.some(b=>b.autoDry&&b.kind==='wall'&&b.rise>=1);
        if(advisorUI?.step()===0)panned||=Math.abs(cam.dist-view0[0])>3||Math.abs(cam.yaw-view0[1])>.18||Math.hypot(cam.tx-view0[2],cam.tz-view0[3])>4;
        const targetDialog=!!document.querySelector('#auto-perimeter-dialog[open],#defensive-tower-chooser[open]');
        const covered=targetDialog||$('loading').style.display!=='none'||['pause','settings','online','medals','tut','result','intro','newgame'].some(id=>$(id)?.classList.contains('on'));
        return {done:[panned,!!wall,!!towerArchers.length,towerArchers.some(p=>p.pinned),!!wavePeople?.length&&wavePeople.every(p=>p.dead||p.hp<=0)&&S.sides[0].keep.alive],waveStarted:!!wavePeople,placing:!!placing,covered,details:[
            'جرّب زر التكبير أو اللفّ، أو حرّك الكاميرا بإيدك.',
            autoPerimeterJournal?.status==='active'?`البناء شغّال: ${autoPerimeterJournal.cursor} من ${autoPerimeterJournal.ops.length}.`:'من القلعة اختار «السور التلقائي». البوابة باللون الأزرق في المعاينة.',
            !tower?(placing?'حرّك المعاينة لحد ما المكان يبقى صالح واضغط بناء.':'من القلعة اختار «برج دفاعي» وبعدها البرج العادي.'):'افتح الجيش واضغط «إلى الأسوار» عشان الرماة يطلعوا البرج.',
            'في الجيش، اضغط «ثبّت اللي على الأسوار».',
            wavePeople?'المهمة مش هتخلص غير لما الموجة تتصد فعلاً.':'الموجة مش هتبدأ إلا لما تضغط الزر.'
        ]};
    };
    const hint=step=>{
        const d=document;
        if(step===0)return d.querySelector('#camctl [data-cam=in]');
        const castle=()=>d.querySelector('#tabs [data-c=castle]'),army=()=>d.querySelector('#tabs [data-c=army]');
        const beginTab=t=>$('dock').classList.contains('min')?d.querySelector('#tabs [data-fold]'):t();
        if(step===1)return autoPerimeterJournal?.status==='active'?null:beginTab(()=>tab==='castle'?menu.querySelector('[data-auto-wall]'):castle());
        if(step===2){
            if(placing)return !$('place-ok').disabled?$('place-ok'):null;
            if(S.buildings.some(b=>b.side===0&&b.alive&&b.kind==='tower')){
                if(!S.buildings.some(b=>b.side===0&&b.alive&&b.kind==='tower'&&b.rise>=1))return null;
                return beginTab(()=>tab==='army'?menu.querySelector('[data-cmd=walls]'):army());
            }
            return beginTab(()=>tab==='castle'?menu.querySelector('[data-tower-chooser]'):castle());
        }
        if(step===3)return beginTab(()=>tab==='army'?menu.querySelector('[data-cmd=pin]'):army());
        return !wavePeople?$('advisor-main'):null;
    };
    const wave=()=>{
        if(wavePeople)return false;
        const k=S.sides[0].keep,gate=S.buildings.find(b=>b.alive&&b.autoDry&&b.kind==='gate');if(!gate)return false;
        const tower=S.buildings.find(b=>b.alive&&b.kind==='tower'&&b.side===0&&b.rise>=1);if(!tower)return false;
        const pass=passFor({side:1,role:'soldier',order:'attack'}),dest=doorOf(gate);
        const dx=gate.x-k.x,dz=gate.z-k.z,l=Math.hypot(dx,dz)||1;
        const bases=[];
        for(let a=0;a<16;a++)for(const d of [11,14,17,20]){
            const dir=Math.atan2(dz,dx)+(a%2?1:-1)*Math.ceil(a/2)*Math.PI/16;
            const cx=gate.x+d*Math.cos(dir),cz=gate.z+d*Math.sin(dir),cell=W.cellOf(cx,cz);
            if(((cx-gate.x)*dx+(cz-gate.z)*dz)/l<4||!W.inGrid(...cell)||W.occ[W.idx(...cell)]>=0||W.isWater(cx,cz)||pass(W.idx(...cell))<0||!W.findPath(cx,cz,...dest,pass).reached)continue;
            bases.push({cx,cz,d:Math.hypot(cx-tower.x,cz-tower.z)});
        }
        const at=bases.sort((a,b)=>a.d-b.d)[0];if(!at)return false;
        wavePeople=[];
        for(let i=0;i<4;i++){
            const p=addSoldier(1,'spear',at.cx,at.cz);p.hp=p.maxHp=Math.round(p.maxHp*.55);
            p.order='attack';p.goalB=p.targetB=gate;walkTo(p,...dest);wavePeople.push(p);
        }
        startBattle(1,wavePeople.slice());
        cam.goal=[(gate.x+tower.x)/2,(gate.z+tower.z)/2,62];
        return true;
    };
    const exit=retry=>{
        if(retry){openAdvisorTraining();return;}
        const u=new URL(location.pathname,location.origin);u.search='lang=ar&nointro=1';location.replace(u.href);
    };
    advisorUI=makeAdvisor({portrait:()=>'img/advisor-portrait.jpg',inspect:state,hint,wave,onExit:exit,gameMuted:()=>muted||appBackgrounded});
}
// Private mode-entry practice. Keep menu continuations inert until the explicit practice exit.
function wasEntryHandled(mode){try{return entryHandled(localStorage,mode);}catch{return false;}}
function enterFromMenu(mode,openMode){
    if(!PRIVATE_TEST_APP||TRAIN||ONCASTLE||QB||RAID||STORY||NEXT_CASTLE||wasEntryHandled(mode)){openMode();return;}
    // The practice castle teaches building. Quick battle, reserve battle and the story open straight away:
    // a castle-building lesson in front of them only stood between the player and the mode he picked.
    if(mode==='battle'||mode==='reserves'||mode==='story'){openMode();return;}
    // A saved game proves prior entry. Existing Castle resume and Online home saves are not migrated.
    if((mode==='castle'&&savedGame()?.sides?.[0])||(mode==='online'&&testHomeData())||(mode==='story'&&historyProgress.read().done.length)){openMode();return;}
    let map=null;
    try{
        const raw=localStorage.getItem(entrySaveKey(mode));
        if(raw!==null){
            const data=JSON.parse(raw);
            if(!data?.sides?.[0]||!Array.isArray(data.buildings)||!Array.isArray(data.people)||!W.MAP_LIST.includes(data.map))throw Error('Bad practice save');
            map=data.map;
        }
        sessionStorage.setItem('introSeen','1');
    }catch{openMode();toast(trainCopy('saveError'),true);return;}
    markEntrySeen(localStorage);   // Test 222: once for the whole game
    audio();showLoading();location.href=entryURL(location.href,LANG,{practice:mode,map}).href;
}
function paintEntryPractice(){
    const title=L(entryLabel(entryPage.practice));
    paintTrainingWaveStatus();
    const button=$('p-mode-entry');
    button.textContent=L(tut.status==='completed'?'entryOpenMode':'entrySkipMode',title);
    button.hidden=tut.status!=='completed';
    // the same way out, visible on the screen (not only inside the pause card)
    const quick=$('entry-skip');
    // the skip shortcut belongs to an unfinished training: it goes away when the training is done
    if(quick)quick.hidden=true;   // Test 222: no skipping the whole first training
}
function leaveEntryPractice(enterMode){
    const mode=entryPage.practice;
    if(!mode)return;
    if(S.sides[0]&&!S.over&&!saveGame(true,false)&&!confirm(L('entryExitUnsaved')))return;
    if(enterMode){
        try{stageEntry(sessionStorage,mode);}catch{toast(trainCopy('saveError'),true);return;}
    }
    showLoading();location.replace(entryURL(location.href,LANG,{next:enterMode?mode:null}).href);
}
$('p-mode-entry').onclick=()=>leaveEntryPractice(true);
if($('entry-skip'))$('entry-skip').onclick=()=>leaveEntryPractice(true);
// ---- training mode opens straight into its own castle: the saved one, or a new one with the coach
function enterClassicTraining(startOver=false){
    audio();const u=new URL(location.pathname,location.origin);u.searchParams.set('train','1');u.searchParams.set('lang',LANG);
    try{
        const raw=localStorage.getItem('saladin-train-1');let data=null;
        try{data=JSON.parse(raw);}catch{}
        if(startOver&&raw!==null){if(!confirm(L('trNewQ')))return;localStorage.removeItem('saladin-train-1');}
        if(!startOver&&data?.map)u.searchParams.set('map',data.map);
        sessionStorage.setItem('introSeen','1');
    }catch{toast(trainCopy('saveError'),true);return;}
    $('training-choice').close();showLoading();location.href=u.href;
}
function openClassicTraining(){
    try{if(localStorage.getItem('saladin-train-1')===null){enterClassicTraining();return;}}catch{toast(trainCopy('saveError'),true);return;}
    const dlg=$('training-choice');dlg.dir=LANG==='ar'?'rtl':'ltr';
    $('training-choice-title').textContent=L('mmTrain');$('training-choice-note').textContent=trainCopy('resumeNote');
    $('training-choice-close').setAttribute('aria-label',L('close'));
    $('training-continue').textContent=trainCopy('continue');$('training-restart').textContent=trainCopy('restart');
    if(!dlg.open)dlg.showModal();
}
$('mm-train').onclick=openClassicTraining;
$('training-choice-close').onclick=()=>$('training-choice').close();
$('training-continue').onclick=()=>enterClassicTraining();
$('training-restart').onclick=()=>enterClassicTraining(true);
try { if (localStorage.getItem('saladin-train-1')) $('mm-train-sub').textContent = L('mmTrainCont'); } catch (e) { /* storage off */ }
if (TEST_HOME) {
    document.body.classList.add('oncastle');
    const d=testHomeData();
    if(!d&&localStorage.getItem(testSlotKey(W.MAP))!==null){$('loading').style.display='none';showMenu('main');toast(guestText('ما قدرناش نقرأ حفظ قلعة الأونلاين. حفظك ما اتغيّرش.','Could not read the Online castle save. It has not been overwritten.'),true);}
    else if(TEST_DEFENSE&&!d?.testCastlePlaced)goTestCastle(d);
    else {
        guardOwnerReady=true;
        testCastlePlaced=d?.testCastlePlaced===true;
        $('start').classList.remove('on');
        if(TEST_DEFENSE){document.body.classList.add('test-local-defense');$('p-save').hidden=true;$('p-exit').textContent=guestText('ارجع لقلعتك','Back to your castle');$('trainbadge').textContent=guestText('تمرين دفاع محلي','Local defense rehearsal');}
        else{paintTestCastle();$('test-castle-actions').onclick=()=>testCastleHub($('on-body'));}
        withLoading(()=>{
            const continueOnline=!TEST_DEFENSE&&sessionStorage.getItem('test-online-street-continue')==='1';
            sessionStorage.removeItem('test-online-street-continue');
            if(d)loadGame(d,continueOnline);
            else{begin(chosen==='cr'?'cr':'ay');toast(guestText('ابنِ أول مبنى عشان تفتح الغارات وتمرين الدفاع','Place your first building to unlock raids and defense rehearsal'));}
            if(TEST_DEFENSE)startLocalDefense();
        });
    }
} else if (ONCASTLE && PRIVATE_TEST_APP) {
    guardReturn('offline');
} else if (ONCASTLE) {
    document.body.classList.add('oncastle');
    const p=ON.profile();
    $('trainbadge').textContent=p&&p.ready?L('ocBadgeWar'):L('ocBadgeBuild');
    $('start').classList.remove('on');showLoading();
    const userRequested=sessionStorage.getItem('castle-guard-user-open')==='1'; sessionStorage.removeItem('castle-guard-user-open');
    if(!userRequested)guardReturn('offline');
    else castleGuard.open(p).then(result=>{
        if(result.kind!=='ready'){guardReturn(result.kind);return;}
        guardOwnerReady=true;
        guardLegacyMode=result.legacy===true;
        if (guardLegacyMode) {
            $('trainbadge').textContent=AE('القلعة أونلاين: النشر يدوي. النسخ القديمة تقدر تغيّر القلعة المنشورة.','Online castle: publish manually. Older clients can still change the published castle.');
            $('p-save').textContent=AE('احفظ وانشر القلعة','Save and publish castle');
        }
        if(result.save?.sides)withLoading(()=>loadGame(result.save));
        else withLoading(()=>{begin(chosen==='cr'?'cr':'ay');});
    },()=>guardReturn('offline'));
}
if (ADVISOR_TEST) bootVoiceAdvisor();
else if (TRAIN) {
    document.body.classList.add('trainmode');
    if(classicTraining()){
        document.body.classList.add('classic-training-view');
        if(typeof ResizeObserver==='function')new ResizeObserver(alignTrainingWaveStatus).observe($('bar'));
    }
    if(practiceKey)paintEntryPractice();
    const sv = savedGame();
    $('start').classList.remove('on');
    if (sv && sv.sides) withLoading(() => { loadGame(sv); if (goalI < GOALS.length||tut.status==='active'&&tut.deferred.length) startCoach(true); });
    else if(localStorage.getItem(SAVE_KEY)!==null){
        if(practiceKey){location.replace(entryURL(location.href,LANG).href);}
        else{$('loading').style.display='none';showMenu('main');toast(trainCopy('saveError'),true);}
    }
    else begin(chosen === 'cr' ? 'cr' : 'ay');
}

// A URL alone cannot enter a mode. Consume the same-tab receipt made by the pause card first.
if(entryPage.next){
    let requested=false;
    try{requested=takeEntry(sessionStorage,localStorage,entryPage.next);}catch{}
    try{history.replaceState(null,'',entryURL(location.href,LANG).href);}catch{}
    if(requested){
        const open={castle:openCastleFromMenu,online:openOnlineFromMenu,battle:openBattleFromMenu,reserves:openReservesFromMenu,story:showStoryBook};
        open[entryPage.next]();
    }
}

// ---- live: every half minute the game says it is here; an attack on his castle that starts now is told at once
let liveSeen = 0; try { liveSeen = +localStorage.getItem('saladin-live-seen') || 0; } catch (e) { /* storage off */ }
async function livePing() {
    if (STORY || PRIVATE_TEST_APP || !ON.profile() || RAID || QB) return null;
    let r = null; try { r = await ON.ping(); } catch (e) { return null; }
    const fresh = (r && r.incoming || []).filter(a => a.started > liveSeen);
    if (fresh.length) {
        liveSeen = fresh[0].started; try { localStorage.setItem('saladin-live-seen', String(liveSeen)); } catch (e) { /* storage off */ }
        floatBig('⚔️'); toast(L('liveAttack', fresh[0].name), true);
    }
    // new preset messages: told once, counted on the Messages tab
    try {
        let seen = +localStorage.getItem('saladin-inbox-seen') || Date.now() - 864e5;
        const box = await ON.inbox(seen);
        if (box.length) { unreadN = box.length; const mg = box[0]; toast(`${mg.ally ? '🤝' : '✉️'} ${mg.name}: «${L('ln' + mg.line)}»`); }
    } catch (e) { /* an older server, or offline */ }
    return r;
}
setInterval(livePing, 30000);
setTimeout(livePing, 4000);

// Saladin Test restores the old main-menu placement, without a recurring native bridge call.
if (PRIVATE_TEST_APP && typeof window.AndroidAds?.demoBanner === 'function') {
    let menuBannerState = false;
    // Test 221: the banner also stands on the result cards (castle battle, quick battle, end of war): still screens
    // where it covers no play. In-game play itself carries no banner.
    const onResultCard = () => !document.hidden && !capturePractice && !STORY && ['result','qbend','end'].some(id => $(id)?.classList.contains('on'));
    const syncMenuBanner = () => {
        const next = !document.hidden && (onAppHome() || onResultCard());
        if (next === menuBannerState) return;
        menuBannerState = next;
        try { window.AndroidAds.demoBanner(next); } catch (_) { /* Ad UI is optional. */ }
    };
    const bannerObserver = new MutationObserver(syncMenuBanner);
    for (const id of ['start','loading','mm','newgame','settings','medals','tut','online','qbend','qb','result','end','pause','info','intro','game-exit-confirm','delete-account','campaign-book']) {
        const el = $(id);
        if (el) bannerObserver.observe(el, {attributes:true,attributeFilter:['class','style','open','hidden']});
    }
    document.addEventListener('visibilitychange', syncMenuBanner);
    window.addEventListener('pagehide', () => {
        if (menuBannerState) { menuBannerState = false; try { window.AndroidAds.demoBanner(false); } catch (_) {} }
    });
    window.addEventListener('pageshow', syncMenuBanner);
    syncMenuBanner();
}
