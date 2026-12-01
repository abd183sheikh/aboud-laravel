import { Link } from '@inertiajs/react';
import { Logo } from '../Components/Logo';

const fmt = (n) => Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2 });

export default function ReturnSlip({ ret, currency, role }) {
    return (
        <main className="mx-auto max-w-lg p-6">
            <div className="rounded-lg border border-line bg-card p-8">
                <Logo size="sm" />
                <p role="status" className="mt-6 rounded-md bg-emerald-950/40 px-3 py-2 text-sm text-emerald-400">Return recorded. Sealed bottles are back in stock.</p>
                <h1 className="mt-6 font-serif text-3xl">Return R{ret.returnNo}</h1>
                <p className="mt-1 text-sm text-mute">{ret.createdAt} · against sale <Link href={`/receipt/${ret.saleId}`} className="underline">#{ret.receiptNo}</Link> · {ret.userName}</p>
                <ul className="my-6 divide-y divide-line text-sm">
                    {ret.items.map((i) => (
                        <li key={i.id} className="flex justify-between gap-4 py-3">
                            <span>{i.quantity} × {i.productName} <span className="text-mute">· {i.size}<br />{i.restocked ? 'Sealed, restocked' : i.condition === 'NO_STOCK' ? 'Attar, refund only' : `${i.condition.charAt(0)}${i.condition.slice(1).toLowerCase()}, not restocked`}</span></span>
                            <span>{fmt(i.refundAmount)}</span>
                        </li>
                    ))}
                </ul>
                <p className="flex justify-between border-t border-line pt-4 text-2xl"><span>Refund ({ret.refundMethod === 'CASH' ? 'cash' : 'online'})</span><span className="text-gold2">{currency} {fmt(ret.refundTotal)}</span></p>
                {ret.reason && <p className="mt-4 text-sm text-mute">Reason: {ret.reason}</p>}
                <Link href={role === 'OWNER' ? '/returns' : '/new-sale'} className="btn mt-8 block text-center">Done</Link>
            </div>
        </main>
    );
}
