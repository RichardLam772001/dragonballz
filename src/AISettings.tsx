// AI tuning. Configure from storyMode.json:
//
//   battle level:  "opponentAi": {"difficulty": "hard", "personality": "aggressive"}
//                  "allyAi":     {"difficulty": "easy"}
//   entity level:  {"name": "raditz", "ai": {"personality": "brawler", "reactionFrames": 8}}
//
// Entity settings override battle settings. Any numeric field below (or a partial
// "weights" object) can be set directly to fine-tune a preset.
// All timings are in frames (60 per second).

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
}

export interface AIConfig extends Partial<Omit<AISettings, "weights">> {
    difficulty?: Difficulty;
    personality?: Personality;
    weights?: Partial<StrategyWeights>;
}

type DifficultyPreset = Omit<AISettings, keyof PersonalityPreset>;
type PersonalityPreset = Pick<AISettings, "weights" | "retreatHealth" | "keepDistance" | "switchMin" | "switchMax" | "retaliation" | "focusWeak">;

export const DIFFICULTY_PRESETS: Record<Difficulty, DifficultyPreset> = {
    easy: {
        reactionFrames: 30,
        decisionInterval: 14,
        aimError: 30,
        aimPatience: 50,
        dodgeChance: 0.15,
        dodgeOvershoot: 20,
        chaseBoostChance: 0.25,
        mistakeChance: 0.2,
        adaptChance: 0.15,
        punchInterval: 30,
    },
    medium: {
        reactionFrames: 18,
        decisionInterval: 9,
        aimError: 15,
        aimPatience: 80,
        dodgeChance: 0.4,
        dodgeOvershoot: 12,
        chaseBoostChance: 0.55,
        mistakeChance: 0.08,
        adaptChance: 0.4,
        punchInterval: 22,
    },
    hard: {
        reactionFrames: 10,
        decisionInterval: 5,
        aimError: 6,
        aimPatience: 120,
        dodgeChance: 0.7,
        dodgeOvershoot: 6,
        chaseBoostChance: 0.85,
        mistakeChance: 0.02,
        adaptChance: 0.75,
        punchInterval: 16,
    },
};

export const PERSONALITY_PRESETS: Record<Personality, PersonalityPreset> = {
    balanced: {
        weights: {melee: 2, kiBlast: 1, kiWave: 1, maxWave: 1, rapidFire: 1, retreat: 1},
        retreatHealth: 100,
        keepDistance: 250,
        switchMin: 120,
        switchMax: 260,
        retaliation: 0.5,
        focusWeak: 0.3,
    },
    // Rushes in, punches a lot, rarely backs off
    aggressive: {
        weights: {melee: 4, kiBlast: 0.5, kiWave: 0.5, maxWave: 0.5, rapidFire: 2, retreat: 0},
        retreatHealth: 0,
        keepDistance: 150,
        switchMin: 90,
        switchMax: 200,
        retaliation: 0.8,
        focusWeak: 0.5,
    },
    // Mixes it up, switches often, backs off when hurt, finishes weak targets
    tactical: {
        weights: {melee: 1.5, kiBlast: 1.5, kiWave: 1.5, maxWave: 1.5, rapidFire: 1, retreat: 1.5},
        retreatHealth: 180,
        keepDistance: 280,
        switchMin: 70,
        switchMax: 160,
        retaliation: 0.4,
        focusWeak: 0.8,
    },
    // Hand to hand specialist
    brawler: {
        weights: {melee: 7, kiBlast: 0.5, kiWave: 0.3, maxWave: 0, rapidFire: 0.7, retreat: 0},
        retreatHealth: 0,
        keepDistance: 120,
        switchMin: 150,
        switchMax: 300,
        retaliation: 0.9,
        focusWeak: 0.2,
    },
    // Keeps away and beams you
    zoner: {
        weights: {melee: 0.4, kiBlast: 2, kiWave: 2, maxWave: 2.5, rapidFire: 2, retreat: 1},
        retreatHealth: 200,
        keepDistance: 350,
        switchMin: 100,
        switchMax: 220,
        retaliation: 0.3,
        focusWeak: 0.4,
    },
};

export const DEFAULT_DIFFICULTY: Difficulty = "medium";
export const DEFAULT_PERSONALITY: Personality = "balanced";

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
