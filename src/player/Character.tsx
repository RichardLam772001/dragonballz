// @ts-ignore
import { Aura } from "./Aura.tsx";
// @ts-ignore
import { actions } from "./Controls.tsx";
// @ts-ignore
import { EnvironmentUpdates } from "./Enviroment.tsx";
// @ts-ignore
import { StatsDisplay } from "./StatsDisplay.tsx";
// @ts-ignore
import { Objects } from "../Objects.tsx";
// @ts-ignore
import { intersect } from "../Utils.tsx";
// @ts-ignore
import { Sounds } from "../Sounds.tsx";
// @ts-ignore
import { KiBlast } from "../KiBlast.tsx";
// @ts-ignore
import { KiWave } from "../KiWave.tsx";
// @ts-ignore
import { calculatePunchDamage } from "../Utils.tsx";

export enum Direction {
    left,
    right
}

enum State {
    standing,
    moving,
    attack1,
    attack2,
    charging,
    dead,
    charging_ki_blast,
    firing_ki_blast
}

enum AttackState {
    attacking1,
    attacking2
}

interface CharacterStats {
    health: number;
    attack: number;
    defense: number;
    specialAttack: number;
    energy: number;
}

export class Character {
    
    x: number;
    y: number;
    width: number;
    height: number;
    protected image: HTMLElement | null;
    direction: Direction;
    baseSpeed: number;
    state: State;
    attackState: AttackState;

    canAttack: boolean;
    isChargingKiBlast: boolean;
    isSuperChargingKiBlast: boolean;
    
    kiBlastDamage: number;

    protected stats: CharacterStats;
    statsDisplay: StatsDisplay;
    aura: Aura;
    sounds: Sounds;

    maxEnergyLimit = 200;

    constructor(x: number, y: number, width: number, height: number, sounds: Sounds) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.image = document.getElementById("namek_ssj_goku");
        this.direction = Direction.left;
        this.baseSpeed = 3;
        this.state = State.standing;
        this.attackState = AttackState.attacking1;
        this.canAttack = true;
        this.isChargingKiBlast = false;
        this.isSuperChargingKiBlast = false;

        this.kiBlastDamage = 0;
        this.stats = {health: 500, attack: 20, defense: 20, specialAttack: 20, energy: 0};
        this.statsDisplay = new StatsDisplay();
        this.aura = new Aura();
        this.sounds = sounds;
    }
    update(actions: actions, objects: Objects) {
        
        if (this.state === State.dead) {
            return;
        }
        let isAttacking = false;
        if (actions.x) {
            if (this.canAttack) {
                this.canAttack = false;
                this.state = this.attackState === AttackState.attacking1 ? State.attack1 : State.attack2;
                this.attackState = this.attackState === AttackState.attacking1 ? AttackState.attacking2 : AttackState.attacking1;
                this.#attack(objects);
            }
            isAttacking = true;
        }
        else {
            this.canAttack = true;
        }

        // Charge ki blast
        let isChargingKiBlast = false;
        if (actions.z) {
            this.state = State.charging_ki_blast;
            if (this.stats.energy > 0) {
                this.stats.energy-=1;
                this.kiBlastDamage+=1;
            }
            if (this.kiBlastDamage > 170) {
                this.isSuperChargingKiBlast = true;
            }
            isChargingKiBlast = true;
            this.isChargingKiBlast = true;
        }
        else {
            // Release ki blast
            if (this.isChargingKiBlast) {
                this.#handleReleaseKiBlast(objects);
                isChargingKiBlast = true;
            }
            this.isSuperChargingKiBlast = false;
        }

        let isMoving = this.#handleMovement(actions, objects);

        let isCharging = false;
        if (actions.c) {
            if (!isMoving && !isChargingKiBlast) {
                this.state = State.charging;
                if (this.stats.energy < this.maxEnergyLimit) {
                    this.stats.energy+=2;
                }
                isCharging = true;
            }
        }
        // If firing ki blast, keep firing ki blast
        if (this.state === State.firing_ki_blast) {
            return;
        }
        if (!isMoving && !isChargingKiBlast && !isCharging && !isAttacking) {
            this.state = State.standing;
        }
        return;
    }
    setStats(stats) {
        this.stats.attack = stats.attack;
        this.stats.defense = stats.defense;
        this.stats.specialAttack = stats.specialAttack;
    }
    updateFromEnvironment(updates: EnvironmentUpdates) {
        if (updates.dealDamage) {
            this.removeHealth(updates.dealDamage);
        }
    }
    #attack(objects: Objects) {
        const characters: Character[] = objects.getCharacters();
        for (const character of characters) {
            if (character !== this && intersect(character.getDimensions(), this.getDimensions())) {
                const damage = calculatePunchDamage(this.stats.attack, character.stats.defense);
                character.removeHealth(damage);
                this.sounds.playAttackSound();
            }
        }
    }
    #handleMovement(actions: actions, objects: Objects) {
        let isMoving = false;
        let finalSpeed = this.baseSpeed;
        const superSpeedMultiplier = 3;
        const background = objects.getBackground();
        const [backgroundX, backgroundY, backgroundWidth, backgroundHeight] = background.getDimensions();
        if (actions.up) {
            this.state = State.standing;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier;
            }
            this.y-=finalSpeed;
            if (this.y <= backgroundY) {
                this.y = backgroundY;
            }
            isMoving = true;
        }
        if (actions.down) {
            this.state = State.standing;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.y+=finalSpeed;
            if (this.y + this.height >= backgroundY + backgroundHeight) {
                this.y = backgroundY + backgroundHeight - this.height;
            }
            isMoving = true;
        }
        if (actions.left) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.x-=finalSpeed;
            if (this.x <= backgroundX) {
                this.x = backgroundX;
            }
            this.direction = Direction.left;
            isMoving = true;
        }
        if (actions.right) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.x+=finalSpeed;
            if (this.x + this.width >= backgroundX + backgroundWidth) {
                this.x = backgroundX + backgroundWidth - this.width;
            }
            this.direction = Direction.right;
            isMoving = true;
        }
        return isMoving;
    }
    #handleReleaseKiBlast(objects: Objects) {
        this.state = State.firing_ki_blast;
        if (this.kiBlastDamage > 100) {
            // Handle ki blast
            const [kiBlastX, kiBlastY] = this.#getKiBlastSpawnLocation();
            new KiWave(objects, kiBlastX, kiBlastY, this.direction, this, this.kiBlastDamage, this.stats.specialAttack);
            this.kiBlastDamage = 0;
            this.sounds.playFireKiBlast();
        }
        if (this.kiBlastDamage > 0) {
            // Handle ki blast
            const [kiBlastX, kiBlastY] = this.#getKiBlastSpawnLocation();
            new KiBlast(objects, kiBlastX, kiBlastY, this.direction, this, this.kiBlastDamage, this.stats.specialAttack);
            this.kiBlastDamage = 0;
            this.sounds.playFireKiBlast();
        }
        this.isChargingKiBlast = false;
    }
    isFiringKiWave() {
        return this.state === State.firing_ki_blast;
    }
    removeHealth(damage: number) {
        if (this.stats.health >= 0) {
            this.stats.health -= damage;
            if (this.stats.health <= 0) {
                this.state = State.dead;
            }
        }
    }
    getDimensions() {
        return [this.x, this.y, this.width, this.height];
    }
    #getKiBlastSpawnLocation() {
        let xLocation = this.x;
        if (this.direction === Direction.right) {
            xLocation = this.x + (this.width * 3 / 4);
        }
        return [xLocation, this.y + this.height / 2];
    }
    draw(ctx: any, drawPos: any) {
        if (this.image == null) {
            return;
        }
        let imageYoffset = 0;
        if (this.state === State.standing) {
            imageYoffset = 0;
        }
        else if (this.state === State.moving) {
            imageYoffset = 1;
        }
        else if (this.state === State.attack1) {
            imageYoffset = 2;
        }
        else if (this.state === State.attack2) {
            imageYoffset = 3;
        }
        else if (this.state === State.charging) {
            imageYoffset = 4;
        }
        else if (this.state === State.dead) {
            imageYoffset = 5;
        }
        else if (this.state === State.charging_ki_blast || this.state === State.firing_ki_blast) {
            imageYoffset = 6;
            if (this.isSuperChargingKiBlast) {
                imageYoffset = 7;
            }
        }

        let imageXoffset = 0;
        if (this.direction === Direction.left) {
            imageXoffset = 1;
        }

        ctx.drawImage(
            this.image, this.width*imageXoffset, this.height*imageYoffset, this.width, this.height,
            drawPos[0], drawPos[1], this.width, this.height
        );
        if (this.state === State.charging) {
            this.aura.draw(ctx, [drawPos[0], drawPos[1], this.width, this.height]);
        }
        this.statsDisplay.draw(ctx, [drawPos[0], drawPos[1], this.width], this.stats.health, this.stats.energy);
    }
}
