// @ts-ignore
import { Character, Team } from "./Character.tsx";
// @ts-ignore
import { SoundsHandler } from "../SoundsHandler.tsx";
// @ts-ignore
import { AI } from "../AI.tsx";
// @ts-ignore
import { Objects } from "../Objects.tsx";
// @ts-ignore
import { AISettings } from "../AISettings.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../GameSettings.tsx";

export class NPC {

    npc: Character;
    ai: AI | any;
    objects: Objects

    constructor(x, y, team: Team, character, objects, health, maxTransformations=1000, aiSettings?: AISettings) {
        this.npc = new Character(x, y, GAME_SETTINGS.character.defaultSize, GAME_SETTINGS.character.defaultSize, (new SoundsHandler()).getInstance(), team, character, health, maxTransformations);
        this.ai = new AI(objects, this.npc, aiSettings);
        this.objects = objects;
        this.objects.addNPC(this.npc);
    }
    update() {
        this.npc.update(this.ai.getActions(), this.objects);
    }
}