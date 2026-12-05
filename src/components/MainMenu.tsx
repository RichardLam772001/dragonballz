import React from "react";
import "./MainMenu.scss";
// @ts-ignore
import { Chevron } from "./MenuScreen.tsx";
import storyModeJson from "./StoryModeMenu/storyMode.json";
// @ts-ignore
import { NEXUS_BATTLE } from "./ProtectTheNexusMenu/nexusBattleConfig.tsx";

interface MainMenuProps {
    visible: boolean;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
}

const sagas = Object.values(storyModeJson["storyMode"]);
const battleCount = sagas.reduce((total, battles) => total + battles.length, 0);

const MODES = [
    {
        menu: "storyModeMenu",
        name: "Story Mode",
        description: "Fight your way from Raditz to the Cell Games, one battle at a time.",
        meta: `${sagas.length} sagas · ${battleCount} battles`,
        image: `${process.env.PUBLIC_URL}/story_mode_thumbnails/cell_games_saga_goku_vs_cell.png`,
    },
    {
        menu: "protectTheNexusMenu",
        name: "Protect the Nexus",
        description: "Two bases, waves of fighters. Take theirs down before they take yours.",
        meta: NEXUS_BATTLE.title,
        image: `${process.env.PUBLIC_URL}/sprites/backgrounds/${NEXUS_BATTLE.background}.png`,
    },
];

// `wide` takes a full row so the longer labels don't wrap
const CONTROLS: {keys: string[]; action: string; wide?: boolean}[] = [
    {keys: ["W", "A", "S", "D"], action: "Fly"},
    {keys: ["X"], action: "Punch"},
    {keys: ["C"], action: "Charge energy"},
    {keys: ["Z"], action: "Hold for ki attacks"},
    {keys: ["X", "C"], action: "Transform at full energy", wide: true},
];

export const MainMenu: React.FC<MainMenuProps> = ({ visible, setCurrentMenu }) => {
    return (visible ?
        <div id="MainMenu" className="menu-screen">
            <div className="briefing">
                <div className="briefing-content">
                    <h1 className="logo">Dragon Ball Z</h1>

                    <nav className="modes" aria-label="Game modes">
                        {MODES.map(mode => (
                            <button type="button" className="mode-card" key={mode.menu} onClick={() => setCurrentMenu(mode.menu)}>
                                <img className="mode-image" src={mode.image} alt=""/>
                                <span className="mode-text">
                                    <span className="mode-name">{mode.name}</span>
                                    <span className="mode-description">{mode.description}</span>
                                    <span className="mode-meta">{mode.meta}</span>
                                </span>
                                <span className="mode-arrow"><Chevron/></span>
                            </button>
                        ))}
                    </nav>

                    <button type="button" className="settings-link" onClick={() => setCurrentMenu("settingsMenu")}>
                        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                            <path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.3 7.3 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.3 7.3 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/>
                        </svg>
                        Settings
                    </button>

                    <section className="controls" aria-label="Controls">
                        <h2>Controls</h2>
                        <dl>
                            {CONTROLS.map(({keys, action, wide}) => (
                                <div className={wide ? "control wide" : "control"} key={action}>
                                    <dt>{keys.map(key => <kbd key={key}>{key}</kbd>)}</dt>
                                    <dd>{action}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </div>
            </div>

            <div className="showdown">
                <div className="thumbnail power-up">
                    <img src={`${process.env.PUBLIC_URL}/menus/mainMenu.gif`} alt=""/>
                </div>
            </div>
        </div>
    : null);
}
