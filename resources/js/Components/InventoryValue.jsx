import { Link } from '@inertiajs/react';

const inr = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
const num = (n) => new Intl.NumberFormat('en-IN').format(n);

/** Net inventory cost = purchase cost × bottles in stock, overall and per brand. Port of components/InventoryValue.tsx. */
export function InventoryValue({ byBrand, totalCost, totalBottles, totalProducts, totalDecants = 0, totalDecantProducts = 0, selectedBrand }) {
    const sel = byBrand.find((r) => String(r.id) === String(selectedBrand));
    const card = 'rounded-lg border border-line bg-card p-5';
    return (
        <section className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-gold/40 bg-card p-5 xl:col-span-2">
                    <p className="text-sm text-mute">Net inventory cost</p>
                    <p className="mt-2 font-serif text-5xl text-gold2">{inr(totalCost)}</p>
                    <p className="mt-1 text-xs text-mute">What you paid for the stock on your shelves: purchase cost × bottles in stock (10ml decants are not included).</p>
                </div>
                <div className={card}><p className="text-sm text-mute">Bottles in stock</p><p className="mt-2 font-serif text-3xl">{num(totalBottles)}</p><p className="mt-1 text-xs text-mute">Not counting 10ml decants</p></div>
                <div className={card}><p className="text-sm text-mute">Perfumes</p><p className="mt-2 font-serif text-3xl">{num(totalProducts)}</p><p className="mt-1 text-xs text-mute">Not counting 10ml perfumes</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className={`${card} xl:col-start-3`}><p className="text-sm text-mute">10ml decants in stock</p><p className="mt-2 font-serif text-3xl">{num(totalDecants)}</p><p className="mt-1 text-xs text-mute">Total of all 10ml decant units</p></div>
                <div className={card}><p className="text-sm text-mute">10ml perfumes</p><p className="mt-2 font-serif text-3xl">{num(totalDecantProducts)}</p><p className="mt-1 text-xs text-mute">Perfumes sold as 10ml decants</p></div>
            </div>
            <div className="rounded-lg border border-line bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 p-5 pb-3">
                    <div>
                        <h2 className="font-serif text-xl">Inventory cost by brand</h2>
                        <p className="text-sm text-mute">Select a brand to see the cost of each of its perfumes in the table below.</p>
                    </div>
                    {sel && <Link href="/inventory" className="text-sm text-gold2">Show all brands</Link>}
                </div>
                {sel && (
                    <p className="mx-5 mb-3 rounded-md bg-gold/10 px-3 py-2 text-sm">
                        {sel.name}: <span className="text-gold2">{inr(sel.cost)}</span> across {sel.products} perfume{sel.products === 1 ? '' : 's'} and {num(sel.bottles)} bottles ({totalCost ? ((sel.cost / totalCost) * 100).toFixed(0) : 0}% of your inventory cost).
                    </p>
                )}
                {byBrand.length === 0 ? <p className="p-8 pt-3 text-center text-sm text-mute">No brands yet.</p> : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="text-left text-mute"><tr><th className="p-3 pl-5 font-medium">Brand</th><th className="p-3 font-medium">Perfumes</th><th className="p-3 font-medium">Bottles</th><th className="p-3 font-medium">10ml decants</th><th className="p-3 text-right font-medium">Inventory cost</th><th className="w-44 p-3 pr-5 font-medium">Share</th></tr></thead>
                            <tbody>
                                {byBrand.map((r) => {
                                    const pct = totalCost ? (r.cost / totalCost) * 100 : 0;
                                    return (
                                        <tr key={r.id} className={`border-t border-line ${String(r.id) === String(selectedBrand) ? 'bg-gold/10' : ''}`}>
                                            <td className="p-3 pl-5"><Link href={`/inventory?brand=${r.id}`} className="hover:text-gold2">{r.name}</Link></td>
                                            <td className="p-3">{r.products}</td>
                                            <td className="p-3">{num(r.bottles)}</td>
                                            <td className="p-3 text-mute">{num(r.decants)}</td>
                                            <td className="p-3 text-right text-gold2">{inr(r.cost)}</td>
                                            <td className="p-3 pr-5"><div className="flex items-center gap-2"><div className="h-1.5 flex-1 rounded bg-line"><div className="h-1.5 rounded bg-gold" style={{ width: `${pct}%` }} /></div><span className="w-9 text-right text-xs text-mute">{pct.toFixed(0)}%</span></div></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
}
