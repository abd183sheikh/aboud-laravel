import { Link, router } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { PeriodBar } from '../../Components/PeriodBar';
import { BrandSelect } from '../../Components/BrandSelect';

const inr = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
const inr2 = (n) => '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

export default function SalesIndex({ filters, range, rows, count, sum, page, per, brands, users }) {
    const go = (params) => router.get('/sales', { ...filters, ...params }, { preserveState: true });
    const qs = (p) => ({ ...filters, page: p });
    return (
        <OwnerLayout>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="font-serif text-4xl">Sales</h1>
                    <div className="flex gap-3">
                        <a href={`/api/sales-pdf?${new URLSearchParams(Object.entries({ ...filters, period: range.key }).filter(([, v]) => v))}`} className="rounded-md border border-gold px-4 py-2.5 text-sm font-semibold text-gold2 transition hover:bg-gold/10">Download PDF</a>
                        <Link href="/sales/new" className="btn">Record a sale</Link>
                    </div>
                </div>
                <PeriodBar base="/sales" keys={['today', '7d', '1m', '3m', '6m', '12m']} cur={range.key} filters={filters} />
                <form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); go({ ...Object.fromEntries(new FormData(e.target)), page: undefined }); }}>
                    <input type="hidden" name="period" value={range.key} />
                    <input name="q" defaultValue={filters.q} placeholder="Product name" className="input max-w-[12rem]" />
                    <input name="customer" defaultValue={filters.customer} placeholder="Customer name" className="input max-w-[12rem]" />
                    <select name="channel" defaultValue={filters.channel ?? ''} className="input max-w-[9rem]"><option value="">All channels</option><option value="STORE">Store</option><option value="WEBSITE">Website</option></select>
                    <select name="type" defaultValue={filters.type ?? ''} className="input max-w-[10rem]"><option value="">Perfume + attar</option><option value="PERFUME">Perfumes</option><option value="ATTAR">Attar</option></select>
                    <select name="pay" defaultValue={filters.pay ?? ''} className="input max-w-[10rem]"><option value="">All payments</option><option value="CASH">Cash</option><option value="ONLINE">Online</option><option value="PARTIAL">Partial</option></select>
                    <div className="w-48"><BrandSelect name="brand" brands={brands.map((b) => ({ id: b.name, name: b.name }))} value={filters.brand ?? ''} /></div>
                    <select name="user" defaultValue={filters.user ?? ''} className="input max-w-[10rem]"><option value="">All staff</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
                    <select name="sort" defaultValue={filters.sort ?? ''} className="input max-w-[11rem]"><option value="">Newest first</option><option value="old">Oldest first</option><option value="high">Highest total</option><option value="low">Lowest total</option></select>
                    <button className="btn">Filter</button>
                </form>
                <p className="text-sm text-mute">{count} sales · <span className="text-gold2">{inr(sum)}</span> in {range.label.toLowerCase()}</p>
                {rows.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">No sales match these filters.</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full text-sm">
                            <thead className="bg-card text-left text-mute"><tr>{['Sale', 'Date', 'Items', 'Total', 'Payment', 'Channel', 'Recorded by', 'Customer', 'Note'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                            <tbody>
                                {rows.map((x) => (
                                    <tr key={x.id} className="border-t border-line align-top">
                                        <td className="p-3"><Link href={`/receipt/${x.id}`} className="text-gold2 hover:underline">#{x.receiptNo}</Link>{x.saleType === 'ATTAR' && <span className="ml-2 rounded bg-gold/15 px-1.5 py-0.5 text-[10px]">ATTAR</span>}</td>
                                        <td className="whitespace-nowrap p-3 text-mute">{x.createdAt}</td>
                                        <td className="p-3">{x.items.map((i) => <div key={i.id}>{i.quantity} × {i.productName} <span className="text-mute">{i.size} @ {inr(i.unitPrice)}</span></div>)}</td>
                                        <td className="p-3">{inr(x.total)}{x.returned > 0 && <div className="text-xs text-red-300">−{inr2(x.returned)} returned</div>}</td>
                                        <td className="p-3">{x.paymentMethod === 'PARTIAL' ? <><span className="text-gold2">Partial</span><div className="text-xs text-mute">{inr2(x.cashAmount)} cash + {inr2(x.onlineAmount)} online</div></> : x.paymentMethod === 'ONLINE' ? 'Online' : 'Cash'}</td>
                                        <td className="p-3">{x.channel === 'STORE' ? 'Store' : 'Website'}</td>
                                        <td className="p-3 text-mute">{x.userName}</td>
                                        <td className="p-3 text-mute">{x.customerName}</td>
                                        <td className="p-3 text-mute">{x.note}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="flex gap-4 text-sm text-mute">
                    {page > 1 && <Link href="/sales" data={qs(page - 1)} className="hover:text-gold2">Previous</Link>}
                    {page * per < count && <Link href="/sales" data={qs(page + 1)} className="hover:text-gold2">Next</Link>}
                </div>
            </div>
        </OwnerLayout>
    );
}
