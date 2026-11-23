// @ts-ignore
import { NexusBattle } from "../components/ProtectTheNexusMenu/NexusBattle.tsx";
// @ts-ignore
import { NEXUS_BATTLE } from "../components/ProtectTheNexusMenu/nexusBattleConfig.tsx";
// @ts-ignore
import { Team } from "../player/Character.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../GameSettings.tsx";
// @ts-ignore
import { getDistance } from "../Utils.tsx";

const sounds: any = new Proxy({}, { get: () => () => {} });
const background: any = { getDimensions: () => [0, 0, 3000, 750], getBounds: () => [0, 0, 3000, 750] };
const standStill = {up: 0, down: 0, left: 0, right: 0, c: 0, x: 0, z: 0};

beforeAll(() => {
    jest.useFakeTimers();
    jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
});

const run = (battle: NexusBattle, frames: number, each = (_frame: number) => {}) => {
    for (let i = 0; i < frames; i++) {
        battle.update(standStill);
        jest.advanceTimersByTime(1000 / 60);
        each(i);
    }
};

const battleWith = (allies: any[], opponents: any[], extraWaves: any[] = []) => new NexusBattle({
    background: "test",
    playerIndex: 0,
    allies: [{title: "Allies", atSeconds: 0, fighters: allies}],
    opponents: [{title: "Opponents", atSeconds: 0, fighters: opponents}, ...extraWaves],
}, background, sounds);

// Keep the player out of the way at the bottom-left
const parkPlayer = (battle: NexusBattle) => {
    battle.player.x = 400;
    battle.player.y = 700;
};

describe("protect the nexus", () => {
    test("the default line-up runs without errors", () => {
        const battle = new NexusBattle(NEXUS_BATTLE, background, sounds);
        expect(() => run(battle, 60 * 5)).not.toThrow();
    });

    test("waves arrive on schedule and get announced", () => {
        const battle = battleWith(
            [{name: "raditz"}],
            [{name: "raditz", role: "defender"}],
            [{title: "Second wave", atSeconds: 2, fighters: [{name: "nappa"}, {name: "nappa"}]}],
        );
        expect(battle.npcs).toHaveLength(1);
        run(battle, 60 * 2 - 2);
        expect(battle.npcs).toHaveLength(1);
        run(battle, 2);
        expect(battle.npcs).toHaveLength(3);
        expect(battle.banner.text).toBe("Wave 2: Second wave");
    });

    test("an unopposed attacker marches over and punches the enemy nexus", () => {
        const battle = battleWith([{name: "raditz"}, {name: "nappa", role: "attacker"}], []);
        parkPlayer(battle);
        run(battle, 60 * 20);
        expect(battle.nexusTwo.health).toBeLessThan(GAME_SETTINGS.nexus.health);
    });

    test("defenders guard their nexus and don't get lured away", () => {
        const battle = battleWith(
            [{name: "raditz"}, {name: "nappa", role: "attacker"}, {name: "nappa", role: "hunter"}],
            [{name: "nappa", role: "defender"}, {name: "nappa", role: "defender"}],
        );
        parkPlayer(battle);
        const defenders = battle.npcs.filter(npc => npc.npc.getTeam() === Team.Two).map(npc => npc.npc);
        let maxDistance = 0;
        run(battle, 60 * 30, () => {
            defenders.filter(d => d.stats.health > 0).forEach(d => {
                maxDistance = Math.max(maxDistance, getDistance(d.getCenter(), battle.nexusTwo.getCenter()));
            });
        });
        // Leash plus a bit of slack for overshoot and knockback
        expect(maxDistance).toBeLessThan(GAME_SETTINGS.nexus.ai.leashRadius + 200);
    });

    test("hunters go after the player over closer targets", () => {
        const battle = battleWith([{name: "raditz"}, {name: "nappa", role: "defender"}], [{name: "nappa", role: "hunter"}]);
        const hunter = battle.npcs.find(npc => npc.npc.getTeam() === Team.Two);
        const ally = battle.npcs.find(npc => npc.npc.getTeam() === Team.One).npc;
        // The ally is right next to the hunter, the player a bit further away
        ally.x = hunter.npc.x - 60;
        ally.y = hunter.npc.y;
        battle.player.x = hunter.npc.x - 300;
        battle.player.y = hunter.npc.y;
        hunter.ai.getActions();
        expect(hunter.ai.fightAI.target).toBe(battle.player);
    });

    const destroy = (nexus: any) => {
        nexus.health = 0.001;
        nexus.takeDamage({stats: {attack: 300}});
    };
    const kill = (character: any) => {
        character.stats.health = 0;
    };

    test("destroying the enemy nexus isn't a win until every enemy is down", () => {
        const battle = battleWith([{name: "raditz"}], [{name: "nappa"}, {name: "nappa"}]);
        const enemies = battle.npcs.map(npc => npc.npc);
        destroy(battle.nexusTwo);
        run(battle, 1);
        expect(battle.result).toBe(null);
        expect(battle.banner.text).toBe("Enemy nexus destroyed! Finish them off");

        kill(enemies[0]);
        run(battle, 1);
        expect(battle.result).toBe(null);

        kill(enemies[1]);
        run(battle, 1);
        expect(battle.result).toBe("victory");
    });

    test("wiping out the enemy doesn't win while their nexus can still revive them", () => {
        const battle = battleWith([{name: "raditz"}], [{name: "nappa"}]);
        kill(battle.npcs[0].npc);
        run(battle, 1);
        expect(battle.result).toBe(null);
        // Their nexus brings them back
        run(battle, 60 * (GAME_SETTINGS.nexus.reviveDelayMs / 1000) + 5);
        expect(battle.npcs[0].npc.stats.health).toBeGreaterThan(0);
    });

    test("a fallen nexus stops reviving, cancels pending revives and reinforcements", () => {
        const battle = battleWith(
            [{name: "raditz"}],
            [{name: "nappa"}],
            [{title: "Late wave", atSeconds: 30, fighters: [{name: "nappa"}]}],
        );
        const enemy = battle.npcs[0].npc;
        kill(enemy);
        run(battle, 60);                 // revive is now counting down
        destroy(battle.nexusTwo);
        run(battle, 60 * 40);
        expect(enemy.stats.health).toBeLessThanOrEqual(0);
        expect(battle.npcs).toHaveLength(1);
        expect(battle.result).toBe("victory");
    });

    test("we lose once our nexus is gone and our whole team is down", () => {
        const battle = battleWith([{name: "raditz"}, {name: "nappa", role: "defender"}], [{name: "nappa", role: "defender"}]);
        const ally = battle.npcs.find(npc => npc.npc.getTeam() === Team.One).npc;
        destroy(battle.nexusOne);
        kill(battle.player);
        run(battle, 1);
        expect(battle.result).toBe(null);   // our defender is still standing

        kill(ally);
        run(battle, 1);
        expect(battle.result).toBe("defeat");
        expect(battle.banner.text).toBe("DEFEAT");
    });
});
