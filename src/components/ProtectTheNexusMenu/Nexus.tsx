// @ts-ignore
import { Objects } from "../../Objects.tsx";
// @ts-ignore
import { Team, State, Character } from "../../player/Character.tsx";
// @ts-ignore
import {getDistance} from "../../Utils.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../../GameSettings.tsx";
// @ts-ignore
import { HUD_COLORS, drawBar, fillRoundRect } from "../../hud.tsx";

export class Nexus {

    x: number;
    y: number;
    width: number;
    height: number;
    health: number;
    maxHealth: number;
    team: Team;
    objects: Objects;
    revivingCharacters: Character[];
    reviveFrames = new Map<Character, number>();   // frames left until each fallen teammate revives

    healTimer: number;
    pulse = 0;                   // frame counter for the glow, so it freezes when the game pauses

    // Counted in frames, not wall-clock time, so pausing the game pauses revives too
    readonly reviveDelay = Math.round(GAME_SETTINGS.nexus.reviveDelayMs / 1000 * 60);
    readonly healDelay = GAME_SETTINGS.nexus.healIntervalFrames;

    constructor(x, y, team, objects) {
        this.x = x;
        this.y = y;
        this.width = GAME_SETTINGS.nexus.size;
        this.height = GAME_SETTINGS.nexus.size;
        this.health = GAME_SETTINGS.nexus.health;
        this.maxHealth = GAME_SETTINGS.nexus.health;
        this.team = team;
        this.objects = objects;
        this.revivingCharacters = [];
        this.healTimer = 0;
    }
    update() {
        this.pulse++;
        for (const character of this.objects.getCharacters()) {
            // Revive dead teammates
            if (character.team === this.team && character.stats.health <= 0 && this.revivingCharacters.indexOf(character) < 0) {
                this.revivingCharacters.push(character);
                this.reviveFrames.set(character, this.reviveDelay);
            }
        }
        for (const [character, frames] of [...this.reviveFrames]) {
            if (frames <= 1) {
                this.reviveFrames.delete(character);
                this.reviveCharacter(character);
            }
            else {
                this.reviveFrames.set(character, frames - 1);
            }
        }
        // Heal teammates
        if (this.healTimer === this.healDelay) {
            for (const character of this.objects.getCharacters()) {
                if (character.getTeam() === this.team && getDistance(character.getCenter(), this.getCenter()) < GAME_SETTINGS.nexus.healRange) {
                    character.addHealth(GAME_SETTINGS.nexus.healAmount);
                }
            }
            this.healTimer = 0;
        }
        else {
            this.healTimer++;
        }
    }
    takeDamage(character) {
        this.health -= character.stats.attack / GAME_SETTINGS.nexus.punchDamageDivisor;
        if (this.health <= 0) {
            this.objects.removeNexus(this);
        }
    }
    isDestroyed() {
        return this.health <= 0;
    }
    reviveCharacter(character) {
        this.revivingCharacters.splice(this.revivingCharacters.indexOf(character), 1);
        // A revive that was already counting down when the nexus fell doesn't happen
        if (this.isDestroyed()) {
            return;
        }
        character.stats.health = GAME_SETTINGS.nexus.reviveHealth;
        character.vanishFrame = 0;
        character.state = State.standing;
        character.x = this.x;
        character.y = this.y;
    }
    getDimensions() {
        return [this.x, this.y, this.width, this.height];
    }
    getCenter() {
        return [this.x + this.width / 2, this.y + this.height / 2];
    }
    getTeam() {
        return this.team;
    }
    // A crystal in the team colour (gold for yours, red for theirs) with a slow glow
    draw(ctx: any, drawPos: any) {
        const [x, y] = drawPos;
        const color = this.team === Team.One ? HUD_COLORS.gold : HUD_COLORS.red;
        const centerX = x + this.width / 2;
        const glow = 0.35 + 0.15 * Math.sin(this.pulse / 20);

        ctx.save();
        // Glow on the ground
        const halo = ctx.createRadialGradient(centerX, y + this.height - 8, 4, centerX, y + this.height - 8, this.width * 0.7);
        halo.addColorStop(0, color);
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.globalAlpha = glow;
        ctx.fillStyle = halo;
        ctx.fillRect(x - this.width * 0.2, y + this.height * 0.4, this.width * 1.4, this.height * 0.7);
        ctx.globalAlpha = 1;

        // Six-sided crystal
        const top = y + 14;
        const bottom = y + this.height - 4;
        const half = this.width * 0.26;
        const shoulder = top + (bottom - top) * 0.22;
        const hip = top + (bottom - top) * 0.8;
        ctx.beginPath();
        ctx.moveTo(centerX, top);
        ctx.lineTo(centerX + half, shoulder);
        ctx.lineTo(centerX + half, hip);
        ctx.lineTo(centerX, bottom);
        ctx.lineTo(centerX - half, hip);
        ctx.lineTo(centerX - half, shoulder);
        ctx.closePath();
        const body = ctx.createLinearGradient(0, top, 0, bottom);
        body.addColorStop(0, "#FFFFFF");
        body.addColorStop(0.25, color);
        body.addColorStop(1, HUD_COLORS.navy800);
        ctx.fillStyle = body;
        ctx.fill();
        ctx.lineJoin = "round";
        ctx.lineWidth = 3;
        ctx.strokeStyle = HUD_COLORS.navy900;
        ctx.stroke();

        // Light facet down the left side
        ctx.beginPath();
        ctx.moveTo(centerX, top + 6);
        ctx.lineTo(centerX - half + 6, shoulder + 4);
        ctx.lineTo(centerX - half + 6, hip - 4);
        ctx.lineTo(centerX, bottom - 8);
        ctx.closePath();
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.fill();
        ctx.restore();

        // Health, styled like the fighters' bars
        const barWidth = 84;
        const barX = centerX - barWidth / 2;
        fillRoundRect(ctx, barX - 3, y - 10, barWidth + 6, 13, 5, HUD_COLORS.plate);
        drawBar(ctx, barX, y - 7, barWidth, 7, this.health / this.maxHealth, color);
    }
}