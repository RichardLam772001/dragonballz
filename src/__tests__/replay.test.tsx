// @ts-ignore
import { KnockoutReplay, SceneRecorder } from "../replay.tsx";
// @ts-ignore
import { gameLoop } from "../gameLoop.tsx";
// @ts-ignore
import { loadSettings, saveSettings, DEFAULT_SETTINGS } from "../settings.tsx";

// A canvas context that accepts any call and remembers what was called
const fakeContext = () => {
    const calls: string[] = [];
    const ctx: any = new Proxy({}, {
        get: (target: any, prop: string) => {
            if (prop in target) {
                return target[prop];
            }
            if (prop === "calls") {
                return calls;
            }
            if (prop === "measureText") {
                return () => ({width: 50});
            }
            if (prop.startsWith("create")) {
                return () => ({addColorStop: () => {}});
            }
            return (..._args: any[]) => { calls.push(prop); };
        },
        set: (target: any, prop: string, value: any) => { target[prop] = value; return true; },
    });
    return ctx;
};

const fighter = (name: string, team = 1) => ({
    name,
    team,
    stats: {health: 100},
    getDimensions: () => [500, 300, 54, 54],
});

const arena = (characters: any[]) => ({
    getCharacters: () => characters,
    getBackground: () => ({getBounds: () => [0, 0, 3000, 750]}),
});

// One game frame: something gets drawn through the recorder, then the replay watches
const playFrame = (replay: any) => {
    const draw = replay.recorder.beginFrame(0, 0);
    draw.fillRect(0, 0, 10, 10);
    replay.recorder.endFrame(replay["objects"].getCharacters());
    replay.watch();
};

const playUntilReplayStarts = (replay: any, limit = 100) => {
    for (let i = 0; i < limit && !replay.isPlaying; i++) {
        playFrame(replay);
    }
};

const playReplayToEnd = (replay: any) => {
    let frames = 0;
    while (replay.isPlaying && frames < 5000) {
        replay.drawPlayback();
        frames++;
    }
    return frames;
};

describe("knockout replays", () => {
    test("the recorder draws to the real canvas and keeps a copy", () => {
        const ctx = fakeContext();
        const recorder = new SceneRecorder(ctx);
        const draw = recorder.beginFrame(10, 20);
        draw.fillStyle = "red";
        draw.fillRect(1, 2, 3, 4);
        recorder.endFrame([]);

        expect(ctx.calls).toContain("fillRect");
        expect(ctx.fillStyle).toBe("red");
        expect(recorder.frames[0].commands).toEqual([[1, "fillStyle", "red"], [0, "fillRect", [1, 2, 3, 4]]]);
        expect(recorder.frames[0].cameraX).toBe(10);
    });

    test("a knockout in a 3+ fighter battle replays, then lets the battle finish", () => {
        const victim = fighter("raditz", 1);
        const replay = new KnockoutReplay(fakeContext(), arena([fighter("goku", 0), fighter("piccolo", 0), victim]), true);
        for (let i = 0; i < 30; i++) {
            playFrame(replay);
        }

        victim.stats.health = 0;
        playFrame(replay);
        const finished = jest.fn();
        replay.whenIdle(finished);          // e.g. the end-of-battle card, asked after the knockout frame
        expect(replay.isPlaying).toBe(false);   // the fall plays out first...
        playUntilReplayStarts(replay);
        expect(replay.isPlaying).toBe(true);    // ...then the game freezes for the replay
        expect(finished).not.toHaveBeenCalled();

        const displayFrames = playReplayToEnd(replay);
        expect(displayFrames).toBeGreaterThan(54);      // slower than the 54 recorded frames
        expect(replay.isPlaying).toBe(false);
        expect(finished).toHaveBeenCalledTimes(1);
    });

    test("skipping ends the replay straight away", () => {
        const victim = fighter("raditz", 1);
        const replay = new KnockoutReplay(fakeContext(), arena([fighter("goku", 0), fighter("piccolo", 0), victim]), true);
        playFrame(replay);
        victim.stats.health = 0;
        playUntilReplayStarts(replay);
        replay.drawPlayback();
        replay.skip();
        expect(replay.isPlaying).toBe(false);
    });

    test("no replay in a one-on-one, or when turned off", () => {
        for (const [characters, enabled] of [[2, true], [3, false]] as const) {
            const victim = fighter("raditz", 1);
            const others = Array.from({length: characters - 1}, (_, i) => fighter(`ally${i}`, 0));
            const replay = new KnockoutReplay(fakeContext(), arena([...others, victim]), enabled);
            playFrame(replay);
            victim.stats.health = 0;
            playUntilReplayStarts(replay);
            expect(replay.isPlaying).toBe(false);

            const finished = jest.fn();
            replay.whenIdle(finished);
            expect(finished).toHaveBeenCalledTimes(1);
        }
    });

    test("the game doesn't advance while a replay plays", () => {
        let nextFrame: Function = () => {};
        jest.spyOn(window, "requestAnimationFrame").mockImplementation((callback: any) => { nextFrame = callback; return 0; });
        const replay = {isPlaying: true, drawPlayback: jest.fn()};
        const step = jest.fn();
        const draw = jest.fn();

        gameLoop.start(step, draw, "storyModeMenu", replay);
        nextFrame();
        nextFrame();
        expect(step).not.toHaveBeenCalled();
        expect(draw).not.toHaveBeenCalled();
        expect(replay.drawPlayback).toHaveBeenCalledTimes(3);

        replay.isPlaying = false;
        nextFrame();
        expect(step).toHaveBeenCalledTimes(1);
        gameLoop.stop();
        (window.requestAnimationFrame as any).mockRestore();
    });
});

describe("settings", () => {
    beforeEach(() => window.localStorage.clear());

    test("knockout replays are on by default and the choice is remembered", () => {
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
        expect(loadSettings().knockoutReplays).toBe(true);
        saveSettings({...loadSettings(), knockoutReplays: false});
        expect(loadSettings().knockoutReplays).toBe(false);
    });

    test("unreadable saved settings fall back to the defaults", () => {
        window.localStorage.setItem("dragonballz.settings", "{not json");
        expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    });
});
