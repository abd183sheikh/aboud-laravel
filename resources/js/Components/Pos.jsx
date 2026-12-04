import { useEffect, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { BrandSelect } from './BrandSelect';

const STEP = 6; // how many perfumes show first, and how many more each press of Show more adds
const fmt = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = (n) => Math.round(n * 100) / 100;

/** Point of sale: pick perfumes, set quantities and rates, take payment, then confirm. Port of components/Pos.tsx. */
export function Pos({ products, currency, postUrl }) {
    const sym = currency === 'INR' ? '₹' : currency + ' ';
    const [q, setQ] = useState('');
    const [brand, setBrand] = useState('');
    const [size, setSize] = useState('');
    const [stockF, setStockF] = useState('');
    const [visible, setVisible] = useState(STEP);
    const [cart, setCart] = useState([]);
    const [channel, setChannel] = useState('STORE');
    const [note, setNote] = useState('');
    const [customer, setCustomer] = useState('');
    const [orderId, setOrderId] = useState('');
    const [review, setReview] = useState(false);
    const [error, setError] = useState('');
    const [pay, setPay] = useState('CASH');
    const [cash, setCash] = useState('');
    const [busy, setBusy] = useState(false);
    const [sheet, setSheet] = useState(false);

    useEffect(() => { document.body.style.overflow = sheet ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [sheet]);
    useEffect(() => { if (cart.length === 0) setSheet(false); }, [cart.length]);

    const brands = useMemo(() => [...new Map(products.map((p) => [p.brandId, p.brand])).entries()].sort((a, b) => a[1].localeCompare(b[1])), [products]);
    const sizes = useMemo(() => [...new Set(products.map((p) => p.size))].sort(), [products]);
    const list = useMemo(() => {
        const t = q.trim().toLowerCase();
        return products.filter((p) => (!t || `${p.name} ${p.brand} ${p.sku}`.toLowerCase().includes(t))
            && (!brand || String(p.brandId) === brand) && (!size || p.size === size)
            && (!stockF || (stockF === 'in' ? p.stock > 0 : stockF === 'out' ? p.stock === 0 : p.stock > 0 && p.stock <= p.low)));
    }, [q, brand, size, stockF, products]);
    const shown = list.slice(0, visible);
    useEffect(() => { setVisible(STEP); }, [q, brand, size, stockF]); // a new search or filter starts again from the first 6

    const inCart = (id) => cart.find((l) => l.p.id === id);
    const add = (p) => { setReview(false); setCart((c) => c.some((l) => l.p.id === p.id) ? c.map((l) => (l.p.id === p.id && Number(l.qty) < p.stock ? { ...l, qty: String(Number(l.qty) + 1) } : l)) : [...c, { p, qty: '1', price: String(p.price) }]); };
    const dec = (p) => { setReview(false); setCart((c) => c.flatMap((l) => (l.p.id !== p.id ? [l] : Number(l.qty) <= 1 ? [] : [{ ...l, qty: String(Number(l.qty) - 1) }]))); };
    const set = (id, k, v) => { setReview(false); setCart((c) => c.map((l) => (l.p.id === id ? { ...l, [k]: v } : l))); };

    const lines = cart.map((l) => ({ ...l, n: Number(l.qty), pr: Number(l.price) }));
    const problem = (l) => (!Number.isInteger(l.n) || l.n < 1 ? 'Enter a quantity' : l.n > l.p.stock ? `Only ${l.p.stock} in stock` : !(l.pr > 0) ? 'Rate must be above zero' : '');
    const valid = lines.length > 0 && lines.every((l) => !problem(l)) && customer.trim().length > 0;
    const total = lines.reduce((s, l) => s + (l.n || 0) * (l.pr || 0), 0);
    const totalC = cents(total);
    const cashN = cents(Number(cash));
    const onlineN = cents(totalC - cashN);
    const payErr = pay === 'PARTIAL' && !(cashN > 0 && cashN < totalC) ? 'For a partial payment, cash must be more than 0 and less than the total.' : '';
    const bottles = lines.reduce((a, l) => a + (l.n || 0), 0);

    const submit = () => {
        setBusy(true);
        setError('');
        router.post(postUrl, {
            channel, paymentMethod: pay, cashAmount: pay === 'PARTIAL' ? cashN : undefined,
            note: note || undefined, customerName: customer.trim(), externalOrderId: orderId || undefined,
            items: lines.map((l) => ({ productId: l.p.id, quantity: l.n, unitPrice: l.pr })),
        }, {
            onError: (errs) => { setError(Object.values(errs)[0] ?? 'Could not save the sale.'); setReview(false); },
            onFinish: () => setBusy(false),
        });
    };

    const panel = (
        <div className="space-y-4">
            <div className="rounded-lg border border-line bg-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-serif text-2xl">This sale</h2>
                    <button type="button" onClick={() => setSheet(false)} className="rounded-md border border-line px-3 py-1.5 text-sm text-mute lg:hidden">Close</button>
                </div>
                {cart.length === 0 ? <p className="py-4 text-center text-sm text-mute">Choose a perfume from the list.</p> : lines.map((l) => (
                    <div key={l.p.id} className="space-y-2 border-b border-line pb-4 last:border-0">
                        <div className="flex justify-between gap-2">
                            <p className="text-sm">{l.p.name} <span className="text-mute">· {l.p.size}</span></p>
                            <button onClick={() => { setReview(false); setCart((c) => c.filter((x) => x.p.id !== l.p.id)); }} className="text-xs text-mute hover:text-red-300" aria-label={`Remove ${l.p.name}`}>Remove</button>
                        </div>
                        <div className="flex items-end gap-2">
                            <label className="text-xs text-mute">Qty<input type="number" min={1} max={l.p.stock} value={l.qty} onChange={(e) => set(l.p.id, 'qty', e.target.value)} className="input mt-1 w-20 text-ink" /></label>
                            <label className="flex-1 text-xs text-mute">Rate per bottle<input type="number" min="0.01" step="0.01" value={l.price} onChange={(e) => set(l.p.id, 'price', e.target.value)} className="input mt-1 text-ink" /></label>
                        </div>
                        <p className="flex justify-between text-xs text-mute"><span>Usual rate {sym}{fmt(l.p.price)}</span><span className="text-sm text-gold2">{sym}{fmt((l.n || 0) * (l.pr || 0))}</span></p>
                        {problem(l) && <p className="text-xs text-red-300">{problem(l)}</p>}
                    </div>
                ))}
                <input value={customer} onChange={(e) => { setCustomer(e.target.value); setReview(false); }} placeholder="Customer name (required)" maxLength={100} required className="input" aria-label="Customer name" />
                {!customer.trim() && <p className="-mt-2 text-xs text-red-300">Enter the customer name to continue.</p>}
                <div className="flex gap-2">
                    {['STORE', 'WEBSITE'].map((c) => (
                        <button key={c} type="button" onClick={() => setChannel(c)} aria-pressed={channel === c} className={`flex-1 rounded-md border py-2 text-sm transition ${channel === c ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute'}`}>{c === 'STORE' ? 'Store' : 'Website'}</button>
                    ))}
                </div>
                {channel === 'WEBSITE' && <input value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="Website order ID (optional)" className="input" />}
                <div className="space-y-2">
                    <p className="text-xs text-mute">Payment received</p>
                    <div className="flex gap-2">
                        {[['CASH', 'Cash'], ['ONLINE', 'Online'], ['PARTIAL', 'Partial']].map(([k, l]) => (
                            <button key={k} type="button" onClick={() => { setPay(k); setReview(false); }} aria-pressed={pay === k} className={`flex-1 rounded-md border py-2 text-sm transition ${pay === k ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute'}`}>{l}</button>
                        ))}
                    </div>
                    {pay === 'PARTIAL' && (
                        <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs text-mute">Paid in cash<input type="number" min="0" step="0.01" value={cash} onChange={(e) => { setCash(e.target.value); setReview(false); }} className="input mt-1 text-ink" /></label>
                            <label className="text-xs text-mute">Paid online<input type="number" min="0" step="0.01" value={cash === '' ? '' : String(onlineN)} onChange={(e) => { setCash(e.target.value === '' ? '' : String(cents(totalC - Number(e.target.value)))); setReview(false); }} className="input mt-1 text-ink" /></label>
                            {cash !== '' && payErr ? <p className="col-span-2 text-xs text-red-300">{payErr}</p> : <p className="col-span-2 text-xs text-mute">Cash {sym}{fmt(cashN || 0)} + Online {sym}{fmt(onlineN || 0)} = {sym}{fmt(totalC)}</p>}
                        </div>
                    )}
                </div>
                <textarea value={note} onChange={(e) => { setNote(e.target.value); setReview(false); }} placeholder="Description (optional)" maxLength={500} rows={2} className="input" aria-label="Description" />
            </div>
            {error && <p role="alert" className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-sm text-red-300">{error}</p>}
            {review ? (
                <div className="rounded-lg border border-gold/40 bg-card p-5">
                    <h3 className="font-serif text-xl">Confirm this sale</h3>
                    <ul className="my-3 space-y-1 text-sm">{lines.map((l) => <li key={l.p.id} className="flex justify-between"><span>{l.n} × {l.p.name} {l.p.size}</span><span>{fmt(l.n * l.pr)}</span></li>)}</ul>
                    {customer && <p className="text-xs text-mute">Customer: {customer}</p>}
                    <p className="text-xs text-mute">Payment: {pay === 'PARTIAL' ? `Partial · ${sym}${fmt(cashN)} cash + ${sym}${fmt(onlineN)} online` : pay === 'CASH' ? 'Cash' : 'Online'}</p>
                    <p className="mt-2 flex justify-between border-t border-line pt-3 text-xl"><span>{channel === 'STORE' ? 'Store' : 'Website'}</span><span className="text-gold2">{sym}{fmt(total)}</span></p>
                    <div className="mt-4 flex gap-3">
                        <button className="btn flex-1" disabled={busy} onClick={submit}>{busy ? 'Saving…' : 'Complete sale'}</button>
                        <button className="rounded-md border border-line px-4 text-sm text-mute" disabled={busy} onClick={() => setReview(false)}>Back</button>
                    </div>
                </div>
            ) : (
                <div className="flex items-center justify-between rounded-lg border border-line bg-card p-5">
                    <p className="text-xl">Total <span className="text-gold2">{sym}{fmt(total)}</span></p>
                    <button className="btn" disabled={!valid || !!payErr} onClick={() => setReview(true)}>Review</button>
                </div>
            )}
        </div>
    );

    return (
        <div className={`grid gap-8 lg:grid-cols-[1fr_380px] ${cart.length ? 'pb-24' : ''} lg:pb-0`}>
            <section className="min-w-0 space-y-4">
                <div className="flex flex-wrap gap-3">
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search perfume, brand or SKU" className="input min-w-[12rem] flex-1" aria-label="Search" />
                    <div className="w-44"><BrandSelect brands={brands.map(([id, n]) => ({ id, name: n }))} value={brand} onChange={setBrand} /></div>
                    <select value={size} onChange={(e) => setSize(e.target.value)} className="input w-32" aria-label="Size"><option value="">Any size</option>{sizes.map((z) => <option key={z}>{z}</option>)}</select>
                    <select value={stockF} onChange={(e) => setStockF(e.target.value)} className="input w-36" aria-label="Stock"><option value="">All stock</option><option value="in">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
                </div>
                <p className="text-sm text-mute">{list.length} perfume{list.length === 1 ? '' : 's'} · press Add on a perfume to put it in the sale</p>
                {list.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-10 text-center text-mute">No perfumes match these filters.</p>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {shown.map((p) => {
                            const c = inCart(p.id);
                            return (
                                <div key={p.id} className={`flex flex-col justify-between rounded-lg border bg-card p-4 text-left transition ${p.stock === 0 ? 'opacity-60' : ''} ${c ? 'border-gold' : 'border-line'}`}>
                                    <span>
                                        <span className="block text-[11px] uppercase tracking-[0.2em] text-mute">{p.brand}</span>
                                        <span className="mt-1 block font-serif text-xl leading-tight">{p.name}</span>
                                        <span className="block text-xs text-mute">{p.size} · {p.sku}</span>
                                        {p.description && <span className="mt-2 line-clamp-2 block text-xs text-mute">{p.description}</span>}
                                    </span>
                                    <span className="mt-3 flex items-end justify-between">
                                        <span className="font-serif text-2xl text-gold2">{sym}{fmt(p.price)}</span>
                                        <span className={`text-xs ${p.stock === 0 ? 'text-red-400' : p.stock <= p.low ? 'text-gold2' : 'text-emerald-400'}`}>
                                            {p.stock === 0 ? 'Out of stock' : p.stock <= p.low ? `Low · ${p.stock} left` : `${p.stock} in stock`}
                                        </span>
                                    </span>
                                    {c ? (
                                        <div className="mt-4 flex items-center justify-between rounded-md border border-gold p-1" role="group" aria-label={`${p.name} quantity`}>
                                            <button type="button" onClick={() => dec(p)} aria-label={Number(c.qty) <= 1 ? `Remove ${p.name} from sale` : `One less ${p.name}`} className="flex h-10 w-14 items-center justify-center rounded text-xl text-gold2 transition hover:bg-gold/10">
                                                {Number(c.qty) <= 1 ? <Trash2 size={18} /> : '−'}
                                            </button>
                                            <span className="text-lg font-semibold tabular-nums">{c.qty}</span>
                                            <button type="button" disabled={Number(c.qty) >= p.stock} onClick={() => add(p)} aria-label={`One more ${p.name}`} className="flex h-10 w-14 items-center justify-center rounded text-xl text-gold2 transition hover:bg-gold/10 disabled:opacity-40">+</button>
                                        </div>
                                    ) : (
                                        <button type="button" className="btn mt-4 w-full" disabled={p.stock === 0} onClick={() => add(p)} aria-label={`Add ${p.name} ${p.size} to sale`}>{p.stock === 0 ? 'Out of stock' : 'Add'}</button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
                {list.length > STEP && (
                    <div className="flex flex-col items-center gap-2 pt-2">
                        <p className="text-sm text-mute">Showing {Math.min(visible, list.length)} of {list.length}</p>
                        {visible < list.length && (
                            <button type="button" onClick={() => setVisible((v) => v + STEP)} className="rounded-md border border-gold px-6 py-2.5 text-sm font-semibold text-gold2 transition hover:bg-gold/10">
                                Show {Math.min(STEP, list.length - visible)} more
                            </button>
                        )}
                    </div>
                )}
            </section>

            {sheet && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSheet(false)} />}
            {cart.length > 0 && !sheet && (
                <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-side p-3 lg:hidden">
                    <button type="button" onClick={() => setSheet(true)} className="btn flex w-full items-center justify-between">
                        <span>{bottles} bottle{bottles === 1 ? '' : 's'} · {sym}{fmt(total)}</span><span>View sale ›</span>
                    </button>
                </div>
            )}
            <aside aria-label="This sale" className={`lg:sticky lg:top-6 lg:block lg:self-start ${sheet ? 'sheet-in fixed inset-x-0 bottom-0 z-40 max-h-[88vh] overflow-y-auto rounded-t-2xl border-t border-line bg-bg p-4 shadow-2xl' : 'hidden'}`}>
                {panel}
            </aside>
        </div>
    );
}
