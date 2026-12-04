import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import StaffLayout from '../../Layouts/StaffLayout';
import { Field } from '../../Components/Field';

const fmt = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = (n) => Math.round(n * 100) / 100;
const seg = (on) => `flex-1 rounded-md border py-2.5 text-sm transition ${on ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute'}`;
const blank = (id) => ({ id, name: '', size: '', price: '', qty: '1' });

/** Attar is sold free-form: no product record and no stock. Several attars per sale. Port of components/AttarForm.tsx. */
export default function Attar({ names, sizes, postUrl }) {
    const props = usePage().props;
    const { auth } = props;
    const isOwner = auth?.user?.role === 'OWNER';
    const [lines, setLines] = useState([blank(1)]);
    const [nextId, setNextId] = useState(2);
    const [customer, setCustomer] = useState('');
    const [channel, setChannel] = useState('STORE');
    const [pay, setPay] = useState('CASH');
    const [cash, setCash] = useState('');
    const [note, setNote] = useState('');
    const [review, setReview] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const chips = [...new Set(['3ml', '6ml', '12ml', ...sizes])].slice(0, 10);

    const patch = (id, k, v) => { setReview(false); setLines((ls) => ls.map((l) => (l.id === id ? { ...l, [k]: v } : l))); };
    const add = () => { setReview(false); setLines((ls) => [...ls, blank(nextId)]); setNextId((n) => n + 1); };
    const remove = (id) => { setReview(false); setLines((ls) => ls.filter((l) => l.id !== id)); };

    const calc = lines.map((l) => ({ ...l, p: Number(l.price), q: Number(l.qty) }));
    const lineErr = (l) => (!l.name.trim() ? 'Enter the attar name.' : !l.size.trim() ? 'Choose or type a size.' : !(l.p > 0) ? 'Enter the selling price.' : !Number.isInteger(l.q) || l.q < 1 ? 'Enter a whole quantity of 1 or more.' : '');
    const total = cents(calc.reduce((s, l) => s + cents((l.q || 0) * (l.p || 0)), 0));
    const cashN = cents(Number(cash));
    const onlineN = cents(total - cashN);
    const bad = calc.findIndex((l) => lineErr(l));
    const err = !customer.trim() ? 'Enter the customer name.' : bad >= 0 ? `Attar ${bad + 1}: ${lineErr(calc[bad])}` : pay === 'PARTIAL' && !(cashN > 0 && cashN < total) ? 'For a partial payment, cash must be more than 0 and less than the total.' : '';

    const submit = () => {
        setBusy(true); setError('');
        router.post(postUrl, {
            items: calc.map((l) => ({ attarName: l.name, size: l.size, unitPrice: l.p, quantity: l.q })),
            channel, paymentMethod: pay, cashAmount: pay === 'PARTIAL' ? cashN : undefined, customerName: customer.trim(), note: note || undefined,
        }, {
            onError: (errs) => { setError(Object.values(errs)[0] ?? 'Could not save the sale.'); setReview(false); },
            onFinish: () => setBusy(false),
        });
    };

    const body = (
        <div className="max-w-2xl space-y-5">
            <div>
                <h1 className="font-serif text-4xl">Attar sale</h1>
                <p className="mt-1 text-sm text-mute">Attar is sold separately from perfumes: no stock is kept. It still counts in revenue.</p>
            </div>
            <datalist id="attar-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
            {calc.map((l, i) => (
                <section key={l.id} className="space-y-4 rounded-lg border border-line bg-card p-5">
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-xl">Attar {i + 1}</h2>
                        {lines.length > 1 && <button type="button" onClick={() => remove(l.id)} className="text-sm text-mute transition hover:text-red-300">Remove</button>}
                    </div>
                    <label className="block text-sm text-mute">Attar name
                        <input list="attar-names" value={l.name} onChange={(e) => patch(l.id, 'name', e.target.value)} maxLength={100} autoFocus={i === 0} className="input mt-1.5 text-ink" />
                    </label>
                    <div>
                        <label className="block text-sm text-mute">Size
                            <input value={l.size} onChange={(e) => patch(l.id, 'size', e.target.value)} maxLength={20} placeholder="e.g. 6ml" className="input mt-1.5 text-ink" />
                        </label>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {chips.map((c) => (
                                <button key={c} type="button" onClick={() => patch(l.id, 'size', l.size === c ? '' : c)} aria-pressed={l.size === c}
                                    className={`rounded-full border px-3 py-1 text-sm transition ${l.size === c ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute hover:text-gold2'}`}>{c}</button>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <label className="block text-sm text-mute">Selling price (each)
                            <input type="number" min="0.01" step="0.01" value={l.price} onChange={(e) => patch(l.id, 'price', e.target.value)} className="input mt-1.5 text-ink" />
                        </label>
                        <label className="block text-sm text-mute">Quantity
                            <input type="number" min={1} step={1} value={l.qty} onChange={(e) => patch(l.id, 'qty', e.target.value)} className="input mt-1.5 text-ink" />
                        </label>
                    </div>
                    <p className="text-right text-sm text-mute">Line total <span className="text-gold2">₹{fmt(cents((l.q || 0) * (l.p || 0)))}</span></p>
                </section>
            ))}
            <button type="button" onClick={add} className="w-full rounded-md border border-dashed border-gold/60 py-3 text-sm text-gold2 transition hover:bg-gold/10">+ Add another attar</button>

            <section className="space-y-5 rounded-lg border border-line bg-card p-5">
                <label className="block text-sm text-mute">Customer name
                    <input value={customer} onChange={(e) => setCustomer(e.target.value)} maxLength={100} className="input mt-1.5 text-ink" />
                </label>
                <div className="space-y-2">
                    <p className="text-xs text-mute">Sold at</p>
                    <div className="flex gap-2">{['STORE', 'WEBSITE'].map((c) => <button key={c} type="button" onClick={() => { setChannel(c); setReview(false); }} aria-pressed={channel === c} className={seg(channel === c)}>{c === 'STORE' ? 'Store' : 'Website'}</button>)}</div>
                </div>
                <div className="space-y-2">
                    <p className="text-xs text-mute">Payment received</p>
                    <div className="flex gap-2">{[['CASH', 'Cash'], ['ONLINE', 'Online'], ['PARTIAL', 'Partial']].map(([k, l]) => <button key={k} type="button" onClick={() => { setPay(k); setReview(false); }} aria-pressed={pay === k} className={seg(pay === k)}>{l}</button>)}</div>
                    {pay === 'PARTIAL' && (
                        <div className="grid grid-cols-2 gap-2">
                            <label className="text-xs text-mute">Paid in cash<input type="number" min="0" step="0.01" value={cash} onChange={(e) => { setCash(e.target.value); setReview(false); }} className="input mt-1 text-ink" /></label>
                            <label className="text-xs text-mute">Paid online<input type="number" min="0" step="0.01" value={cash === '' ? '' : String(onlineN)} onChange={(e) => { setCash(e.target.value === '' ? '' : String(cents(total - Number(e.target.value)))); setReview(false); }} className="input mt-1 text-ink" /></label>
                            <p className={`col-span-2 text-xs ${cash !== '' && err.startsWith('For a partial') ? 'text-red-300' : 'text-mute'}`}>Cash ₹{fmt(cashN || 0)} + Online ₹{fmt(onlineN || 0)} = ₹{fmt(total)}</p>
                        </div>
                    )}
                </div>
                <textarea value={note} onChange={(e) => { setNote(e.target.value); setReview(false); }} rows={2} maxLength={500} placeholder="Description (optional)" className="input" aria-label="Description" />
            </section>

            {error && <p role="alert" className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-sm text-red-300">{error}</p>}
            {review ? (
                <div className="rounded-lg border border-gold/40 bg-card p-5">
                    <h3 className="font-serif text-xl">Confirm this sale</h3>
                    <ul className="my-3 space-y-1 text-sm">{calc.map((l) => <li key={l.id} className="flex justify-between gap-3"><span>{l.q} × {l.name.trim()} · {l.size.trim()} <span className="text-mute">at ₹{fmt(l.p)}</span></span><span>₹{fmt(cents(l.q * l.p))}</span></li>)}</ul>
                    <p className="text-xs text-mute">{channel === 'STORE' ? 'Store' : 'Website'}{customer ? ` · ${customer}` : ''} · Payment: {pay === 'PARTIAL' ? `Partial · ₹${fmt(cashN)} cash + ₹${fmt(onlineN)} online` : pay === 'CASH' ? 'Cash' : 'Online'}</p>
                    <p className="mt-2 flex justify-between border-t border-line pt-3 text-xl"><span>Total</span><span className="text-gold2">₹{fmt(total)}</span></p>
                    <div className="mt-4 flex gap-3">
                        <button className="btn flex-1" disabled={busy} onClick={submit}>{busy ? 'Saving…' : 'Complete sale'}</button>
                        <button className="rounded-md border border-line px-4 text-sm text-mute" disabled={busy} onClick={() => setReview(false)}>Back</button>
                    </div>
                </div>
            ) : (
                <div className="space-y-2">
                    <div className="flex items-center justify-between rounded-lg border border-line bg-card p-5">
                        <p className="text-xl">Total <span className="text-gold2">₹{fmt(total)}</span></p>
                        <button className="btn" disabled={!!err} onClick={() => setReview(true)}>Review</button>
                    </div>
                    {err && <p className="text-xs text-mute">{err}</p>}
                </div>
            )}
        </div>
    );
    return isOwner ? <OwnerLayout>{body}</OwnerLayout> : <StaffLayout canAdd={!!props.canAdd}>{body}</StaffLayout>;
}
