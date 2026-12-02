import { Link } from '@inertiajs/react';
import OwnerLayout from '../Layouts/OwnerLayout';
import { Chart } from '../Components/Chart';
import { Delta } from '../Components/PeriodBar';

const money = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number(n ?? 0));
const inr = (n) => '₹' + money(n);
const Box = ({ title, children, wide }) => (
    <section className={`rounded-lg border border-line bg-card p-5 ${wide ? 'lg:col-span-2' : ''}`}>
        <h2 className="mb-3 font-serif text-xl">{title}</h2>
        {children}
    </section>
);
const Empty = ({ t }) => <p className="py-6 text-center text-sm text-mute">{t}</p>;

export default function Dashboard({ currency, kpis: k, daily, recentSales, lowStock, recentStock, monthly, top }) {
    const cur = currency ?? '';
    const cards = [
        ["Today's revenue", `${cur} ${money(k.todayRevenue)}`, true],
        ['Perfume profit today', `${cur} ${money(k.perfumeProfitToday)}`, true],
        ['Decant profit today', `${cur} ${money(k.decantProfitToday)}`],
        ['Store profit today (incl. decants)', `${cur} ${money(k.storeProfitToday)}`],
        ['Website profit today (incl. decants)', `${cur} ${money(k.webProfitToday)}`],
        ['Perfume profit this month', `${cur} ${money(k.perfumeProfitMonth)}`],
        ['Decant profit this month', `${cur} ${money(k.decantProfitMonth)}`],
        ['Sales today', String(k.salesToday)],
        ['Units sold today', String(k.unitsToday)],
        ['Perfumes', String(k.products)],
        ['10ml perfumes', String(k.decantProducts)],
        ['Bottles in stock', String(k.unitsInStock)],
        ['10ml decants in stock', String(k.decantUnits)],
        ['Net inventory cost', `${cur} ${money(k.inventoryCost)}`],
        ['Low stock', String(k.low)],
        ['Out of stock', String(k.out)],
        ['Store sales', `${cur} ${money(k.storeToday)}`],
        ['Website sales', `${cur} ${money(k.webToday)}`],
        ['Refunded today', `${cur} ${money(k.refundedToday)}`],
        ['Attar sales', `${cur} ${money(k.attarToday)}`],
    ];
    return (
        <OwnerLayout>
            <div className="space-y-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="font-serif text-4xl">Dashboard</h1>
                        <p className="mt-1 text-sm text-mute">Live figures from your database, for today.</p>
                    </div>
                    <Link href="/sales/new" className="btn">New sale</Link>
                </header>

                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
                    {cards.map(([label, value, hero]) => (
                        <div key={label} className={`rounded-lg border bg-card p-5 ${hero ? 'col-span-2 border-gold/40 md:col-span-1 xl:col-span-2' : 'border-line'}`}>
                            <p className="text-sm text-mute">{label}</p>
                            <p className={`mt-2 font-serif ${hero ? 'text-5xl text-gold2' : 'text-3xl'}`}>{value}</p>
                        </div>
                    ))}
                </div>

                <div className="space-y-4">
                    <div className="grid gap-4 lg:grid-cols-2">
                        <Box title="Revenue, last month" wide>
                            <Chart kind="line" data={daily} x="date" series={[{ key: 'Revenue', color: '#E6C779' }]} />
                        </Box>
                        <Box title="Store vs website (daily)">
                            <Chart kind="bar" stack data={daily} x="date" series={[{ key: 'Store', color: '#C8A45D' }, { key: 'Website', color: '#6B8AFD' }]} />
                        </Box>
                        <Box title="Monthly revenue">
                            {monthly.length ? <Chart kind="bar" data={monthly} x="month" series={[{ key: 'Revenue', color: '#C8A45D' }]} /> : <Empty t="No sales yet." />}
                        </Box>
                        <Box title="Product performance (revenue, last month)" wide>
                            {top.length ? <Chart kind="bar" data={top.map((t) => ({ name: `${t.name} ${t.size}`.slice(0, 18), Revenue: t.revenue }))} x="name" series={[{ key: 'Revenue', color: '#E6C779' }]} /> : <Empty t="No sales in this period." />}
                        </Box>
                        <Box title="Recent sales">
                            {recentSales.length ? (
                                <ul className="divide-y divide-line text-sm">
                                    {recentSales.map((s) => (
                                        <li key={s.id} className="flex justify-between py-2">
                                            <Link href={`/receipt/${s.id}`} className="hover:text-gold2">#{s.id} · {s.channel === 'STORE' ? 'Store' : 'Website'} · {s.userName}<span className="block text-xs text-mute">{s.createdAt}</span></Link>
                                            <span className="text-gold2">{inr(s.total)}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : <Empty t="No sales yet." />}
                        </Box>
                        <Box title="Low-stock alerts">
                            {lowStock.length ? (
                                <ul className="divide-y divide-line text-sm">
                                    {lowStock.map((p) => (
                                        <li key={p.id} className="flex justify-between py-2">
                                            <Link href={`/products/${p.id}`} className="hover:text-gold2">{p.name} · {p.size}</Link>
                                            <span className={p.stock === 0 ? 'text-red-400' : 'text-gold2'}>{p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : <Empty t="Nothing is running low." />}
                        </Box>
                        <Box title="Recent stock added">
                            {recentStock.length ? (
                                <ul className="divide-y divide-line text-sm">
                                    {recentStock.map((i) => (
                                        <li key={i.id} className="flex justify-between py-2">
                                            <span>{i.name} · {i.size}<span className="block text-xs text-mute">{i.userName} · {i.createdAt}</span></span>
                                            <span className="text-emerald-400">+{i.quantity}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : <Empty t="No stock added yet." />}
                        </Box>
                    </div>
                </div>
            </div>
        </OwnerLayout>
    );
}
