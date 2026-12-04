// @ts-ignore
import { AIConfig } from "../../AISettings.tsx";
// @ts-ignore
import { NexusRole } from "./NexusAI.tsx";

// Protect the Nexus line-up. Edit this file to change who fights.
//
// Each team arrives in waves. A wave shows up `atSeconds` into the match at its team's nexus.
// Fighters take a `role` (attacker / defender / hunter, see NexusAI.tsx) and the same `ai`
// settings as story mode: {"difficulty": "hard", "personality": "zoner", ...overrides}.
// allyAi / opponentAi apply to the whole team; a fighter's own `ai` wins over them.

export interface NexusFighter {
    name: string;
    role?: NexusRole;            // default attacker
    ai?: AIConfig;
    health?: number;
    maxTransformations?: number;
}

export interface NexusWave {
    title: string;
    atSeconds: number;
    fighters: NexusFighter[];
}

export interface NexusBattleConfig {
    title: string;
    tagline: string;             // one line under the title on the start screen
    background: string;
    playerIndex: number;         // which fighter of the first ally wave you play as
    allyAi?: AIConfig;
    opponentAi?: AIConfig;
    allies: NexusWave[];
    opponents: NexusWave[];
}

// "Siege of Capsule Corp": the villains come in three escalating waves while
// the Z Fighters hold the line until the Buu saga heroes arrive.
export const NEXUS_BATTLE: NexusBattleConfig = {
    title: "Siege of Capsule Corp",
    tagline: "Frieza, Cell and Buu are coming in waves. Hold the line until Vegito arrives.",
    background: "capsule_corp_city",
    playerIndex: 0,
    allyAi: {difficulty: "medium"},
    opponentAi: {difficulty: "medium"},

    allies: [
        {
            title: "Z Fighters",
            atSeconds: 0,
            fighters: [
                {name: "cell_saga_ssj2_teen_gohan"},                                                    // you
                {name: "cell_saga_fpssj_goku", role: "attacker", ai: {personality: "balanced"}},
                {name: "cell_saga_assj_vegeta", role: "hunter", ai: {personality: "aggressive"}},
                {name: "cell_saga_piccolo_without_weights", role: "defender", ai: {personality: "tactical"}},
                {name: "cell_saga_tien", role: "defender"},                                             // tri beams anyone near the nexus
                {name: "android_16", role: "defender", ai: {personality: "brawler"}},
            ],
        },
        {
            title: "Reinforcements: Goku and Gohan",
            atSeconds: 75,
            fighters: [
                {name: "ssj3_goku", role: "attacker", ai: {personality: "brawler"}},
                {name: "mystic_gohan", role: "hunter", ai: {personality: "balanced"}},
            ],
        },
        {
            title: "Fusion! Vegito joins the fight",
            atSeconds: 150,
            fighters: [
                {name: "ssj_vegito", role: "hunter", ai: {difficulty: "hard", personality: "aggressive"}},
            ],
        },
    ],

    opponents: [
        {
            title: "The Frieza Force",
            atSeconds: 0,
            fighters: [
                {name: "frieza_5", role: "attacker", ai: {personality: "tactical"}},
                {name: "mecha_frieza", role: "attacker", ai: {personality: "zoner"}},
                {name: "king_cold", role: "hunter", ai: {personality: "tactical"}},                     // comes after you
                {name: "cell_jr", role: "defender", ai: {personality: "aggressive"}},
                {name: "cell_jr", role: "defender", ai: {personality: "zoner"}},
            ],
        },
        {
            title: "The Cell Games",
            atSeconds: 45,
            fighters: [
                {name: "cell_saga_perfect_cell", role: "attacker", ai: {difficulty: "hard", personality: "tactical"}},
                {name: "cell_jr", role: "hunter", ai: {personality: "aggressive"}},
                {name: "cell_jr", role: "attacker", ai: {personality: "brawler"}},
            ],
        },
        {
            title: "Majin Buu has awakened",
            atSeconds: 120,
            fighters: [
                {name: "majin_buu", role: "attacker", ai: {difficulty: "hard", personality: "brawler"}},
                {name: "majin_buu", role: "hunter", ai: {difficulty: "hard", personality: "aggressive"}},
                {name: "majin_buu", role: "defender", ai: {personality: "brawler"}},
            ],
        },
    ],
};
