import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

/** Dark is the default. The choice is remembered on this device. */
export function ThemeToggle() {
    const [light, setLight] = useState(false);
    useEffect(() => { setLight(document.documentElement.getAttribute('data-theme') === 'light'); }, []);
    const toggle = () => {
        const next = !light;
        setLight(next);
        if (next) document.documentElement.setAttribute('data-theme', 'light');
        else document.documentElement.removeAttribute('data-theme');
        try { localStorage.setItem('aboud-theme', next ? 'light' : 'dark'); } catch { /* private mode */ }
    };
    return (
        <button type="button" onClick={toggle} aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
            className="rounded-md p-2 text-mute transition hover:text-gold2">
            {light ? <Moon size={20} /> : <Sun size={20} />}
        </button>
    );
}
