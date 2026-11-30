import { Link } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { PeriodBar } from '../../Components/PeriodBar';

const inr = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
const inr2 = (n) => '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

/** Returns history for the owner, with period and type filters. */
export default function ReturnsIndex({ range, type, filters, count, refunded, bottlesBack, page, per, rows }) {
    const typeLinks = [[undefined, 'All'], ['PERFUME', 'Perfumes'], ['ATTAR', 'Attar']];
    return (
        <OwnerLayout>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="font-serif text-4xl">Returns</h1>
                    <Link href="/returns/new" className="btn">Record a return</Link>
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                    <span className="self-center text-mute">Type:</span>
                    {typeLinks.map(([k, l]) => (
                        <Link key={l} href="/returns" data={{ period: range.key, ...(k ? { type: k } : {}), ...(range.key === 'custom' && filters.from ? { from: filters.from, to: filters.to } : {}) }}
                            className={`rounded-md border px-3 py-1.5 transition ${(type ?? undefined) === k ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute hover:text-gold2'}`}>{l}</Link>
                    ))}
                </div>
                <PeriodBar base="/returns" keys={['today', '7d', '1m', '3m', '6m', '12m']} cur={range.key} filters={{ ...filters, type, page: undefined }} />
                <p className="text-sm text-mute">{count} return{count === 1 ? '' : 's'} · <span className="text-red-300">{inr(refunded)}</span> refunded · {bottlesBack} bottles back in stock · {range.label.toLowerCase()}</p>
                {rows.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">No returns in this period.</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full text-sm">
                            <thead className="bg-card text-left text-mute"><tr>{['Return', 'Date', 'Sale', 'Items', 'Refund', 'By', 'Reason'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                            <tbody>
                                {rows.map((x) => (
                                    <tr key={x.id} className="border-t border-line align-top">
                                        <td className="p-3"><Link href={`/return-slip/${x.id}`} className="text-gold2 hover:underline">R{x.returnNo}</Link></td>
                                        <td className="whitespace-nowrap p-3 text-mute">{x.createdAt}</td>
                                        <td className="p-3"><Link href={`/receipt/${x.saleId}`} className="hover:text-gold2">#{x.receiptNo}</Link></td>
                                        <td className="p-3">{x.items.map((i) => (
                                            <div key={i.id}>{i.quantity} × {i.productName} <span className="text-mute">{i.size}</span>{' '}
                                                <span className={`text-xs ${i.restocked ? 'text-emerald-400' : 'text-gold2'}`}>{i.restocked ? 'restocked' : i.condition === 'NO_STOCK' ? 'attar · refund only' : `${(i.condition ?? 'unknown').toLowerCase()}, not restocked`}</span>
                                            </div>
                                        ))}</td>
                                        <td className="p-3">{inr2(x.refundTotal)}<div className="text-xs text-mute">{x.refundMethod === 'CASH' ? 'Cash' : 'Online'}</div></td>
                                        <td className="p-3 text-mute">{x.userName}</td>
                                        <td className="p-3 text-mute">{x.reason}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="flex gap-4 text-sm text-mute">
                    {page > 1 && <Link href="/returns" data={{ ...filters, page: page - 1 }}>Previous</Link>}
                    {page * per < count && <Link href="/returns" data={{ ...filters, page: page + 1 }}>Next</Link>}
                </div>
            </div>
        </OwnerLayout>
    );
}
