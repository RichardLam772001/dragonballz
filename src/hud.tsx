// Drawing helpers for the in-battle HUD, in the same palette and fonts as the menus
// (see components/MenuScreen.scss).

export const HUD_COLORS = {
    navy900: "#0E1A38",
    navy800: "#14254A",
    navy500: "#3A5694",
    plate: "rgba(8, 14, 32, 0.78)",
    track: "#26324F",
    text: "#F3F6FF",
    textMuted: "#A9B8DC",
    gold: "#FFCB2E",
    orange: "#F5821F",
    red: "#E8473D",
    green: "#4CC96B",
    blue: "#3FA7F5",
    cyan: "#5CE1FF",
};

export const HUD_FONTS = {
    display: '"Dela Gothic One", "Arial Black", sans-serif',
    body: '"M PLUS Rounded 1c", "Trebuchet MS", sans-serif',
};

// Canvas only uses a web font once it's loaded; ask for them up front
if (typeof document !== "undefined" && (document as any).fonts?.load) {
    (document as any).fonts.load(`24px ${HUD_FONTS.display}`).catch(() => {});
    (document as any).fonts.load(`800 14px ${HUD_FONTS.body}`).catch(() => {});
}

export const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) => {
    const r = Math.max(0, Math.min(radius, width / 2, height / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
};

export const fillRoundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number, color: string) => {
    if (width <= 0 || height <= 0) {
        return;
    }
    ctx.fillStyle = color;
    roundRect(ctx, x, y, width, height, radius);
    ctx.fill();
};

// A rounded bar: track, then the fill from the left. `fraction` is 0..1.
export const drawBar = (ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
                        fraction: number, color: string, track = HUD_COLORS.track) => {
    fillRoundRect(ctx, x, y, width, height, height / 2, track);
    const filled = width * Math.max(0, Math.min(1, fraction));
    if (filled > 0) {
        ctx.save();
        roundRect(ctx, x, y, width, height, height / 2);
        ctx.clip();
        ctx.fillStyle = color;
        ctx.fillRect(x, y, filled, height);
        // Soft highlight along the top third so the bar doesn't read as flat paint
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.fillRect(x, y, filled, Math.max(1, height / 3));
        ctx.restore();
    }
};

interface TextOptions {
    size: number;
    font?: "display" | "body";
    weight?: number;
    color?: string;
    stroke?: number;             // outline width in px, drawn in navy
    align?: "left" | "right" | "center";
    baseline?: "top" | "middle" | "alphabetic" | "bottom";
}

export const drawText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, options: TextOptions) => {
    const { size, font = "body", weight = font === "display" ? 400 : 800, color = HUD_COLORS.text,
            stroke = 0, align = "center", baseline = "middle" } = options;
    ctx.save();
    ctx.font = `${weight} ${size}px ${HUD_FONTS[font]}`;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    if (stroke > 0) {
        ctx.lineJoin = "round";
        ctx.lineWidth = stroke;
        ctx.strokeStyle = HUD_COLORS.navy900;
        ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
};

export const formatClock = (seconds: number) => {
    const whole = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
