import { useState, useEffect } from 'react';

export type AdminTheme = 'light' | 'dark';

const ADMIN_THEME_CACHE_KEY = 'camhub_admin_theme_v1';

function readThemeCache(): AdminTheme {
    if (typeof window === 'undefined') return 'dark';
    try {
        const saved = localStorage.getItem(ADMIN_THEME_CACHE_KEY);
        if (saved === 'dark' || saved === 'light') return saved;
    } catch {
        // Abaikan jika storage diblokir
    }
    return 'dark';
}

export function useAdminTheme() {
    const [theme, setTheme] = useState<AdminTheme>(readThemeCache);

    useEffect(() => {
        try {
            localStorage.setItem(ADMIN_THEME_CACHE_KEY, theme);
            window.dispatchEvent(new Event('camhub:theme-sync'));
        } catch {
            // Abaikan jika storage penuh / private mode
        }
    }, [theme]);

    const toggleTheme = () => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    };

    return {
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
    };
}