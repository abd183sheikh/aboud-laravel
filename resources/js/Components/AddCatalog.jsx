import { useForm } from '@inertiajs/react';
import { Field } from './Field';

const card = 'rounded-lg border border-line bg-card p-6';

/** Add a brand and a perfume side by side. Port of components/AddCatalog.tsx. */
export function AddCatalog({ brands, dflt = 5 }) {
    const brand = useForm({ name: '', description: '' });
    const prod = useForm({ brandId: '', sku: '', name: '', size: '', costPrice: '', sellingPrice: '', openingStock: 0, lowStockThreshold: dflt, description: '' });
    const bErr = Object.values(brand.errors)[0];
    const pErr = Object.values(prod.errors)[0];
    return (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <section className={card}>
                <h2 className="font-serif text-xl">Add a brand</h2>
                <p className="mb-4 mt-1 text-sm text-mute">Add the brand first, then its perfumes.</p>
                <form onSubmit={(e) => { e.preventDefault(); brand.post('/brands', { preserveScroll: true, onSuccess: () => brand.reset() }); }} className="grid gap-4">
                    <Field label="Brand name"><input required value={brand.data.name} onChange={(e) => brand.setData('name', e.target.value)} className="input" /></Field>
                    <Field label="Description (optional)"><input value={brand.data.description} onChange={(e) => brand.setData('description', e.target.value)} className="input" /></Field>
                    <div className="flex items-center gap-4"><button className="btn" disabled={brand.processing}>Add brand</button>{bErr && <p role="alert" className="text-sm text-red-300">{bErr}</p>}</div>
                </form>
            </section>
            <section className={card}>
                <h2 className="font-serif text-xl">Add a perfume</h2>
                <p className="mb-4 mt-1 text-sm text-mute">New bottles you already hold can go in as opening stock.</p>
                <form onSubmit={(e) => { e.preventDefault(); prod.post('/products', { preserveScroll: true, onSuccess: () => prod.reset() }); }} className="grid gap-4 sm:grid-cols-2">
                    <Field label="Brand">
                        <select value={prod.data.brandId} onChange={(e) => prod.setData('brandId', e.target.value)} required className="input">
                            <option value="">Choose a brand</option>
                            {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                    </Field>
                    <Field label="SKU (unique code)"><input required value={prod.data.sku} onChange={(e) => prod.setData('sku', e.target.value)} className="input" /></Field>
                    <Field label="Perfume name"><input required value={prod.data.name} onChange={(e) => prod.setData('name', e.target.value)} className="input" /></Field>
                    <Field label="Size (e.g. 100ml)"><input required value={prod.data.size} onChange={(e) => prod.setData('size', e.target.value)} className="input" /></Field>
                    <Field label="Purchase cost per bottle"><input type="number" step="0.01" min="0.01" required value={prod.data.costPrice} onChange={(e) => prod.setData('costPrice', e.target.value)} className="input" /></Field>
                    <Field label="Selling price per bottle"><input type="number" step="0.01" min="0.01" required value={prod.data.sellingPrice} onChange={(e) => prod.setData('sellingPrice', e.target.value)} className="input" /></Field>
                    <Field label="Opening stock"><input type="number" min={0} value={prod.data.openingStock} onChange={(e) => prod.setData('openingStock', e.target.value)} className="input" /></Field>
                    <Field label="Low-stock alert at"><input type="number" min={0} value={prod.data.lowStockThreshold} onChange={(e) => prod.setData('lowStockThreshold', e.target.value)} className="input" /></Field>
                    <div className="sm:col-span-2"><Field label="Description (optional)"><input value={prod.data.description} onChange={(e) => prod.setData('description', e.target.value)} className="input" /></Field></div>
                    <div className="flex items-center gap-4 sm:col-span-2"><button className="btn" disabled={prod.processing}>Add perfume</button>{pErr && <p role="alert" className="text-sm text-red-300">{pErr}</p>}</div>
                </form>
            </section>
        </div>
    );
}
