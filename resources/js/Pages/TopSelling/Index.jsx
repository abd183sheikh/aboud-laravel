import { Link } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { PeriodBar } from '../../Components/PeriodBar';

const inr = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

/** Top 10 products. Port of (owner)/top-selling. */
export default function TopSelling({ range, by, rows }) {
    return (
        <OwnerLayout>
            <div className="space-y-6">
                <h1 className="font-serif text-4xl">Top selling</h1>
                <PeriodBar base="/top-selling" keys={['week', 'month', '3m', '6m', '12m']} cur={range.key} filters={{ by }} custom={false} />
                <div className="flex gap-2 text-sm">
                    {[['qty', 'By quantity sold'], ['revenue', 'By revenue']].map(([k, l]) => (
                        <Link key={k} href="/top-selling" data={{ period: range.key, by: k }}
                            className={`rounded-md border px-3 py-1.5 ${by === k ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute'}`}>{l}</Link>
                    ))}
                </div>
                {rows.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">No sales in this period.</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full text-sm">
                            <thead className="bg-card text-left text-mute"><tr>{['Rank', 'Product', 'Brand', 'Size', 'Units sold', 'Revenue', 'In stock'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                            <tbody>
                                {rows.map((t, i) => (
                                    <tr key={t.id} className="border-t border-line">
                                        <td className="p-3 font-serif text-xl text-gold2">{i + 1}</td>
                                        <td className="p-3">{t.name}</td>
                                        <td className="p-3 text-mute">{t.brand}</td>
                                        <td className="p-3">{t.size}</td>
                                        <td className="p-3">{t.units}</td>
                                        <td className="p-3">{inr(t.revenue)}</td>
                                        <td className="p-3">{t.stock}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </OwnerLayout>
    );
}
