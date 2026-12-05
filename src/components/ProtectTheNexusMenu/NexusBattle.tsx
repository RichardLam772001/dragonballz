// @ts-ignore
import { Objects } from "../../Objects.tsx";
// @ts-ignore
import { Character, Team } from "../../player/Character.tsx";
// @ts-ignore
import { NPC } from "../../player/NPC.tsx";
// @ts-ignore
import { resolveAISettings, AIConfig } from "../../AISettings.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../../GameSettings.tsx";
// @ts-ignore
import { Nexus } from "./Nexus.tsx";
// @ts-ignore
import { NexusAI } from "./NexusAI.tsx";
// @ts-ignore
import { NexusHealthDisplays } from "./NexusHealthDisplays.tsx";
// @ts-ignore
import { NexusBattleConfig, NexusWave } from "./nexusBattleConfig.tsx";
// @ts-ignore
import { HUD_COLORS, drawText, fillRoundRect, formatClock } from "../../hud.tsx";

const FPS = 60;
const SIZE = GAME_SETTINGS.character.defaultSize;
const DEFAULT_HEALTH = GAME_SETTINGS.character.defaultHealth;

export type NexusResult = "victory" | "defeat" | null;

interface PendingWave {
    team: Team;
    wave: NexusWave;
    number: number;
    atFrame: number;
}

// One Protect the Nexus match: spawns waves, runs the AI and decides who won.
// Rendering-free so it can run in tests; ProtectTheNexusMenu drives it every frame.
export class NexusBattle {

    config: NexusBattleConfig;
    objects: Objects;
    player: Character;
    npcs: NPC[] = [];
    nexusOne: Nexus;
    nexusTwo: Nexus;
    frame = 0;
    result: NexusResult = null;
    pendingWaves: PendingWave[];
    defenderCount = new Map<Team, number>();
    banner: {text: string; color: string; frames: number} | null = null;
    healthDisplays: NexusHealthDisplays;

    constructor(config: NexusBattleConfig, background: any, sounds: any) {
        this.config = config;
        const you = config.allies[0].fighters[config.playerIndex];
        this.player = new Character(100, 300, SIZE, SIZE, sounds, Team.One, you.name, you.health ?? DEFAULT_HEALTH, you.maxTransformations);
        this.objects = new Objects(background, this.player);

        const width = background.getDimensions()[2];
        const nexusSize = GAME_SETTINGS.nexus.size;
        this.nexusOne = new Nexus(0, 250, Team.One, this.objects);
        this.nexusTwo = new Nexus(width - nexusSize, 250, Team.Two, this.objects);
        this.objects.addNexus(this.nexusOne);
        this.objects.addNexus(this.nexusTwo);
        this.healthDisplays = new NexusHealthDisplays(this.nexusOne, this.nexusTwo);

        const pending = (team: Team, waves: NexusWave[]) =>
            waves.map((wave, i) => ({team, wave, number: i + 1, atFrame: Math.round(wave.atSeconds * FPS)}));
        this.pendingWaves = [...pending(Team.One, config.allies), ...pending(Team.Two, config.opponents)]
            .sort((a, b) => a.atFrame - b.atFrame);
        this.spawnDueWaves();
    }

    update(playerActions: any) {
        this.frame++;
        this.player.update(playerActions, this.objects);
        // Destroyed nexuses stop healing and reviving
        this.objects.getNexuses().forEach(nexus => nexus.update());

        if (!this.result) {
            this.spawnDueWaves();
            this.npcs.forEach(npc => npc.update());
        }
        else {
            // The match is over, but bodies still finish evaporating
            this.npcs.forEach(npc => npc.npc.updateVanish());
        }
        [...this.objects.getKiBlasts()].forEach(projectile => projectile.update());

        if (!this.result) {
            this.announceFallenNexuses();
            this.result = this.checkResult();
            if (this.result) {
                this.announce(this.result === "victory" ? "VICTORY" : "DEFEAT", this.result === "victory" ? HUD_COLORS.gold : HUD_COLORS.red, Infinity);
            }
        }
        if (this.banner && this.banner.frames !== Infinity) {
            this.banner.frames--;
            if (this.banner.frames <= 0) {
                this.banner = null;
            }
        }
    }

    // Losing your nexus only stops your team from respawning (and from getting reinforcements).
    // A team loses once its nexus is gone and every one of its fighters is down.
    checkResult(): NexusResult {
        if (this.isWipedOut(Team.Two)) {
            return "victory";
        }
        if (this.isWipedOut(Team.One)) {
            return "defeat";
        }
        return null;
    }

    isWipedOut(team: Team) {
        const nexus = team === Team.One ? this.nexusOne : this.nexusTwo;
        return nexus.isDestroyed()
            && this.objects.getCharacters().every((c: Character) => c.getTeam() !== team || c.stats.health <= 0);
    }

    fallenAnnounced = new Set<Nexus>();
    announceFallenNexuses() {
        for (const nexus of [this.nexusOne, this.nexusTwo]) {
            if (nexus.isDestroyed() && !this.fallenAnnounced.has(nexus)) {
                this.fallenAnnounced.add(nexus);
                // Reinforcements arrive at their nexus, so no nexus means no more waves
                this.pendingWaves = this.pendingWaves.filter(wave => wave.team !== nexus.getTeam());
                const ours = nexus === this.nexusOne;
                this.announce(
                    ours ? "Our nexus has fallen! No more respawns" : "Enemy nexus destroyed! Finish them off",
                    ours ? HUD_COLORS.red : HUD_COLORS.gold,
                    GAME_SETTINGS.nexus.bannerFrames,
                );
            }
        }
    }

    spawnDueWaves() {
        while (this.pendingWaves.length > 0 && this.pendingWaves[0].atFrame <= this.frame) {
            const {team, wave, number} = this.pendingWaves.shift();
            this.spawnWave(team, wave, number);
        }
    }

    spawnWave(team: Team, wave: NexusWave, number: number) {
        const isAlly = team === Team.One;
        const nexus = isAlly ? this.nexusOne : this.nexusTwo;
        const teamAi: AIConfig = isAlly ? this.config.allyAi : this.config.opponentAi;
        const x = isAlly ? nexus.x + nexus.width + 20 : nexus.x - SIZE - 20;

        wave.fighters.forEach((fighter, i) => {
            if (isAlly && number === 1 && i === this.config.playerIndex) {
                return;
            }
            const y = 80 + 90 * i;
            const npc = new NPC(x, y, team, fighter.name, this.objects, fighter.health ?? DEFAULT_HEALTH, fighter.maxTransformations);
            const role = fighter.role ?? "attacker";
            let postIndex = 0;
            if (role === "defender") {
                postIndex = this.defenderCount.get(team) ?? 0;
                this.defenderCount.set(team, postIndex + 1);
            }
            npc.ai = new NexusAI(this.objects, npc.npc, {role, postIndex, aiSettings: resolveAISettings(teamAi, fighter.ai)});
            this.npcs.push(npc);
        });

        // The starting line-ups don't need an announcement
        if (wave.atSeconds > 0) {
            const label = isAlly ? wave.title : `Wave ${number}: ${wave.title}`;
            this.announce(label, isAlly ? HUD_COLORS.gold : HUD_COLORS.red, GAME_SETTINGS.nexus.bannerFrames);
        }
    }

    announce(text: string, color: string, frames: number) {
        this.banner = {text, color, frames};
    }

    nextEnemyWave(): PendingWave | null {
        return this.pendingWaves.find(wave => wave.team === Team.Two) ?? null;
    }

    // Drawn on top of everything, in screen coordinates
    drawOverlay(ctx: any) {
        this.healthDisplays.draw(ctx);
        const centerX = GAME_SETTINGS.screen.width / 2;

        // Countdown to the next enemy wave, as a pill at the top centre
        const next = this.nextEnemyWave();
        if (next && !this.result) {
            const width = 220;
            fillRoundRect(ctx, centerX - width / 2, 14, width, 36, 12, HUD_COLORS.plate);
            drawText(ctx, "Next enemy wave", centerX - 30, 32, {size: 13, color: HUD_COLORS.textMuted});
            drawText(ctx, formatClock((next.atFrame - this.frame) / FPS), centerX + 68, 32, {size: 18, font: "display", color: HUD_COLORS.red});
        }
        // Wave and nexus announcements. The result itself is shown by the end-of-battle card.
        if (this.banner && !this.result) {
            drawText(ctx, this.banner.text, centerX, 104, {size: 34, font: "display", color: this.banner.color, stroke: 9});
        }
    }
}
