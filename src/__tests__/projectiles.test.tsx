// @ts-ignore
import { Objects } from "../Objects.tsx";
// @ts-ignore
import { Character, Direction, Team } from "../player/Character.tsx";
// @ts-ignore
import { SpecialBeamCannon } from "../SpecialBeamCannon.tsx";

// Projectiles look up their sprites by element id, like LoadImages does in the real app
const addSprite = (id: string) => {
    const img = document.createElement("img");
    img.id = id;
    document.body.appendChild(img);
    return img;
};

const sounds: any = new Proxy({}, { get: () => () => {} });
const background: any = { getDimensions: () => [0, 0, 3000, 900], getBounds: () => [0, 0, 3000, 900] };
const idle = { up: 0, down: 0, left: 0, right: 0, c: 0, x: 0, z: 0 };
const camera = (x = 0, y = 0) => [0, 0, { cameraX: x, cameraY: y }];
const mockCtx = () => ({ drawImage: jest.fn() });

const PICCOLO = "raditz_saga_piccolo_without_weights";

let sbcSprites: Record<string, HTMLElement>;
beforeAll(() => {
    sbcSprites = {
        head: addSprite("special_beam_cannon_head"),
        body: addSprite("special_beam_cannon_body"),
        base: addSprite("special_beam_cannon_base"),
    };
});

const spritesDrawn = (ctx: any) => ctx.drawImage.mock.calls.map((call: any[]) => call[0]);

const firePiccolosBeam = (direction: Direction) => {
    const piccolo = new Character(1000, 400, 54, 54, sounds, Team.One, PICCOLO, 500);
    const objects = new Objects(background, piccolo);
    piccolo.setDirection(direction);
    piccolo.stats.energy = 200;

    // Hold z until fully charged, then release
    for (let i = 0; i < 200; i++) {
        piccolo.update({ ...idle, z: 1 }, objects);
    }
    piccolo.update(idle, objects);
    return { piccolo, objects };
};

describe("Special Beam Cannon", () => {
    test.each([
        ["right", Direction.right],
        ["left", Direction.left],
    ])("Piccolo's full charge fires one and it renders head, body and base (facing %s)", (_label, direction) => {
        const { piccolo, objects } = firePiccolosBeam(direction);

        const beams = objects.getKiBlasts();
        expect(beams).toHaveLength(1);
        expect(beams[0]).toBeInstanceOf(SpecialBeamCannon);

        // Let it travel and grow so the body has length
        for (let i = 0; i < 20; i++) {
            piccolo.update(idle, objects);
            beams[0].update();
        }

        const ctx = mockCtx();
        expect(() => beams[0].draw(ctx, camera())).not.toThrow();
        const drawn = spritesDrawn(ctx);
        expect(drawn).toContain(sbcSprites.head);
        expect(drawn).toContain(sbcSprites.body);
        expect(drawn).toContain(sbcSprites.base);
    });

    test("drills through and damages every enemy in its path once", () => {
        const piccolo = new Character(100, 400, 54, 54, sounds, Team.One, PICCOLO, 500);
        const enemyA = new Character(400, 400, 54, 54, sounds, Team.Two, "raditz", 500);
        const enemyB = new Character(700, 400, 54, 54, sounds, Team.Two, "raditz", 500);
        const objects = new Objects(background, piccolo);
        objects.addNPC(enemyA);
        objects.addNPC(enemyB);

        const beam = new SpecialBeamCannon(objects, 160, 410, Direction.right, piccolo, 200, piccolo.stats.specialAttack);
        for (let i = 0; i < 200; i++) {
            beam.update();
            beam.draw(mockCtx(), camera());
        }

        expect(enemyA.stats.health).toBeLessThan(500);
        expect(enemyB.stats.health).toBeLessThan(500);
        expect(enemyA.hitCount).toBe(1);
        expect(enemyB.hitCount).toBe(1);
    });
});
