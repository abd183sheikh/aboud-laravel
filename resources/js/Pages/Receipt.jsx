import { Link } from '@inertiajs/react';
import { Logo } from '../Components/Logo';

const fmt = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

export default function Receipt({ sale, currency, role }) {
    const payText = sale.paymentMethod === 'PARTIAL'
        ? `Partial · ${currency} ${fmt(sale.cashAmount)} cash + ${currency} ${fmt(sale.onlineAmount)} online`
        : sale.paymentMethod === 'ONLINE' ? 'Online' : 'Cash';
    return (
        <main className="mx-auto max-w-lg p-6">
            <div className="rounded-lg border border-line bg-card p-8">
                <Logo size="sm" />
                <p role="status" className="mt-6 rounded-md bg-emerald-950/40 px-3 py-2 text-sm text-emerald-400">Sale recorded and stock updated.</p>
                <h1 className="mt-6 font-serif text-3xl">Receipt #{sale.receiptNo}</h1>
                <p className="mt-1 text-sm text-mute">{sale.createdAt} · {sale.channel === 'STORE' ? 'Store' : 'Website'} · {sale.userName}{sale.externalOrderId ? ` · Order ${sale.externalOrderId}` : ''}</p>
                <ul className="my-6 divide-y divide-line text-sm">
                    {sale.items.map((i) => (
                        <li key={i.id} className="flex justify-between gap-4 py-3">
                            <span>{i.productName} <span className="text-mute">· {[i.brandName, i.size].filter(Boolean).join(' · ')}<br />{i.quantity} × {fmt(i.unitPrice)}</span></span>
                            <span>{fmt(i.unitPrice * i.quantity)}</span>
                        </li>
                    ))}
                </ul>
                <p className="flex justify-between border-t border-line pt-4 text-2xl"><span>Total</span><span className="text-gold2">{currency} {fmt(sale.total)}</span></p>
                {sale.returned > 0 && <p className="mt-3 text-sm text-red-300">Returned: {currency} {fmt(sale.returned)}</p>}
                <p className="mt-3 text-sm text-mute">Payment: {payText}</p>
                {sale.customerName && <p className="mt-4 text-sm text-mute">Customer: {sale.customerName}</p>}
                {sale.note && <p className="mt-4 text-sm text-mute">Note: {sale.note}</p>}
                <Link href={`${role === 'OWNER' ? '/returns/new' : '/new-return'}?sale=${sale.receiptNo}`} className="mt-8 block rounded-md border border-line py-2.5 text-center text-sm text-mute transition hover:text-gold2">Return items from this sale</Link>
                <Link href={role === 'OWNER' ? '/sales/new' : '/new-sale'} className="btn mt-3 block text-center">Start another sale</Link>
            </div>
        </main>
    );
}
