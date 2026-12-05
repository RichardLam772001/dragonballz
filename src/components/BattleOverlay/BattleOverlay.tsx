import React, { useEffect, useRef, useSyncExternalStore } from "react";
import "./BattleOverlay.scss";
// @ts-ignore
import { gameLoop } from "../../gameLoop.tsx";

export interface BattleEnd {
    title: string;
    detail: string;
    tone: "win" | "lose" | "neutral";
}

interface BattleOverlayProps {
    battleEnd: BattleEnd | null;
    setBattleEnd: (result: BattleEnd | null) => void;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
}

const useGameLoop = <T,>(read: () => T) => useSyncExternalStore(
    (listener: () => void) => gameLoop.subscribe(listener),
    read,
);

// Sits on top of the arena: the pause menu (Escape) and the end-of-battle card
export const BattleOverlay: React.FC<BattleOverlayProps> = ({ battleEnd, setBattleEnd, setCurrentMenu }) => {
    const paused = useGameLoop(() => gameLoop.paused);
    const replaying = useGameLoop(() => gameLoop.replaying);
    const firstButton = useRef<HTMLButtonElement>(null);

    const leave = () => {
        const menu = gameLoop.returnMenu;
        gameLoop.stop();
        setBattleEnd(null);
        setCurrentMenu(menu);
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            // During a knockout replay, Escape / Space / Enter skip it instead of pausing
            if (gameLoop.replaying && !gameLoop.paused) {
                if (event.key === "Escape" || event.key === " " || event.key === "Enter") {
                    event.preventDefault();
                    gameLoop.replay.skip();
                }
                return;
            }
            if (event.key !== "Escape" || battleEnd) {
                return;
            }
            event.preventDefault();
            gameLoop.setPaused(!gameLoop.paused);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [battleEnd]);

    // Move focus to the card so Enter/Space work without reaching for the mouse
    useEffect(() => {
        if (paused || battleEnd) {
            firstButton.current?.focus();
        }
    }, [paused, battleEnd]);

    if (battleEnd) {
        return (
            <div className="battle-overlay ended">
                <section className={`battle-card ${battleEnd.tone}`} role="dialog" aria-labelledby="battle-card-title">
                    <h2 id="battle-card-title" className="battle-card-title">{battleEnd.title}</h2>
                    <p className="battle-card-detail">{battleEnd.detail}</p>
                    <button ref={firstButton} type="button" className="battle-button primary" onClick={leave}>Continue</button>
                </section>
            </div>
        );
    }
    if (paused) {
        return (
            <div className="battle-overlay paused">
                <section className="battle-card neutral" role="dialog" aria-labelledby="battle-card-title">
                    <h2 id="battle-card-title" className="battle-card-title">Paused</h2>
                    <p className="battle-card-detail">Quitting ends this fight.</p>
                    <div className="battle-card-actions">
                        <button ref={firstButton} type="button" className="battle-button primary" onClick={() => gameLoop.setPaused(false)}>
                            Resume
                        </button>
                        <button type="button" className="battle-button" onClick={leave}>Quit to menu</button>
                    </div>
                </section>
            </div>
        );
    }
    // The replay draws its own "Space to skip" on the canvas
    if (replaying) {
        return null;
    }
    return (
        <button type="button" className="pause-hint" onClick={() => gameLoop.setPaused(true)} aria-label="Pause">
            <kbd>Esc</kbd> Pause
        </button>
    );
};
