// @ts-ignore
import { Character, Team } from "../player/Character.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../GameSettings.tsx";

const sounds: any = new Proxy({}, { get: () => () => {} });
const standStill: any = {up: 0, down: 0, left: 0, right: 0, c: 0, x: 0, z: 0};
const objects: any = {};

// Records how the body is drawn: its opacity and where
const drawLog = () => {
    const log: {alpha: number; y: number}[] = [];
    const ctx: any = {
        globalAlpha: 1,
        save() {}, restore() {}, fillRect() {},
        drawImage(...args: any[]) { log.push({alpha: ctx.globalAlpha, y: args[6]}); },
    };
    return {ctx, log};
};

describe("overkilled bodies evaporate", () => {
    test("they fade out where they fell instead of jumping to the corner, then get cleared away", () => {
        const fighter = new Character(700, 400, 54, 54, sounds, Team.Two, "cell_jr", 50);
        fighter.image = {} as any;
        fighter.removeHealth(200);           // well past corpseRemoveHealth
        expect(fighter.stats.health).toBeLessThanOrEqual(GAME_SETTINGS.character.corpseRemoveHealth);
        expect([fighter.x, fighter.y]).toEqual([700, 400]);

        const alphas: number[] = [];
        for (let frame = 0; frame < GAME_SETTINGS.character.vanishFrames - 1; frame++) {
            fighter.update(standStill, objects);
            const { ctx, log } = drawLog();
            fighter.draw(ctx, [fighter.x, fighter.y]);
            alphas.push(log[0].alpha);
            expect([fighter.x, fighter.y]).toEqual([700, 400]);   // still where it fell
        }
        // Opacity only goes down, and the body is almost gone by the end
        expect(alphas).toEqual([...alphas].sort((a, b) => b - a));
        expect(alphas.at(-1)).toBeLessThan(0.1);

        fighter.update(standStill, objects);
        fighter.update(standStill, objects);
        expect(fighter.isVanished()).toBe(true);
        const { ctx, log } = drawLog();
        fighter.draw(ctx, [0, 0]);
        expect(log).toHaveLength(0);           // nothing left to draw
    });

    test("an ordinary knockout leaves the body in place", () => {
        const fighter = new Character(700, 400, 54, 54, sounds, Team.Two, "cell_jr", 50);
        fighter.removeHealth(60);
        for (let frame = 0; frame < 100; frame++) {
            fighter.update(standStill, objects);
        }
        expect(fighter.vanishFrame).toBe(0);
        expect([fighter.x, fighter.y]).toEqual([700, 400]);
    });
});
