declare module '*/game/config.mjs' {
    export const ARMIES: Record<string, any>;
    export const WORLD: any;
    export const TUNING: any;
    export function armyIds(): string[];
    export function otherArmyId(id: string): string;
}

declare module '*/game/engine.mjs' {
    export const PLAYER_FRONT: number;
    export const ENEMY_FRONT: number;
    export function createGame(options?: { armyId?: string; seed?: number }): any;
    export function step(game: any, dt: number): void;
    export function snapshot(game: any): any;
    export function buyUnit(game: any, side: string, typeId: string): { ok: boolean; reason?: string };
    export function buildFarm(game: any, side: string): { ok: boolean; reason?: string };
    export function repairCastle(game: any, side: string): { ok: boolean; reason?: string };
    export function activateAbility(game: any, side: string): { ok: boolean; reason?: string };
    export function countUnits(game: any, side: string): number;
}

declare module '*/game/render.mjs' {
    export function draw(
        ctx: CanvasRenderingContext2D,
        game: any,
        view: { x0: number; w: number },
        cssWidth: number,
        cssHeight: number,
        dpr: number,
        now: number,
    ): void;
    export function viewWidthFor(cssWidth: number): number;
    export function cameraTarget(game: any, viewW: number): number;
}
