import { useForm } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { Field } from '../../Components/Field';
import { ComboSelect } from '../../Components/ComboSelect';

/** Edit one perfume. Stock is shown but not editable here so every change is recorded in Inventory. */
export default function ProductEdit({ product, brands }) {
    const form = useForm({
        brandId: String(product.brandId), sku: product.sku, name: product.name, size: product.size,
        costPrice: product.costPrice, sellingPrice: product.sellingPrice,
        lowStockThreshold: product.lowStockThreshold, description: product.description ?? '',
    });
    const err = Object.values(form.errors)[0];
    const ok = form.wasSuccessful;
    return (
        <OwnerLayout>
            <div className="max-w-3xl space-y-6">
                <h1 className="font-serif text-4xl">Edit product</h1>
                <form onSubmit={(e) => { e.preventDefault(); form.post(`/products/${product.id}`, { preserveScroll: true }); }} className="grid gap-4 sm:grid-cols-2">
                    <Field label="Brand">
                        <ComboSelect ariaLabel="Brand" placeholder="Choose a brand" required options={brands.map((b) => ({ id: String(b.id), label: b.name }))}
                            value={String(form.data.brandId)} onChange={(id) => form.setData('brandId', id)} />
                    </Field>
                    <Field label="SKU"><input value={form.data.sku} onChange={(e) => form.setData('sku', e.target.value)} className="input" /></Field>
                    <Field label="Perfume name"><input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className="input" /></Field>
                    <Field label="Size"><input value={form.data.size} onChange={(e) => form.setData('size', e.target.value)} className="input" /></Field>
                    <Field label="Purchase cost"><input type="number" step="0.01" value={form.data.costPrice} onChange={(e) => form.setData('costPrice', e.target.value)} className="input" /></Field>
                    <Field label="Default selling price"><input type="number" step="0.01" value={form.data.sellingPrice} onChange={(e) => form.setData('sellingPrice', e.target.value)} className="input" /></Field>
                    <Field label="Low-stock threshold"><input type="number" min={0} value={form.data.lowStockThreshold} onChange={(e) => form.setData('lowStockThreshold', e.target.value)} className="input" /></Field>
                    <Field label="Description"><input value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} className="input" /></Field>
                    <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                        <button className="btn" disabled={form.processing}>{form.processing ? 'Saving…' : 'Save changes'}</button>
                        {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
                        {ok && !err && <p role="status" className="text-sm text-emerald-400">Saved.</p>}
                    </div>
                </form>
                <p className="text-sm text-mute">Current stock is {product.stock}. Change it from Inventory so every change is recorded.</p>
            </div>
        </OwnerLayout>
    );
}
