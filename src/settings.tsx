// Player preferences, kept in localStorage so they survive a reload.

export interface Settings {
    knockoutReplays: boolean;    // slow-motion replay when a fighter goes down in a 3+ fighter battle
}

const STORAGE_KEY = "dragonballz.settings";

export const DEFAULT_SETTINGS: Settings = {
    knockoutReplays: true,
};

export const loadSettings = (): Settings => {
    try {
        const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
        return {...DEFAULT_SETTINGS, ...saved};
    }
    catch {
        // Unreadable or blocked storage: fall back to the defaults
        return {...DEFAULT_SETTINGS};
    }
};

export const saveSettings = (settings: Settings) => {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    }
    catch {
        // Storage full or blocked: the change still applies for this session
    }
};
