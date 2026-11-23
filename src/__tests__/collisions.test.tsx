// @ts-ignore
import { Objects } from "../Objects.tsx";
// @ts-ignore
import { Character, Direction, Team } from "../player/Character.tsx";
// @ts-ignore
import { KiWave } from "../KiWave.tsx";
// @ts-ignore
import { KiBlast } from "../KiBlast.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../GameSettings.tsx";

const sounds: any = new Proxy({}, { get: () => () => {} });
const background: any = { getDimensions: () => [0, 0, 3000, 900], getBounds: () => [0, 0, 3000, 900] };

// Characters spawned out of the firing lane (y=400) unless placed in it
const makeCharacter = (name: string, team: Team, x: number, y: number, health = 500) =>
    new Character(x, y, 54, 54, sounds, team, name, health);

const world = (player: Character, ...npcs: Character[]) => {
    const objects = new Objects(background, player);
    npcs.forEach(npc => objects.addNPC(npc));
    return objects;
};

const step = (objects: Objects, frames: number) => {
    for (let i = 0; i < frames; i++) {
        [...objects.getKiBlasts()].forEach((p: any) => p.update());
    }
};

const GOHAN = "cell_saga_ssj2_teen_gohan";
const CELL_JR = "cell_jr";

describe("projectiles hitting characters", () => {
    test("a full charge beam from a much stronger fighter tears through a line of weak enemies", () => {
        const gohan = makeCharacter(GOHAN, Team.One, 100, 100);
        const cellJrs = [500, 800, 1100].map(x => makeCharacter(CELL_JR, Team.Two, x, 400, 50));
        const objects = world(gohan, ...cellJrs);

        const beam = new KiWave(objects, 160, 400, Direction.right, gohan, 200, gohan.stats.specialAttack);
        step(objects, 300);

        cellJrs.forEach(jr => expect(jr.stats.health).toBeLessThanOrEqual(0));
        // Weakened by each kill, but still alive
        expect(beam.destroyed).toBe(false);
        expect(beam.damage).toBeLessThan(200);
        expect(beam.damage).toBeGreaterThan(GAME_SETTINGS.collisions.minRemainingDamage);
    });

    test("a hit that doesn't kill uses the projectile up", () => {
        const raditz = makeCharacter("raditz", Team.One, 100, 100);
        const gohan = makeCharacter(GOHAN, Team.Two, 500, 400);
        const objects = world(raditz, gohan);

        const blast = new KiBlast(objects, 160, 410, Direction.right, raditz, 50, raditz.stats.specialAttack);
        step(objects, 200);

        expect(gohan.stats.health).toBeLessThan(500);
        expect(gohan.stats.health).toBeGreaterThan(0);
        expect(blast.destroyed).toBe(true);
        expect(objects.getKiBlasts()).not.toContain(blast);
    });

    test("a kill with barely any overkill fizzles out", () => {
        const gohan = makeCharacter(GOHAN, Team.One, 100, 100);
        const jr = makeCharacter(CELL_JR, Team.Two, 500, 400);
        const objects = world(gohan, jr);

        const beam = new KiWave(objects, 160, 400, Direction.right, gohan, 150, gohan.stats.specialAttack);
        // Just enough health that the beam spends ~99% of itself killing it
        jr.stats.health = beam.hitDamage(jr.stats.defense) * 0.99;
        step(objects, 200);

        expect(jr.stats.health).toBeLessThanOrEqual(0);
        expect(beam.destroyed).toBe(true);
    });

    test("projectiles pass through corpses", () => {
        const gohan = makeCharacter(GOHAN, Team.One, 100, 100);
        const corpse = makeCharacter(CELL_JR, Team.Two, 500, 400, 0);
        const objects = world(gohan, corpse);

        const blast = new KiBlast(objects, 160, 410, Direction.right, gohan, 50, gohan.stats.specialAttack);
        step(objects, 150);

        expect(corpse.stats.health).toBe(0);
        expect(blast.destroyed).toBe(false);
        expect(blast.damage).toBe(50);
    });

    test("energy absorbers soak up the projectile", () => {
        const gohan = makeCharacter(GOHAN, Team.One, 100, 100);
        const absorber = makeCharacter(CELL_JR, Team.Two, 500, 400);
        absorber.specialMoves.absorbEnergy = true;
        const objects = world(gohan, absorber);

        const blast = new KiBlast(objects, 160, 410, Direction.right, gohan, 50, gohan.stats.specialAttack);
        step(objects, 150);

        expect(absorber.stats.health).toBe(500);
        expect(absorber.stats.energy).toBe(50);
        expect(blast.destroyed).toBe(true);
    });
});

describe("projectiles clashing", () => {
    // Shooters sit out of the lane; projectiles fly at each other along y=400
    const duel = (spA: number, spB: number) => {
        const a = makeCharacter("raditz", Team.One, 100, 100);
        const b = makeCharacter("raditz", Team.Two, 1500, 100);
        a.stats.specialAttack = spA;
        b.stats.specialAttack = spB;
        return { a, b, objects: world(a, b) };
    };

    test("the stronger one wins and loses the weaker one's power", () => {
        const { a, b, objects } = duel(20, 20);
        const wave = new KiWave(objects, 200, 400, Direction.right, a, 160, a.stats.specialAttack);
        const blast = new KiBlast(objects, 1000, 410, Direction.left, b, 40, b.stats.specialAttack);
        step(objects, 150);

        expect(blast.destroyed).toBe(true);
        expect(wave.destroyed).toBe(false);
        expect(wave.damage).toBeCloseTo(160 * (1 - 40 / 160));
    });

    test("special attack counts: a smaller blast from a much stronger fighter wins", () => {
        const { a, b, objects } = duel(100, 10);
        const small = new KiBlast(objects, 200, 410, Direction.right, a, 30, a.stats.specialAttack);
        const big = new KiWave(objects, 1000, 400, Direction.left, b, 150, b.stats.specialAttack);
        step(objects, 150);

        expect(big.destroyed).toBe(true);
        expect(small.destroyed).toBe(false);
        expect(small.damage).toBeCloseTo(30 * (1 - (150 * 10) / (30 * 100)));
    });

    test("ki blasts clash with each other, and a tie destroys both", () => {
        const { a, b, objects } = duel(20, 20);
        const left = new KiBlast(objects, 200, 410, Direction.right, a, 50, a.stats.specialAttack);
        const right = new KiBlast(objects, 1000, 410, Direction.left, b, 50, b.stats.specialAttack);
        step(objects, 150);

        expect(left.destroyed).toBe(true);
        expect(right.destroyed).toBe(true);
        expect(objects.getKiBlasts()).toHaveLength(0);
    });

    test("teammates' projectiles pass through each other", () => {
        const a = makeCharacter("raditz", Team.One, 100, 100);
        const ally = makeCharacter("raditz", Team.One, 1500, 100);
        const objects = world(a, ally);
        const mine = new KiBlast(objects, 200, 410, Direction.right, a, 50, 20);
        const theirs = new KiBlast(objects, 1000, 410, Direction.left, ally, 50, 20);
        step(objects, 150);

        expect(mine.destroyed).toBe(false);
        expect(theirs.destroyed).toBe(false);
    });
});
