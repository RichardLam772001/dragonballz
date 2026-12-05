import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import {
    MAX_PER_WAVE, defaultLineup, cleanLineup, loadLineup, saveLineup, clearSavedLineup,
    addFighter, removeFighter, cycleRole,
// @ts-ignore
} from "../components/ProtectTheNexusMenu/nexusLineup.tsx";
// @ts-ignore
import { NEXUS_BATTLE } from "../components/ProtectTheNexusMenu/nexusBattleConfig.tsx";
// @ts-ignore
import { ProtectTheNexusMenu } from "../components/ProtectTheNexusMenu/ProtectTheNexusMenu.tsx";

beforeEach(() => window.localStorage.clear());

describe("nexus line-up edits", () => {
    test("starts as the default line-up from nexusBattleConfig", () => {
        expect(loadLineup()).toEqual({allies: NEXUS_BATTLE.allies, opponents: NEXUS_BATTLE.opponents});
    });

    test("adding puts a new attacker at the end of the wave, up to the cap", () => {
        let lineup = defaultLineup();
        const before = lineup.opponents[2].fighters.length;
        lineup = addFighter(lineup, "opponents", 2, "nappa");
        expect(lineup.opponents[2].fighters).toHaveLength(before + 1);
        expect(lineup.opponents[2].fighters.at(-1)).toEqual({name: "nappa", role: "attacker"});

        for (let i = 0; i < 20; i++) {
            lineup = addFighter(lineup, "opponents", 2, "nappa");
        }
        expect(lineup.opponents[2].fighters).toHaveLength(MAX_PER_WAVE);
    });

    test("edits don't change the line-up they were made from", () => {
        const lineup = defaultLineup();
        addFighter(lineup, "allies", 1, "nappa");
        removeFighter(lineup, "opponents", 0, 0);
        expect(lineup).toEqual(defaultLineup());
    });

    test("removing takes the fighter out, but your starting wave always keeps one", () => {
        let lineup = defaultLineup();
        const firstEnemy = lineup.opponents[0].fighters[1];
        lineup = removeFighter(lineup, "opponents", 0, 0);
        expect(lineup.opponents[0].fighters[0]).toEqual(firstEnemy);

        while (lineup.allies[0].fighters.length > 1) {
            lineup = removeFighter(lineup, "allies", 0, 0);
        }
        expect(removeFighter(lineup, "allies", 0, 0).allies[0].fighters).toHaveLength(1);
        // Later waves can be emptied completely
        lineup = removeFighter(lineup, "allies", 2, 0);
        expect(lineup.allies[2].fighters).toHaveLength(0);
    });

    test("roles cycle attacker -> defender -> hunter -> attacker", () => {
        let lineup = addFighter(defaultLineup(), "allies", 1, "nappa");
        const index = lineup.allies[1].fighters.length - 1;
        const roles = [];
        for (let i = 0; i < 3; i++) {
            lineup = cycleRole(lineup, "allies", 1, index);
            roles.push(lineup.allies[1].fighters[index].role);
        }
        expect(roles).toEqual(["defender", "hunter", "attacker"]);
    });

    test("saved line-ups come back, minus fighters that no longer exist", () => {
        let lineup = addFighter(defaultLineup(), "opponents", 0, "nappa");
        lineup.opponents[0].fighters.push({name: "not_a_real_fighter"});
        saveLineup(lineup);
        const loaded = loadLineup();
        expect(loaded.opponents[0].fighters.at(-1).name).toBe("nappa");
        expect(loaded.opponents[0].fighters.some((f: any) => f.name === "not_a_real_fighter")).toBe(false);

        clearSavedLineup();
        expect(loadLineup()).toEqual(defaultLineup());
    });

    test("broken or unplayable saves fall back to the default", () => {
        window.localStorage.setItem("dragonballz.nexusLineup", "{nope");
        expect(loadLineup()).toEqual(defaultLineup());

        const noStarters = defaultLineup();
        noStarters.allies[0].fighters = [];
        expect(cleanLineup(noStarters)).toEqual(defaultLineup());
    });
});

describe("nexus start screen editing", () => {
    const renderMenu = () => render(<ProtectTheNexusMenu visible setCurrentMenu={() => {}} setBattleEnd={() => {}}/>);
    const enemyWaves = () => screen.getByRole("region", {name: "Enemy waves"});

    test("add a fighter from the picker, remove one, and it's remembered", () => {
        renderMenu();
        fireEvent.click(screen.getByRole("button", {name: "Edit line-up"}));

        fireEvent.click(within(enemyWaves()).getByRole("button", {name: "Add a fighter to Majin Buu has awakened"}));
        fireEvent.change(screen.getByRole("searchbox", {name: "Search fighters"}), {target: {value: "nappa"}});
        fireEvent.click(screen.getByRole("button", {name: /Nappa/}));
        expect(within(enemyWaves()).getByAltText("Nappa")).toBeTruthy();

        fireEvent.click(within(enemyWaves()).getByRole("button", {name: "Remove Mecha Frieza"}));
        expect(within(enemyWaves()).queryByAltText("Mecha Frieza")).toBeNull();

        const saved = loadLineup();
        expect(saved.opponents[2].fighters.at(-1).name).toBe("nappa");
        expect(saved.opponents[0].fighters.some((f: any) => f.name === "mecha_frieza")).toBe(false);

        fireEvent.click(screen.getByRole("button", {name: "Reset to default"}));
        expect(within(enemyWaves()).getByAltText("Mecha Frieza")).toBeTruthy();
        expect(loadLineup()).toEqual(defaultLineup());
    });
});
