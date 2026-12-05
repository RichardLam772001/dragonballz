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
import { KnockoutReplay } from "../../replay.tsx";
// @ts-ignore
import { loadSettings } from "../../settings.tsx";
// @ts-ignore
import { NexusBattle } from "./NexusBattle.tsx";
// @ts-ignore
import { NEXUS_BATTLE, NexusBattleConfig, NexusWave, NexusFighter } from "./nexusBattleConfig.tsx";
// @ts-ignore
import { FighterPicker } from "./FighterPicker.tsx";
// @ts-ignore
import { usePersistentState } from "../../usePersistentState.tsx";
import {
    NexusLineup, LineupSide, MAX_PER_WAVE, loadLineup, saveLineup, clearSavedLineup, defaultLineup,
    addFighter, removeFighter, cycleRole,
// @ts-ignore
} from "./nexusLineup.tsx";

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

interface WaveLaneProps {
    label: string;
    side: "you" | "opponent";
    waves: NexusWave[];
    you?: number;
    editing: boolean;
    onAdd: (waveIndex: number) => void;
    onRemove: (waveIndex: number, index: number) => void;
    onCycleRole: (waveIndex: number, index: number) => void;
}

const WaveLane: React.FC<WaveLaneProps> = ({ label, side, waves, you, editing, onAdd, onRemove, onCycleRole }) => (
    <section className={`wave-lane ${side}`} aria-label={label}>
        <h3 className="roster-heading">{label}</h3>
        <ol className="waves">
            {waves.map((wave, waveIndex) => {
                // Your starting wave must keep someone for you to play as
                const lastStarter = side === "you" && waveIndex === 0 && wave.fighters.length <= 1;
                return (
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
                                        {isYou ? <span className="you-tag">You</span>
                                        : editing ?
                                            <button type="button" className="role-tag editable" onClick={() => onCycleRole(waveIndex, index)}
                                                aria-label={`${name}: ${role}. Change role`}>
                                                {role}
                                            </button>
                                        : <span className="role-tag">{role}</span>}
                                        {editing && !lastStarter ?
                                            <button type="button" className="remove-fighter" onClick={() => onRemove(waveIndex, index)}
                                                aria-label={`Remove ${name}`}>
                                                <svg viewBox="0 0 24 24" width="8" height="8" aria-hidden="true">
                                                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
                                                </svg>
                                            </button>
                                        : null}
                                    </li>
                                );
                            })}
                            {editing && wave.fighters.length < MAX_PER_WAVE ?
                                <li>
                                    <button type="button" className="add-fighter" onClick={() => onAdd(waveIndex)}
                                        aria-label={`Add a fighter to ${wave.title}`}>
                                        +
                                    </button>
                                </li>
                            : null}
                            {!editing && wave.fighters.length === 0 ? <li className="wave-empty">Nobody</li> : null}
                        </ul>
                    </li>
                );
            })}
        </ol>
    </section>
);

export const ProtectTheNexusMenu: React.FC<ProtectTheNexusMenuProps> = ({ visible, setCurrentMenu, setBattleEnd }) => {
    const battle = NEXUS_BATTLE;
    const [lineup, setLineup] = useState<NexusLineup>(loadLineup);
    const [editing, setEditing] = useState(false);
    const [adding, setAdding] = useState<{side: LineupSide; waveIndex: number} | null>(null);
    const starters = lineup.allies[0].fighters;
    const [playerIndex, setPlayerIndex] = usePersistentState("dragonballz.nexus.player", battle.playerIndex,
        value => Number.isInteger(value) && value >= 0);
    const you = Math.min(playerIndex, starters.length - 1);
    const isDefault = JSON.stringify(lineup) === JSON.stringify(defaultLineup());

    const update = (next: NexusLineup) => {
        setLineup(next);
        saveLineup(next);
    };
    const remove = (side: LineupSide, waveIndex: number, index: number) => {
        update(removeFighter(lineup, side, waveIndex, index));
        // Keep playing as the same fighter when someone before them in your wave leaves
        if (side === "allies" && waveIndex === 0 && index <= you) {
            setPlayerIndex(Math.max(0, index === you ? 0 : you - 1));
        }
    };
    const reset = () => {
        clearSavedLineup();
        setLineup(defaultLineup());
        setPlayerIndex(battle.playerIndex);
    };

    const startFight = () => {
        setCurrentMenu("");
        startBattle({...battle, ...lineup, playerIndex: you}, setBattleEnd);
    };

    const lane = (side: LineupSide) => ({
        editing,
        onAdd: (waveIndex: number) => setAdding({side, waveIndex}),
        onRemove: (waveIndex: number, index: number) => remove(side, waveIndex, index),
        onCycleRole: (waveIndex: number, index: number) => update(cycleRole(lineup, side, waveIndex, index)),
    });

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
                                        onClick={() => setPlayerIndex(index)}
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
                <div className={editing ? "timeline editing" : "timeline"}>
                    <div className="timeline-toolbar">
                        <p className="timeline-hint">
                            {editing
                                ? `Click a role to change it. Up to ${MAX_PER_WAVE} fighters per wave.`
                                : isDefault ? "Default line-up" : "Custom line-up"}
                        </p>
                        {editing ?
                            <button type="button" className="toolbar-button" onClick={reset} disabled={isDefault}>Reset to default</button>
                        : null}
                        <button type="button" className={editing ? "toolbar-button primary" : "toolbar-button"}
                            onClick={() => setEditing(!editing)} aria-pressed={editing}>
                            {editing ? "Done" : "Edit line-up"}
                        </button>
                    </div>
                    <WaveLane label="Your waves" side="you" waves={lineup.allies} you={you} {...lane("allies")}/>
                    <WaveLane label="Enemy waves" side="opponent" waves={lineup.opponents} {...lane("opponents")}/>
                </div>
            </div>

            {adding ?
                <FighterPicker
                    title={`Add to ${lineup[adding.side][adding.waveIndex].title}`}
                    onPick={name => {
                        update(addFighter(lineup, adding.side, adding.waveIndex, name));
                        setAdding(null);
                    }}
                    onClose={() => setAdding(null)}/>
            : null}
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

    const replay = new KnockoutReplay(ctx, battle.objects, loadSettings().knockoutReplays, () => gameLoop.notify());
    camera.recorder = replay.enabled ? replay.recorder : null;

    let resultPending = false;
    const step = () => {
        battle.update(controls.getActions());
        camera.update(battle.player, battle.objects.getBackground());
        replay.watch();
        if (battle.result && !resultPending) {
            resultPending = true;
            const result = battle.result;
            // Hold the end card until the final knockout's replay (if any) has played
            replay.whenIdle(() => setBattleEnd(result === "victory"
                ? {title: "Victory", detail: "Their nexus is gone and every fighter is down.", tone: "win"}
                : {title: "Defeat", detail: "Your nexus fell and your team was wiped out.", tone: "lose"}));
        }
    };
    const draw = () => {
        camera.drawScene(battle.objects, -1);
        battle.drawOverlay(ctx);
    };
    gameLoop.start(step, draw, "protectTheNexusMenu", replay);
}
