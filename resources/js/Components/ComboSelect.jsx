import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * A dropdown you can type into as well as pick from, for forms (brand and product pickers).
 * options: [{ id, label }]. value: the chosen id ('' = nothing chosen). onChange(id) fires when the choice changes.
 * Typing filters the list; typing a name exactly selects it; arrow keys + Enter work. If `required` and nothing valid is
 * chosen, the browser blocks submit with a message. The list floats above the page so tables and cards can't clip it.
 */
export function ComboSelect({ options, value = '', onChange, placeholder = 'Choose…', emptyText = 'No match', required = false, disabled = false, ariaLabel }) {
    const lid = useId();
    const labelOf = (v) => options.find((o) => String(o.id) === String(v))?.label ?? '';
    const [text, setText] = useState(labelOf(value));
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const [pos, setPos] = useState({});
    const box = useRef(null);
    const inp = useRef(null);
    const last = useRef(String(value ?? '')); // last id we know about, so outside changes (e.g. a reset) can refresh the text

    const sel = String(value ?? '');
    const q = text.trim().toLowerCase();
    const list = q && labelOf(sel) !== text ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;

    // Value changed from outside (brand changed, form reset…): show the matching label, or clear the box.
    useEffect(() => {
        if (sel !== last.current) { last.current = sel; setText(labelOf(sel)); }
    }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

    // Keep the label right if options load or change after the value was set.
    useEffect(() => {
        if (sel && sel === last.current && !text) setText(labelOf(sel));
    }, [options]); // eslint-disable-line react-hooks/exhaustive-deps

    // Native validation message when required and nothing from the list is chosen.
    useEffect(() => {
        inp.current?.setCustomValidity(required && !sel ? 'Please choose an option from the list.' : '');
    }, [required, sel]);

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

    const commit = (id) => { if (id !== last.current) { last.current = id; onChange?.(id); } };
    const pick = (o) => { setText(o.label); setOpen(false); commit(String(o.id)); };
    const type = (v) => {
        setText(v); setOpen(true); setHi(0);
        const t = v.trim().toLowerCase();
        const exact = t ? options.find((o) => o.label.toLowerCase() === t) : null;
        commit(exact ? String(exact.id) : '');
    };
    const key = (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, list.length - 1)); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
        else if (e.key === 'Enter' && open && list[hi]) { e.preventDefault(); pick(list[hi]); }
        else if (e.key === 'Escape') setOpen(false);
    };

    return (
        <div ref={box} className="relative">
            <input ref={inp} role="combobox" aria-expanded={open} aria-autocomplete="list" aria-controls={lid} autoComplete="off" aria-label={ariaLabel}
                value={text} placeholder={placeholder} disabled={disabled} onChange={(e) => type(e.target.value)} onFocus={() => setOpen(true)} onKeyDown={key}
                className="input w-full pr-9 disabled:cursor-not-allowed disabled:opacity-60" />
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mute" />
            {open && !disabled && (
                <ul id={lid} role="listbox" style={pos} className="fixed z-50 max-h-60 overflow-auto rounded-md border border-line bg-card py-1 shadow-xl">
                    {list.length === 0 && <li className="px-3 py-2 text-sm text-mute">{emptyText} “{text}”.</li>}
                    {list.map((o, i) => (
                        <li key={o.id} role="option" aria-selected={String(o.id) === sel}>
                            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}
                                className={`block w-full px-3 py-2 text-left text-sm ${i === hi ? 'bg-gold/10 text-gold2' : 'hover:bg-bg'}`}>{o.label}</button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
