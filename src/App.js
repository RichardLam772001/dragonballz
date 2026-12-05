import './App.scss';
import { Background } from './Background.tsx';
import { Camera } from './Camera.tsx';
import { Controls } from './Controls.tsx';
import { NPC } from './player/NPC.tsx';
import { resolveAISettings } from './AISettings.tsx';
import { SoundsHandler } from './SoundsHandler.tsx';
import LoadImages from './components/LoadImages.tsx';
import { Objects } from "./Objects.tsx";
import { Character } from "./player/Character.tsx";
import { Team } from "./player/Character.tsx";
import { MainMenu } from "./components/MainMenu.tsx";
import { StoryModeMenu } from "./components/StoryModeMenu/StoryModeMenu.tsx";
import React from 'react';
import { BattleOverlay } from './components/BattleOverlay/BattleOverlay.tsx';
import { ProtectTheNexusMenu } from './components/ProtectTheNexusMenu/ProtectTheNexusMenu.tsx';
import { SettingsMenu } from './components/SettingsMenu/SettingsMenu.tsx';
import { GAME_SETTINGS } from './GameSettings.tsx';
import { gameLoop } from './gameLoop.tsx';
import { KnockoutReplay } from './replay.tsx';
import { loadSettings } from './settings.tsx';

function App() {

  const canvasWidth = GAME_SETTINGS.screen.width;
  const canvasHeight = GAME_SETTINGS.screen.height;
  const [currentMenu, setCurrentMenu] = React.useState("mainMenu");
  // {title, detail, tone} once a battle is over, shown over the arena
  const [battleEnd, setBattleEnd] = React.useState(null);
  const inBattle = currentMenu === "";

  return (
    <div className="App">
      <MainMenu visible={currentMenu === "mainMenu"} setCurrentMenu={setCurrentMenu}/>
      <StoryModeMenu
        startBattle={startBattle}
        visible={currentMenu === "storyModeMenu"}
        setCurrentMenu={setCurrentMenu}
        setBattleEnd={setBattleEnd}
      />
      <ProtectTheNexusMenu
        visible={currentMenu === "protectTheNexusMenu"}
        setCurrentMenu={setCurrentMenu}
        setBattleEnd={setBattleEnd}
      />
      <SettingsMenu visible={currentMenu === "settingsMenu"} setCurrentMenu={setCurrentMenu}/>
      <div className={inBattle ? "arena-frame" : "arena-frame hidden"}>
        <canvas id="canvas" width={canvasWidth} height={canvasHeight}/>
        {inBattle ? <BattleOverlay battleEnd={battleEnd} setBattleEnd={setBattleEnd} setCurrentMenu={setCurrentMenu}/> : null}
      </div>
      <LoadImages />
    </div>
  );
}

// What the end-of-battle card says. Survival battles end on the timer, so running out
// of time isn't called a loss.
const battleResult = (objects, timer) => {
  const player = objects.getPlayer();
  if (player.stats.health <= 0) {
    return {title: "Defeated", detail: "You were knocked out.", tone: "lose"};
  }
  const opponentsLeft = objects.getNPCs().some(npc => npc.stats.health > 0 && npc.team !== player.team);
  if (!opponentsLeft) {
    return {title: "Victory", detail: "Every opponent is down.", tone: "win"};
  }
  if (timer === 0) {
    return {title: "Time's up", detail: "The clock ran out.", tone: "neutral"};
  }
  return null;
}

const startBattle = (userTeam, opponentTeam, background, setBattleEnd, timer, playerIndex, battleAi = {}) => {

  let ended = false;
  let resultPending = false;
  const step = () => {
    player.update(controls.getActions(), objects);
    camera.update(player, objects.getBackground());

    if (timer > 0) {
      timer--;
    }
    if (!ended) {
      npcs.forEach((npc) => {npc.update()})
    }
    else {
      // The fight is over, but bodies still finish evaporating
      npcs.forEach((npc) => {npc.npc.updateVanish()})
    }

    // Update ki blasts
    [...objects.getKiBlasts()].forEach((obj) => {
      obj.update();
    });
    // After everyone has moved: spot knockouts first, so a battle-ending knockout is
    // queued for replay before the end card asks whether a replay is pending
    replay.watch();
    const result = resultPending ? null : battleResult(objects, timer);
    if (result) {
      // Hold the end card until the final knockout's replay (if any) has played
      resultPending = true;
      replay.whenIdle(() => {
        ended = true;
        setBattleEnd(result);
      });
    }
  }

  // Initialize canvas, context, camera, controls
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const camera = new Camera(ctx, timer);
  const controls = new Controls();
  const soundsHandler = new SoundsHandler();

  setBattleEnd(null);

  // Initialize Players/Objects
  const DEFAULT_HEALTH = GAME_SETTINGS.character.defaultHealth;
  const SIZE = GAME_SETTINGS.character.defaultSize;

  const backgroundObj = new Background(0, 0, background);

  const playerObj = userTeam[playerIndex];
  const playerHealth = playerObj.health ? playerObj.health : DEFAULT_HEALTH;
  const player = new Character(100, 500, SIZE, SIZE, soundsHandler.getInstance(), Team.One, playerObj.name, playerHealth, playerObj.maxTransformations);
  player.isPlayer = true;

  const objects = new Objects(backgroundObj, player);
  const npcs = [];
  for (let i=0; i < userTeam.length; i++) {
    if (i === playerIndex) {
      continue;
    }
    const obj = userTeam[i].name;
    const health = userTeam[i].health ? userTeam[i].health : DEFAULT_HEALTH;
    if (obj !== "") {
      const aiSettings = resolveAISettings(battleAi.allyAi, userTeam[i].ai);
      npcs.push(new NPC(100, 80*i, Team.One, obj, objects, health, userTeam[i].maxTransformations, aiSettings));
    }
  }

  for (let i=0; i < opponentTeam.length; i++) {
    const obj = opponentTeam[i].name;
    const health = opponentTeam[i].health ? opponentTeam[i].health : DEFAULT_HEALTH;
    if (obj !== "") {
      const aiSettings = resolveAISettings(battleAi.opponentAi, opponentTeam[i].ai);
      npcs.push(new NPC(backgroundObj.getDimensions()[2] - 100, 500, Team.Two, obj, objects, health, opponentTeam[i].maxTransformations, aiSettings));
    }
  }

  const replay = new KnockoutReplay(ctx, objects, loadSettings().knockoutReplays, () => gameLoop.notify());
  camera.recorder = replay.enabled ? replay.recorder : null;

  gameLoop.start(step, () => camera.drawScene(objects, timer), "storyModeMenu", replay);
}

export default App;
