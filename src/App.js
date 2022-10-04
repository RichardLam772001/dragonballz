import { useEffect } from 'react';
import './App.scss';
import { Background } from './Background.tsx';
import { Camera } from './Camera.tsx';
import { Controls } from './Controls.tsx';
import { NPC } from './player/NPC.tsx';
import { SoundsHandler } from './SoundsHandler.tsx';
import LoadImages from './components/LoadImages.tsx';
import { Objects } from "./Objects.tsx";
import { DbzCharacter } from "./player/DbzCharacter.tsx";
import { Team } from "./player/Character.tsx";
import { MainMenu } from "./components/MainMenu.tsx";
import { StoryModeMenu } from "./components/StoryModeMenu.tsx";
import React from 'react';

function App() {

  const canvasWidth = 1500;
  const canvasHeight = 600;
  const [currentMenu, setCurrentMenu] = React.useState("mainMenu");

  // useEffect(() => {
  //   setTimeout(() => startBattle(), 1000);
  // }, []);
  return (
    <div className="App">
      <MainMenu visible={currentMenu === "mainMenu"} setCurrentMenu={setCurrentMenu}/>
      <StoryModeMenu startBattle={startBattle} visible={currentMenu === "storyModeMenu"} setCurrentMenu={setCurrentMenu}/>
      <div className="canvas-container">
        <canvas id="canvas" width={canvasWidth} height={canvasHeight}/>
      </div>
      <LoadImages />
    </div>
  );
}

const startBattle = (userTeam, opponentTeam, background) => {

  const animate = () => {
    requestAnimationFrame(animate);

    player.update(controls.getActions(), objects);
    camera.update(player, backgroundNamek);

    npcs.forEach((npc) => {npc.update()})

    // Update ki blasts
    objects.getKiBlasts().forEach((obj) => {
      obj.update();
    });
    
    camera.drawScene(objects);
  }

  // Initialize canvas, context, camera, controls
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const camera = new Camera(ctx);
  const controls = new Controls();
  const soundsHandler = new SoundsHandler();

  // Initialize Players/Objects
  const backgroundNamek = new Background(0, 0, background);

  const player = new DbzCharacter(100, 500, 54, 54, soundsHandler.getInstance(), Team.One, userTeam[0]);

  const objects = new Objects(backgroundNamek, player);
  const npcs = [];
  for (let i=1; i < userTeam.length; i++) {
    const obj = userTeam[i];
    if (obj !== "") {
      npcs.push(new NPC(100, 500, Team.One, obj, objects));
    }
  }

  for (let i=0; i < opponentTeam.length; i++) {
    const obj = opponentTeam[i];
    if (obj !== "") {
      npcs.push(new NPC(1400, 500, Team.Two, opponentTeam[i], objects));
    }
  }

  animate();
}

export default App;
