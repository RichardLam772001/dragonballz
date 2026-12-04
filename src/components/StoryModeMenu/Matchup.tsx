import React, { useEffect, useRef, useState } from "react";
import { statsJson } from "../../player/stats.tsx";
// @ts-ignore
import { fighterName } from "./fighterNames.tsx";
import "./Matchup.scss";

interface TeamEntry {
    name: string;
    maxTransformations?: number;
}

interface MatchupProps {
    user: TeamEntry;
    opponent: TeamEntry;
    scale: number;              // the 100% bar, from highestStat() over everyone in the battle
}

const STATS: [string, string][] = [
    ["Attack", "attack"],
    ["Defense", "defense"],
    ["Ki attack", "specialAttack"],
    ["Speed", "speed"],
];

// A fighter's base form followed by every form it can transform into in this battle
export const formsOf = (entry: TeamEntry): string[] => {
    const forms = [entry.name];
    const limit = entry.maxTransformations ?? Infinity;
    while (forms.length - 1 < limit && statsJson[forms[forms.length - 1]]?.transform) {
        forms.push(statsJson[forms[forms.length - 1]].transform);
    }
    return forms;
};

// The 100% bar for a battle: the highest stat any fighter in it can reach, counting every
// form they're allowed to transform into. Fixed per battle, so previewing one fighter's
// next form never changes anyone else's bars.
export const highestStat = (fighters: TeamEntry[]) =>
    Math.max(...fighters.flatMap(entry =>
        formsOf(entry).flatMap(form => STATS.map(([, key]) => statsJson[form][key]))
    ));

// Draws the standing frame from the fighter's sprite sheet (preloaded by LoadImages)
const FighterSprite: React.FC<{ statsKey: string; facingLeft: boolean }> = ({ statsKey, facingLeft }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stats = statsJson[statsKey];
    const width = stats.width ?? 54;
    const height = stats.height ?? 54;

    useEffect(() => {
        const image = document.getElementById(stats.image) as HTMLImageElement | null;
        const canvas = canvasRef.current;
        if (!image || !canvas) {
            return;
        }
        const draw = () => {
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(image, facingLeft ? width : 0, 0, width, height, 0, 0, width, height);
        };
        if (image.complete) {
            draw();
            return;
        }
        image.addEventListener("load", draw);
        return () => image.removeEventListener("load", draw);
    }, [stats.image, width, height, facingLeft]);

    return <canvas ref={canvasRef} className="fighter-sprite" width={width} height={height} aria-hidden="true"/>;
};

const Fighter: React.FC<{ entry: TeamEntry; side: "you" | "opponent"; formIndex: number; onNextForm: () => void }> =
    ({ entry, side, formIndex, onNextForm }) => {
    const forms = formsOf(entry);
    const statsKey = forms[formIndex];
    return (
        <div className={`fighter ${side}`}>
            <FighterSprite statsKey={statsKey} facingLeft={side === "opponent"}/>
            <div className="fighter-info">
                <span className="fighter-name">{fighterName(statsKey)}</span>
                {forms.length > 1 ?
                    <button type="button" className="form-button" onClick={onNextForm}>
                        {formIndex < forms.length - 1 ? "Show next form" : "Show base form"}
                    </button>
                : null}
            </div>
        </div>
    );
};

export const Matchup: React.FC<MatchupProps> = ({ user, opponent, scale }) => {
    const [userForm, setUserForm] = useState(0);
    const [opponentForm, setOpponentForm] = useState(0);
    useEffect(() => setUserForm(0), [user.name]);
    useEffect(() => setOpponentForm(0), [opponent.name]);

    const userForms = formsOf(user);
    const opponentForms = formsOf(opponent);
    const userStats = statsJson[userForms[Math.min(userForm, userForms.length - 1)]];
    const opponentStats = statsJson[opponentForms[Math.min(opponentForm, opponentForms.length - 1)]];
    const percent = (value: number) => `${Math.min(100, Math.max(2, (value / scale) * 100))}%`;

    return (
        <section className="matchup" aria-label="Stats comparison">
            <div className="matchup-fighters">
                <Fighter entry={user} side="you" formIndex={Math.min(userForm, userForms.length - 1)}
                    onNextForm={() => setUserForm((userForm + 1) % userForms.length)}/>
                <span className="versus" aria-hidden="true">vs</span>
                <Fighter entry={opponent} side="opponent" formIndex={Math.min(opponentForm, opponentForms.length - 1)}
                    onNextForm={() => setOpponentForm((opponentForm + 1) % opponentForms.length)}/>
            </div>
            <div className="stat-rows">
                {STATS.map(([label, key]) => (
                    <div className="stat-row" key={key}>
                        <span className="stat-value you">{userStats[key]}</span>
                        <span className="stat-bar you"><span style={{width: percent(userStats[key])}}/></span>
                        <span className="stat-label">{label}</span>
                        <span className="stat-bar opponent"><span style={{width: percent(opponentStats[key])}}/></span>
                        <span className="stat-value opponent">{opponentStats[key]}</span>
                    </div>
                ))}
            </div>
        </section>
    );
};
