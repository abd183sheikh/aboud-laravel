import { useState } from 'react';
import { router } from '@inertiajs/react';

const fmt = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Choose items and quantities to return, set condition and refund, then record. Port of components/ReturnForm.tsx. */
export function ReturnForm({ saleId, items, postUrl }) {
    const [token] = useState(() => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const [rows, setRows] = useState(items.map(() => ({ qty: '0', cond: 'SEALED', refund: '0' })));
    const [method, setMethod] = useState('CASH');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const set = (k, patch) => setRows((r) => r.map((x, i) => (i === k ? { ...x, ...patch } : x)));
    const chosen = items.map((it, k) => ({ it, k, q: Number(rows[k].qty), r: Number(rows[k].refund) })).filter((x) => x.q > 0);
    const bad = chosen.find((x) => !Number.isInteger(x.q) || x.q > x.it.remaining || !(x.r > 0) || x.r > Math.round(x.q * x.it.unitPrice * 100) / 100);
    const total = chosen.reduce((s, x) => s + x.r, 0);
    const ready = chosen.length > 0 && !bad && reason.trim().length >= 3;

    const submit = () => {
        setBusy(true); setError('');
        router.post(postUrl, {
            saleId, token, refundMethod: method, reason,
            items: chosen.map((x) => ({ saleItemId: x.it.id, quantity: x.q, refundAmount: x.r, condition: x.it.noStock ? 'NO_STOCK' : rows[x.k].cond })),
        }, {
            onError: (errs) => setError(Object.values(errs)[0] ?? 'The return could not be saved.'),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <div className="space-y-4">
            {items.map((it, k) => (
                <div key={it.id} className="rounded-lg border border-line bg-card p-4">
                    <p>{it.name} <span className="text-mute">· {it.brand} · {it.size}</span></p>
                    <p className="text-xs text-mute">Paid ₹{fmt(it.unitPrice)} each · {it.remaining > 0 ? `${it.remaining} can still be returned` : 'already fully returned'}</p>
                    {it.remaining > 0 && (
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            <label className="text-xs text-mute">Quantity returned
                                <input type="number" min={0} max={it.remaining} value={rows[k].qty}
                                    onChange={(e) => set(k, { qty: e.target.value, refund: String(Math.round(Number(e.target.value) * it.unitPrice * 100) / 100) })} className="input mt-1 text-ink" />
                            </label>
                            {it.noStock ? (
                                <p className="self-end pb-2 text-xs text-mute">Attar: refund only, no stock change.</p>
                            ) : (
                                <label className="text-xs text-mute">Condition
                                    <select value={rows[k].cond} onChange={(e) => set(k, { cond: e.target.value })} className="input mt-1 text-ink">
                                        <option value="SEALED">Sealed: back to stock</option>
                                        <option value="OPENED">Opened: not restocked</option>
                                        <option value="DAMAGED">Damaged: not restocked</option>
                                    </select>
                                </label>
                            )}
                            <label className="text-xs text-mute">Refund amount
                                <input type="number" min="0" step="0.01" value={rows[k].refund} onChange={(e) => set(k, { refund: e.target.value })} className="input mt-1 text-ink" />
                            </label>
                        </div>
                    )}
                </div>
            ))}
            <div className="space-y-3 rounded-lg border border-line bg-card p-4">
                <div className="flex gap-2">
                    {['CASH', 'ONLINE'].map((m) => (
                        <button key={m} type="button" onClick={() => setMethod(m)} aria-pressed={method === m}
                            className={`flex-1 rounded-md border py-2 text-sm transition ${method === m ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute'}`}>
                            Refund by {m === 'CASH' ? 'cash' : 'online'}
                        </button>
                    ))}
                </div>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500}
                    placeholder="Reason for return (required): e.g. wrong fragrance, changed mind, damaged on delivery" className="input" aria-label="Reason" />
            </div>
            {bad && <p role="alert" className="text-sm text-red-300">Check {bad.it.name}: quantity up to {bad.it.remaining}, and a refund above 0 and no more than the price paid.</p>}
            {error && <p role="alert" className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-sm text-red-300">{error}</p>}
            <p className="text-xs text-mute">Sealed bottles go back into stock automatically. Opened or damaged bottles are refunded but not restocked, so they can’t be resold.</p>
            <button className="btn w-full" disabled={!ready || busy} onClick={submit}>{busy ? 'Saving…' : `Record return · refund ₹${fmt(total)}`}</button>
        </div>
    );
}
