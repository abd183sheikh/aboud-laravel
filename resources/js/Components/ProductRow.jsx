import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ComboSelect } from './ComboSelect';

/** A table row that turns into inputs in place when you press Edit. A stock change here is saved as an ADJUSTMENT movement, so history stays accurate. */
export function ProductRow({ p, brands }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({
        name: p.name, brandId: String(p.brandId), size: p.size, sku: p.sku,
        costPrice: p.cost, sellingPrice: p.price, stock: p.stock, lowStockThreshold: p.low, description: p.description ?? '',
    });
    const err = Object.values(form.errors)[0];
    // Stock is sent only when the owner changed it, together with the value he saw, so a sale made meanwhile is never overwritten.
    const save = () => {
        form.transform((d) => {
            const { stock, ...rest } = d;
            return String(stock) === String(p.stock) || stock === '' ? rest : { ...rest, stock, stockWas: p.stock };
        });
        form.post(`/products/${p.id}`, { preserveScroll: true, onSuccess: () => setEditing(false) });
    };
    const c = 'p-2 align-top';

    if (!editing) {
        return (
            <tr className="border-t border-line">
                <td className="p-3">{p.name}</td><td className="p-3 text-mute">{p.brandName}</td><td className="p-3">{p.size}</td><td className="p-3 text-mute">{p.sku}</td>
                <td className="p-3">{p.cost}</td><td className="p-3 text-gold2">{p.price}</td><td className="p-3">{p.stock}</td>
                <td className="p-3">
                    <div className="flex gap-3 text-mute">
                        <button type="button" onClick={() => { form.setData('stock', p.stock); setEditing(true); }} className="rounded-md border border-line px-3 py-1 transition hover:border-gold hover:text-gold2">Edit</button>
                        <button type="button" className="py-1 transition hover:text-gold2" onClick={() => router.post(`/products/${p.id}/toggle`, {}, { preserveScroll: true })}>
                            {p.status === 'ACTIVE' ? 'Archive' : 'Restore'}
                        </button>
                    </div>
                </td>
            </tr>
        );
    }

    const list = brands.some((b) => String(b.id) === String(p.brandId)) ? brands : [...brands, { id: p.brandId, name: p.brandName }];
    return (
        <tr className="border-t border-gold/40 bg-gold/5">
            <td className={c}><input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus className="input min-w-[8rem]" aria-label="Perfume name" /></td>
            <td className={c}>
                <div className="min-w-[11rem]">
                    <ComboSelect ariaLabel="Brand" placeholder="Choose a brand" required options={list.map((b) => ({ id: String(b.id), label: b.name }))}
                        value={String(form.data.brandId)} onChange={(id) => form.setData('brandId', id)} />
                </div>
            </td>
            <td className={c}><input value={form.data.size} onChange={(e) => form.setData('size', e.target.value)} required className="input w-24" aria-label="Size" /></td>
            <td className={c}><input value={form.data.sku} onChange={(e) => form.setData('sku', e.target.value)} required className="input min-w-[7rem]" aria-label="SKU" /></td>
            <td className={c}><input type="number" step="0.01" min="0.01" value={form.data.costPrice} onChange={(e) => form.setData('costPrice', e.target.value)} required className="input w-24" aria-label="Purchase cost" /></td>
            <td className={c}><input type="number" step="0.01" min="0.01" value={form.data.sellingPrice} onChange={(e) => form.setData('sellingPrice', e.target.value)} required className="input w-24" aria-label="Selling price" /></td>
            <td className={c}>
                <input type="number" min={0} step={1} value={form.data.stock} onChange={(e) => form.setData('stock', e.target.value)} required className="input w-24" aria-label="Stock" />
                <label className="text-[11px] text-mute">Alert at<input type="number" min={0} value={form.data.lowStockThreshold} onChange={(e) => form.setData('lowStockThreshold', e.target.value)} className="input mt-1 w-20" /></label>
            </td>
            <td className={c}>
                <div className="flex flex-col items-start gap-2">
                    <div className="flex gap-2">
                        <button type="button" disabled={form.processing} className="btn px-3" onClick={save}>{form.processing ? 'Saving…' : 'Save'}</button>
                        <button type="button" onClick={() => { form.reset(); setEditing(false); }} className="rounded-md border border-line px-3 py-2 text-sm text-mute transition hover:text-gold2">Cancel</button>
                    </div>
                    <Link href={`/products/${p.id}`} className="text-xs text-mute underline hover:text-gold2">Edit description</Link>
                    {err && <p role="alert" className="max-w-[11rem] text-xs text-red-300">{err}</p>}
                </div>
            </td>
        </tr>
    );
}
