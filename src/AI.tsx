// @ts-ignore
import { actions } from "./Controls.tsx";
// @ts-ignore
import { Objects } from "./Objects.tsx";
// @ts-ignore
import { Character, Direction } from "./player/Character.tsx";
// @ts-ignore
import { getDistance, randomInt } from "./Utils.tsx";
// @ts-ignore
import { AISettings, resolveAISettings, StrategyWeights } from "./AISettings.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "./GameSettings.tsx";

enum AIState {
    melee,
    kiBlast,
    kiWave,
    maxWave,
    rapidFire,
    retreat,
    hesitate
}

type Strategy = keyof StrategyWeights;

const STRATEGY_STATES: Record<Strategy, AIState> = {
    melee: AIState.melee,
    kiBlast: AIState.kiBlast,
    kiWave: AIState.kiWave,
    maxWave: AIState.maxWave,
    rapidFire: AIState.rapidFire,
    retreat: AIState.retreat,
};
const STRATEGIES = Object.keys(STRATEGY_STATES) as Strategy[];
const KI_STRATEGIES: Strategy[] = ["kiBlast", "kiWave", "maxWave", "rapidFire"];

// What the AI "sees" of its target. Kept in a buffer so the AI reacts to where
// the target was reactionFrames ago instead of where it is right now.
interface Snapshot {
    center: number[];
    charging: boolean;
}

interface Move {
    up: number;
    down: number;
    left: number;
    right: number;
    c: number;
}

interface ProjectileRead {
    seenAt: number;
    reaction: number;
    willDodge: boolean;
}

const AI_TUNING = GAME_SETTINGS.ai;
const MELEE_RANGE = AI_TUNING.meleeRange;
const DANGER_LOOKAHEAD = AI_TUNING.dangerLookahead;
const ALIGN_TOLERANCE = AI_TUNING.alignTolerance;
const TOO_CLOSE = AI_TUNING.tooClose;
const MAX_ENERGY = GAME_SETTINGS.energy.max;
const {waveThreshold: WAVE_MIN, specialMoveThreshold: SPECIAL_MIN, max: MAX_CHARGE} = GAME_SETTINGS.kiCharge;

const idle = (): actions => ({up: 0, down: 0, left: 0, right: 0, c: 0, x: 0, z: 0});
const noMove = (): Move => ({up: 0, down: 0, left: 0, right: 0, c: 0});
const randomFloat = (a: number, b: number) => a + Math.random() * (b - a);
const jitter = (n: number) => Math.max(1, Math.round(n * randomFloat(0.7, 1.3)));
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export class AI {

    objects: Objects;
    npc: Character;
    settings: AISettings;
    target: Character | null = null;
    // Set by game modes that steer the AI (e.g. Protect the Nexus roles)
    enemyFilter: ((enemy: Character) => boolean) | null = null;
    preferredTarget: Character | null = null;

    frame = 0;
    state: AIState = AIState.melee;
    lastStrategy: Strategy | null = null;
    stateTimer = 0;
    retargetTimer = 0;
    lastHitCount = 0;

    history: Snapshot[] = [];

    heldMove: Move = noMove();
    steerTimer = 0;

    punchTimer = 0;
    nextPunchAt = 0;

    dodgeFrames = 0;
    dodgeUp = false;
    projectileReads = new WeakMap<object, ProjectileRead>();
    chargeRead: ProjectileRead | null = null;

    volley: {desired: number; aimOffset: number; startedAt: number} | null = null;
    refillTo = 0;

    constructor(objects: Objects, npc: Character, settings?: AISettings) {
        this.objects = objects;
        this.npc = npc;
        this.settings = settings ?? resolveAISettings();
        this.nextPunchAt = jitter(this.settings.punchInterval);
    }

    getActions(): actions {
        this.frame++;
        if (this.npc.stats.health <= 0) {
            return idle();
        }

        const wasHit = this.npc.hitCount !== this.lastHitCount;
        this.lastHitCount = this.npc.hitCount;

        this.updateTarget(wasHit);
        if (this.target === null) {
            return idle();
        }
        this.recordSnapshot();
        const seen = this.perceive();
        const distance = getDistance(this.npc.getCenter(), seen.center);

        const dodge = this.dodge();
        if (dodge) {
            return dodge;
        }

        if (this.npc.specialMoves.selfExplosion && this.npc.stats.health < 100) {
            return this.selfExplosion(seen);
        }
        // Don't stand still charging a transformation with an enemy in your face
        if (this.npc.canTransform() && (this.npc.stats.energy >= MAX_ENERGY || distance > 80)) {
            return this.transform();
        }

        if (wasHit && this.shouldRethinkWhenHit()) {
            this.stateTimer = 0;
        }
        if (this.stateTimer <= 0) {
            this.pickStrategy(seen, distance);
        }
        this.stateTimer--;

        switch (this.state) {
            case AIState.melee:
                return this.melee(seen, distance);
            case AIState.kiBlast:
                return this.fire(seen, distance, 10, WAVE_MIN);
            case AIState.kiWave:
                return this.fire(seen, distance, WAVE_MIN + 1, SPECIAL_MIN - 8);
            case AIState.maxWave:
                return this.fire(seen, distance, SPECIAL_MIN + 1, MAX_CHARGE);
            case AIState.rapidFire:
                return this.rapidFire(seen, distance);
            case AIState.retreat:
                return this.retreat(seen, distance);
            case AIState.hesitate:
                return this.hesitate(distance);
        }
        return idle();
    }

    // ---------- Targeting ----------

    getEnemies(): Character[] {
        return this.objects.getCharacters().filter((c: Character) =>
            c !== this.npc && c.getTeam() !== this.npc.getTeam() && c.stats.health > 0
            && (!this.enemyFilter || this.enemyFilter(c))
        );
    }
    setTarget(target: Character | null) {
        if (target !== this.target) {
            this.target = target;
            this.history = [];
        }
    }
    updateTarget(wasHit: boolean) {
        const enemies = this.getEnemies();
        if (enemies.length === 0) {
            this.setTarget(null);
            return;
        }
        const attacker = this.npc.lastAttacker;
        if (wasHit && attacker && attacker !== this.target && enemies.includes(attacker) && Math.random() < this.settings.retaliation) {
            this.setTarget(attacker);
            this.retargetTimer = randomInt(AI_TUNING.retaliationLockMin, AI_TUNING.retaliationLockMax);
            return;
        }
        if (!this.target || !enemies.includes(this.target) || this.retargetTimer <= 0) {
            this.setTarget(this.pickTarget(enemies));
            this.retargetTimer = randomInt(AI_TUNING.retargetMin, AI_TUNING.retargetMax);
        }
        this.retargetTimer--;
    }
    pickTarget(enemies: Character[]): Character {
        const npcCenter = this.npc.getCenter();
        let best = enemies[0];
        let bestScore = Infinity;
        for (const enemy of enemies) {
            let score = getDistance(npcCenter, enemy.getCenter());
            if (enemy.stats.health < AI_TUNING.weakTargetHealth) {
                score -= 200 * this.settings.focusWeak;
            }
            if (enemy === this.npc.lastAttacker) {
                score -= 120 * this.settings.retaliation;
            }
            if (enemy === this.target) {
                score -= 60;
            }
            if (enemy === this.preferredTarget) {
                score -= GAME_SETTINGS.nexus.ai.preferredTargetBonus;
            }
            score += randomFloat(0, 80);
            if (score < bestScore) {
                bestScore = score;
                best = enemy;
            }
        }
        return best;
    }

    // ---------- Perception ----------

    recordSnapshot() {
        this.history.push({
            center: this.target.getCenter(),
            charging: this.target.isChargingKiWave(),
        });
        while (this.history.length > this.settings.reactionFrames + 1) {
            this.history.shift();
        }
    }
    perceive(): Snapshot {
        return this.history[0];
    }

    // ---------- Strategy ----------

    pickStrategy(seen: Snapshot, distance: number) {
        const s = this.settings;
        this.volley = null;
        this.refillTo = 0;

        if (Math.random() < s.mistakeChance) {
            if (Math.random() < 0.5) {
                this.state = AIState.hesitate;
                this.stateTimer = randomInt(20, 60);
                return;
            }
            const options = STRATEGIES.filter(k => s.weights[k] > 0);
            this.applyStrategy(options[randomInt(0, options.length - 1)] ?? "melee");
            return;
        }

        const w: StrategyWeights = {...s.weights};
        const stats = this.npc.stats;

        // Lean into whichever stat is stronger
        const ratio = clamp(stats.attack / Math.max(1, stats.specialAttack), 0.5, 2);
        w.melee *= ratio;
        for (const k of KI_STRATEGIES) {
            w[k] /= ratio;
        }

        if (distance < 120) {
            w.melee *= 1.6;
            w.kiWave *= 0.6;
            w.maxWave *= 0.4;
        }
        else if (distance > 400) {
            w.melee *= 0.6;
            w.kiWave *= 1.3;
            w.maxWave *= 1.3;
        }
        if (stats.energy < 60) {
            w.maxWave *= 0.5;
            w.kiWave *= 0.7;
        }

        const hurt = s.retreatHealth > 0 && stats.health < s.retreatHealth && !this.npc.specialMoves.regeneration;
        w.retreat = hurt ? w.retreat * 4 + 1 : w.retreat * 0.15;

        if (this.target.stats.health < 120) {
            w.melee *= 1.3;
            w.rapidFire *= 1.2;
        }
        // Rush someone who is busy charging a blast
        if (seen.charging && distance < 200) {
            w.melee *= 1.5;
        }
        if (this.npc.specialMoves.cantFireEnergy) {
            for (const k of KI_STRATEGIES) {
                w[k] = 0;
            }
        }
        if (this.lastStrategy) {
            w[this.lastStrategy] *= 0.35;
        }

        const total = STRATEGIES.reduce((sum, k) => sum + Math.max(0, w[k]), 0);
        if (total <= 0) {
            this.applyStrategy("melee");
            return;
        }
        let roll = Math.random() * total;
        for (const k of STRATEGIES) {
            roll -= Math.max(0, w[k]);
            if (roll <= 0) {
                this.applyStrategy(k);
                return;
            }
        }
        this.applyStrategy("melee");
    }
    applyStrategy(strategy: Strategy) {
        this.state = STRATEGY_STATES[strategy];
        this.lastStrategy = strategy;
        this.stateTimer = randomInt(this.settings.switchMin, this.settings.switchMax);
    }
    shouldRethinkWhenHit() {
        // Getting hit while brawling is expected; getting hit while charging or hesitating is a cue to change plans
        const chance = this.state === AIState.melee ? this.settings.adaptChance * 0.3 : this.settings.adaptChance;
        return Math.random() < chance;
    }

    // ---------- Movement ----------

    // Humans don't re-steer every frame. Hold the last movement decision for a bit.
    steer(compute: () => Move, interval = this.settings.decisionInterval): Move {
        if (this.steerTimer <= 0) {
            this.heldMove = compute();
            this.steerTimer = jitter(interval);
        }
        this.steerTimer--;
        return {...this.heldMove};
    }
    resetSteer() {
        this.steerTimer = 0;
    }
    boost(move: Move): Move {
        const moving = move.up || move.down || move.left || move.right;
        move.c = moving && Math.random() < this.settings.chaseBoostChance ? 1 : 0;
        return move;
    }
    towards(point: number[], deadzone: number): Move {
        const [cx, cy] = this.npc.getCenter();
        const move = noMove();
        if (Math.abs(point[0] - cx) > deadzone) {
            if (point[0] < cx) { move.left = 1; } else { move.right = 1; }
        }
        if (Math.abs(point[1] - cy) > deadzone) {
            if (point[1] < cy) { move.up = 1; } else { move.down = 1; }
        }
        return this.boost(move);
    }
    awayFrom(point: number[]): Move {
        const [cx, cy] = this.npc.getCenter();
        const [bx, by, bw, bh] = this.objects.getBackground().getDimensions();
        const margin = 60;
        const move = noMove();

        if (point[0] <= cx) { move.right = 1; } else { move.left = 1; }
        const cornered = (move.right && cx > bx + bw - margin) || (move.left && cx < bx + margin);
        if (cornered) {
            move.left = 0;
            move.right = 0;
        }
        // Break line of fire vertically when close or pinned against a wall
        if (cornered || Math.abs(point[1] - cy) < 150) {
            let goDown = point[1] <= cy;
            if (goDown && cy > by + bh - margin) {
                goDown = false;
            }
            else if (!goDown && cy < by + margin) {
                goDown = true;
            }
            if (goDown) { move.down = 1; } else { move.up = 1; }
        }
        return this.boost(move);
    }
    withMove(move: Move, extra: Partial<actions> = {}): actions {
        return {...idle(), ...move, ...extra};
    }
    faceTarget(seen: Snapshot) {
        this.npc.setDirection(seen.center[0] > this.npc.getCenter()[0] ? Direction.right : Direction.left);
    }

    // ---------- Actions ----------

    charge(): actions {
        return {...idle(), c: 1};
    }
    punch(): actions {
        // Hold x, release for one frame every punchInterval (with jitter) to throw the next punch
        this.punchTimer++;
        if (this.punchTimer >= this.nextPunchAt) {
            this.punchTimer = 0;
            this.nextPunchAt = jitter(this.settings.punchInterval);
            return idle();
        }
        return {...idle(), x: 1};
    }
    melee(seen: Snapshot, distance: number): actions {
        if (distance > MELEE_RANGE) {
            return this.withMove(this.steer(() => this.towards(seen.center, 8)));
        }
        return this.punch();
    }
    fire(seen: Snapshot, distance: number, minPower: number, maxPower: number): actions {
        const s = this.settings;
        const npc = this.npc;
        if (!this.volley) {
            this.volley = {desired: randomFloat(minPower, maxPower), aimOffset: randomFloat(-s.aimError, s.aimError), startedAt: -1};
        }
        if (npc.kiBlastDamage === 0) {
            if (distance < TOO_CLOSE) {
                return this.withMove(this.steer(() => this.awayFrom(seen.center)));
            }
            if (npc.stats.energy < this.volley.desired) {
                // Back off before charging if the target is getting close
                if (distance < s.keepDistance * 0.6) {
                    return this.withMove(this.steer(() => this.awayFrom(seen.center)));
                }
                return this.charge();
            }
        }

        if (this.volley.startedAt < 0) {
            this.volley.startedAt = this.frame;
            this.resetSteer();
        }
        const aimY = seen.center[1] + this.volley.aimOffset;
        const myY = npc.getCenter()[1];
        const aligned = Math.abs(aimY - myY) <= ALIGN_TOLERANCE;
        const move = this.steer(() => ({
            ...noMove(),
            up: aimY < myY - ALIGN_TOLERANCE ? 1 : 0,
            down: aimY > myY + ALIGN_TOLERANCE ? 1 : 0,
        }), Math.max(2, s.decisionInterval / 3));
        this.faceTarget(seen);

        const ready = npc.kiBlastDamage >= this.volley.desired || npc.stats.energy === 0;
        const impatient = this.frame - this.volley.startedAt > s.aimPatience;
        if (ready && (aligned || impatient)) {
            this.volley = null;
            return idle();
        }
        return this.withMove(move, {z: 1});
    }
    rapidFire(seen: Snapshot, distance: number): actions {
        const npc = this.npc;
        if (this.refillTo === 0 && npc.stats.energy < 10 && npc.kiBlastDamage === 0) {
            this.refillTo = randomFloat(80, MAX_ENERGY);
        }
        if (this.refillTo > 0) {
            if (npc.stats.energy >= this.refillTo) {
                this.refillTo = 0;
            }
            else if (distance < TOO_CLOSE) {
                return this.withMove(this.steer(() => this.awayFrom(seen.center)));
            }
            else {
                return this.charge();
            }
        }
        return this.fire(seen, distance, 5, 25);
    }
    retreat(seen: Snapshot, distance: number): actions {
        if (distance < this.settings.keepDistance && this.npc.kiBlastDamage === 0) {
            return this.withMove(this.steer(() => this.awayFrom(seen.center)));
        }
        if (this.npc.stats.energy < 150 && this.npc.kiBlastDamage === 0) {
            return this.charge();
        }
        return this.fire(seen, distance, 5, 30);
    }
    hesitate(distance: number): actions {
        return distance > 150 ? this.charge() : idle();
    }
    selfExplosion(seen: Snapshot): actions {
        if (this.npc.stats.energy < MAX_ENERGY) {
            return this.charge();
        }
        if (getDistance(this.npc.getCenter(), seen.center) > 20) {
            const move = this.steer(() => this.towards(seen.center, 8));
            return this.withMove(move, {c: 1});
        }
        return {...idle(), c: 1, x: 1};
    }
    transform(): actions {
        if (this.npc.stats.energy < MAX_ENERGY) {
            return this.charge();
        }
        return {...idle(), c: 1, x: 1};
    }

    // ---------- Dodging ----------

    dodge(): actions | null {
        if (this.dodgeFrames > 0) {
            this.dodgeFrames--;
            return this.dodgeActions();
        }
        const lane = this.findThreatLane();
        if (!lane) {
            return null;
        }
        this.planDodge(lane.top, lane.bottom);
        return this.dodgeActions();
    }
    dodgeActions(): actions {
        return {
            ...idle(),
            up: this.dodgeUp ? 1 : 0,
            down: this.dodgeUp ? 0 : 1,
            c: 1,
            // Keep holding a charging blast so dodging doesn't fire it by accident
            z: this.npc.isChargingKiBlast ? 1 : 0,
        };
    }
    readThreat(): ProjectileRead {
        return {
            seenAt: this.frame,
            reaction: jitter(this.settings.reactionFrames),
            willDodge: Math.random() < this.settings.dodgeChance,
        };
    }
    findThreatLane(): {top: number; bottom: number} | null {
        const [nx, ny, nw, nh] = this.npc.getDimensions();

        for (const projectile of this.objects.getKiBlasts()) {
            if (!projectile.owner || projectile.owner.getTeam() === this.npc.getTeam()) {
                continue;
            }
            const [px, py, pw, ph] = projectile.getDimensions();
            if (py > ny + nh || py + ph < ny) {
                continue;
            }
            const gap = projectile.direction === Direction.right ? nx - (px + pw) : px - (nx + nw);
            if (gap < 0 || gap / Math.max(1, projectile.speed) > DANGER_LOOKAHEAD) {
                continue;
            }
            let read = this.projectileReads.get(projectile);
            if (!read) {
                read = this.readThreat();
                this.projectileReads.set(projectile, read);
            }
            if (read.willDodge && this.frame - read.seenAt >= read.reaction) {
                return {top: py, bottom: py + ph};
            }
        }

        // Sidestep a target that is lined up and charging a big blast at us
        const target = this.target;
        const [tx, ty, , th] = target.getDimensions();
        const facingMe = (target.direction === Direction.right) === (tx < nx);
        const lined = Math.abs(ty - ny) < nh;
        if (target.isChargingKiWave() && facingMe && lined && target.kiBlastDamage > 60) {
            if (!this.chargeRead) {
                this.chargeRead = this.readThreat();
                this.chargeRead.willDodge = Math.random() < this.settings.dodgeChance * 0.6;
            }
            if (this.chargeRead.willDodge && this.frame - this.chargeRead.seenAt >= this.chargeRead.reaction) {
                this.chargeRead.willDodge = false;
                return {top: ty - 10, bottom: ty + th + 10};
            }
        }
        else {
            this.chargeRead = null;
        }
        return null;
    }
    planDodge(laneTop: number, laneBottom: number) {
        const [, ny, , nh] = this.npc.getDimensions();
        const [, by, , bh] = this.objects.getBackground().getDimensions();
        const upDistance = ny + nh - laneTop + 4;
        const downDistance = laneBottom - ny + 4;

        let up = upDistance <= downDistance;
        // Sometimes pick the long way, like a person would
        if (Math.random() < this.settings.mistakeChance * 2) {
            up = !up;
        }
        if (up && ny - upDistance < by) {
            up = false;
        }
        else if (!up && ny + nh + downDistance > by + bh) {
            up = true;
        }
        this.dodgeUp = up;
        const distance = up ? upDistance : downDistance;
        this.dodgeFrames = Math.ceil(distance / (this.npc.baseSpeed * 2)) + randomInt(0, this.settings.dodgeOvershoot);
    }
}
