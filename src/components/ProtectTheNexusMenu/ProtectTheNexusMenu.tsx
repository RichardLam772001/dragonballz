import React from "react";
import "./ProtectTheNexusMenu.scss";
// @ts-ignore
import { Background } from '../.././Background.tsx';
// @ts-ignore
import { Camera } from '../.././Camera.tsx';
// @ts-ignore
import { Controls } from '../.././Controls.tsx';
// @ts-ignore
import { SoundsHandler } from '../.././SoundsHandler.tsx';
// @ts-ignore
import { NexusBattle } from "./NexusBattle.tsx";
// @ts-ignore
import { NEXUS_BATTLE, NexusBattleConfig } from "./nexusBattleConfig.tsx";

interface ProtectTheNexusMenuProps {
    visible: boolean;
    setCurrentMenu: React.Dispatch<React.SetStateAction<string>>;
}

export const ProtectTheNexusMenu: React.FC<ProtectTheNexusMenuProps> = ({ visible, setCurrentMenu }) => {

    // The line-up lives in nexusBattleConfig.tsx
    const onClick = () => {
        setCurrentMenu("");
        startBattle(NEXUS_BATTLE, runAnimation);
    }

    return (visible ?
        <div className="protectTheNexusMenu">
            {/* TODO - Style this */}
            <div onClick={onClick}> START </div>
        </div>
    : null);
}

class RunAnimation {

    runAnimation: boolean;

    constructor() {
      this.runAnimation = true;
    }
    startAnimation() {
      this.runAnimation = true;
    }
    stopAnimation() {
      this.runAnimation = false;
    }
    getRunAnimation() {
      return this.runAnimation;
    }
}
const runAnimation = new RunAnimation();

const startBattle = (config: NexusBattleConfig, runAnimation: RunAnimation) => {
    const canvas = document.getElementById("canvas");
    // @ts-ignore
    const ctx = canvas.getContext("2d");
    const camera = new Camera(ctx, -1);
    const controls = new Controls();
    const background = new Background(0, 0, config.background);
    const battle = new NexusBattle(config, background, new SoundsHandler().getInstance());

    const animate = () => {
        if (!runAnimation.getRunAnimation()) {
            return;
        }
        requestAnimationFrame(animate);
        battle.update(controls.getActions());
        camera.update(battle.player, battle.objects.getBackground());
        camera.drawScene(battle.objects, -1);
        battle.drawOverlay(ctx);
    }

    runAnimation.startAnimation();
    animate();
}
