// The one running battle. Story mode and Protect the Nexus both run through this so the
// pause menu can freeze or quit either of them.

type Listener = () => void;

class GameLoop {
    private generation = 0;      // bumped on every start/stop so an old loop can't keep running
    private listeners = new Set<Listener>();
    running = false;
    paused = false;
    returnMenu = "mainMenu";     // where "Quit" goes

    // `step` then `draw` run once per frame while unpaused. Paused, neither runs: the canvas
    // keeps the last frame, and animations that advance inside draw() stay frozen too.
    start(step: () => void, draw: () => void, returnMenu: string) {
        const generation = ++this.generation;
        this.running = true;
        this.paused = false;
        this.returnMenu = returnMenu;
        const frame = () => {
            if (generation !== this.generation) {
                return;
            }
            requestAnimationFrame(frame);
            if (!this.paused) {
                step();
                draw();
            }
        };
        this.emit();
        frame();
    }
    stop() {
        this.generation++;
        this.running = false;
        this.paused = false;
        this.emit();
    }
    setPaused(paused: boolean) {
        if (!this.running || this.paused === paused) {
            return;
        }
        this.paused = paused;
        this.emit();
    }
    subscribe(listener: Listener) {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    }
    private emit() {
        this.listeners.forEach(listener => listener());
    }
}

export const gameLoop = new GameLoop();
