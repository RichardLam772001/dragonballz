// @ts-ignore
import { Background } from "./Background.tsx";
// @ts-ignore
import { Character } from "./player/Character.tsx";
// @ts-ignore
import { KiBlast } from "./KiBlast.tsx";
// @ts-ignore
import { KiWave } from "./KiWave.tsx";
// @ts-ignore
import { Explosions } from "./Explosions.tsx";

export class Objects {

    background: Background;
    player: Character;
    npcs: Character[];
    kiBlasts: (KiBlast | KiWave)[];
    explosions: Explosions[];

    constructor(background, player) {
        this.background = background;
        this.player = player;
        this.npcs = [];
        this.kiBlasts = [];
        this.explosions = [];
    }
    addNPC(npc) {
        this.npcs.push(npc);
    }
    getPlayer() {
        return this.player;
    }
    getBackground() {
        return this.background;
    }
    getCharacters(): Character[] {
        return [this.player, ...this.npcs];
    }
    getNPCs() {
        return this.npcs;
    }
    addKiBlast(kiBlast: KiBlast) {
        this.kiBlasts.push(kiBlast);
    }
    addExplosion(explosions: Explosions) {
        this.explosions.push(explosions);
    }
    removeKiBlast(kiBlast: KiBlast) {
        const kiBlastIndex = this.kiBlasts.indexOf(kiBlast);
        if (kiBlastIndex >= 0) {
            this.kiBlasts.splice(kiBlastIndex, 1);
        }
    }
    removeExplosion(explosion: Explosions) {
        const explosionsIndex = this.explosions.indexOf(explosion);
        if (explosionsIndex >= 0) {
            this.explosions.splice(explosionsIndex, 1);
        }
    }
    getKiBlasts(): KiBlast[] {
        return this.kiBlasts;
    }
    getAll() {
        return [this.background, this.player, ...this.npcs, ...this.kiBlasts, ...this.explosions];
    }
}
