import React, { useState } from "react";
import "./SettingsMenu.scss";
// @ts-ignore
import { Chevron } from "../MenuScreen.tsx";
// @ts-ignore
import { loadSettings, saveSettings, Settings } from "../../settings.tsx";

interface SettingsMenuProps {
    visible: boolean;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
}

const OPTIONS: {key: keyof Settings; label: string; description: string}[] = [
    {
        key: "knockoutReplays",
        label: "Knockout replays",
        description: "When a fighter goes down in a battle with three or more fighters, the action freezes and replays the knockout in slow motion. Press Space to skip one.",
    },
];

export const SettingsMenu: React.FC<SettingsMenuProps> = ({ visible, setCurrentMenu }) => {
    const [settings, setSettings] = useState<Settings>(loadSettings);

    const toggle = (key: keyof Settings) => {
        const next = {...settings, [key]: !settings[key]};
        setSettings(next);
        saveSettings(next);
    };

    return (visible ?
        <div id="settingsMenu" className="menu-screen">
            <div className="settings-panel">
                <button type="button" className="back-button" onClick={() => setCurrentMenu("mainMenu")}>
                    <Chevron left/> Main menu
                </button>
                <h1 className="settings-title">Settings</h1>
                <ul className="settings-list">
                    {OPTIONS.map(option => (
                        <li className="setting" key={option.key}>
                            <div className="setting-text">
                                <span className="setting-label" id={`setting-${option.key}`}>{option.label}</span>
                                <span className="setting-description">{option.description}</span>
                            </div>
                            <button type="button" role="switch" className="switch"
                                aria-checked={settings[option.key]}
                                aria-labelledby={`setting-${option.key}`}
                                onClick={() => toggle(option.key)}>
                                <span className="switch-thumb"/>
                                <span className="switch-state">{settings[option.key] ? "On" : "Off"}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    : null);
};
