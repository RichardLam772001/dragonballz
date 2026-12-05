// Every gameplay tuning knob in one place.
// Times are in frames (the game runs at 60 frames per second) unless the name ends in Ms.
// Per-character stats live in player/stats.json; per-battle setup lives in storyMode.json.

export const GAME_SETTINGS = {
    screen: {
        width: 1500,
        height: 600,
    },

    character: {
        defaultHealth: 500,             // health when storyMode.json doesn't set one
        maxHealth: 500,                 // cap for healing / regeneration
        defaultSize: 54,
        minSpeed: 4,                    // px/frame at speed stat 0
        speedRange: 4,                  // extra px/frame at speed stat = speedStatScale
        speedStatScale: 1000,
        superSpeedMultiplier: 2,        // holding c while moving
        regenerationPerFrame: 0.1,      // "regeneration" special move
        corpseRemoveHealth: -100,       // bodies evaporate once overkilled past this...
        vanishFrames: 45,               // ...fading out over this many frames before being cleared away
    },

    energy: {
        max: 200,                       // also what transforming / self-exploding needs
        chargePerFrame: 1,
        kiCostPerFrame: 1,              // energy spent per frame holding z
    },

    // How much charge (kiBlastDamage) decides what gets fired
    kiCharge: {
        max: 200,
        waveThreshold: 100,             // above this, release fires a ki wave instead of a ki blast
        superChargeVisual: 170,         // switch to the super charge sprite
        specialMoveThreshold: 198,      // above this, characters fire their special beam
        deathBeamMax: 30,               // below this, death beam users fire a death beam
    },

    damage: {
        scaler: 0.7,                    // multiplies every damage formula
        basePunch: 5,
        selfExplosionMultiplier: 1.1,
        selfExplosionSize: 100,
        selfExplosionSelfDamage: 1000,
    },

    // Blasts and beams spend charge on what they hit and keep going on what's left
    // (see ProjectileCollisions.tsx). Below this much charge they fizzle out.
    collisions: {
        minRemainingDamage: 5,
    },

    knockback: {
        maxSpeed: 48,                   // px/frame for a full power beam with a big stat advantage
        decay: 0.95,                    // speed multiplier per frame; distance ~ speed / (1 - decay)
        minStatScale: 0.1,              // below this (defender ~3x tougher) there's no knockback
        staggerSpeed: 2,                // can't steer while being pushed faster than this
        stopSpeed: 0.5,
    },

    projectiles: {
        kiBlastSpeed: 5,
        kiBlastLifetimeMs: 4000,
        kiWaveSpeed: 5,
        kiWaveLifetimeMs: 6000,
        deathBeamSpeed: 30,
        deathBeamDamageMultiplier: 0.5,
        specialBeamCannonSpeed: 6,
        triBeamSpeed: 8,
        triBeamPushbackFrames: 3 * 60,
        bigBangAttackSpeed: 8,
    },

    healer: {
        range: 60,
        amount: 10,
        intervalFrames: 20,
    },

    nexus: {
        health: 1000,
        size: 100,
        healRange: 100,
        healAmount: 5,
        healIntervalFrames: 10,
        reviveDelayMs: 10 * 1000,
        reviveHealth: 500,
        punchDamageDivisor: 300,        // nexus loses attack / this per punch

        // Protect the Nexus roles (see NexusAI.tsx). Personality engageRange decides how
        // easily attackers get pulled into fights on the way to the enemy nexus.
        ai: {
            guardRadius: 400,           // defenders fight enemies this close to their nexus
            leashRadius: 650,           // ...but never chase further than this from it
            postDistance: 140,          // defenders stand this far in front of their nexus
            postSpacing: 90,            // vertical gap between defenders' posts
            engageMin: 120,             // attackers fight for this many frames before pushing on
            engageMax: 240,
            focusMin: 90,               // then ignore nearby enemies (unless hit) for this long
            focusMax: 180,
            preferredTargetBonus: 400,  // how much hunters prefer the player over closer targets
        },
        bannerFrames: 3 * 60,           // how long wave announcements stay up
    },

    ai: {
        defaultDifficulty: "medium",
        defaultPersonality: "balanced",

        meleeRange: 30,                 // starts punching inside this distance
        tooClose: 100,                  // ranged attackers back off inside this distance
        alignTolerance: 8,              // px off-line that still counts as lined up for a shot
        dangerLookahead: 45,            // frames ahead the AI looks for incoming projectiles
        retargetMin: 120,
        retargetMax: 300,
        retaliationLockMin: 180,        // frames it sticks with someone who just hit it
        retaliationLockMax: 360,
        weakTargetHealth: 150,          // targets below this count as "weak" for focusWeak

        // How human / sharp the AI is. See AISettings.tsx for what each field means.
        difficulty: {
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
        },

        // What the AI likes to do
        personality: {
            balanced: {
                weights: {melee: 2, kiBlast: 1, kiWave: 1, maxWave: 1, rapidFire: 1, retreat: 1},
                retreatHealth: 100,
                keepDistance: 250,
                switchMin: 120,
                switchMax: 260,
                retaliation: 0.5,
                focusWeak: 0.3,
                engageRange: 240,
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
                engageRange: 320,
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
                engageRange: 180,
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
                engageRange: 380,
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
                engageRange: 150,
            },
        },
    },
};
