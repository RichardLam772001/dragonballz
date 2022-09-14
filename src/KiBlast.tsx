// @ts-ignore
import { Character, Direction } from "./player/Character.tsx";

enum KiBlastSize {
    small,
    medium,
    large
}

export class KiBlast {

    objects: any[];

    timer: number;
    direction: Direction
    x: number;
    y: number;
    width: number;
    height: number;
    speed: number;
    small_ki_blast: HTMLElement | null;
    medium_ki_blast: HTMLElement | null;
    large_ki_blast: HTMLElement | null;
    damage: number;
    owner: Character;
    size: KiBlastSize;

    constructor(objects, x, y, direction, owner, damage) {

        objects.push(this);
        this.objects = objects;
        
        this.direction = direction;
        this.x = x;
        this.y = y;
        this.speed = 5;
        this.small_ki_blast = document.getElementById("small_ki_blast");
        this.medium_ki_blast = document.getElementById("medium_ki_blast");
        this.large_ki_blast = document.getElementById("large_ki_blast");
        this.damage = damage;
        this.owner = owner;
        if (damage < 30) {
            this.width = 10;
            this.height = 10;
            this.size = KiBlastSize.small;
        }
        else if (damage < 70) {
            this.width = 20;
            this.height = 20;
            this.size = KiBlastSize.medium;
        }
        else {
            this.width = 30;
            this.height = 30;
            this.size = KiBlastSize.large;
        }

        // Removes ki blast
        setTimeout(() => {
            this.removeSelf();
        }, 2000);
    }
    update() {
        this.timer--;
        if (this.direction === Direction.left) {
            this.x -= this.speed;
        }
        else {
            this.x += this.speed;
        }
    }
    getDimensions() {
        return [this.x, this.y, this.width, this.height];
    }
    getDamage() {
        return this.damage;
    }
    getOwner() {
        return this.owner;
    }
    draw(ctx: any, drawPos: any) {
        if (this.size === KiBlastSize.small) {
            ctx.drawImage(
                this.small_ki_blast, 0, 0, this.width, this.height,
                drawPos[0], drawPos[1], this.width, this.height
            );
        }
        else if (this.size === KiBlastSize.medium) {
            ctx.drawImage(
                this.medium_ki_blast, 0, 0, this.width, this.height,
                drawPos[0], drawPos[1], this.width, this.height
            );
        }
        else {
            ctx.drawImage(
                this.large_ki_blast, 0, 0, this.width, this.height,
                drawPos[0], drawPos[1], this.width, this.height
            );
        }
    }
    removeSelf() {
        const kiBlastIndex = this.objects.indexOf(this);
        if (kiBlastIndex >= 0) {
            this.objects.splice(kiBlastIndex, 1);
        }
    }
}