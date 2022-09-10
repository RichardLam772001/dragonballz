import { useEffect } from 'react';
import './App.scss';
import { Background } from './Background.tsx';
import { Camera } from './Camera.tsx';
import { Character } from "./Character.tsx";
import { Controls } from './Controls.tsx';

function App() {

  useEffect(() => {
    main();
  }, []);
  return (
    <div className="App">
      <canvas id="canvas" width={1200} height={500}/>
      <img id="namek_ssj_goku" src="./sprites/namek_ssj_goku_standing.png" style={{display: "block"}} alt={"sprite"}/>
      <img id="background_namek" src="./sprites/backgrounds/namek.png" style={{display: "none"}} alt={"sprite"}/>
    </div>
  );
}

const main = () => {

  const animate = () => {
    requestAnimationFrame(animate);

    player.update(controls.getActions());
    camera.update(player);

    // Background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 1200, 500);
    
    camera.drawScene(objects);
  }

  // Initialize canvas, context, camera, controls
  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const camera = new Camera(ctx);
  const controls = new Controls();

  // Initialize Players/Objects
  const backgroundNamek = new Background(0, 0);
  const rect = new Character(30, 30, 54, 54);
  const player = new Character(600, 250, 54, 54);

  const objects = [backgroundNamek, player, rect];

  animate();
}

export default App;
