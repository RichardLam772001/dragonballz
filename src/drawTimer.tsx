// @ts-ignore
import { GAME_SETTINGS } from "./GameSettings.tsx";
// @ts-ignore
import { HUD_COLORS, drawBar, drawText, fillRoundRect, formatClock } from "./hud.tsx";

const WIDTH = 132;
const HEIGHT = 46;
const TOP = 12;
const WARNING_SECONDS = 10;

// Battle countdown: a clock pill at the top centre with a thin bar draining underneath.
// `timer` is in frames; negative means the battle has no time limit.
export const drawTimer = (ctx, timer, maxTimer) => {
    if (timer < 0 || maxTimer <= 0) {
        return;
    }
    const seconds = timer / 60;
    const warning = seconds <= WARNING_SECONDS;
    const x = GAME_SETTINGS.screen.width / 2 - WIDTH / 2;

    fillRoundRect(ctx, x, TOP, WIDTH, HEIGHT, 12, HUD_COLORS.plate);
    drawText(ctx, formatClock(seconds), x + WIDTH / 2, TOP + 19, {
        size: 24,
        font: "display",
        color: warning ? HUD_COLORS.red : HUD_COLORS.text,
    });
    drawBar(ctx, x + 12, TOP + HEIGHT - 11, WIDTH - 24, 4, timer / maxTimer, warning ? HUD_COLORS.red : HUD_COLORS.gold);
}
