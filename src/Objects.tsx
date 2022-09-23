// @ts-ignore
import { Background } from "./Background.tsx";
// @ts-ignore
import { Character } from "./player/Character.tsx";
// @ts-ignore
import { KiBlast } from "./KiBlast.tsx";

export class Objects {

    background: Background;
    player: Character;
    npcs: Character[];
    kiBlasts: KiBlast[];

    constructor(background, player, npcs) {
        this.background = background;
        this.player = player;
        this.npcs = npcs;
        this.kiBlasts = [];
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
    removeKiBlast(kiBlast: KiBlast) {
        const kiBlastIndex = this.kiBlasts.indexOf(kiBlast);
        if (kiBlastIndex >= 0) {
            this.kiBlasts.splice(kiBlastIndex, 1);
        }
    }
    getKiBlasts(): KiBlast[] {
        return this.kiBlasts;
    }
    getAll() {
        return [this.background, this.player, ...this.npcs, ...this.kiBlasts];
    }
}
