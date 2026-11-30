import { useForm } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { StockForm } from '../../Components/StockForm';
import { NewItems } from '../../Components/NewItems';
import { Field } from '../../Components/Field';

export default function InventoryAdd({ brands, products }) {
    const adj = useForm({ productId: '', counted: '', type: 'ADJUSTMENT', note: '' });
    const err = Object.values(adj.errors)[0];
    return (
        <OwnerLayout>
            <div className="max-w-3xl space-y-10">
                <h1 className="font-serif text-4xl">Add or adjust stock</h1>
                <section className="rounded-lg border border-line bg-card p-6">
                    <h2 className="mb-4 font-serif text-xl">New stock arrived</h2>
                    <StockForm brands={brands} products={products} postUrl="/inventory/add" />
                </section>
                <NewItems brands={brands} />
                <section className="rounded-lg border border-line bg-card p-6">
                    <h2 className="mb-1 font-serif text-xl">Correct a count</h2>
                    <p className="mb-4 text-sm text-mute">Set the real number on the shelf. The difference is recorded.</p>
                    <form onSubmit={(e) => { e.preventDefault(); adj.post('/inventory/adjust', { preserveScroll: true, onSuccess: () => adj.reset('counted', 'note') }); }} className="grid gap-4 sm:grid-cols-2">
                        <Field label="Product">
                            <select value={adj.data.productId} onChange={(e) => adj.setData('productId', e.target.value)} required className="input">
                                <option value="">Choose product</option>
                                {products.map((p) => <option key={p.id} value={p.id}>{p.label} (now {p.stock})</option>)}
                            </select>
                        </Field>
                        <Field label="Counted quantity">
                            <input type="number" min={0} required value={adj.data.counted} onChange={(e) => adj.setData('counted', e.target.value)} className="input" />
                        </Field>
                        <Field label="Reason type">
                            <select value={adj.data.type} onChange={(e) => adj.setData('type', e.target.value)} className="input">
                                <option value="ADJUSTMENT">Stock count correction</option>
                                <option value="DAMAGE">Damaged or lost</option>
                            </select>
                        </Field>
                        <Field label="Reason">
                            <input required value={adj.data.note} onChange={(e) => adj.setData('note', e.target.value)} className="input" />
                        </Field>
                        <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                            <button className="btn" disabled={adj.processing}>{adj.processing ? 'Saving…' : 'Set stock'}</button>
                            {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
                        </div>
                    </form>
                </section>
            </div>
        </OwnerLayout>
    );
}
