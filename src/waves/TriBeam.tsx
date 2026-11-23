// @ts-ignore
import { KiWave } from "../KiWave.tsx";
// @ts-ignore
import { Objects } from "../Objects.tsx";
// @ts-ignore
import { Character, Direction } from "../player/Character.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../GameSettings.tsx";

export class TriBeam extends KiWave {

    collidedCharacters: {pushBackTimer: number, character: Character}[];

    // Note: each tick in the game is 60fps
    readonly pushBackAmount = GAME_SETTINGS.projectiles.triBeamPushbackFrames;
    // Tri beam carries characters along instead of knocking them back, and never stops on a hit
    knocksBack = false;
    piercing = true;

    constructor(objects: Objects, x, y, direction, owner, damage: number, ownerSpecialAttack: number) {
        super(objects, x, y, direction, owner, damage, ownerSpecialAttack);
        this.speed = GAME_SETTINGS.projectiles.triBeamSpeed;
        const head = {
            x: x, y: y, width: 70, height: 60, baseWidth: 0,
            sprite: document.getElementById("super_yellow_ki_wave_head")
        };
        const body = {
            x: x, y: y, width: 10, height: 60, baseWidth: 10,
            sprite: document.getElementById("super_yellow_ki_wave_body")
        };
        const base = {
            x: x, y: y, width: 40, height: 60, baseWidth: 0,
            sprite: document.getElementById("super_yellow_ki_wave_base")
        };
        [this.kiWaveHead, this.kiWaveBody, this.kiWaveBase] = [head, body, base];
        this.collidedCharacters = [];
    }
    // @Override
    update() {
        super.update();
        if (this.destroyed) {
            return;
        }
        // Keep character collided on tri beam
        if (0 < this.kiWaveHead.x && this.kiWaveHead.x < this.objects.getBackground().getDimensions()[2] - this.kiWaveHead.width) {
            for (const obj of this.collidedCharacters) {
                if (obj.pushBackTimer < this.pushBackAmount) {
                    const character = obj.character;
                    if (this.direction === Direction.left) {
                        character.x = this.kiWaveHead.x - (character.width / 2);
                    }
                    // Right
                    else {
                        character.x = this.kiWaveHead.x + this.kiWaveHead.width - (character.width / 2);
                    }
                    character.y = this.kiWaveHead.y + this.kiWaveHead.height / 2 - (character.height / 2);
                    obj.pushBackTimer++;
                }
            }
        }
    }
    // @Override
    handleOnCollide(character: Character) {
        this.applyHit(character);
        this.collidedCharacters.push({pushBackTimer: 0, character: character});
    }
}