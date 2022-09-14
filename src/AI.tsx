// @ts-ignore
import { actions } from "./Controls.tsx";

enum AIState {
    moveBackAndForth
}

export class AI {

    state: AIState
    timer: number;
    controls: actions;
    
    constructor() {
        this.state = AIState.moveBackAndForth;
        this.timer = 0;
        this.controls = {up: 0, down: 0, left: 0, right: 0, c: 0, x: 0};
    }
    getActions(): actions {
        this.controls = {up: 0, down: 0, left: 0, right: 0, c: 0, x: 0};
        // if (this.timer <= 0) {
        //     // this.controls = [{...this.controls, left: 1, right: 0}, {...this.controls, left: 0, right: 1}][Math.floor(Math.random()*2)]
        //     this.controls = {...this.controls, x: 0};
        //     // this.timer = Math.floor(10 + Math.random()*10);
        //     this.timer = 10;
        //     return this.controls;
        // }
        // else {
        //     this.timer--;
        //     return this.controls;
        // }
        return this.controls;
    }
}