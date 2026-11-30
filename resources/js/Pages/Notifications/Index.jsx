import { Link } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';

/** Full list of open stock alerts. Port of (owner)/notifications. */
export default function NotificationsIndex({  stockAlerts: alerts = [] }) {
    return (
        <OwnerLayout>
            <div className="space-y-6">
                <div>
                    <h1 className="font-serif text-4xl">Stock alerts</h1>
                    <p className="mt-1 text-sm text-mute">One alert per product. It clears itself when you restock.</p>
                </div>
                {alerts.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">All good. No products are low or out of stock.</p>
                ) : (
                    <ul className="space-y-3">
                        {alerts.map((n) => (
                            <li key={n.id} className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 ${n.kind === 'OUT' ? 'border-red-900' : 'border-gold/40'}`}>
                                <div>
                                    <span className={`mr-2 rounded px-2 py-0.5 text-xs ${n.kind === 'OUT' ? 'bg-red-950 text-red-300' : 'bg-gold/15 text-gold2'}`}>{n.kind === 'OUT' ? 'OUT OF STOCK' : 'LOW STOCK'}</span>
                                    {n.message}
                                    <p className="mt-1 text-xs text-mute">{n.brand} · {n.stock} in stock (alert at {n.threshold}) · since {n.createdAt}</p>
                                </div>
                                <div className="flex gap-4 text-sm">
                                    <Link href={`/products/${n.productId}`} className="text-mute hover:text-gold2">Product</Link>
                                    <Link href="/inventory/add" className="text-gold2">Add stock</Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </OwnerLayout>
    );
}

