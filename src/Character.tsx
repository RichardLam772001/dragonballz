// @ts-ignore
import { actions } from "./Controls.tsx";

export enum Direction {
    left,
    right
}

enum State {
    standing,
    moving,
    attack1,
    attack2,
    charging
}

enum AttackState {
    attacking1,
    attacking2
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
    }
    update(actions: actions) {

        if (actions.x) {
            if (this.canAttack) {
                this.canAttack = false;
                this.state = this.attackState === AttackState.attacking1 ? State.attack1 : State.attack2;
                this.attackState = this.attackState === AttackState.attacking1 ? AttackState.attacking2 : AttackState.attacking1;
            }
            return;
        }
        else {
            this.canAttack = true;
        }

        let finalSpeed = this.baseSpeed;
        const superSpeedMultiplier = 3;
        this.state = State.standing;

        if (actions.up) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier;
            }
            this.y-=finalSpeed;
        }
        if (actions.down) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.y+=finalSpeed;
        }
        if (actions.left) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.x-=finalSpeed;
            this.direction = Direction.left;
        }
        if (actions.right) {
            this.state = State.moving;
            if (actions.c) {
                finalSpeed = this.baseSpeed * superSpeedMultiplier
            }
            this.x+=finalSpeed;
            this.direction = Direction.right;
        }

        if (actions.c) {
            if (this.state !== State.moving) {
                this.state = State.charging;
            }
        }
    }
    getDimensions() {
        return [this.x, this.y, this.width, this.height];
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

        let imageXoffset = 0;
        if (this.direction === Direction.left) {
            imageXoffset = 1;
        }

        ctx.drawImage(
            this.image, this.width*imageXoffset, this.height*imageYoffset, this.width, this.height,
            drawPos[0], drawPos[1], this.width, this.height
        );
    }
}
