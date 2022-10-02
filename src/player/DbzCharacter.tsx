// @ts-ignore
import { Sounds } from "../Sounds.tsx";
// @ts-ignore
import { Character } from "./Character.tsx";

export class DbzCharacter extends Character {
    constructor(x: number, y: number, width: number, height: number, sounds: Sounds, team, id: string) {
        super(x, y, width, height, sounds, team, id);
    }
}
