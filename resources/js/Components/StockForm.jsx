import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Field } from './Field';

/** Adds stock to one product. Brand narrows the product list. Port of components/StockForm.tsx. */
export function StockForm({ brands, products, postUrl }) {
    const [token] = useState(() => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    const [brand, setBrand] = useState('');
    const form = useForm({ token, productId: '', quantity: '', unitCost: '', supplier: '', note: '' });
    const list = products.filter((p) => String(p.brandId) === brand);
    const cur = products.find((p) => String(p.id) === String(form.data.productId));
    const err = Object.values(form.errors)[0];
    return (
        <form onSubmit={(e) => { e.preventDefault(); form.post(postUrl, { preserveScroll: true, onSuccess: () => form.setData({ ...form.data, quantity: '', unitCost: '', note: '' }) }); }} className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand">
                <select value={brand} onChange={(e) => { setBrand(e.target.value); form.setData('productId', ''); }} className="input">
                    <option value="">Choose a brand</option>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
            </Field>
            <Field label={`Product${cur ? ` (in stock: ${cur.stock})` : ''}`}>
                <select value={form.data.productId} onChange={(e) => form.setData('productId', e.target.value)} className="input" disabled={!brand} required>
                    <option value="">{brand ? 'Choose product' : 'Choose a brand first'}</option>
                    {list.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
            </Field>
            <Field label="Quantity to add">
                <input type="number" min={1} step={1} required value={form.data.quantity} onChange={(e) => form.setData('quantity', e.target.value)} className="input" />
            </Field>
            <Field label="Purchase cost per bottle">
                <input type="number" min="0.01" step="0.01" required value={form.data.unitCost} onChange={(e) => form.setData('unitCost', e.target.value)} className="input" />
            </Field>
            <Field label="Supplier (optional)">
                <input value={form.data.supplier} onChange={(e) => form.setData('supplier', e.target.value)} className="input" />
            </Field>
            <Field label="Notes (optional)">
                <input value={form.data.note} onChange={(e) => form.setData('note', e.target.value)} className="input" />
            </Field>
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <button className="btn" disabled={form.processing}>{form.processing ? 'Saving…' : 'Add stock'}</button>
                {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
            </div>
        </form>
    );
}
