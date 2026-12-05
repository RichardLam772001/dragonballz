import { useEffect, useState } from "react";

// useState that's saved to localStorage, so menu selections survive a reload.
// `isValid` guards against saves from an older version of the game (e.g. a saga index
// that no longer exists); anything that fails it, or can't be read, uses `initial`.
export const usePersistentState = <T,>(key: string, initial: T, isValid: (value: any) => boolean = () => true) => {
    const [value, setValue] = useState<T>(() => {
        try {
            const saved = window.localStorage.getItem(key);
            if (saved !== null) {
                const parsed = JSON.parse(saved);
                if (isValid(parsed)) {
                    return parsed;
                }
            }
        }
        catch {
            // Unreadable or blocked storage: start fresh
        }
        return initial;
    });

    useEffect(() => {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        }
        catch {
            // Storage full or blocked: the selection still works until the page reloads
        }
    }, [key, value]);

    return [value, setValue] as const;
};
