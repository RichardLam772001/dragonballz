// @ts-ignore
import { Sounds } from "../Sounds.tsx";
// @ts-ignore
import { Character } from "./Character.tsx";
import statsJson from "./stats.json";

const stats = statsJson;

export class DbzCharacter extends Character {
    constructor(x: number, y: number, width: number, height: number, sounds: Sounds) {
        super(x, y, width, height, sounds);
        super.image = document.getElementById("namek_ssj_goku");
    }
    setCharacter(id: string) {
        super.image = document.getElementById(id);
        super.setStats(stats[id]);
    }
}
