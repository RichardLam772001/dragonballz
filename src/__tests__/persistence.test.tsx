import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
// @ts-ignore
import { StoryModeMenu } from "../components/StoryModeMenu/StoryModeMenu.tsx";
// @ts-ignore
import { ProtectTheNexusMenu } from "../components/ProtectTheNexusMenu/ProtectTheNexusMenu.tsx";

beforeAll(() => {
    jest.spyOn(window.HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
});
beforeEach(() => window.localStorage.clear());

const renderStory = () => render(
    <StoryModeMenu visible startBattle={() => {}} setCurrentMenu={() => {}} setBattleEnd={() => {}}/>
);
const renderNexus = () => render(
    <ProtectTheNexusMenu visible setCurrentMenu={() => {}} setBattleEnd={() => {}}/>
);
// The fighter you play as (story mode also marks the opponent being compared as pressed)
const pickedFighter = () => document.querySelector(".portrait.you.selected")?.getAttribute("title");

describe("menu selections survive a reload", () => {
    test("story mode remembers the saga, battle and who you play as", () => {
        const first = renderStory();
        const team = () => within(screen.getAllByRole("list").find(list => list.querySelector(".portrait.you"))!);
        fireEvent.click(screen.getByRole("button", {name: "Next saga"}));
        fireEvent.click(screen.getByRole("button", {name: "Next battle"}));
        // Move on to a battle where there's more than one fighter to pick from
        while (team().getAllByRole("button").length < 2) {
            fireEvent.click(screen.getByRole("button", {name: "Next battle"}));
        }
        const saga = screen.getByRole("heading", {level: 1}).textContent;
        const battle = screen.getByText(/^Battle \d+ of \d+$/).textContent;
        fireEvent.click(team().getAllByRole("button")[1]);
        const fighter = pickedFighter();
        first.unmount();

        renderStory();
        expect(screen.getByRole("heading", {level: 1}).textContent).toBe(saga);
        expect(screen.getByText(/^Battle \d+ of \d+$/).textContent).toBe(battle);
        expect(pickedFighter()).toBe(fighter);
    });

    test("changing battle still starts the fighter pick over", () => {
        renderStory();
        const team = () => within(screen.getAllByRole("list").find(list => list.querySelector(".portrait.you"))!);
        while (team().getAllByRole("button").length < 2) {
            fireEvent.click(screen.getByRole("button", {name: "Next battle"}));
        }
        fireEvent.click(team().getAllByRole("button")[1]);
        fireEvent.click(screen.getByRole("button", {name: "Next battle"}));
        expect(team().getAllByRole("button")[0].getAttribute("aria-pressed")).toBe("true");
    });

    test("saves from an older version that point past the end are ignored", () => {
        window.localStorage.setItem("dragonballz.story.saga", "999");
        window.localStorage.setItem("dragonballz.story.battle", "\"not a number\"");
        renderStory();
        expect(screen.getByRole("heading", {level: 1}).textContent).toBe("Saiyan Saga");
        expect(screen.getByText(/^Battle 1 of/)).toBeTruthy();
    });

    test("Protect the Nexus remembers who you play as", () => {
        const first = renderNexus();
        const pick = within(screen.getByText("Play as").closest("section")!);
        fireEvent.click(pick.getAllByRole("button")[3]);
        const fighter = pickedFighter();
        first.unmount();

        renderNexus();
        expect(pickedFighter()).toBe(fighter);
    });
});
