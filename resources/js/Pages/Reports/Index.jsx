import { Link } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { PeriodBar, Delta } from '../../Components/PeriodBar';
import { Chart } from '../../Components/Chart';

const inr = (n) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
const num = (n) => new Intl.NumberFormat('en-IN').format(n);
const pct = (v) => `${Number(v).toFixed(1)}%`;

/** Analytics: sales, perfume profit, store vs website, and best products. Port of (owner)/reports. */
export default function ReportsIndex({ range, filters, cur, prev, profitCur, profitPrev, profitFull, profitFullPrev, profitDecant, profitDecantPrev, daily, dailyProfit, top }) {
    const pay = filters.pay;
    const type = filters.type;
    const link = (over) => ({ ...filters, ...over, period: range.key });
    const cards = [
        ['Net revenue', cur.revenue, prev.revenue, inr], ['Refunded', cur.refunds, prev.refunds, inr, true],
        ['Orders', cur.orders, prev.orders, num], ['Units sold', cur.units, prev.units, num],
        ['Average order value', cur.aov, prev.aov, inr], ['Average selling price', cur.asp, prev.asp, inr],
        ['Store revenue', cur.store, prev.store, inr], ['Website revenue', cur.web, prev.web, inr],
        ['Cash received', cur.cash, prev.cash, inr], ['Online received', cur.online, prev.online, inr],
    ];
    const profitRows = (c, p) => [
        ['Profit', c.total.profit, p.total.profit, inr, true],
        ['Store profit', c.store.profit, p.store.profit, inr],
        ['Website profit', c.web.profit, p.web.profit, inr],
        ['Revenue (after returns)', c.total.revenue, p.total.revenue, inr],
        ['Cost of goods sold', c.total.cost, p.total.cost, inr],
        ['Profit margin', c.margin, p.margin, pct],
    ];
    const profitBlock = (title, note, c, p) => (
        <div key={title} className="space-y-3">
            <div><h3 className="font-serif text-xl">{title}</h3><p className="text-xs text-mute">{note}</p></div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {profitRows(c, p).map(([l, v, pv, f, hero]) => (
                    <div key={l} className={`rounded-lg border bg-card p-5 ${hero ? 'col-span-2 border-gold/40 lg:col-span-1' : 'border-line'}`}>
                        <p className="text-sm text-mute">{l}</p>
                        <p className={`mt-2 font-serif ${hero ? 'text-4xl text-gold2' : 'text-3xl'}`}>{f(v)}</p>
                        <p className="mt-1"><Delta cur={v} prev={pv} /></p>
                        <p className="text-xs text-mute">Previous: {f(pv)}</p>
                    </div>
                ))}
            </div>
        </div>
    );
    const chan = [['Store', cur.store, cur.storeOrders, prev.store], ['Website', cur.web, cur.webOrders, prev.web]];
    return (
        <OwnerLayout>
            <div className="space-y-6">
                <h1 className="font-serif text-4xl">Analytics</h1>
                <PeriodBar base="/reports" keys={['today', '7d', 'month', '1m', '3m', '6m', '12m']} cur={range.key} filters={filters} />
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-mute">Payment:</span>
                    {[[undefined, 'All'], ['CASH', 'Cash only'], ['ONLINE', 'Online only'], ['PARTIAL', 'Partial']].map(([k, l]) => (
                        <Link key={l} href="/reports" data={link({ pay: k })} className={`rounded-md border px-3 py-1.5 transition ${pay === k ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute hover:text-gold2'}`}>{l}</Link>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-mute">Type:</span>
                    {[[undefined, 'All'], ['PERFUME', 'Perfumes'], ['ATTAR', 'Attar']].map(([k, l]) => (
                        <Link key={l} href="/reports" data={link({ type: k })} className={`rounded-md border px-3 py-1.5 transition ${type === k ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute hover:text-gold2'}`}>{l}</Link>
                    ))}
                </div>
                <p className="text-sm text-mute">{range.label} compared with the equivalent previous period.</p>

                <h2 className="pt-2 font-serif text-2xl">Sales and revenue <span className="text-sm text-mute">{type === 'PERFUME' ? '(perfumes)' : type === 'ATTAR' ? '(attar)' : '(perfumes and attar)'}</span></h2>
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {cards.map(([l, v, pv, f, inv]) => (
                        <div key={l} className="rounded-lg border border-line bg-card p-5">
                            <p className="text-sm text-mute">{l}</p>
                            <p className="mt-2 font-serif text-3xl text-gold2">{f(v)}</p>
                            <p className="mt-1"><Delta cur={v} prev={pv} invert={inv} /></p>
                            <p className="text-xs text-mute">Previous: {f(pv)}</p>
                        </div>
                    ))}
                </div>

                <section className="space-y-4">
                    <div>
                        <h2 className="font-serif text-2xl">Profit</h2>
                        <p className="text-sm text-mute">Selling price minus purchase cost, after returns. Perfumes and 10ml decants are shown separately. Attar has no purchase cost, so it is not included.</p>
                    </div>
                    {type === 'ATTAR' ? (
                        <p className="rounded-lg border border-dashed border-line p-6 text-sm text-mute">Profit is shown for perfumes only. Choose “All” or “Perfumes” above.</p>
                    ) : (
                        <>
                            {profitBlock('Perfume profit', 'Full bottles (50ml, 100ml and so on)', profitFull, profitFullPrev)}
                            {profitBlock('Decant profit', '10ml decants', profitDecant, profitDecantPrev)}
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-card p-5">
                                <div><p className="text-sm text-mute">Total profit (perfumes + decants)</p><p className="mt-1 font-serif text-3xl text-gold2">{inr(profitCur.total.profit)}</p></div>
                                <p className="text-sm"><Delta cur={profitCur.total.profit} prev={profitPrev.total.profit} /> <span className="text-mute">· previous {inr(profitPrev.total.profit)}</span></p>
                            </div>
                            <div className="rounded-lg border border-line bg-card p-5">
                                <h3 className="mb-3 font-serif text-xl">Daily profit (perfumes + decants)</h3>
                                <Chart kind="bar" stack data={dailyProfit} x="date" series={[{ key: 'Store', color: '#C8A45D' }, { key: 'Website', color: '#6B8AFD' }]} />
                            </div>
                        </>
                    )}
                </section>

                <section className="rounded-lg border border-line bg-card p-5">
                    <h2 className="mb-3 font-serif text-xl">Store vs website</h2>
                    <Chart kind="bar" stack data={daily} x="date" series={[{ key: 'Store', color: '#C8A45D' }, { key: 'Website', color: '#6B8AFD' }]} />
                    <table className="mt-4 w-full text-sm">
                        <thead className="text-left text-mute"><tr><th className="py-2">Channel</th><th>Revenue</th><th>Orders</th><th>Change</th></tr></thead>
                        <tbody>
                            {chan.map(([n, rv, o, pv]) => (
                                <tr key={n} className="border-t border-line"><td className="py-2">{n}</td><td>{inr(rv)}</td><td>{o}</td><td><Delta cur={rv} prev={pv} /></td></tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                <section className="rounded-lg border border-line bg-card p-5">
                    <h2 className="mb-3 font-serif text-xl">Best products by revenue</h2>
                    {top.length === 0 ? <p className="py-6 text-center text-sm text-mute">No sales in this period.</p> : (
                        <table className="w-full text-sm"><tbody>
                            {top.map((t, i) => (
                                <tr key={t.id} className="border-t border-line first:border-0"><td className="py-2 text-mute">{i + 1}</td><td>{t.name} · {t.size}</td><td className="text-mute">{t.units} units</td><td className="text-right text-gold2">{inr(t.revenue)}</td></tr>
                            ))}
                        </tbody></table>
                    )}
                </section>
            </div>
        </OwnerLayout>
    );
}
