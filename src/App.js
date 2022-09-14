import { useEffect } from 'react';
import './App.scss';
import { Background } from './Background.tsx';
import { Camera } from './Camera.tsx';
import { Character } from "./player/Character.tsx";
import { Controls } from './Controls.tsx';
import { AI } from './AI.tsx';
import { Environment } from './Enviroment.tsx';
import { Sounds } from './Sounds.tsx';
import { KiBlast } from './KiBlast.tsx';
import LoadImages from './components/LoadImages.tsx';

function App() {

  const canvasWidth = 1500;
  const canvasHeight = 600;

  useEffect(() => {
    setTimeout(() => main(), 1000);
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

const main = () => {

  const animate = () => {
    requestAnimationFrame(animate);

    const playerUpdates = player.update(controls.getActions());
    camera.update(player, backgroundNamek);
    const npcUpdates = npc.update(ai.getActions());

    // Environment Updates
    environment.update(playerUpdates, npcUpdates);

    // Update ki blasts
    for (let i=0; i < objects.length; i++) {
      if (objects[i] instanceof KiBlast) {
        objects[i].update();
      }
    }

    // Background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 1500, 600);
    
    camera.drawScene(objects);
  }

  // Initialize canvas, context, camera, controls
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const camera = new Camera(ctx);
  const controls = new Controls();
  const sounds = new Sounds();

  const ai = new AI();

  // Initialize Players/Objects
  const backgroundNamek = new Background(0, 0);
  const npc = new Character(200, 200, 54, 54);
  const player = new Character(750, 350, 54, 54);

  const objects = [backgroundNamek, player, npc];
  const environment = new Environment(objects, sounds);

  animate();
}

export default App;
