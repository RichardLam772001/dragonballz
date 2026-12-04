import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
// @ts-ignore
import { Matchup, highestStat } from "../components/StoryModeMenu/Matchup.tsx";

// Goku goes 80 -> 100 with kaioken, Vegeta is 90 and can't transform
jest.mock("../player/stats.tsx", () => {
    const fighter = (value: number, image: string, transform?: string) =>
        ({attack: value, defense: value, specialAttack: value, speed: value, image, ...(transform ? {transform} : {})});
    return {
        statsJson: {
            goku: fighter(80, "goku", "kaioken_goku"),
            kaioken_goku: fighter(100, "kaioken_goku"),
            vegeta: fighter(90, "vegeta"),
        },
    };
});

const barWidths = (container: HTMLElement, side: "you" | "opponent") =>
    [...container.querySelectorAll(`.stat-bar.${side} span`)].map(bar => (bar as HTMLElement).style.width);

const goku = {name: "goku"};
const vegeta = {name: "vegeta"};

describe("stats comparison bars", () => {
    test("the 100% bar is the strongest form anyone in the battle can reach", () => {
        expect(highestStat([goku, vegeta])).toBe(100);
        // Not allowed to transform in this battle: only the base form counts
        expect(highestStat([{name: "goku", maxTransformations: 0}, vegeta])).toBe(90);
    });

    test("bars are relative to that, and previewing a form only changes that fighter's bars", () => {
        const { container } = render(<Matchup user={goku} opponent={vegeta} scale={highestStat([goku, vegeta])}/>);

        expect(barWidths(container, "you")).toEqual(["80%", "80%", "80%", "80%"]);
        expect(barWidths(container, "opponent")).toEqual(["90%", "90%", "90%", "90%"]);

        fireEvent.click(screen.getByText("Show next form"));
        expect(barWidths(container, "you")).toEqual(["100%", "100%", "100%", "100%"]);
        expect(barWidths(container, "opponent")).toEqual(["90%", "90%", "90%", "90%"]);

        // And back to base
        fireEvent.click(screen.getByText("Show base form"));
        expect(barWidths(container, "you")).toEqual(["80%", "80%", "80%", "80%"]);
    });

    test("a fighter who can't transform has no form button", () => {
        render(<Matchup user={vegeta} opponent={vegeta} scale={100}/>);
        expect(screen.queryByText("Show next form")).toBeNull();
    });
});
