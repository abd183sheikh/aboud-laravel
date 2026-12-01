import { Link, router, usePage } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import StaffLayout from '../../Layouts/StaffLayout';
import { ReturnForm } from '../../Components/ReturnForm';
import { PeriodBar } from '../../Components/PeriodBar';

const inr2 = (n) => '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const STAFF_PERIODS = ['today', '7d', '1m'];

/** Find a sale and return items. One page serves both owner (/returns/new) and salesperson (/new-return). */
export default function ReturnFind(props) {
    const { auth } = usePage().props;
    const isOwner = auth?.user?.role === 'OWNER';
    const { mode, base, query } = props;
    const Shell = ({ children }) => (isOwner ? <OwnerLayout>{children}</OwnerLayout> : <StaffLayout canAdd={!!usePage().props.canAdd}>{children}</StaffLayout>);

    if (mode === 'sale') {
    const { sale: _sale, ...backQuery } = query;
        return (
            <Shell>
                <div className="max-w-3xl space-y-6">
                    <h1 className="font-serif text-4xl">Return items</h1>
                    <Link href={base} data={backQuery} className="text-sm text-mute hover:text-gold2">← Back to orders</Link>
                    {!props.sale ? (
                        <p className="rounded-lg border border-dashed border-line p-6 text-center text-mute">No sale found with receipt #{query.sale}.</p>
                    ) : (
                        <>
                            <p className="text-sm text-mute">Sale #{props.sale.receiptNo} · {props.sale.createdAt} · {props.sale.channel === 'STORE' ? 'Store' : 'Website'}{props.sale.customerName ? ` · ${props.sale.customerName}` : ''}</p>
                            {props.items.every((i) => i.remaining === 0)
                                ? <p className="rounded-lg border border-line bg-card p-6 text-mute">Everything on this sale has already been returned.</p>
                                : <ReturnForm saleId={props.sale.id} items={props.items} postUrl={base} />}
                        </>
                    )}
                </div>
            </Shell>
        );
    }

    const owner = isOwner;
    const periods = owner ? ['today', '7d', '1m', '3m', '6m', '12m'] : STAFF_PERIODS;
    const findSale = (e) => { e.preventDefault(); router.get(base, { sale: new FormData(e.target).get('sale') }, { preserveState: true }); };
    const searchSubmit = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); router.get(base, { ...f, period: props.range.key }, { preserveState: true }); };
    return (
        <Shell>
            <div className="max-w-5xl space-y-6">
                <h1 className="font-serif text-4xl">Return items</h1>
                <form onSubmit={findSale} className="flex gap-3">
                    <input name="sale" inputMode="numeric" placeholder="Know the receipt number? Type it here" className="input max-w-sm" aria-label="Receipt number" />
                    <button className="btn">Find sale</button>
                </form>
                <section className="space-y-4">
                    <h2 className="font-serif text-2xl">Or find the order</h2>
                    <PeriodBar base={base} keys={periods} cur={props.range.key} filters={query} custom={owner} />
                    <form onSubmit={searchSubmit} className="flex flex-wrap gap-3">
                        <input name="q" defaultValue={query.q} placeholder="Customer name, perfume, brand or receipt no." className="input min-w-[16rem] flex-1" aria-label="Search orders" />
                        <select name="channel" defaultValue={query.channel ?? ''} className="input max-w-[10rem]" aria-label="Channel"><option value="">All channels</option><option value="STORE">Store</option><option value="WEBSITE">Website</option></select>
                        <select name="type" defaultValue={query.type ?? ''} className="input max-w-[10rem]" aria-label="Type"><option value="">Perfume + attar</option><option value="PERFUME">Perfumes</option><option value="ATTAR">Attar</option></select>
                        <button className="btn">Search</button>
                    </form>
                    <p className="text-sm text-mute">{props.count} order{props.count === 1 ? '' : 's'} · {props.range.label.toLowerCase()}</p>
                    {props.rows.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">No orders found. Try a wider period or a different search.</p>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-line">
                            <table className="w-full text-sm">
                                <thead className="bg-card text-left text-mute"><tr>{['Sale', 'Time', 'Items', 'Customer', 'Payment', 'Total', ''].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                                <tbody>
                                    {props.rows.map((x) => (
                                        <tr key={x.id} className="border-t border-line align-top">
                                            <td className="p-3 text-gold2">#{x.receiptNo}{x.saleType === 'ATTAR' && <span className="ml-2 rounded bg-gold/15 px-1.5 py-0.5 text-[10px]">ATTAR</span>}</td>
                                            <td className="whitespace-nowrap p-3 text-mute">{x.createdAt}</td>
                                            <td className="p-3">{x.items.map((i) => <div key={i.id}>{i.quantity} × {i.productName} <span className="text-mute">{i.size}</span></div>)}</td>
                                            <td className="p-3 text-mute">{x.customerName}</td>
                                            <td className="p-3">{x.paymentMethod === 'PARTIAL' ? 'Partial' : x.paymentMethod === 'ONLINE' ? 'Online' : 'Cash'}</td>
                                            <td className="p-3">{inr2(x.total)}{x.back > 0 && <div className={`text-xs ${x.full ? 'text-red-300' : 'text-gold2'}`}>{x.full ? 'Fully returned' : 'Partly returned'}</div>}</td>
                                            <td className="p-3">{x.full ? <span className="text-xs text-mute">Nothing left</span> : <Link href={base} data={{ ...query, sale: x.receiptNo }} className="rounded-md border border-gold px-3 py-1.5 text-gold2 transition hover:bg-gold/10">Return</Link>}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <div className="flex gap-4 text-sm text-mute">
                        {props.page > 1 && <Link href={base} data={{ ...query, page: props.page - 1 }} className="hover:text-gold2">Previous</Link>}
                        {props.page * props.per < props.count && <Link href={base} data={{ ...query, page: props.page + 1 }} className="hover:text-gold2">Next</Link>}
                    </div>
                </section>
            </div>
        </Shell>
    );
}
