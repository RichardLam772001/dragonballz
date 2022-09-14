// @ts-ignore
import { Aura } from "./Aura.tsx";
// @ts-ignore
import { actions } from "./Controls.tsx";
// @ts-ignore
import { EnvironmentUpdates } from "./Enviroment.tsx";
// @ts-ignore
import { StatsDisplay } from "./StatsDisplay.tsx";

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
    specialAttack: number;
    energy: number;
}

export class Character {
    
    x: number;
    y: number;
    width: number;
    height: number;
    image: HTMLElement | null;
    direction: Direction;
    baseSpeed: number;
    state: State;
    attackState: AttackState;

    canAttack: boolean;
    isChargingKiBlast: boolean;
    
    kiBlastDamage: number;

    stats: CharacterStats;
    statsDisplay: StatsDisplay;
    aura: Aura;

    maxEnergyLimit = 200;

    constructor(x: number, y: number, width: number, height: number) {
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

        this.kiBlastDamage = 0;
        this.stats = {health: 500, attack: 20, specialAttack: 20, energy: 0};
        this.statsDisplay = new StatsDisplay();
        this.aura = new Aura();
    }
    update(actions: actions) {
        
        const environmentUpdates: EnvironmentUpdates = {
            dealDamage: null,
            spawnKiBlast: null
        };

        if (this.state === State.dead) {
            return environmentUpdates;
        }
        let isAttacking = false;
        if (actions.x) {
            if (this.canAttack) {
                this.canAttack = false;
                this.state = this.attackState === AttackState.attacking1 ? State.attack1 : State.attack2;
                this.attackState = this.attackState === AttackState.attacking1 ? AttackState.attacking2 : AttackState.attacking1;
                environmentUpdates.dealDamage = this.stats.attack;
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
            isChargingKiBlast = true;
            this.isChargingKiBlast = true;
        }
        else {
            // Release ki blast
            if (this.isChargingKiBlast) {
                this.state = State.firing_ki_blast;
                if (this.kiBlastDamage > 0) {
                    const [kiBlastX, kiBlastY] = this.#getKiBlastSpawnLocation();
                    environmentUpdates.spawnKiBlast = {
                        x: kiBlastX,
                        y: kiBlastY,
                        direction: this.direction,
                        owner: this,
                        damage: this.kiBlastDamage
                    };
                    this.kiBlastDamage = 0;
                }
                isChargingKiBlast = true;
                this.isChargingKiBlast = false;
            }
        }

        let isMoving = false;
        let finalSpeed = this.baseSpeed;
        const superSpeedMultiplier = 3;

        if (actions.up) {
            this.state = State.standing;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier;
            }
            this.y-=finalSpeed;
            isMoving = true;
        }
        if (actions.down) {
            this.state = State.standing;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.y+=finalSpeed;
            isMoving = true;
        }
        if (actions.left) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.x-=finalSpeed;
            this.direction = Direction.left;
            isMoving = true;
        }
        if (actions.right) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.x+=finalSpeed;
            this.direction = Direction.right;
            isMoving = true;
        }

        let isCharging = false;
        if (actions.c) {
            if (!isMoving && !isChargingKiBlast) {
                this.state = State.charging;
                if (this.stats.energy < this.maxEnergyLimit) {
                    this.stats.energy+=1;
                }
                isCharging = true;
            }
        }
        // If firing ki blast, keep firing ki blast
        if (this.state === State.firing_ki_blast) {
            return environmentUpdates;
        }
        if (!isMoving && !isChargingKiBlast && !isCharging && !isAttacking) {
            this.state = State.standing;
        }
        return environmentUpdates;
    }
    updateFromEnvironment(updates: EnvironmentUpdates) {
        if (updates.dealDamage) {
            this.#removeHealth(updates.dealDamage);
        }
    }
    #removeHealth(damage) {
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
            xLocation = this.x + this.width / 2;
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
            this.aura.draw(ctx, [...drawPos, this.width, this.height]);
        }
        this.statsDisplay.draw(ctx, [...drawPos, this.width], this.stats.health, this.stats.energy);
    }
}
