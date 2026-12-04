import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Brand filter you can type into as well as pick from. Empty box = all brands. If what you type matches exactly one brand it is
 * chosen automatically, otherwise pick from the list (arrow keys + Enter work). The list floats above the page so tables can't clip it.
 * Used inside GET filter forms (hidden input `name`) and in the New sale page (controlled with onChange).
 */
export function BrandSelect({ brands, name, value = '', onChange, placeholder = 'All brands' }) {
    const lid = useId();
    const find = (v) => brands.find((b) => String(b.id) === String(v));
    const [sel, setSel] = useState(value == null ? '' : String(value));
    const [text, setText] = useState(find(value)?.name ?? '');
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const [pos, setPos] = useState({});
    const box = useRef(null);
    const inp = useRef(null);

    const q = text.trim().toLowerCase();
    const chosen = find(sel);
    const matches = q && chosen?.name !== text ? brands.filter((b) => b.name.toLowerCase().includes(q)) : brands;
    const list = [{ id: '', name: 'All brands' }, ...matches];

    const place = useCallback(() => {
        const r = inp.current?.getBoundingClientRect();
        if (!r) return;
        const below = window.innerHeight - r.bottom;
        setPos({ left: r.left, width: Math.max(r.width, 200), ...(below < 260 && r.top > below ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
    }, []);
    useEffect(() => {
        if (!open) return undefined;
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, true);
        const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', away);
        return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); document.removeEventListener('mousedown', away); };
    }, [open, place]);

    const choose = (id) => { if (id !== sel) { setSel(id); onChange?.(id); } };
    const pick = (b) => { const id = b.id === '' ? '' : String(b.id); setText(id === '' ? '' : b.name); setOpen(false); choose(id); };
    const type = (v) => {
        setText(v); setOpen(true);
        const t = v.trim().toLowerCase();
        let id = '';
        if (t) {
            const exact = brands.find((b) => b.name.toLowerCase() === t);
            const some = brands.filter((b) => b.name.toLowerCase().includes(t));
            id = exact ? String(exact.id) : some.length === 1 ? String(some[0].id) : '';
            setHi(some.length ? 1 : 0);
        } else setHi(0);
        choose(id);
    };
    const key = (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, list.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
        else if (e.key === 'Enter' && open && list[hi]) { e.preventDefault(); pick(list[hi]); }
        else if (e.key === 'Escape') setOpen(false);
    };

    return (
        <div ref={box} className="relative">
            {name && <input type="hidden" name={name} value={sel} />}
            <input ref={inp} role="combobox" aria-expanded={open} aria-autocomplete="list" aria-controls={lid} autoComplete="off" aria-label="Brand"
                value={text} placeholder={placeholder} onChange={(e) => type(e.target.value)} onFocus={() => setOpen(true)} onKeyDown={key} className="input w-full pr-9" />
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mute" />
            {open && (
                <ul id={lid} role="listbox" style={pos} className="fixed z-50 max-h-60 overflow-auto rounded-md border border-line bg-card py-1 shadow-xl">
                    {list.length === 1 && <li className="px-3 py-2 text-sm text-mute">No brand matches “{text}”.</li>}
                    {list.map((b, i) => (
                        <li key={b.id === '' ? 'all' : b.id} role="option" aria-selected={String(b.id) === sel}>
                            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(b)}
                                className={`block w-full px-3 py-2 text-left text-sm ${i === hi ? 'bg-gold/10 text-gold2' : 'hover:bg-bg'} ${b.id === '' ? 'text-mute' : ''}`}>{b.name}</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
