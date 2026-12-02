import { Link, router, useForm, usePage } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { InventoryValue } from '../../Components/InventoryValue';

const inr2 = (n) => '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function InventoryIndex({ items, total, page, per, filteredCost, filters, brands, sizes, byBrand, totalCost, totalBottles, totalProducts, totalDecants, totalDecantProducts, selectedBrand, moves, settings, done }) {
    const { flash } = usePage().props;
    const removeBottle = (p) => {
        if (!window.confirm(`Remove 1 bottle of ${p.name} ${p.size} from stock (opened for 10ml decants)?`)) return;
        router.post('/inventory/use-bottle', { productId: p.id, token: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}` }, { preserveScroll: true });
    };
    const perm = useForm({ enabled: settings.salesCanAddInventory, hours: '' });
    const go = (params) => router.get('/inventory', { ...filters, ...params }, { preserveState: true });
    const filterSubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); go(Object.fromEntries([...f.entries()].map(([k, v]) => [k, v || undefined]))); };
    return (
        <OwnerLayout>
            <div className="space-y-8">
                {done === 'stock' && <p role="status" className="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-400">Stock added successfully.</p>}
                {flash?.ok && <p role="status" className="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-400">{flash.ok}</p>}
                {flash?.error && <p role="alert" className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-sm text-red-300">{flash.error}</p>}
                <div className="flex items-center justify-between">
                    <h1 className="font-serif text-4xl">Inventory</h1>
                    <Link href="/inventory/add" className="btn">Add or adjust stock</Link>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); perm.post('/inventory/permission', { preserveScroll: true }); }}
                    className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-card p-4 text-sm">
                    <label className="flex items-center gap-2">
                        <input type="checkbox" checked={!!perm.data.enabled} onChange={(e) => perm.setData('enabled', e.target.checked)} className="accent-[#C8A45D]" />
                        Allow salesperson to add inventory
                    </label>
                    <label className="flex items-center gap-2 text-mute">
                        Turn off after <input type="number" min={0} placeholder="hours" value={perm.data.hours} onChange={(e) => perm.setData('hours', e.target.value)} className="input w-24" /> (blank = until switched off)
                    </label>
                    <button className="btn">Save</button>
                    {settings.expiresAt && settings.salesCanAddInventory && <span className="text-mute">Expires {settings.expiresAt}</span>}
                </form>

                <InventoryValue byBrand={byBrand} totalCost={totalCost} totalBottles={totalBottles} totalProducts={totalProducts} totalDecants={totalDecants} totalDecantProducts={totalDecantProducts} selectedBrand={selectedBrand} />

                <form onSubmit={filterSubmit} className="flex flex-wrap gap-3">
                    <input name="q" defaultValue={filters.q} placeholder="Name or SKU" className="input max-w-[12rem]" />
                    <select name="brand" defaultValue={filters.brand ?? ''} className="input max-w-[10rem]"><option value="">All brands</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
                    <select name="size" defaultValue={filters.size ?? ''} className="input max-w-[8rem]"><option value="">Any size</option>{sizes.map((z) => <option key={z}>{z}</option>)}</select>
                    <select name="status" defaultValue={filters.status ?? ''} className="input max-w-[9rem]"><option value="">All stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
                    <input name="min" defaultValue={filters.min} type="number" placeholder="Min price" className="input w-28" />
                    <input name="max" defaultValue={filters.max} type="number" placeholder="Max price" className="input w-28" />
                    <button className="btn">Filter</button>
                </form>

                <p className="text-sm text-mute">{total} perfume{total === 1 ? '' : 's'} · inventory cost for these filters (10ml decants not counted): <span className="text-gold2">{inr2(filteredCost)}</span></p>

                {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">Nothing matches. Add products first, then stock them here.</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full text-sm">
                            <thead className="bg-card text-left text-mute"><tr>{['Product', 'Brand', 'Size', 'Cost / bottle', 'Selling price', 'Stock', 'Inventory cost', 'Status', ''].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                            <tbody>
                                {items.map((p) => (
                                    <tr key={p.id} className="border-t border-line">
                                        <td className="p-3">{p.name}</td>
                                        <td className="p-3 text-mute">{p.brand}</td>
                                        <td className="p-3">{p.size}</td>
                                        <td className="p-3 text-mute">{inr2(p.cost)}</td>
                                        <td className="p-3">{inr2(p.price)}</td>
                                        <td className="p-3">{p.stock}</td>
                                        <td className="p-3 text-gold2">{p.decant ? '—' : inr2(p.stock * p.cost)}</td>
                                        <td className="p-3">{p.stock === 0 ? <span className="text-red-400">Out of stock</span> : p.stock <= p.low ? <span className="text-gold2">Low stock</span> : <span className="text-emerald-400">In stock</span>}</td>
                                        <td className="p-3">{!p.decant && p.stock > 0 && <button type="button" onClick={() => removeBottle(p)} title="Take one bottle off the stock because it was opened for 10ml decants" className="rounded-md border border-line px-3 py-1 text-xs text-mute transition hover:border-gold hover:text-gold2">Used for decants</button>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="flex gap-4 text-sm text-mute">
                    <span>{total} products</span>
                    {page > 1 && <Link href="/inventory" data={{ ...filters, page: page - 1 }}>Previous</Link>}
                    {page * per < total && <Link href="/inventory" data={{ ...filters, page: page + 1 }}>Next</Link>}
                </div>

                <section>
                    <h2 className="mb-3 font-serif text-2xl">Stock history</h2>
                    {moves.length === 0 ? <p className="text-sm text-mute">No stock movements yet.</p> : (
                        <div className="overflow-x-auto rounded-lg border border-line">
                            <table className="w-full text-sm">
                                <thead className="bg-card text-left text-mute"><tr>{['When', 'Product', 'Type', 'Change', 'Before → after', 'By', 'Note'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                                <tbody>
                                    {moves.map((m) => (
                                        <tr key={m.id} className="border-t border-line">
                                            <td className="p-3 text-mute">{m.when}</td>
                                            <td className="p-3">{m.product}</td>
                                            <td className="p-3">{m.type.replace('_', ' ').toLowerCase()}</td>
                                            <td className={`p-3 ${m.quantity < 0 ? 'text-red-400' : 'text-emerald-400'}`}>{m.quantity > 0 ? '+' : ''}{m.quantity}</td>
                                            <td className="p-3">{m.before} → {m.after}</td>
                                            <td className="p-3 text-mute">{m.user}</td>
                                            <td className="p-3 text-mute">{m.note}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </OwnerLayout>
    );
}
