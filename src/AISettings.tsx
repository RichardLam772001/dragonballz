// AI tuning. Configure from storyMode.json:
//
//   battle level:  "opponentAi": {"difficulty": "hard", "personality": "aggressive"}
//                  "allyAi":     {"difficulty": "easy"}
//   entity level:  {"name": "raditz", "ai": {"personality": "brawler", "reactionFrames": 8}}
//
// Entity settings override battle settings. Any numeric field below (or a partial
// "weights" object) can be set directly to fine-tune a preset.
// All timings are in frames (60 per second). Preset values live in GameSettings.tsx.

// @ts-ignore
import { GAME_SETTINGS } from "./GameSettings.tsx";

export type Difficulty = "easy" | "medium" | "hard";
export type Personality = "balanced" | "aggressive" | "tactical" | "brawler" | "zoner";

export interface StrategyWeights {
    melee: number;
    kiBlast: number;
    kiWave: number;
    maxWave: number;
    rapidFire: number;
    retreat: number;
}

export interface AISettings {
    // Difficulty: how human / sharp the AI is
    reactionFrames: number;     // how stale the AI's view of its target is
    decisionInterval: number;   // frames between movement re-steers (lower = twitchier)
    aimError: number;           // max random vertical aim offset in px
    aimPatience: number;        // frames spent lining up a shot before firing anyway
    dodgeChance: number;        // chance to notice and dodge an incoming projectile
    dodgeOvershoot: number;     // extra random frames spent moving when dodging
    chaseBoostChance: number;   // chance to use super speed when chasing / fleeing
    mistakeChance: number;      // chance a strategy pick is random or a hesitation
    adaptChance: number;        // chance to rethink strategy when hit
    punchInterval: number;      // frames between punches

    // Personality: what the AI likes to do
    weights: StrategyWeights;
    retreatHealth: number;      // below this health the AI starts playing safe (0 = never)
    keepDistance: number;       // preferred gap when fighting at range
    switchMin: number;          // min frames before picking a new strategy
    switchMax: number;          // max frames before picking a new strategy
    retaliation: number;        // chance to switch to whoever just hit it
    focusWeak: number;          // 0..1 preference for low-health targets
    engageRange: number;        // Protect the Nexus: attackers stop to fight enemies this close
}

export interface AIConfig extends Partial<Omit<AISettings, "weights">> {
    difficulty?: Difficulty;
    personality?: Personality;
    weights?: Partial<StrategyWeights>;
}

type DifficultyPreset = Omit<AISettings, keyof PersonalityPreset>;
type PersonalityPreset = Pick<AISettings, "weights" | "retreatHealth" | "keepDistance" | "switchMin" | "switchMax" | "retaliation" | "focusWeak" | "engageRange">;

export const DIFFICULTY_PRESETS: Record<Difficulty, DifficultyPreset> = GAME_SETTINGS.ai.difficulty;
export const PERSONALITY_PRESETS: Record<Personality, PersonalityPreset> = GAME_SETTINGS.ai.personality;
export const DEFAULT_DIFFICULTY = GAME_SETTINGS.ai.defaultDifficulty as Difficulty;
export const DEFAULT_PERSONALITY = GAME_SETTINGS.ai.defaultPersonality as Personality;

// Merge configs left to right (later wins) and expand presets into concrete settings.
export const resolveAISettings = (...configs: (AIConfig | undefined | null)[]): AISettings => {
    const merged: AIConfig = {};
    const weightOverrides: Partial<StrategyWeights> = {};
    for (const config of configs) {
        if (!config) {
            continue;
        }
        const {weights, ...rest} = config;
        Object.assign(merged, rest);
        if (weights) {
            Object.assign(weightOverrides, weights);
        }
    }

    const difficulty = DIFFICULTY_PRESETS[merged.difficulty ?? DEFAULT_DIFFICULTY] ?? DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];
    const personality = PERSONALITY_PRESETS[merged.personality ?? DEFAULT_PERSONALITY] ?? PERSONALITY_PRESETS[DEFAULT_PERSONALITY];
    const numericOverrides: AIConfig = {...merged};
    delete numericOverrides.difficulty;
    delete numericOverrides.personality;

    return {
        ...difficulty,
        ...personality,
        ...numericOverrides,
        weights: {...personality.weights, ...weightOverrides},
    };
};
