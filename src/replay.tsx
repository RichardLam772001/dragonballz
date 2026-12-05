// Knockout replays: when a fighter goes down in a battle with 3+ fighters, the game freezes
// and the last couple of seconds play back zoomed in on them, in slow motion, framed like a
// TV replay. Toggled in Settings (settings.tsx).
//
// How it works: every frame the camera draws the world through a SceneRecorder, which
// passes each canvas call through to the real canvas and keeps a copy. Playback re-runs the
// saved calls for each frame under a zoom transform centred on the fallen fighter. Drawing is
// recorded for the whole arena, not just what's on screen, so offscreen knockouts replay too.

// @ts-ignore
import { GAME_SETTINGS } from "./GameSettings.tsx";
// @ts-ignore
import { HUD_COLORS, drawText, fillRoundRect } from "./hud.tsx";
// @ts-ignore
import { fighterName } from "./components/StoryModeMenu/fighterNames.tsx";

const FRAMES_BEFORE = 84;        // how much of the build-up to show (1.4s at 60fps)
const FRAMES_AFTER = 24;         // the game runs this long after the knockout so the fall is in the replay
const ZOOM = 2.1;
const ZOOM_IN_FRAMES = 30;       // display frames to ease in, and out again at the end
const SLOW = 0.5;                // playback speed for the build-up
const SLOWEST = 0.22;            // ...and around the knockout itself
const SLOWEST_WINDOW = 16;       // recorded frames either side of the knockout played at SLOWEST
const LETTERBOX = 44;

type Command = [0, string, any[]] | [1, string, any];   // 0: method call, 1: property set

interface RecordedFrame {
    commands: Command[];
    cameraX: number;
    cameraY: number;
    centers: Map<any, [number, number]>;    // each fighter's world-space centre this frame
}

export class SceneRecorder {

    frames: RecordedFrame[] = [];
    context: CanvasRenderingContext2D;
    private current: RecordedFrame | null = null;

    constructor(ctx: CanvasRenderingContext2D) {
        const wrappers = new Map<string, Function>();
        this.context = new Proxy(ctx, {
            get: (target: any, prop: string) => {
                const value = target[prop];
                if (typeof value !== "function") {
                    return value;
                }
                if (!wrappers.has(prop)) {
                    wrappers.set(prop, (...args: any[]) => {
                        this.current?.commands.push([0, prop, args]);
                        return value.apply(target, args);
                    });
                }
                return wrappers.get(prop);
            },
            set: (target: any, prop: string, value: any) => {
                this.current?.commands.push([1, prop, value]);
                target[prop] = value;
                return true;
            },
        });
    }
    // Returns the context to draw this frame's world through
    beginFrame(cameraX: number, cameraY: number) {
        this.current = {commands: [], cameraX, cameraY, centers: new Map()};
        return this.context;
    }
    endFrame(characters: any[]) {
        if (!this.current) {
            return;
        }
        for (const character of characters) {
            // Fully evaporated bodies are parked off the map; the replay keeps their last real spot
            if (character.isVanished?.()) {
                continue;
            }
            const [x, y, width, height] = character.getDimensions();
            this.current.centers.set(character, [x + width / 2, y + height / 2]);
        }
        this.frames.push(this.current);
        if (this.frames.length > FRAMES_BEFORE + FRAMES_AFTER) {
            this.frames.shift();
        }
        this.current = null;
    }
}

interface Playback {
    frames: RecordedFrame[];
    victim: any;
    knockoutIndex: number;
    position: number;            // fractional index into frames
    displayFrame: number;
    focus: [number, number] | null;
}

export class KnockoutReplay {

    recorder: SceneRecorder;
    enabled: boolean;
    private ctx: CanvasRenderingContext2D;
    private objects: any;
    private onChange: () => void;
    private frame = 0;
    private lastHealth = new Map<any, number>();
    private pending: {victim: any; triggerFrame: number}[] = [];
    private playback: Playback | null = null;
    private idleCallbacks: (() => void)[] = [];

    constructor(ctx: CanvasRenderingContext2D, objects: any, enabled: boolean, onChange: () => void = () => {}) {
        this.ctx = ctx;
        this.objects = objects;
        this.enabled = enabled;
        this.onChange = onChange;
        this.recorder = new SceneRecorder(ctx);
    }

    get isPlaying() {
        return this.playback !== null;
    }

    // Call once per game step, after everyone has moved
    watch() {
        this.frame++;
        const characters = this.objects.getCharacters();
        for (const character of characters) {
            const before = this.lastHealth.get(character) ?? character.stats.health;
            const knockedOut = before > 0 && character.stats.health <= 0;
            if (knockedOut && this.enabled && characters.length > 2 && !this.pending.some(p => p.victim === character)) {
                this.pending.push({victim: character, triggerFrame: this.frame + FRAMES_AFTER});
            }
            this.lastHealth.set(character, character.stats.health);
        }
        if (this.pending.length > 0 && this.frame >= this.pending[0].triggerFrame) {
            this.start(this.pending.shift().victim);
        }
    }

    // Runs `callback` once no replay is playing or waiting to play, e.g. to hold the
    // end-of-battle card until the final knockout has been shown
    whenIdle(callback: () => void) {
        if (!this.playback && this.pending.length === 0) {
            callback();
            return;
        }
        this.idleCallbacks.push(callback);
    }

    skip() {
        if (this.playback) {
            this.finish();
        }
    }

    private start(victim: any) {
        const frames = this.recorder.frames.slice();
        if (frames.length === 0 || !frames.some(frame => frame.centers.has(victim))) {
            this.finishIfIdle();
            return;
        }
        this.playback = {
            frames,
            victim,
            knockoutIndex: Math.max(0, frames.length - 1 - FRAMES_AFTER),
            position: 0,
            displayFrame: 0,
            focus: null,
        };
        this.onChange();
    }

    private finish() {
        this.playback = null;
        this.onChange();
        // Another knockout may have happened while this one was waiting to play
        if (this.pending.length > 0) {
            this.pending[0].triggerFrame = Math.min(this.pending[0].triggerFrame, this.frame);
        }
        this.finishIfIdle();
    }

    private finishIfIdle() {
        if (this.playback || this.pending.length > 0) {
            return;
        }
        const callbacks = this.idleCallbacks;
        this.idleCallbacks = [];
        callbacks.forEach(callback => callback());
    }

    // Draws the next frame of the replay. Called instead of the game's own step and draw.
    drawPlayback() {
        const playback = this.playback;
        if (!playback) {
            return;
        }
        const nearKnockout = Math.abs(playback.position - playback.knockoutIndex) < SLOWEST_WINDOW;
        const speed = nearKnockout ? SLOWEST : SLOW;
        const index = Math.floor(playback.position);
        if (index >= playback.frames.length) {
            this.finish();
            return;
        }
        const frame = playback.frames[index];
        playback.position += speed;
        playback.displayFrame++;

        const { width: W, height: H } = GAME_SETTINGS.screen;
        const framesLeft = (playback.frames.length - playback.position) / speed;
        const zoomIn = easeInOut(Math.min(1, playback.displayFrame / ZOOM_IN_FRAMES));
        const zoomOut = easeInOut(Math.min(1, framesLeft / ZOOM_IN_FRAMES));
        const amount = Math.min(zoomIn, zoomOut);
        const zoom = 1 + (ZOOM - 1) * amount;

        // Follow the fallen fighter, easing from wherever the camera was
        const center = frame.centers.get(playback.victim) ?? lastKnownCenter(playback, index);
        const target: [number, number] = center ?? [frame.cameraX + W / 2, frame.cameraY + H / 2];
        if (!playback.focus) {
            playback.focus = [frame.cameraX + W / 2, frame.cameraY + H / 2];
        }
        playback.focus[0] += (target[0] - playback.focus[0]) * 0.18;
        playback.focus[1] += (target[1] - playback.focus[1]) * 0.18;
        const [focusX, focusY] = this.clampToArena(playback.focus, zoom);

        const ctx: any = this.ctx;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = HUD_COLORS.navy900;
        ctx.fillRect(0, 0, W, H);
        ctx.setTransform(zoom, 0, 0, zoom, W / 2 - zoom * (focusX - frame.cameraX), H / 2 - zoom * (focusY - frame.cameraY));
        ctx.imageSmoothingEnabled = false;      // keep the pixel art crisp when zoomed
        for (const command of frame.commands) {
            if (command[0] === 0) {
                ctx[command[1]](...command[2]);
            }
            else {
                ctx[command[1]] = command[2];
            }
        }
        ctx.restore();

        this.drawChrome(playback, amount);
    }

    // Keep the zoomed view inside the arena so we never show past its edges
    private clampToArena([x, y]: [number, number], zoom: number): [number, number] {
        const { width: W, height: H } = GAME_SETTINGS.screen;
        const [left, top, right, bottom] = this.objects.getBackground().getBounds();
        const halfW = W / (2 * zoom);
        const halfH = H / (2 * zoom);
        return [
            Math.min(Math.max(x, left + halfW), Math.max(left + halfW, right - halfW)),
            Math.min(Math.max(y, top + halfH), Math.max(top + halfH, bottom - halfH)),
        ];
    }

    // TV framing: letterbox bars, a REPLAY badge, who went down, and how to skip
    private drawChrome(playback: Playback, amount: number) {
        const ctx: any = this.ctx;
        const { width: W, height: H } = GAME_SETTINGS.screen;
        const bar = Math.round(LETTERBOX * amount);

        ctx.save();
        const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
        vignette.addColorStop(0, "rgba(14, 26, 56, 0)");
        vignette.addColorStop(1, `rgba(14, 26, 56, ${0.55 * amount})`);
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = HUD_COLORS.navy900;
        ctx.fillRect(0, 0, W, bar);
        ctx.fillRect(0, H - bar, W, bar);
        ctx.restore();

        if (amount < 0.6) {
            return;
        }
        ctx.save();
        ctx.globalAlpha = Math.min(1, (amount - 0.6) / 0.3);

        // Blinking red dot + REPLAY, top left
        const blinkOn = Math.floor(playback.displayFrame / 24) % 2 === 0;
        fillRoundRect(ctx, 20, 8, 132, 28, 8, HUD_COLORS.red);
        ctx.fillStyle = blinkOn ? HUD_COLORS.text : "rgba(243, 246, 255, 0.35)";
        ctx.beginPath();
        ctx.arc(36, 22, 5, 0, Math.PI * 2);
        ctx.fill();
        drawText(ctx, "REPLAY", 96, 23, {size: 17, font: "display", color: HUD_COLORS.text});
        drawText(ctx, "Slow motion", W - 24, 23, {size: 13, color: HUD_COLORS.textMuted, align: "right"});

        // Who went down, bottom left, in their team's colour
        const victim = playback.victim;
        const name = fighterName(victim.name);
        const nameColor = victim.team === 0 ? HUD_COLORS.gold : HUD_COLORS.red;
        ctx.font = `800 18px "M PLUS Rounded 1c", "Trebuchet MS", sans-serif`;
        const nameWidth = ctx.measureText(name).width;
        drawText(ctx, name, 24, H - 22, {size: 18, color: nameColor, align: "left"});
        drawText(ctx, "is down", 24 + nameWidth + 8, H - 22, {size: 18, align: "left"});
        drawText(ctx, "Space to skip", W - 24, H - 22, {size: 13, color: HUD_COLORS.textMuted, align: "right"});
        ctx.restore();
    }
}

const easeInOut = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

const lastKnownCenter = (playback: Playback, index: number) => {
    for (let i = index; i >= 0; i--) {
        const center = playback.frames[i].centers.get(playback.victim);
        if (center) {
            return center;
        }
    }
    return null;
};
