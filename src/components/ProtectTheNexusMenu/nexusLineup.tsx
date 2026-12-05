// The Protect the Nexus line-up as edited on the start screen, saved in localStorage.
// Starts as the waves in nexusBattleConfig.tsx; "Reset to default" goes back to them.

// @ts-ignore
import { statsJson } from "../../player/stats.tsx";
// @ts-ignore
import { NEXUS_BATTLE, NexusFighter, NexusWave } from "./nexusBattleConfig.tsx";

export interface NexusLineup {
    allies: NexusWave[];
    opponents: NexusWave[];
}

export type LineupSide = keyof NexusLineup;

// Waves spawn in a column 90px apart, so more than this runs off the bottom of the arena
export const MAX_PER_WAVE = 7;

const STORAGE_KEY = "dragonballz.nexusLineup";

const copy = (lineup: NexusLineup): NexusLineup => JSON.parse(JSON.stringify(lineup));

export const defaultLineup = (): NexusLineup => copy({allies: NEXUS_BATTLE.allies, opponents: NEXUS_BATTLE.opponents});

// Drops fighters that no longer exist in the roster and anything malformed. Falls back to
// the default line-up if what's left can't be played (your starting wave must have someone).
export const cleanLineup = (lineup: any): NexusLineup => {
    const fallback = defaultLineup();
    const cleanWaves = (waves: any, defaults: NexusWave[]): NexusWave[] =>
        defaults.map((wave, i) => ({
            ...wave,
            fighters: (Array.isArray(waves?.[i]?.fighters) ? waves[i].fighters : wave.fighters)
                .filter((fighter: NexusFighter) => fighter && statsJson[fighter.name])
                .slice(0, MAX_PER_WAVE),
        }));
    const cleaned = {
        allies: cleanWaves(lineup?.allies, fallback.allies),
        opponents: cleanWaves(lineup?.opponents, fallback.opponents),
    };
    return cleaned.allies[0].fighters.length > 0 ? cleaned : fallback;
};

export const loadLineup = (): NexusLineup => {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        return saved ? cleanLineup(JSON.parse(saved)) : defaultLineup();
    }
    catch {
        return defaultLineup();
    }
};

export const saveLineup = (lineup: NexusLineup) => {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lineup));
    }
    catch {
        // Storage full or blocked: the edit still applies until the page reloads
    }
};

export const clearSavedLineup = () => {
    try {
        window.localStorage.removeItem(STORAGE_KEY);
    }
    catch {
        // Nothing saved to clear
    }
};

// Edits return a new line-up rather than changing the old one, so React sees the change

const updateWave = (lineup: NexusLineup, side: LineupSide, waveIndex: number, change: (fighters: NexusFighter[]) => NexusFighter[]) => {
    const next = copy(lineup);
    next[side][waveIndex].fighters = change(next[side][waveIndex].fighters);
    return next;
};

export const addFighter = (lineup: NexusLineup, side: LineupSide, waveIndex: number, name: string) =>
    updateWave(lineup, side, waveIndex, fighters =>
        fighters.length >= MAX_PER_WAVE ? fighters : [...fighters, {name, role: "attacker"}]);

export const removeFighter = (lineup: NexusLineup, side: LineupSide, waveIndex: number, index: number) => {
    // You have to play as someone from your starting wave
    if (side === "allies" && waveIndex === 0 && lineup.allies[0].fighters.length <= 1) {
        return lineup;
    }
    return updateWave(lineup, side, waveIndex, fighters => fighters.filter((_, i) => i !== index));
};

const ROLE_ORDER = ["attacker", "defender", "hunter"] as const;

export const cycleRole = (lineup: NexusLineup, side: LineupSide, waveIndex: number, index: number) =>
    updateWave(lineup, side, waveIndex, fighters => fighters.map((fighter, i) => {
        if (i !== index) {
            return fighter;
        }
        const current = ROLE_ORDER.indexOf(fighter.role ?? "attacker");
        return {...fighter, role: ROLE_ORDER[(current + 1) % ROLE_ORDER.length]};
    }));
