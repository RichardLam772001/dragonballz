import { useEffect } from 'react';
import './App.scss';
import { Background } from './Background.tsx';
import { Camera } from './Camera.tsx';
import { Controls } from './Controls.tsx';
import { AI } from './AI.tsx';
import { Sounds } from './Sounds.tsx';
import LoadImages from './components/LoadImages.tsx';
import { Objects } from "./Objects.tsx";
import { DbzCharacter } from "./player/DbzCharacter.tsx";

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

    player.update(controls.getActions(), objects);
    camera.update(player, backgroundNamek);
    npc.update(ai.getActions(), objects);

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
  const sounds = new Sounds();

  const ai = new AI();

  // Initialize Players/Objects
  const backgroundNamek = new Background(0, 0);
  const npc = new DbzCharacter(200, 200, 54, 54, sounds);
  npc.setCharacter("namek_ssj_goku");
  const player = new DbzCharacter(750, 350, 54, 54, sounds);
  player.setCharacter("namek_ssj_goku");
  const npc2 = new DbzCharacter(400, 400, 54, 54, sounds);
  npc2.setCharacter("assj_vegeta");

  const objects = new Objects(backgroundNamek, player, [npc, npc2]);
  animate();
}

export default App;
