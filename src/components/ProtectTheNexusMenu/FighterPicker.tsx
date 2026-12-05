import React, { useEffect, useMemo, useRef, useState } from "react";
import "./FighterPicker.scss";
// @ts-ignore
import { statsJson } from "../../player/stats.tsx";
// @ts-ignore
import { fighterName } from "../StoryModeMenu/fighterNames.tsx";
// @ts-ignore
import { getProfilePicPath } from "../../Utils.tsx";

interface FighterPickerProps {
    title: string;
    onPick: (name: string) => void;
    onClose: () => void;
}

// "cell_saga_ssj_vegeta" -> "Cell saga"; fighters without a saga prefix get none
const sagaOf = (key: string) => {
    const match = key.match(/^([a-z]+)_saga_/);
    return match ? `${match[1].charAt(0).toUpperCase()}${match[1].slice(1)} saga` : "";
};

// Every fighter in the roster, in the order stats.tsx lists them (roughly story order)
const ROSTER = Object.keys(statsJson).map(key => {
    const stats = statsJson[key];
    return {
        key,
        name: fighterName(key),
        saga: sagaOf(key),
        power: stats.attack + stats.defense + stats.specialAttack + stats.speed,
        image: stats.image,
    };
});

export const FighterPicker: React.FC<FighterPickerProps> = ({ title, onPick, onClose }) => {
    const [query, setQuery] = useState("");
    const search = useRef<HTMLInputElement>(null);

    useEffect(() => {
        search.current?.focus();
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    const matches = useMemo(() => {
        const words = query.toLowerCase().split(/\s+/).filter(Boolean);
        return ROSTER.filter(fighter => {
            const haystack = `${fighter.name} ${fighter.saga}`.toLowerCase();
            return words.every(word => haystack.includes(word));
        });
    }, [query]);

    return (
        <div className="picker-backdrop" onClick={onClose}>
            <section className="picker" role="dialog" aria-modal="true" aria-labelledby="picker-title" onClick={event => event.stopPropagation()}>
                <header className="picker-header">
                    <h2 id="picker-title">{title}</h2>
                    <button type="button" className="picker-close" onClick={onClose} aria-label="Close">
                        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
                        </svg>
                    </button>
                </header>
                <input ref={search} className="picker-search" type="search" placeholder="Search by name or saga, e.g. vegeta cell"
                    value={query} onChange={event => setQuery(event.target.value)} aria-label="Search fighters"/>
                {matches.length > 0 ?
                    <ul className="picker-grid">
                        {matches.map(fighter => (
                            <li key={fighter.key}>
                                <button type="button" className="picker-fighter" onClick={() => onPick(fighter.key)}>
                                    <img src={getProfilePicPath(fighter.image)} alt=""/>
                                    <span className="picker-name">{fighter.name}</span>
                                    <span className="picker-meta">
                                        {fighter.saga ? <span>{fighter.saga}</span> : null}
                                        <span className="picker-power">Power {fighter.power}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                : <p className="picker-empty">No fighters match "{query}".</p>}
            </section>
        </div>
    );
};
