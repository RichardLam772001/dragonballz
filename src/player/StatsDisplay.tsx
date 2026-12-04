// @ts-ignore
import { HUD_COLORS, drawBar, fillRoundRect, roundRect } from "../hud.tsx";

// Health and energy bars over a fighter's head.
//
// Health stacks in layers of 100 like a fighting game: the top layer drains first and the
// colour tells you how many are left (blue 401-500, green 301-400, gold, orange, red 0-100).
// Energy works the same way with two layers (orange 0-100, cyan 101-200).

const HEALTH_LAYERS = [HUD_COLORS.track, HUD_COLORS.red, HUD_COLORS.orange, HUD_COLORS.gold, HUD_COLORS.green, HUD_COLORS.blue];
const ENERGY_LAYERS = [HUD_COLORS.track, HUD_COLORS.orange, HUD_COLORS.cyan];
const TEAM_COLORS = [HUD_COLORS.gold, HUD_COLORS.red];

const WIDTH = 84;
const HEALTH_HEIGHT = 7;
const ENERGY_HEIGHT = 4;
const GAP = 3;
const PADDING = 3;

// Which layer `value` is in and how full that layer is
const layerOf = (value: number, layers: string[]) => {
    if (value <= 0) {
        return {index: 0, fraction: 0};
    }
    const index = Math.min(layers.length - 1, Math.ceil(value / 100));
    return {index, fraction: Math.min(1, (value - (index - 1) * 100) / 100)};
};

export class StatsDisplay {

    // Recent damage shows as a pale chunk that drains after the real bar
    trailHealth = 0;

    draw(ctx, characterDimensions, health, energy, team = 0, isPlayer = false) {
        if (health <= 0) {
            this.trailHealth = 0;
            return;
        }
        const [charX, charY, charWidth] = characterDimensions;
        const x = Math.round(charX + charWidth / 2 - WIDTH / 2);
        const y = Math.round(charY - 22);

        // Backing plate, edged in the team colour
        const plateHeight = HEALTH_HEIGHT + GAP + ENERGY_HEIGHT + PADDING * 2;
        fillRoundRect(ctx, x - PADDING, y - PADDING, WIDTH + PADDING * 2, plateHeight, 5, HUD_COLORS.plate);
        ctx.save();
        ctx.globalAlpha = 0.8;
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = TEAM_COLORS[team] ?? HUD_COLORS.navy500;
        roundRect(ctx, x - PADDING, y - PADDING, WIDTH + PADDING * 2, plateHeight, 5);
        ctx.stroke();
        ctx.restore();

        this.drawHealth(ctx, x, y, health);
        const { index, fraction } = layerOf(energy, ENERGY_LAYERS);
        drawBar(ctx, x, y + HEALTH_HEIGHT + GAP, WIDTH, ENERGY_HEIGHT, fraction, ENERGY_LAYERS[index], ENERGY_LAYERS[Math.max(0, index - 1)]);

        if (isPlayer) {
            this.drawPlayerMarker(ctx, x + WIDTH / 2, y - PADDING - 4);
        }
    }
    drawHealth(ctx, x, y, health) {
        this.trailHealth = this.trailHealth < health
            ? health
            : this.trailHealth - Math.max(0.4, (this.trailHealth - health) * 0.05);

        const { index, fraction } = layerOf(health, HEALTH_LAYERS);
        const below = HEALTH_LAYERS[Math.max(0, index - 1)];
        drawBar(ctx, x, y, WIDTH, HEALTH_HEIGHT, 0, below, below);

        // Trail only within the current layer, so it never paints over the layer underneath
        const layerBase = (index - 1) * 100;
        const trailFraction = Math.min(1, Math.max(fraction, (this.trailHealth - layerBase) / 100));
        if (trailFraction > fraction) {
            ctx.save();
            roundRect(ctx, x, y, WIDTH, HEALTH_HEIGHT, HEALTH_HEIGHT / 2);
            ctx.clip();
            ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
            ctx.fillRect(x + WIDTH * fraction, y, WIDTH * (trailFraction - fraction), HEALTH_HEIGHT);
            ctx.restore();
        }
        drawBar(ctx, x, y, WIDTH, HEALTH_HEIGHT, fraction, HEALTH_LAYERS[index], "rgba(0, 0, 0, 0)");
    }
    // Small gold arrow so you can find yourself in a crowd
    drawPlayerMarker(ctx, centerX, bottomY) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(centerX - 6, bottomY - 7);
        ctx.lineTo(centerX + 6, bottomY - 7);
        ctx.lineTo(centerX, bottomY);
        ctx.closePath();
        ctx.lineJoin = "round";
        ctx.lineWidth = 3;
        ctx.strokeStyle = HUD_COLORS.navy900;
        ctx.stroke();
        ctx.fillStyle = HUD_COLORS.gold;
        ctx.fill();
        ctx.restore();
    }
}
