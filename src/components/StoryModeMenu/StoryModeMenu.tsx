import React, { useState } from "react";
import "./StoryModeMenu.scss";
import storyModeJson from "./storyMode.json";
// @ts-ignore
import { getProfilePicPath } from "../../Utils.tsx";
import statsJson from "../../player/stats.json";
// @ts-ignore
import { CharacterDisplays } from "./CharacterDisplays.tsx";
// @ts-ignore
import HeaderArrow from "./HeaderArrow.tsx";
// @ts-ignore
import ObjectivesBoard from "./ObjectivesBoard.tsx";

const storyModeObj = storyModeJson["storyMode"];

interface StoryModeMenuProps {
    startBattle: (userTeam, opponentTeam, background, currentMenu, setShowNextButton, timer) => void;
    runAnimation: any;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
    visible: boolean;
    setShowNextButton: React.Dispatch<React.SetStateAction<boolean>>;
}

const padList = (lst) => {
    while (lst.length < 8) {
        lst.push({
            name: ""
        });
    }
    return lst;
}

export const StoryModeMenu: React.FC<StoryModeMenuProps> = ({ startBattle, runAnimation, setCurrentMenu, visible, setShowNextButton }) => {

    const currentSaga = "Saiyan Saga";
    const [currentSagaBattle, setCurrentSagaBattle] = useState(0);
    
    const data = storyModeObj[currentSaga][currentSagaBattle];
    const userTeam = padList(data.userTeam);
    const opponentTeam = padList(data.opponentTeam);
    const background = data.background;
    const battleThumbnail = data["battle-thumbnail"];
    const title = data["title"];
    const objectives = data["objectives"] ? data["objectives"] : "";
    const timer = data["timer"] ? data["timer"] : -1;

    const startFight = () => {
        setCurrentMenu("");
        startBattle(userTeam, opponentTeam, background, runAnimation, setShowNextButton, timer);
    }

    return (visible ?
        <div id="storyModeMenu">
            <div className="left">
                <div className="battle-ground">
                    <img className="background" src={`./sprites/backgrounds/${background}.png`} alt={"background"}/>
                    <div className="empty-container-on-top-of-background">
                        <div className="position-relative">
                            <div className="header">
                                <div className="row">
                                    <HeaderArrow large={true} left={true}/>
                                    <div className="sagaBox">{currentSaga}</div>
                                    <HeaderArrow large={true} left={false}/>
                                </div>
                                <div className="row">
                                    <HeaderArrow large={false} left={true} onClick={() => {
                                        setCurrentSagaBattle(currentSagaBattle-1 >= 0 ? currentSagaBattle-1 : 0);
                                    }}/>
                                    <div className="currentBattle">{title}</div>
                                    <HeaderArrow large={false} left={false} onClick={() => {
                                        setCurrentSagaBattle(currentSagaBattle+1);
                                    }}/>
                                </div>
                            </div>
                            <ObjectivesBoard objectives={objectives}/>
                            <div className="characterDisplays"><CharacterDisplays userTeam={userTeam} opponentTeam={opponentTeam}/></div>
                        </div>
                    </div>
                </div>
                <div className="fight-button" onClick={startFight}> FIGHT </div>
            </div>
            <div className="divider" />
            <div className="right">
                <img src={`./story_mode_thumbnails/${battleThumbnail}.png`} className="battle-thumbnail" alt={"battle-thumbnail"}/>
                <div className="bottom-container">
                    <div className="all-character-slots">
                        <div className="character-slots">
                            {userTeam.map((user) => {
                                const userName = user.name;
                                if (userName === "") {
                                    return (
                                        <div className="character-slot" key={Math.random()*100}>
                                        </div>
                                    );
                                }
                                const characterProfilePicPath = getProfilePicPath(statsJson[userName]["image"]);
                                return (
                                    <div className="character-slot" key={Math.random()*100}>
                                        <img src={characterProfilePicPath} alt="profile-pic"/>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="character-slots">
                            {opponentTeam.map((user) => {
                                const userName = user.name;
                                if (userName === "") {
                                    return (
                                        <div className="character-slot" key={Math.random()*100}>

                                        </div>
                                    );
                                }
                                const characterProfilePicPath = getProfilePicPath(statsJson[userName]["image"]);
                                return (
                                    <div className="character-slot" key={Math.random()*100}>
                                        <img src={characterProfilePicPath} alt="profile-pic"/>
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
