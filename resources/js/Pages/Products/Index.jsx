import { Link, router, useForm } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { AddCatalog } from '../../Components/AddCatalog';
import { BrandRow } from '../../Components/BrandRow';
import { ProductRow } from '../../Components/ProductRow';

/** Brands & products. Two views share one page: perfumes (default) and brands (?view=brands). */
export default function ProductsIndex(props) {
    const { view, brands, defaultLowStock } = props;
    const brandsView = view === 'brands';
    return (
        <OwnerLayout>
            <div className="space-y-8">
                <h1 className="font-serif text-4xl">Brands &amp; products</h1>
                <AddCatalog brands={brands} dflt={defaultLowStock} />
                <div id="results" className="flex scroll-mt-4 gap-2 border-b border-line text-sm">
                    {[['/products#results', 'Perfumes', !brandsView], ['/products?view=brands#results', 'Brands', brandsView]].map(([href, label, on]) => (
                        <Link key={label} href={href} aria-current={on ? 'page' : undefined}
                            className={`-mb-px border-b-2 px-4 py-2.5 transition ${on ? 'border-gold text-gold2' : 'border-transparent text-mute hover:text-gold2'}`}>{label}</Link>
                    ))}
                </div>
                {brandsView ? <BrandList rows={props.brandRows} q={props.q} /> : <PerfumeList props={props} />}
            </div>
        </OwnerLayout>
    );
}

function BrandList({ rows, q }) {
    const submit = (e) => { e.preventDefault(); router.get('/products', { view: 'brands', q: new FormData(e.target).get('q') }, { preserveState: true }); };
    return (
        <div className="space-y-4">
            <form onSubmit={submit} className="max-w-sm">
                <input name="q" defaultValue={q} placeholder="Search brands" className="input" aria-label="Search brands" />
            </form>
            {rows.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">{q ? 'No brands match that search.' : 'No brands yet. Add your first brand above.'}</p>
            ) : (
                <div className="space-y-3">{rows.map((b) => <BrandRow key={b.id} b={b} />)}</div>
            )}
        </div>
    );
}

function PerfumeList({ props }) {
    const { products, brands, total, page, per, filters } = props;
    const go = (p) => router.get('/products', { ...filters, page: p }, { preserveState: true });
    const submit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); router.get('/products', { ...f, page: undefined }, { preserveState: true }); };
    return (
        <div className="space-y-4">
            <form onSubmit={submit} className="flex flex-wrap gap-3">
                <input name="q" defaultValue={filters.q} placeholder="Search name or SKU" className="input max-w-xs" aria-label="Search" />
                <select name="brand" defaultValue={filters.brand ?? ''} className="input max-w-[12rem]"><option value="">All brands</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
                <select name="status" defaultValue={filters.status ?? ''} className="input max-w-[10rem]"><option value="">Active</option><option value="ARCHIVED">Archived</option></select>
                <button className="btn">Filter</button>
            </form>
            {products.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">No perfumes found.</p>
            ) : (
                <div className="overflow-x-auto rounded-lg border border-line">
                    <table className="w-full text-sm">
                        <thead className="bg-card text-left text-mute"><tr>{['Perfume', 'Brand', 'Size', 'SKU', 'Cost', 'Price', 'Stock', ''].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                        <tbody>{products.map((p) => <ProductRow key={p.id} p={p} brands={brands} />)}</tbody>
                    </table>
                </div>
            )}
            <div className="flex items-center gap-4 text-sm text-mute">
                <span>{total} perfumes</span>
                {page > 1 && <button onClick={() => go(page - 1)} className="hover:text-gold2">Previous</button>}
                {page * per < total && <button onClick={() => go(page + 1)} className="hover:text-gold2">Next</button>}
            </div>
        </div>
    );
}
