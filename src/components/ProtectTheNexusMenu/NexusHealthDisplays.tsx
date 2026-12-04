// @ts-ignore
import { Nexus } from "./Nexus.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "../../GameSettings.tsx";
// @ts-ignore
import { HUD_COLORS, drawBar, drawText, fillRoundRect } from "../../hud.tsx";

const WIDTH = 300;
const HEIGHT = 50;
const MARGIN = 14;
const BAR_HEIGHT = 10;

// Both nexuses' health, pinned to the top corners: yours on the left, theirs on the right
export class NexusHealthDisplays {

    nexus1: Nexus;
    nexus2: Nexus;

    constructor(nexus1, nexus2) {
        this.nexus1 = nexus1;
        this.nexus2 = nexus2;
    }
    draw(ctx: any) {
        this.drawPanel(ctx, this.nexus1, "Your nexus", HUD_COLORS.gold, MARGIN, "left");
        this.drawPanel(ctx, this.nexus2, "Enemy nexus", HUD_COLORS.red, GAME_SETTINGS.screen.width - MARGIN - WIDTH, "right");
    }
    drawPanel(ctx: any, nexus: Nexus, label: string, color: string, x: number, side: "left" | "right") {
        const destroyed = nexus.isDestroyed();
        const fraction = Math.max(0, nexus.health / nexus.maxHealth);
        const textX = side === "left" ? x + 14 : x + WIDTH - 14;

        fillRoundRect(ctx, x, MARGIN, WIDTH, HEIGHT, 12, HUD_COLORS.plate);
        drawText(ctx, label, textX, MARGIN + 15, {size: 13, color, align: side});
        const status = destroyed ? "Destroyed" : `${Math.ceil(fraction * 100)}%`;
        drawText(ctx, status, side === "left" ? x + WIDTH - 14 : x + 14, MARGIN + 15, {
            size: 13,
            color: destroyed ? HUD_COLORS.red : HUD_COLORS.textMuted,
            align: side === "left" ? "right" : "left",
        });
        // Theirs is anchored to the right edge, mirroring yours
        const barX = x + 14;
        const barWidth = WIDTH - 28;
        const barY = MARGIN + HEIGHT - BAR_HEIGHT - 10;
        if (side === "left") {
            drawBar(ctx, barX, barY, barWidth, BAR_HEIGHT, fraction, color);
        }
        else {
            ctx.save();
            ctx.translate(barX * 2 + barWidth, 0);
            ctx.scale(-1, 1);
            drawBar(ctx, barX, barY, barWidth, BAR_HEIGHT, fraction, color);
            ctx.restore();
        }
    }
}
