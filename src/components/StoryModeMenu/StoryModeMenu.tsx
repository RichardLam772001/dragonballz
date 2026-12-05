import React, { useEffect, useRef, useState } from "react";
import "./StoryModeMenu.scss";
import storyModeJson from "./storyMode.json";
// @ts-ignore
import { getProfilePicPath } from "../../Utils.tsx";
import { statsJson } from "../../player/stats.tsx";
// @ts-ignore
import { Matchup, highestStat } from "./Matchup.tsx";
// @ts-ignore
import { fighterName } from "./fighterNames.tsx";
// @ts-ignore
import { Chevron } from "../MenuScreen.tsx";
// @ts-ignore
import { usePersistentState } from "../../usePersistentState.tsx";

const storyModeObj = storyModeJson["storyMode"];

interface StoryModeMenuProps {
    startBattle: (userTeam, opponentTeam, background, setBattleEnd, timer, playerIndex, battleAi) => void;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
    visible: boolean;
    setBattleEnd: (result: any) => void;
}

const named = (team) => team.filter(member => member.name !== "");

const formatTime = (frames: number) => {
    const seconds = Math.round(frames / 60);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

export const StoryModeMenu: React.FC<StoryModeMenuProps> = ({ startBattle, setCurrentMenu, visible, setBattleEnd }) => {

    const sagas = Object.keys(storyModeObj);
    // The saga, battle and fighter you picked are remembered across reloads
    const isIndex = (value: any, length: number) => Number.isInteger(value) && value >= 0 && value < length;
    const [currentSagaIndex, setCurrentSagaIndex] = usePersistentState("dragonballz.story.saga", 0, value => isIndex(value, sagas.length));
    const currentSaga = sagas[currentSagaIndex];
    const [currentSagaBattle, setCurrentSagaBattle] = usePersistentState("dragonballz.story.battle", 0,
        value => isIndex(value, storyModeObj[currentSaga].length));
    const [playerIndex, setPlayerIndex] = usePersistentState("dragonballz.story.player", 0, value => isIndex(value, 7));
    const [opponentIndex, setOpponentIndex] = useState(0);

    const battles = storyModeObj[currentSaga];
    const data = battles[currentSagaBattle];
    const userTeam = named(data.userTeam);
    const opponentTeam = named(data.opponentTeam);
    // The indexes reset when the battle changes; clamp for the render before that happens
    const you = Math.min(playerIndex, userTeam.length - 1);
    const shownOpponent = Math.min(opponentIndex, opponentTeam.length - 1);
    const background = data.background;
    const battleThumbnail = data["battle-thumbnail"];
    const title = data["title"];
    const objectives = data["objectives"] ? data["objectives"] : "";
    const timer = data["timer"] ? data["timer"] : -1;

    // A different battle means a different team, so the picks start over. Compared against
    // the last battle seen so the remembered pick survives the first render after a reload.
    const shownBattle = useRef(`${currentSaga}/${currentSagaBattle}`);
    useEffect(() => {
        const battleKey = `${currentSaga}/${currentSagaBattle}`;
        if (shownBattle.current === battleKey) {
            return;
        }
        shownBattle.current = battleKey;
        setPlayerIndex(0);
        setOpponentIndex(0);
    }, [currentSaga, currentSagaBattle, setPlayerIndex]);

    const playSound = (sound: string) => {
        const audio = new Audio(sound);
        audio.play();
    }
    const backToMainMenu = () => {
        setCurrentMenu("mainMenu");
    }

    const startFight = () => {
        setCurrentMenu("");
        startBattle(userTeam, opponentTeam, background, setBattleEnd, timer, you, {allyAi: data.allyAi, opponentAi: data.opponentAi});
    }
    const jumpToBattle = (index: number) => {
        setCurrentSagaBattle(index);
        playSound(`${process.env.PUBLIC_URL}/sounds/click_1.mp3`);
    }

    const decrementCurrentSaga = () => {
        setCurrentSagaIndex(currentSagaIndex - 1 >= 0 ? currentSagaIndex - 1 : 0);
        setCurrentSagaBattle(0);
    }
    const incrementCurrentSaga = () => {
        const nextCurrentSaga = currentSagaIndex + 1;
        if (nextCurrentSaga < sagas.length) {
            setCurrentSagaIndex(nextCurrentSaga);
        }
        setCurrentSagaBattle(0);
    }
    const decrementCurrentSagaBattle = () => {
        const previousSagaBattle = currentSagaBattle - 1;
        if (previousSagaBattle < 0) {
            decrementCurrentSaga();
            if (currentSagaIndex-1 >= 0) {
                const lastIndex = storyModeObj[sagas[currentSagaIndex-1]].length - 1;
                setCurrentSagaBattle(lastIndex);
            }
        }
        else {
            setCurrentSagaBattle(previousSagaBattle);
        }
        playSound(`${process.env.PUBLIC_URL}/sounds/click_2.mp3`);
    }
    const incrementCurrentSagaBattle = () => {
        const nextSagaBattle = currentSagaBattle+1;
        if (nextSagaBattle === storyModeObj[currentSaga].length) {
            if (currentSagaIndex === sagas.length - 1) {
                return;
            }
            incrementCurrentSaga();
            setCurrentSagaBattle(0);
            return;
        }
        setCurrentSagaBattle(nextSagaBattle);
        playSound(`${process.env.PUBLIC_URL}/sounds/click_1.mp3`);
    }

    const isFirstBattle = currentSagaIndex === 0 && currentSagaBattle === 0;
    const isLastBattle = currentSagaIndex === sagas.length - 1 && currentSagaBattle === battles.length - 1;

    return (visible ?
        <div id="storyModeMenu" className="menu-screen">
            <div className="briefing">
                <img className="arena" src={`${process.env.PUBLIC_URL}/sprites/backgrounds/${background}.png`} alt=""/>
                <div className="briefing-content">
                    <button type="button" className="back-button" onClick={backToMainMenu}>
                        <Chevron left/> Main menu
                    </button>

                    <nav className="saga-nav" aria-label="Choose a battle">
                        <div className="saga-stepper">
                            <button type="button" className="icon-button" onClick={decrementCurrentSaga}
                                disabled={currentSagaIndex === 0} aria-label="Previous saga">
                                <Chevron left/>
                            </button>
                            <h1 className="saga-name">{currentSaga}</h1>
                            <button type="button" className="icon-button" onClick={incrementCurrentSaga}
                                disabled={currentSagaIndex === sagas.length - 1} aria-label="Next saga">
                                <Chevron/>
                            </button>
                        </div>
                        <div className="battle-stepper">
                            <button type="button" className="icon-button small" onClick={decrementCurrentSagaBattle}
                                disabled={isFirstBattle} aria-label="Previous battle">
                                <Chevron left/>
                            </button>
                            <ol className="battle-pips">
                                {battles.map((battle, index) => (
                                    <li key={index}>
                                        <button type="button"
                                            className={index === currentSagaBattle ? "pip current" : "pip"}
                                            onClick={() => jumpToBattle(index)}
                                            aria-label={`Battle ${index + 1}: ${battle.title}`}
                                            aria-current={index === currentSagaBattle ? "step" : undefined}/>
                                    </li>
                                ))}
                            </ol>
                            <button type="button" className="icon-button small" onClick={incrementCurrentSagaBattle}
                                disabled={isLastBattle} aria-label="Next battle">
                                <Chevron/>
                            </button>
                            <span className="battle-count">Battle {currentSagaBattle + 1} of {battles.length}</span>
                        </div>
                    </nav>

                    <section className="objective">
                        <h2>Objective</h2>
                        <p>{objectives}</p>
                        {timer > 0 ? <p className="time-limit">Time limit {formatTime(timer)}</p> : null}
                    </section>

                    <Matchup user={userTeam[you]} opponent={opponentTeam[shownOpponent]} scale={highestStat([...userTeam, ...opponentTeam])}/>

                    <button type="button" className="fight-button" onClick={startFight}>Fight</button>
                </div>
            </div>

            <div className="showdown">
                <div className="thumbnail">
                    <img src={`${process.env.PUBLIC_URL}/story_mode_thumbnails/${battleThumbnail}.png`} alt=""/>
                    <h2 className="title-card" key={`${currentSaga}-${currentSagaBattle}`}>{title}</h2>
                </div>
                <div className="rosters">
                    <h3 className="roster-heading">
                        Your team <span className="roster-hint">Pick who you play as</span>
                    </h3>
                    <h3 className="roster-heading">Opponents</h3>
                    <ul className="roster">
                        {userTeam.map((member, index) => (
                            <li key={index}>
                                <button type="button"
                                    className={index === you ? "portrait you selected" : "portrait you"}
                                    onClick={() => setPlayerIndex(index)}
                                    aria-pressed={index === you}
                                    title={fighterName(member.name)}>
                                    <img src={getProfilePicPath(statsJson[member.name].image)} alt={fighterName(member.name)}/>
                                    {index === you ? <span className="you-tag">You</span> : null}
                                </button>
                            </li>
                        ))}
                    </ul>
                    <ul className="roster">
                        {opponentTeam.map((member, index) => (
                            <li key={index}>
                                <button type="button"
                                    className={index === shownOpponent ? "portrait opponent selected" : "portrait opponent"}
                                    onClick={() => setOpponentIndex(index)}
                                    aria-pressed={index === shownOpponent}
                                    title={`Compare with ${fighterName(member.name)}`}>
                                    <img src={getProfilePicPath(statsJson[member.name].image)} alt={fighterName(member.name)}/>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    : null);
}
