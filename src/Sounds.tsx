export class Sounds {

    hardAttacks: HTMLElement[];
    fireSmallKiBlast: HTMLElement[];

    constructor() {
        this.hardAttacks = [];
        for (let i=1; i < 4; i++) {
            this.hardAttacks.push(new Audio(`sounds/attack_hard_sound_${i}.wav`));
        }
        this.fireSmallKiBlast = [new Audio(`sounds/fire_ki_blast.wav`), new Audio(`sounds/fire_ki_blast.wav`), new Audio(`sounds/fire_ki_blast.wav`)];
    }
    playAttackSound() {
        this.#playSound(this.hardAttacks[Math.floor(Math.random()*3)]);
    }
    playFireKiBlast() {
        this.#playSound(this.fireSmallKiBlast[Math.floor(Math.random()*3)]);
    }
    #playSound(audio: HTMLElement) {
        // @ts-ignore
        audio.currentTime = 0;
        // @ts-ignore
        audio.play();
    }
}