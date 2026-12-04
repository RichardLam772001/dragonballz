import React, { useState } from "react";
import "./ProtectTheNexusMenu.scss";
// @ts-ignore
import { Chevron } from "../MenuScreen.tsx";
// @ts-ignore
import { fighterName } from "../StoryModeMenu/fighterNames.tsx";
// @ts-ignore
import { getProfilePicPath } from "../../Utils.tsx";
import { statsJson } from "../../player/stats.tsx";
// @ts-ignore
import { Background } from '../.././Background.tsx';
// @ts-ignore
import { Camera } from '../.././Camera.tsx';
// @ts-ignore
import { Controls } from '../.././Controls.tsx';
// @ts-ignore
import { SoundsHandler } from '../.././SoundsHandler.tsx';
// @ts-ignore
import { gameLoop } from "../../gameLoop.tsx";
// @ts-ignore
import { NexusBattle } from "./NexusBattle.tsx";
// @ts-ignore
import { NEXUS_BATTLE, NexusBattleConfig, NexusWave, NexusFighter } from "./nexusBattleConfig.tsx";

interface ProtectTheNexusMenuProps {
    visible: boolean;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
    setBattleEnd: (result: any) => void;
}

const ROLE_LABELS: Record<string, string> = {
    attacker: "Attack",
    defender: "Defend",
    hunter: "Hunt",
};

const formatSeconds = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const WaveLane: React.FC<{ label: string; side: "you" | "opponent"; waves: NexusWave[]; you?: number }> =
    ({ label, side, waves, you }) => (
    <section className={`wave-lane ${side}`} aria-label={label}>
        <h3 className="roster-heading">{label}</h3>
        <ol className="waves">
            {waves.map((wave, waveIndex) => (
                <li className="wave" key={waveIndex}>
                    <p className="wave-header">
                        <span className="wave-time">{wave.atSeconds === 0 ? "Start" : formatSeconds(wave.atSeconds)}</span>
                        <span className="wave-title" title={wave.title}>{wave.title}</span>
                    </p>
                    <ul className="wave-fighters">
                        {wave.fighters.map((fighter: NexusFighter, index: number) => {
                            const isYou = side === "you" && waveIndex === 0 && index === you;
                            const role = ROLE_LABELS[fighter.role ?? "attacker"];
                            const name = fighterName(fighter.name);
                            return (
                                <li key={index} className={isYou ? "portrait you selected" : `portrait ${side}`}
                                    title={isYou ? `${name} (you)` : `${name}, ${role.toLowerCase()}`}>
                                    <img src={getProfilePicPath(statsJson[fighter.name].image)} alt={name}/>
                                    <span className={isYou ? "you-tag" : "role-tag"}>{isYou ? "You" : role}</span>
                                </li>
                            );
                        })}
                    </ul>
                </li>
            ))}
        </ol>
    </section>
);

export const ProtectTheNexusMenu: React.FC<ProtectTheNexusMenuProps> = ({ visible, setCurrentMenu, setBattleEnd }) => {
    const battle = NEXUS_BATTLE;
    const starters = battle.allies[0].fighters;
    const [you, setYou] = useState(battle.playerIndex);

    // The line-up lives in nexusBattleConfig.tsx
    const startFight = () => {
        setCurrentMenu("");
        startBattle({...battle, playerIndex: you}, setBattleEnd);
    };

    return (visible ?
        <div id="protectTheNexusMenu" className="menu-screen">
            <div className="briefing">
                <div className="briefing-content">
                    <button type="button" className="back-button" onClick={() => setCurrentMenu("mainMenu")}>
                        <Chevron left/> Main menu
                    </button>

                    <header className="mode-header">
                        <h1 className="mode-name">Protect the Nexus</h1>
                        <p className="tagline">{battle.tagline}</p>
                    </header>

                    <section className="rules">
                        <h2>How it works</h2>
                        <ol>
                            <li>Fallen fighters respawn at their nexus while it stands.</li>
                            <li>Punch the enemy nexus to destroy it. Their fighters stop respawning.</li>
                            <li>Then defeat everyone left to win. They can do the same to you.</li>
                        </ol>
                    </section>

                    <section className="pick">
                        <h2 className="roster-heading">
                            Play as <span className="roster-hint">{fighterName(starters[you].name)}</span>
                        </h2>
                        <ul className="roster">
                            {starters.map((fighter, index) => (
                                <li key={index}>
                                    <button type="button"
                                        className={index === you ? "portrait you selected" : "portrait you"}
                                        onClick={() => setYou(index)}
                                        aria-pressed={index === you}
                                        title={fighterName(fighter.name)}>
                                        <img src={getProfilePicPath(statsJson[fighter.name].image)} alt={fighterName(fighter.name)}/>
                                        {index === you ? <span className="you-tag">You</span> : null}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <button type="button" className="fight-button" onClick={startFight}>Fight</button>
                </div>
            </div>

            <div className="showdown">
                <div className="thumbnail">
                    <img src={`${process.env.PUBLIC_URL}/sprites/backgrounds/${battle.background}.png`} alt=""/>
                    <h2 className="title-card">{battle.title}</h2>
                </div>
                <div className="timeline">
                    <WaveLane label="Your waves" side="you" waves={battle.allies} you={you}/>
                    <WaveLane label="Enemy waves" side="opponent" waves={battle.opponents}/>
                </div>
            </div>
        </div>
    : null);
}

const startBattle = (config: NexusBattleConfig, setBattleEnd: (result: any) => void) => {
    const canvas = document.getElementById("canvas");
    // @ts-ignore
    const ctx = canvas.getContext("2d");
    const camera = new Camera(ctx, -1);
    const controls = new Controls();
    const background = new Background(0, 0, config.background);
    const battle = new NexusBattle(config, background, new SoundsHandler().getInstance());
    battle.player.isPlayer = true;
    setBattleEnd(null);

    let ended = false;
    const step = () => {
        battle.update(controls.getActions());
        camera.update(battle.player, battle.objects.getBackground());
        if (battle.result && !ended) {
            ended = true;
            setBattleEnd(battle.result === "victory"
                ? {title: "Victory", detail: "Their nexus is gone and every fighter is down.", tone: "win"}
                : {title: "Defeat", detail: "Your nexus fell and your team was wiped out.", tone: "lose"});
        }
    };
    const draw = () => {
        camera.drawScene(battle.objects, -1);
        battle.drawOverlay(ctx);
    };
    gameLoop.start(step, draw, "protectTheNexusMenu");
}
