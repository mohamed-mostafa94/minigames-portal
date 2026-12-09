import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Callout, Closing, Facts, FileCard, Group, Header } from '@instinct/files';
import { ARMIES, SCENARIOS } from './game/config.mjs';
import { activateAbility, buildFarm, buyUnit, createGame, repairCastle, snapshot, step, surrender, upgradeCamp, upgradeForge } from './game/engine.mjs';
import { SCENE, drawIso, focusPoint } from './game/iso.mjs';

type Hud = any;

function clock(seconds: number) {
    const total = Math.max(0, Math.floor(seconds));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

function ScenarioList({ mode, onPlay }: { mode: 'campaign' | 'open'; onPlay: (id: string) => void }) {
    return <div className="sh-scenarios">
        {SCENARIOS.map((scenario: any, index: number) => (
            <div key={scenario.id} className={`sh-scenario${scenario.playable ? '' : ' is-locked'}`}>
                <div className="sh-scenario-head">
                    <span className="sh-scenario-num">{mode === 'campaign' ? index + 1 : 'Battle'}</span>
                    <span className="sh-scenario-name">{scenario.name} <span className="sh-scenario-ar">{scenario.nameAr}</span></span>
                    <span className="sh-scenario-date">{scenario.date} · {scenario.place}</span>
                </div>
                <p className="sh-scenario-line">{scenario.line}</p>
                {scenario.playable
                    ? <button type="button" className="sh-button sh-scenario-play" onClick={() => onPlay(scenario.id)}>Fight it</button>
                    : <span className="sh-scenario-tag">Not in this build yet</span>}
            </div>
        ))}
    </div>;
}

function ArmyPicker({ onPick, onBack }: { onPick: (id: string) => void; onBack: () => void }) {
    return <div className="sh-pick">
        <p className="sh-pick-intro">Pick a side. You hold the left keep and the other army comes for it.</p>
        <div className="sh-pick-grid">
            {Object.values(ARMIES as Record<string, any>).map((army) => (
                <button key={army.id} type="button" className="sh-pick-card" onClick={() => onPick(army.id)}>
                    <span className="sh-pick-name" style={{ color: army.color }}>{army.name}</span>
                    <span className="sh-pick-blurb">{army.blurb}</span>
                    <span className="sh-pick-row">
                        {army.units.map((unit: any) => (
                            <span key={unit.id} className="sh-pick-unit">{unit.name} <b>{unit.cost}</b></span>
                        ))}
                    </span>
                    <span className="sh-pick-ability">
                        <b>{army.commander.ability.name}</b> {army.commander.ability.hint}
                    </span>
                </button>
            ))}
        </div>
        <button type="button" className="sh-link" onClick={onBack}>Back to the battles</button>
    </div>;
}

function Stage({ armyId, onChooseAgain }: { armyId: string; onChooseAgain: () => void }) {
    const gameRef = useRef<any>(null);
    if (!gameRef.current) gameRef.current = createGame({ armyId, seed: Math.floor(Math.random() * 100000) });
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const wrapRef = useRef<HTMLDivElement | null>(null);
    const camRef = useRef({ cx: SCENE.w / 2, cy: SCENE.h / 2 });
    const [hud, setHud] = useState<Hud>(() => snapshot(gameRef.current));
    const [flash, setFlash] = useState('');

    useEffect(() => {
        let raf = 0;
        let last = performance.now();
        let hudTimer = 0;
        let lastPhase = gameRef.current.phase;

        const loop = (now: number) => {
            const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
            last = now;
            const game = gameRef.current;
            step(game, dt);

            const canvas = canvasRef.current;
            const wrap = wrapRef.current;
            if (canvas && wrap) {
                const cssWidth = Math.max(320, wrap.clientWidth);
                const visibleW = Math.max(560, Math.min(SCENE.w, cssWidth * 1.5));
                const scale = cssWidth / visibleW;
                const cssHeight = visibleW >= SCENE.w
                    ? (cssWidth * SCENE.h) / SCENE.w
                    : Math.max(300, Math.min(460, cssWidth * 0.95));
                const dpr = Math.min(2, window.devicePixelRatio || 1);
                const pxW = Math.round(cssWidth * dpr);
                const pxH = Math.round(cssHeight * dpr);
                if (canvas.width !== pxW || canvas.height !== pxH) {
                    canvas.width = pxW;
                    canvas.height = pxH;
                    canvas.style.height = `${cssHeight}px`;
                }
                const halfW = cssWidth / (2 * scale);
                const halfH = cssHeight / (2 * scale);
                const target = focusPoint(game);
                const cam = camRef.current;
                cam.cx += (target.x - cam.cx) * Math.min(1, dt * 3.2);
                cam.cy += (target.y - cam.cy) * Math.min(1, dt * 3.2);
                cam.cx = visibleW >= SCENE.w ? SCENE.w / 2 : Math.min(Math.max(cam.cx, halfW - 30), SCENE.w - halfW + 30);
                cam.cy = cssHeight / scale >= SCENE.h ? SCENE.h / 2 : Math.min(Math.max(cam.cy, halfH - 30), SCENE.h - halfH + 30);
                const ctx = canvas.getContext('2d');
                if (ctx) drawIso(ctx, game, { scale, cx: cam.cx, cy: cam.cy }, cssWidth, cssHeight, dpr, now);
            }

            hudTimer += dt;
            if (hudTimer > 0.1 || game.phase !== lastPhase) {
                hudTimer = 0;
                lastPhase = game.phase;
                setHud(snapshot(game));
            }
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, []);

    const run = useCallback((action: () => { ok: boolean; reason?: string }) => {
        const result = action();
        setFlash(result.ok ? '' : result.reason || '');
        setHud(snapshot(gameRef.current));
    }, []);

    const buy = useCallback((id: string) => run(() => buyUnit(gameRef.current, 'player', id)), [run]);
    const farm = useCallback(() => run(() => buildFarm(gameRef.current, 'player')), [run]);
    const repair = useCallback(() => run(() => repairCastle(gameRef.current, 'player')), [run]);
    const ability = useCallback(() => run(() => activateAbility(gameRef.current, 'player')), [run]);
    const forge = useCallback(() => run(() => upgradeForge(gameRef.current, 'player')), [run]);
    const camp = useCallback(() => run(() => upgradeCamp(gameRef.current, 'player')), [run]);
    const giveUp = useCallback(() => {
        surrender(gameRef.current);
        setHud(snapshot(gameRef.current));
    }, []);

    const restart = useCallback(() => {
        gameRef.current = createGame({ armyId, seed: Math.floor(Math.random() * 100000) });
        camRef.current = { cx: SCENE.w / 2, cy: SCENE.h / 2 };
        setFlash('');
        setHud(snapshot(gameRef.current));
    }, [armyId]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (gameRef.current.phase !== 'playing') return;
            const map: Record<string, () => void> = {
                '1': () => buy(hud.units[0].id),
                '2': () => buy(hud.units[1].id),
                '3': () => buy(hud.units[2].id),
                f: farm,
                r: repair,
                q: ability,
            };
            const action = map[event.key.toLowerCase()];
            if (action) {
                event.preventDefault();
                action();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [buy, farm, repair, ability, hud.units]);

    const playerColor = (ARMIES as any)[hud.playerArmy]?.color || '#4a6b8a';
    const enemyColor = (ARMIES as any)[hud.enemyArmy]?.color || '#9c4a3c';
    const message = hud.message || flash;
    const over = hud.phase !== 'playing';

    return <div className="sh-stage">
        <div className="sh-keeps">
            <div className="sh-keep">
                <span className="sh-keep-label">Your keep</span>
                <span className="sh-bar"><span className="sh-bar-fill" style={{ width: `${(hud.castleHp / hud.castleMax) * 100}%`, background: playerColor }} /></span>
                <span className="sh-keep-hp">{hud.castleHp}</span>
            </div>
            <div className="sh-keep">
                <span className="sh-keep-label">{hud.enemyArmyName}</span>
                <span className="sh-bar"><span className="sh-bar-fill" style={{ width: `${(hud.enemyCastleHp / hud.enemyCastleMax) * 100}%`, background: enemyColor }} /></span>
                <span className="sh-keep-hp">{hud.enemyCastleHp}</span>
            </div>
        </div>

        <div className="sh-field" ref={wrapRef}>
            <canvas ref={canvasRef} className="sh-canvas" aria-label="Battlefield: your keep on the left, the enemy keep on the right" />
            {over && <div className="sh-over">
                <p className="sh-over-title">{hud.phase === 'victory' ? 'The enemy keep is down' : 'Your keep has fallen'}</p>
                <p className="sh-over-line">
                    {clock(hud.result?.time || 0)} · {hud.result?.trained || 0} units trained · {hud.result?.kills || 0} kills · {hud.result?.spent || 0} gold spent
                </p>
                <div className="sh-over-actions">
                    <button type="button" className="sh-button sh-button--primary" onClick={restart}>Fight again</button>
                    <button type="button" className="sh-button" onClick={onChooseAgain}>Change army</button>
                </div>
            </div>}
        </div>

        <div className="sh-status">
            <span className="sh-gold">{hud.gold} gold</span>
            <span>+{hud.income}/s</span>
            <span>Farms {hud.farms}/{hud.farmMax}</span>
            <span>Line {hud.alive}/{hud.cap}</span>
            <span>{clock(hud.time)}</span>
            {!over && <button type="button" className="sh-link" onClick={giveUp}>Give up</button>}
        </div>

        <div className="sh-units">
            {hud.units.map((unit: any) => {
                const disabled = !unit.affordable || unit.capped || over;
                return <button
                    key={unit.id}
                    type="button"
                    className={`sh-unit${disabled ? ' is-off' : ''}`}
                    disabled={disabled}
                    onClick={() => buy(unit.id)}
                >
                    <span className="sh-unit-name">{unit.name}</span>
                    <span className="sh-unit-cost">{unit.cost}</span>
                    <span className="sh-unit-key">{unit.hotkey}</span>
                </button>;
            })}
        </div>

        <div className="sh-actions">
            <button type="button" className="sh-button" disabled={over || hud.gold < hud.farmCost || hud.farms >= hud.farmMax} onClick={farm}>
                <span>Farm</span><span className="sh-button-sub"><b>{hud.farmCost}</b> · {hud.farms}/{hud.farmMax}</span>
            </button>
            <button type="button" className="sh-button" disabled={over || !hud.repairReady || hud.gold < hud.repairCost} onClick={repair}>
                <span>Repair</span>
                <span className="sh-button-sub">{hud.repairCooldown > 0 ? `${Math.ceil(hud.repairCooldown)}s` : <b>{hud.repairCost}</b>}</span>
            </button>
            <button type="button" className="sh-button" disabled={over || hud.gold < hud.forge.cost} onClick={forge}>
                <span>Forge</span><span className="sh-button-sub"><b>{hud.forge.cost}</b> · Lv {hud.forge.level}</span>
            </button>
            <button type="button" className="sh-button" disabled={over || hud.gold < hud.camp.cost || hud.camp.level >= hud.camp.max} onClick={camp}>
                <span>War camp</span><span className="sh-button-sub"><b>{hud.camp.cost}</b> · {hud.camp.level}/{hud.camp.max}</span>
            </button>
        </div>
        <button
            type="button"
            className={`sh-button sh-ability${hud.ability.active ? ' is-active' : ''}`}
            disabled={over || !hud.ability.ready}
            onClick={ability}
        >
            <span>{hud.ability.name}</span>
            <span className="sh-ability-state">{hud.ability.active ? `${hud.ability.activeLeft}s` : hud.ability.ready ? 'ready' : `${hud.ability.cooldown}s`}</span>
        </button>

        <p className="sh-message" role="status">{message || 'Click a unit to send it out. Gold builds up on its own; farms add to it.'}</p>
    </div>;
}

function startArmy() {
    const search = typeof window !== 'undefined' && window.location ? window.location.search : '';
    const asked = new URLSearchParams(search).get('army');
    return asked && (ARMIES as any)[asked] ? asked : null;
}

export function App() {
    const [mode, setMode] = useState<'campaign' | 'open'>('campaign');
    const [battleId, setBattleId] = useState<string | null>(null);
    const [armyId, setArmyId] = useState<string | null>(startArmy);
    const [runId, setRunId] = useState(0);

    return <FileCard>
      <div className="sh-page" dir="ltr">
        <Header
            title="صلاح الدين: معركة حطين"
            fact="Saladin: Battle of Hattin · prototype · one map"
            intro="1187: Saladin's Ayyubid army against the Crusader Kingdom of Jerusalem. Play one battle on an isometric desert map, your keep against theirs, then follow the campaign in the order the history happened."
        />
        <Group label={battleId ? 'The field' : 'Battles'} heading>
            {battleId
                ? (armyId
                    ? <Stage key={`${armyId}-${runId}`} armyId={armyId} onChooseAgain={() => { setArmyId(null); setBattleId(null); setRunId((n) => n + 1); }} />
                    : <ArmyPicker onPick={setArmyId} onBack={() => { setBattleId(null); setRunId((n) => n + 1); }} />)
                : <>
                    <div className="sh-modes">
                        <button type="button" className={`sh-mode${mode === 'campaign' ? ' is-on' : ''}`} onClick={() => setMode('campaign')}>Campaign</button>
                        <button type="button" className={`sh-mode${mode === 'open' ? ' is-on' : ''}`} onClick={() => setMode('open')}>Open battles</button>
                    </div>
                    <p className="sh-mode-note">{mode === 'campaign'
                        ? 'The history in order. Each mission is a real event, one after the next.'
                        : 'The same battles with nothing locked. Take any one on its own.'}</p>
                    <ScenarioList mode={mode} onPlay={(id) => { setBattleId(id); setArmyId(null); }} />
                </>}
        </Group>
        <Group label="The history this is built on" heading>
            <Facts items={[
                { label: 'Hattin, 4 July 1187', value: 'Saladin drew the Crusader army away from the springs at La Saphorie by besieging Tiberias. Guy of Lusignan marched to relieve it and was caught on the waterless Horns of Hattin. The army broke; King Guy was captured, and the kingdom was left without an army.' },
                { label: 'Jerusalem, 2 October 1187', value: 'Balian of Ibelin defended the city with few soldiers. Terms were agreed and the city passed to Saladin on 2 October. Those able to pay a ransom left, and the surrender was far less bloody than the Crusader storming of 1099.' },
                { label: 'Who is who', value: 'Saladin: sultan of the Ayyubid state, the commander on this side. Guy of Lusignan: king of Jerusalem, captured at Hattin. Balian of Ibelin: the defender of Jerusalem.' },
                { label: 'What is real here', value: 'The names, the dates and the line of history are the record. The fight you play is a skirmish laid on top of it: one keep each, no march, no thirst. It is not a simulation of the battle.' },
            ]} />
        </Group>
        <Group label="What is in this build" heading>
            <Facts items={[
                { label: 'Map', value: 'One isometric desert map: two keeps, one road between them, palms and an oasis.' },
                { label: 'Architecture', value: 'The keeps follow the Citadel of Saladin in Cairo: heavy curtain walls with a walk on top, round towers with a projecting gallery under the parapet, arrow slits, and a tall gatehouse with a pointed arch. Everything is drawn by code from the shapes; no photo is used and nothing is traced.' },
                { label: 'Armies', value: 'The Ayyubid host of Saladin and the Kingdom of Jerusalem under Guy of Lusignan, three units each, different speeds and armour.' },
                { label: 'Economy', value: 'Gold arrives over time and faster with up to four farms. Repairs, a forge that raises damage and a war camp that widens your line all cost gold.' },
                { label: 'Opponent', value: 'An AI that spends the same gold, repairs its keep and uses its own ability. Its income grows as the fight goes on.' },
                { label: 'Commanders', value: 'One per side: Guy of Lusignan with Shield Wall, Saladin with Sandstorm. The army table is built so a new commander with its own units and ability slots in without a rewrite.' },
                { label: 'Modes', value: 'Campaign lists the battles in the order they happened. Open battles is the same list, unlocked, so any battle can be played on its own.' },
                { label: 'Ending', value: 'Break the enemy keep to win. Lose yours and it is over. Both outcomes show the time, units and gold spent.' },
            ]} />
        </Group>
        <Group label="What is not in it yet" heading>
            <Facts items={[
                { label: 'Building', value: 'Nothing is placed on the map yet. Walls, towers and gatehouses are the next step; farms are a purchase, not a placement.' },
                { label: 'Campaign', value: 'Only Hattin is playable. Jerusalem is listed with its history line but has no map yet, and no mission carries over from the last one.' },
                { label: 'Progress', value: 'Nothing saves between sessions. Refreshing the page starts over.' },
                { label: 'Sound', value: 'None.' },
                { label: 'Balance', value: 'First pass, tuned by simulation only. Expect one army to feel stronger than the other.' },
            ]} />
        </Group>
        <Callout title="Where this came from" tone="neutral">
            A prototype inspired by castle sieges in Stronghold. No Firefly assets, names or art are used: every unit, keep and palm is drawn by code. The history comes from the Wikipedia pages for the Battle of Hattin and the Siege of Jerusalem of 1187: en.wikipedia.org/wiki/Battle_of_Hattin and en.wikipedia.org/wiki/Siege_of_Jerusalem_%281187%29. The castle shapes follow the Egyptian Ministry of Tourism and Antiquities page on the towers of the Citadel of Saladin: egymonuments.gov.eg/ar/monuments/the-towers-citadel-of-salah-al-din-ayyubi.
        </Callout>
        <Closing>Prototype build, one battle. Not affiliated with Stronghold or Firefly Studios.</Closing>
      </div>
    </FileCard>;
}
