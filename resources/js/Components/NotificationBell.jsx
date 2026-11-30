import { Link, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';

/** Stock alert bell. Refreshes on every page change, every 30s, and when the tab regains focus. */
export function NotificationBell({ initial, owner }) {
    const [data, setData] = useState(initial);
    const [open, setOpen] = useState(false);
    const [ping, setPing] = useState(false);
    const prev = useRef(initial.count);
    const box = useRef(null);
    const url = usePage().url;
    const [pos, setPos] = useState({ left: 8, top: 56, width: 320 });

    // Place the dropdown under the bell but always inside the screen (fixed, measured from the bell).
    const place = useCallback(() => {
        const el = box.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const vw = window.innerWidth;
        const width = Math.min(320, vw - 16);
        let left = r.right - width;              // try right-aligned with the bell
        if (left < 8) left = r.left;             // no room on the left: open to the right instead
        left = Math.max(8, Math.min(left, vw - width - 8));
        setPos({ left, top: r.bottom + 8, width });
    }, []);

    const load = useCallback(async () => {
        try {
            const r = await fetch('/api/notifications', { cache: 'no-store', credentials: 'same-origin' });
            if (!r.ok) return;
            const d = await r.json();
            if (d.count > prev.current) { setPing(true); setTimeout(() => setPing(false), 4000); }
            prev.current = d.count;
            setData(d);
        } catch { /* offline: keep what we have */ }
    }, []);

    useEffect(() => { load(); }, [url, load]);
    useEffect(() => {
        const t = setInterval(load, 30000);
        const f = () => { if (document.visibilityState === 'visible') load(); };
        document.addEventListener('visibilitychange', f);
        window.addEventListener('focus', f);
        return () => { clearInterval(t); document.removeEventListener('visibilitychange', f); window.removeEventListener('focus', f); };
    }, [load]);
    useEffect(() => {
        if (!open) return;
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
    }, [open, place]);
    useEffect(() => {
        if (!open) return;
        const c = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
        const k = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', c);
        document.addEventListener('keydown', k);
        return () => { document.removeEventListener('mousedown', c); document.removeEventListener('keydown', k); };
    }, [open]);

    const out = data.items.some((a) => a.kind === 'OUT');
    return (
        <div ref={box} className="relative">
            <button type="button" onClick={() => { setOpen((o) => !o); load(); }} aria-expanded={open}
                aria-label={data.count ? `${data.count} stock alerts` : 'No stock alerts'}
                className="relative rounded-md p-1.5 text-mute transition hover:text-gold2">
                <Bell size={20} />
                {data.count > 0 && (
                    <span className={`absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold ${out ? 'bg-red-500 text-white' : 'bg-gold text-bg'} ${ping ? 'animate-bounce' : ''}`}>
                        {data.count > 99 ? '99+' : data.count}
                    </span>
                )}
            </button>
            {open && (
                <div style={{ position: 'fixed', left: pos.left, top: pos.top, width: pos.width }} className="z-50 overflow-hidden rounded-lg border border-line bg-card shadow-2xl">
                    <p className="border-b border-line px-4 py-3 font-serif text-lg">Stock alerts</p>
                    {data.items.length === 0 ? (
                        <p className="px-4 py-6 text-center text-sm text-mute">All stocked up. No alerts.</p>
                    ) : (
                        <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
                            {data.items.map((a) => {
                                const row = (
                                    <>
                                        <span className={`mr-2 rounded px-1.5 py-0.5 text-[10px] ${a.kind === 'OUT' ? 'bg-red-950 text-red-300' : 'bg-gold/15 text-gold2'}`}>{a.kind === 'OUT' ? 'OUT' : 'LOW'}</span>
                                        {a.message}
                                    </>
                                );
                                return (
                                    <li key={a.id}>
                                        {owner ? <Link href={`/products/${a.productId}`} onClick={() => setOpen(false)} className="block px-4 py-3 hover:bg-bg">{row}</Link> : <p className="px-4 py-3">{row}</p>}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {owner && (
                        <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm text-gold2 hover:bg-bg">
                            {data.count > data.items.length ? `View all ${data.count} alerts` : 'View alerts page'}
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
}