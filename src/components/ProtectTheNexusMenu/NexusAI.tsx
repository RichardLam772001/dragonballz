// @ts-ignore
import { AI } from "../../AI.tsx";
// @ts-ignore
import { Objects } from "../../Objects.tsx";
// @ts-ignore
import { Character, Direction } from "../../player/Character.tsx";
// @ts-ignore
import { getDistance, randomInt } from "../../Utils.tsx";
// @ts-ignore
import { AISettings, resolveAISettings } from "../../AISettings.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../../GameSettings.tsx";
// @ts-ignore
import { Nexus } from "./Nexus.tsx";

const MAX_ENERGY = GAME_SETTINGS.energy.max;
const MAX_CHARGE = GAME_SETTINGS.kiCharge.max;
const NEXUS_AI = GAME_SETTINGS.nexus.ai;

// What a fighter does in Protect the Nexus. All fighting goes through the regular AI,
// so difficulty and personality apply on top of the role.
//  - attacker: pushes to the enemy nexus and punches it. Stops to fight enemies within its
//              personality's engageRange (or whoever hits it), then pushes on.
//  - defender: holds a post in front of its own nexus and fights anything that gets close.
//              Tien fires tri beams at intruders instead.
//  - hunter:   ignores the nexuses and hunts enemy fighters, preferring the player.
//              Goes for the nexus once nobody is left to fight.
// Once a nexus falls its team can't respawn: everyone hunts the survivors if the enemy
// nexus is down, and defenders become attackers if their own nexus is down.
export type NexusRole = "attacker" | "defender" | "hunter";

export interface NexusAIOptions {
    role?: NexusRole;
    defender?: boolean;      // old shorthand for role: "defender"
    aiSettings?: AISettings;
    postIndex?: number;      // spreads defenders out so they don't stack on one spot
}

type Mode = "fight" | "march" | "post";

const idle = () => ({up: 0, down: 0, left: 0, right: 0, c: 0, x: 0, z: 0});

export class NexusAI {

    objects: Objects;
    npc: Character;
    settings: AISettings;
    role: NexusRole;
    postIndex: number;
    fightAI: AI;

    mode: Mode | null = null;
    engageTimer = 0;
    focusTimer = 0;
    lastHitCount = 0;
    tribeamStates = {isFiring: false};

    constructor(objects: Objects, npc: Character, options: NexusAIOptions = {}) {
        this.objects = objects;
        this.npc = npc;
        this.settings = options.aiSettings ?? resolveAISettings();
        this.role = options.role ?? (options.defender ? "defender" : "attacker");
        this.postIndex = options.postIndex ?? 0;
        this.fightAI = new AI(objects, npc, this.settings);
    }

    getActions() {
        if (this.npc.stats.health <= 0) {
            this.mode = null;
            return idle();
        }
        const wasHit = this.npc.hitCount !== this.lastHitCount;
        this.lastHitCount = this.npc.hitCount;

        const home = this.findNexus(true);
        const enemyNexus = this.findNexus(false);
        // Their nexus is gone: hunt down whoever is left so they can't win
        if (!enemyNexus) {
            this.fightAI.enemyFilter = null;
            this.fightAI.preferredTarget = null;
            return this.fight();
        }
        // Our nexus is gone: nothing left to guard, go take theirs
        if (!home) {
            return this.siege(enemyNexus, wasHit);
        }
        if (this.role === "defender") {
            return this.defend(home, enemyNexus);
        }
        if (this.role === "hunter") {
            return this.hunt(enemyNexus, wasHit);
        }
        return this.siege(enemyNexus, wasHit);
    }

    // ---------- Roles ----------

    siege(enemyNexus: Nexus, wasHit: boolean) {
        const range = this.settings.engageRange;
        const npcCenter = this.npc.getCenter();
        const near = (c: Character) => getDistance(npcCenter, c.getCenter()) < range;
        // Once engaged, keep fighting anyone who stays within reach
        const inReach = (c: Character) => getDistance(npcCenter, c.getCenter()) < range * 2;

        if (this.engageTimer > 0) {
            this.engageTimer--;
            this.fightAI.enemyFilter = inReach;
            if (this.enemies().some(inReach)) {
                return this.fight();
            }
            this.engageTimer = 0;
        }
        if (this.mode === "fight") {
            // Just finished a fight: push the objective for a while before getting distracted again
            this.focusTimer = randomInt(NEXUS_AI.focusMin, NEXUS_AI.focusMax);
        }
        if (this.focusTimer > 0) {
            this.focusTimer--;
        }

        const attacker = this.npc.lastAttacker;
        const retaliate = wasHit && attacker && attacker.stats.health > 0 && Math.random() < this.settings.retaliation;
        const distracted = this.focusTimer <= 0 && this.enemies().some(near);
        if (retaliate || distracted) {
            this.engageTimer = randomInt(NEXUS_AI.engageMin, NEXUS_AI.engageMax);
            this.fightAI.enemyFilter = inReach;
            return this.fight();
        }
        return this.attackNexus(enemyNexus);
    }

    defend(home: Nexus, enemyNexus: Nexus) {
        const homeCenter = home.getCenter();
        const intruders = this.enemies().filter(c => getDistance(c.getCenter(), homeCenter) < NEXUS_AI.guardRadius);
        if (intruders.length === 0) {
            return this.holdPost(home, enemyNexus);
        }
        if (this.npc.specialMoves.triBeam) {
            this.mode = null;
            return this.useTriBeam(this.closest(intruders), home);
        }
        // Don't get dragged away from the nexus
        if (getDistance(this.npc.getCenter(), homeCenter) > NEXUS_AI.leashRadius) {
            return this.moveTo(this.postPosition(home, enemyNexus), "post");
        }
        this.fightAI.enemyFilter = c => getDistance(c.getCenter(), homeCenter) < NEXUS_AI.leashRadius;
        return this.fight();
    }

    hunt(enemyNexus: Nexus, wasHit: boolean) {
        const player = this.objects.getPlayer();
        this.fightAI.preferredTarget = player.getTeam() !== this.npc.getTeam() ? player : null;
        this.fightAI.enemyFilter = null;
        if (this.enemies().length === 0) {
            return this.siege(enemyNexus, wasHit);
        }
        return this.fight();
    }

    // ---------- Building blocks ----------

    fight() {
        if (this.mode !== "fight") {
            // Coming back from marching/guarding: start fresh so the AI doesn't act on stale perception
            this.fightAI.setTarget(null);
            this.fightAI.resetSteer();
            this.mode = "fight";
        }
        return this.fightAI.getActions();
    }

    attackNexus(enemyNexus: Nexus) {
        const [nx, ny, nw, nh] = enemyNexus.getDimensions();
        const [x, y, w, h] = this.npc.getDimensions();
        const touching = x < nx + nw && x + w > nx && y < ny + nh && y + h > ny;
        if (!touching) {
            return this.moveTo(enemyNexus.getCenter(), "march");
        }
        this.mode = "march";
        return this.fightAI.punch();
    }

    holdPost(home: Nexus, enemyNexus: Nexus) {
        const post = this.postPosition(home, enemyNexus);
        if (getDistance(this.npc.getCenter(), post) > 20) {
            return this.moveTo(post, "post");
        }
        this.mode = "post";
        // Face the way enemies come from and power up while waiting
        this.npc.setDirection(enemyNexus.x > home.x ? Direction.right : Direction.left);
        return this.npc.stats.energy < MAX_ENERGY ? {...idle(), c: 1} : idle();
    }

    postPosition(home: Nexus, enemyNexus: Nexus) {
        const [hx, hy] = home.getCenter();
        const towardsEnemy = enemyNexus.x > home.x ? 1 : -1;
        // 0, +1, -1, +2, -2, ... around the nexus' center line
        const slot = Math.ceil(this.postIndex / 2) * (this.postIndex % 2 === 0 ? -1 : 1);
        return [hx + towardsEnemy * NEXUS_AI.postDistance, hy + slot * NEXUS_AI.postSpacing];
    }

    moveTo(point: number[], mode: Mode) {
        if (this.mode !== mode) {
            this.fightAI.resetSteer();
            this.mode = mode;
        }
        return this.fightAI.withMove(this.fightAI.steer(() => this.fightAI.towards(point, 10)));
    }

    findNexus(own: boolean): Nexus | null {
        for (const nexus of this.objects.getNexuses()) {
            if ((nexus.getTeam() === this.npc.getTeam()) === own) {
                return nexus;
            }
        }
        return null;
    }

    enemies(): Character[] {
        return this.objects.getCharacters().filter((c: Character) =>
            c.getTeam() !== this.npc.getTeam() && c.stats.health > 0
        );
    }

    closest(characters: Character[]) {
        const center = this.npc.getCenter();
        return characters.reduce((a, b) => getDistance(center, a.getCenter()) <= getDistance(center, b.getCenter()) ? a : b);
    }

    // Tien: charge up, get on the intruder's side of the nexus, line up and fire a tri beam
    useTriBeam(target: Character, nexus: Nexus) {
        if (this.npc.stats.energy < MAX_ENERGY && !this.tribeamStates.isFiring) {
            return {...idle(), c: 1};
        }
        const actions = idle();
        if (this.npc.kiBlastDamage < MAX_CHARGE) {
            if (this.npc.stats.energy === 0) {
                this.tribeamStates.isFiring = false;
                return actions;
            }
            actions.z = 1;
            this.tribeamStates.isFiring = true;
        }

        const targetCenter = target.getCenter();
        const npcCenter = this.npc.getCenter();
        const targetOnLeft = targetCenter[0] < nexus.getCenter()[0];
        const inPosition = targetOnLeft ? target.x < this.npc.x : this.npc.x < target.x;
        if (!inPosition) {
            // Move so the target is on the side we'll fire towards
            return {...actions, c: 1, left: targetOnLeft ? 0 : 1, right: targetOnLeft ? 1 : 0};
        }
        if (this.npc.kiBlastDamage < MAX_CHARGE) {
            return actions;
        }
        if (Math.abs(targetCenter[1] - npcCenter[1]) > 10) {
            return {...actions, z: 1, up: targetCenter[1] < npcCenter[1] ? 1 : 0, down: targetCenter[1] < npcCenter[1] ? 0 : 1};
        }
        // Fire
        this.tribeamStates.isFiring = false;
        this.npc.direction = targetOnLeft ? Direction.left : Direction.right;
        return {...actions, z: 0};
    }
}
