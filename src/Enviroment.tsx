// @ts-ignore
import { Character } from "./player/Character.tsx";
// @ts-ignore
import { KiBlast } from "./KiBlast.tsx";
// @ts-ignore
import { Sounds } from "./Sounds.tsx";
// @ts-ignore
import { isRectsIntersect, Polygon } from "./Utils.tsx";

export interface EnvironmentUpdates {
    dealDamage: number | null;
    spawnKiBlast: object | null;
}

export class Environment {

    objects: Character[]
    sounds: Sounds

    constructor(objects, sounds) {
        this.objects = objects;
        this.sounds = sounds;
    }
    update(playerUpdates: EnvironmentUpdates, npcUpdates: EnvironmentUpdates) {
        if (playerUpdates.dealDamage) {
            const playerPolygon = new Polygon(this.objects[1].getDimensions());
            const npcPolygon = new Polygon(this.objects[2].getDimensions());
            if (isRectsIntersect(playerPolygon, npcPolygon)) {
                this.objects[2].updateFromEnvironment(playerUpdates);
                this.sounds.playAttackSound();
                console.log("RAN");
            }
        }
        if (playerUpdates.spawnKiBlast) {
            this.sounds.playFireKiBlast();
            const spawnKiBlast = playerUpdates.spawnKiBlast;
            // @ts-ignore
            new KiBlast(this.objects, spawnKiBlast.x, spawnKiBlast.y, spawnKiBlast.direction, spawnKiBlast.owner, spawnKiBlast.damage);
        }

        if (npcUpdates.dealDamage) {
            const playerPolygon = new Polygon(this.objects[1].getDimensions());
            const npcPolygon = new Polygon(this.objects[2].getDimensions());
            if (isRectsIntersect(playerPolygon, npcPolygon)) {
                this.objects[1].updateFromEnvironment(npcUpdates);
                this.sounds.playAttackSound();
            }
        }
        const player = this.objects[1];
        const npc = this.objects[2];
        const playerPolygon = new Polygon(player.getDimensions());
        const npcPolygon = new Polygon(npc.getDimensions());

        // TO DO - Refactor
        for (let i=3; i < this.objects.length; i++) {
            const kiBlast = this.objects[i];
            const kiBlastPolygon = new Polygon(kiBlast.getDimensions());
            const owner = kiBlast.getOwner();
            if (isRectsIntersect(playerPolygon, kiBlastPolygon) && owner !== player) {
                player.updateFromEnvironment({dealDamage: kiBlast.getDamage()});
                kiBlast.removeSelf();
            }
            if (isRectsIntersect(npcPolygon, kiBlastPolygon) && owner !== npc) {
                npc.updateFromEnvironment({dealDamage: kiBlast.getDamage()});
                kiBlast.removeSelf();
            }
        }
    }
}
