import React from "react";
import "./MenuScreen.scss";
import "@fontsource/dela-gothic-one/latin-400";
import "@fontsource/m-plus-rounded-1c/latin-500";
import "@fontsource/m-plus-rounded-1c/latin-700";
import "@fontsource/m-plus-rounded-1c/latin-800";

// Pieces shared by the full-screen menus. Give the menu's root the "menu-screen" class.

export const Chevron: React.FC<{ left?: boolean }> = ({ left }) => (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d={left ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);
