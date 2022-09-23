// @ts-ignore
import { Objects } from "./Objects";
// @ts-ignore
import { Character, Direction } from "./player/Character.tsx";
// @ts-ignore
import { calculateKiBlastDamage } from "./Utils.tsx";
// @ts-ignore
import { isRectsIntersect, Polygon } from "./Utils.tsx";

enum KiBlastSize {
    small,
    medium,
    large
}

export class KiBlast {

    objects: Objects;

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
    ownerSpecialAttack: number

    constructor(objects: Objects, x: number, y: number, direction, owner, damage, ownerSpecialAttack) {

        objects.addKiBlast(this);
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
        this.ownerSpecialAttack = ownerSpecialAttack;
        if (damage < 30) {
            [this.width, this.height] = [10, 10];
            this.size = KiBlastSize.small;
        }
        else if (damage < 70) {
            [this.width, this.height] = [20, 20];
            this.size = KiBlastSize.medium;
        }
        else {
            [this.width, this.height] =[30, 30];
            this.size = KiBlastSize.large;
        }

        // Removes ki blast
        setTimeout(() => {
            this.removeSelf();
        }, 4000);
    }
    update() {
        this.timer--;
        if (this.direction === Direction.left) {
            this.x -= this.speed;
        }
        else {
            this.x += this.speed;
        }
        for (const character of this.objects.getCharacters()) {
            const charPolygon = new Polygon(character.getDimensions());
            const kiBlastPolygon = new Polygon(this.getDimensions());
            if (character !== this.owner && isRectsIntersect(charPolygon, kiBlastPolygon)) {
                character.removeHealth(calculateKiBlastDamage(this.damage, this.ownerSpecialAttack, character.stats.defense));
                this.removeSelf();
            }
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
        const kiBlastMap = {
            [KiBlastSize.small]: this.small_ki_blast,
            [KiBlastSize.medium]: this.medium_ki_blast,
            [KiBlastSize.large]: this.large_ki_blast
        };
        ctx.drawImage(
            kiBlastMap[this.size], 0, 0, this.width, this.height,
            drawPos[0], drawPos[1], this.width, this.height
        );
    }
    removeSelf() {
        this.objects.removeKiBlast(this);
    }
}