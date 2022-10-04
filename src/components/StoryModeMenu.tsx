import React, { useState } from "react";
import "./StoryModeMenu.scss";
import storyModeJson from "./storyMode.json";

const storyModeObj = storyModeJson["storyMode"];

interface StoryModeMenuProps {
    startBattle: (userTeam, opponentTeam, background) => void;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
    visible: boolean;
}

const padList = (lst) => {
    while (lst.length < 8) {
        lst.push("");
    }
    return lst;
}

export const StoryModeMenu: React.FC<StoryModeMenuProps> = ({ startBattle, setCurrentMenu, visible }) => {

    const currentSaga = "Saiyan Saga";
    const [currentSagaBattle, setCurrentSagaBattle] = useState(0);
    
    const data = storyModeObj[currentSaga][currentSagaBattle];
    const userTeam = padList(data.userTeam);
    const opponentTeam = padList(data.opponentTeam);
    const background = data.background;

    const startFight = () => {
        setCurrentMenu("");
        startBattle(userTeam, opponentTeam, background);
    }

    return (visible ?
        <div id="storyModeMenu">
            <div className="left">
                <div className="battle-ground">
                    <div className="header">
                        <div className="row">
                            <div className="leftArrow"/><div className="sagaBox"></div><div className="rightArrow"/>
                        </div>
                        <div className="row">
                            <div className="leftArrow" onClick={() => setCurrentSagaBattle(currentSagaBattle-1)}/>
                            <div className="currentBattle"></div>
                            <div className="rightArrow" onClick={() => setCurrentSagaBattle(currentSagaBattle+1)}/>
                        </div>
                    </div>
                    <img src={`./sprites/backgrounds/${background}.png`} alt={"background"}/>
                </div>
                <div className="fight-button" onClick={startFight}> FIGHT </div>
            </div>
            <div className="divider" />
            <div className="right">
                <img src="/story_mode_thumbnails/goku_and_piccolo_vs_raditz.png" className="battle-thumbnail" alt={"battle-thumbnail"}/>
                <div className="bottom-container">
                    <div className="all-character-slots">
                        <div className="character-slots">
                            {userTeam.map((user) => {
                                if (user === "") {
                                    return (
                                        <div className="character-slot" key={Math.random()*100}>

                                        </div>
                                    );
                                }
                                return (
                                    <div className="character-slot" key={Math.random()*100}>

                                    </div>
                                );
                            })}
                        </div>
                        <div className="character-slots">
                            {opponentTeam.map((user) => {
                                if (user === "") {
                                    return (
                                        <div className="character-slot" key={Math.random()*100}>

                                        </div>
                                    );
                                }
                                return (
                                    <div className="character-slot" key={Math.random()*100}>

                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <div className="bottom-labels">
                        <img src="/menus/user_team.png" alt={""}/>
                        <img src="/menus/opponent_team.png" alt={""}/>
                    </div>
                </div>
            </div>
        </div>
    : null);
}
