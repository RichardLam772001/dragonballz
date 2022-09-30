import { useEffect } from 'react';
import './App.scss';
import { Background } from './Background.tsx';
import { Camera } from './Camera.tsx';
import { Controls } from './Controls.tsx';
import { AI } from './AI.tsx';
import { SoundsHandler } from './SoundsHandler.tsx';
import LoadImages from './components/LoadImages.tsx';
import { Objects } from "./Objects.tsx";
import { DbzCharacter } from "./player/DbzCharacter.tsx";
import { Team } from "./player/Character.tsx";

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
    npc2.update(ai2.getActions(), objects);
    npc3.update(ai3.getActions(), objects);
    npc4.update(ai4.getActions(), objects);
    npc5.update(ai5.getActions(), objects);
    npc6.update(ai6.getActions(), objects);
    npc7.update(ai7.getActions(), objects);

    // for (let i=0; i < alotOfAIS.length; i++) {
    //   const anAI = alotOfAIS[i][0];
    //   const aChar = alotOfAIS[i][1];
    //   aChar.update(anAI.getActions(aChar), objects);
    // }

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

  const player = new DbzCharacter(850, 350, 54, 54, soundsHandler.getInstance(), "ssj_goku");

  const npc = new DbzCharacter(800, 500, 54, 54, soundsHandler.getInstance() , "cell_saga_assj_vegeta");
  const npc2 = new DbzCharacter(800, 350, 54, 54, soundsHandler.getInstance(), "android_saga_ssj_future_trunks");
  const npc3 = new DbzCharacter(800, 200, 54, 54, soundsHandler.getInstance(), "cell_saga_piccolo_with_weights");
  const npc4 = new DbzCharacter(100, 300, 54, 54, soundsHandler.getInstance(), "cell_jr");
  const npc5 = new DbzCharacter(100, 400, 54, 54, soundsHandler.getInstance(), "cell_jr");
  const npc6 = new DbzCharacter(100, 500, 54, 54, soundsHandler.getInstance(), "cell_jr");
  const npc7 = new DbzCharacter(100, 550, 54, 54, soundsHandler.getInstance(), "cell_jr");

  player.setTeam(Team.Two);
  npc.setTeam(Team.Two);
  npc2.setTeam(Team.Two);
  npc3.setTeam(Team.Two);
  npc4.setTeam(Team.One);
  npc5.setTeam(Team.One);
  npc6.setTeam(Team.One);
  npc7.setTeam(Team.One);

  npc.stats.health = 500; 
  npc2.stats.health = 500;
  npc3.stats.health = 500;
  npc4.stats.health = 500;
  npc5.stats.health = 500;
  npc6.stats.health = 500;
  npc7.stats.health = 500;

  const objects = new Objects(backgroundNamek, player, [npc, npc2, npc3, npc4, npc5, npc6, npc7]);
  const ai = new AI(objects, npc);
  const ai2 = new AI(objects, npc2);
  const ai3 = new AI(objects, npc3);
  const ai4 = new AI(objects, npc4);
  const ai5 = new AI(objects, npc5);
  const ai6 = new AI(objects, npc6);
  const ai7 = new AI(objects, npc7);

  // const alotOfAIS = [];
  // for (let i=0; i < 3; i++) {
  //   const char = new DbzCharacter(400, 400, 54, 54, soundsHandler.getInstance(), "frieza_4");
  //   char.setTeam(Team.Two);
  //   char.stats.health = 500;
  //   const anotherAI = new AI(objects);
  //   alotOfAIS.push([anotherAI, char]);
  //   objects.addNPC(char);
  // }

  animate();
}

export default App;
