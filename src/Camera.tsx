// @ts-ignore
import { isRectsIntersect, Polygon } from "./Utils.tsx";
// @ts-ignore
import { drawTimer } from "./drawTimer.tsx";
// @ts-ignore
import { GAME_SETTINGS } from "./GameSettings.tsx";

export class Camera {
    ctx: HTMLElement | null;
    x: number;
    y: number;
    width: number;
    height: number;
    maxTimer: number;
    recorder: any = null;        // SceneRecorder (replay.tsx) when knockout replays are on
    constructor(ctx, timer) {
        this.ctx = ctx;
        this.x = 0;
        this.y = 0;
        this.width = GAME_SETTINGS.screen.width;
        this.height = GAME_SETTINGS.screen.height;
        this.maxTimer = timer;
    }
    update(player, background) {
        // Tracks player
        const [x, y] = player.getDimensions();
        this.x = x - (this.width / 2);
        this.y = y - (this.height / 2);

        const [bounds_x, bounds_y, bounds_x2, bounds_y2] = background.getBounds();
        if (this.x < bounds_x) {
            this.x = bounds_x;
        }
        else if (this.x + this.width > bounds_x2) {
            this.x = bounds_x2 - this.width;
        }
        if (this.y < bounds_y) {
            this.y = bounds_y;
        }
        else if (this.y + this.height > bounds_y2) {
            this.y = bounds_y2 - this.height;
        }
    }
    drawScene(objects, timer) {
        // When recording for replays, draw the whole arena (the canvas simply clips what's
        // offscreen) so a knockout anywhere can be replayed. Otherwise skip offscreen objects.
        const recording = this.recorder != null;
        const target = recording ? this.recorder.beginFrame(this.x, this.y) : this.ctx;
        const cameraPolygon = new Polygon(this.x, this.y, this.width, this.height);
        for (const obj of objects.getAll()) {
            const [x, y] = obj.getDimensions();
            if (recording || isRectsIntersect(cameraPolygon, new Polygon(obj.getDimensions()))) {
                obj.draw(target, [x - this.x, y - this.y, {cameraX: this.x, cameraY: this.y}]);
            }
        }
        if (recording) {
            this.recorder.endFrame(objects.getCharacters());
        }
        // Draw Timer
        drawTimer(this.ctx, timer, this.maxTimer);
    }
}
