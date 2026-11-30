import { Link, router } from '@inertiajs/react';

export const PERIOD_LABELS = {
    today: 'Today', '7d': 'Last 7 days', week: 'This week', month: 'This month',
    '1m': '1 month', '3m': '3 months', '6m': '6 months', '12m': '12 months',
};

/** Period buttons plus a custom date range. Same behaviour as components/PeriodBar.tsx. */
export function PeriodBar({ base, keys, cur, filters = {}, custom = true }) {
    const qs = (o) => ({ ...filters, ...o });
    const apply = (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        router.get(base, { ...filters, period: 'custom', from: f.get('from'), to: f.get('to') }, { preserveState: true });
    };
    return (
        <div className="flex flex-wrap items-center gap-2 text-sm">
            {keys.map((k) => (
                <Link key={k} href={base} data={qs({ period: k })}
                    className={`rounded-md border px-3 py-1.5 transition ${cur === k ? 'border-gold bg-gold/10 text-gold2' : 'border-line text-mute hover:text-gold2'}`}>
                    {PERIOD_LABELS[k]}
                </Link>
            ))}
            {custom && (
                <form onSubmit={apply} className="flex flex-wrap items-center gap-2">
                    <input type="date" name="from" defaultValue={filters.from} required className="input w-40" aria-label="From" />
                    <input type="date" name="to" defaultValue={filters.to} required className="input w-40" aria-label="To" />
                    <button className="btn">Apply</button>
                </form>
            )}
        </div>
    );
}

/** Compares a value with the previous period. invert = true when a rise is bad (e.g. refunds). */
export function Delta({ cur, prev, invert }) {
    if (prev === 0) return <span className="text-xs text-mute">{cur === 0 ? 'No change' : 'New · no prior sales'}</span>;
    const p = ((cur - prev) / prev) * 100;
    const up = p >= 0;
    const good = up !== !!invert;
    return (
        <span className={`text-xs ${p === 0 ? 'text-mute' : good ? 'text-emerald-400' : 'text-red-400'}`}>
            {p === 0 ? 'No change' : `${up ? '▲' : '▼'} ${Math.abs(p).toFixed(1)}%`} vs previous
        </span>
    );
}
