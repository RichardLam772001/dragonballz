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

function App() {

  const canvasWidth = 1500;
  const canvasHeight = 600;

  useEffect(() => {
    // setTimeout(() => startBattle(), 1000);
  }, []);
  return (
    <div className="App">
      <div className="canvas-container">
        <canvas id="canvas" width={canvasWidth} height={canvasHeight}/>
      </div>
      <LoadImages />
    </div>
  );
}

const startBattle = () => {

  const animate = () => {
    requestAnimationFrame(animate);

    player.update(controls.getActions(), objects);
    camera.update(player, backgroundNamek);

    npc.update(); 
    npc2.update();
    npc3.update();
    npc4.update();
    npc5.update();
    npc6.update();
    npc7.update();
    npc8.update();
    npc9.update();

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
  const backgroundNamek = new Background(0, 0);

  const player = new DbzCharacter(100, 500, 54, 54, soundsHandler.getInstance(), Team.One, "saiyan_saga_piccolo_without_weights");

  const objects = new Objects(backgroundNamek, player);

  const npc = new NPC(100, 500, Team.One, "saiyan_saga_krillin", objects);
  const npc2 = new NPC(100, 350, Team.One, "saiyan_saga_gohan", objects);
  const npc3 = new NPC(100, 200, Team.One, "saiyan_saga_tien", objects);
  const npc4 = new NPC(100, 150, Team.One, "saiyan_saga_yamcha", objects);

  const npc5 = new NPC(1400, 500, Team.Two, "saibaman", objects);
  const npc6 = new NPC(1400, 500, Team.Two, "saibaman", objects);
  const npc7 = new NPC(1400, 500, Team.Two, "saibaman", objects);
  const npc8 = new NPC(1400, 500, Team.Two, "saibaman", objects);
  const npc9 = new NPC(1250, 500, Team.Two, "saibaman", objects);

  animate();
}

export default App;
