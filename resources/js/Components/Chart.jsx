import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from 'recharts';

const inr = (v) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(v);
// Theme-aware series colours (the CSS variables change with light/dark mode).
const COLOR = { '#E6C779': 'rgb(var(--c-gold2))', '#C8A45D': 'rgb(var(--c-gold))', '#6B8AFD': 'rgb(var(--c-blue))' };
const col = (c) => COLOR[c] ?? c;

export function Chart({ kind, data, x, series, stack, money = true }) {
    const f = (v) => (money ? inr(v) : String(v));
    const axis = { stroke: 'rgb(var(--c-mute))', fontSize: 11, tickLine: false, axisLine: false, tick: { fill: 'rgb(var(--c-mute))', fontSize: 11 } };
    const common = [
        <CartesianGrid key="g" stroke="rgb(var(--c-line))" vertical={false} />,
        <XAxis key="x" dataKey={x} {...axis} minTickGap={24} />,
        <YAxis key="y" {...axis} width={56} tickFormatter={f} />,
        <Tooltip key="t" formatter={(v) => f(v)}
            contentStyle={{ background: 'rgb(var(--c-card))', border: '1px solid rgb(var(--c-line))', borderRadius: 8, color: 'rgb(var(--c-ink))' }}
            labelStyle={{ color: 'rgb(var(--c-ink))' }} cursor={{ fill: 'rgb(var(--c-gold) / 0.08)' }} />,
        ...(series.length > 1 ? [<Legend key="l" wrapperStyle={{ color: 'rgb(var(--c-mute))', fontSize: 12 }} />] : []),
    ];
    return (
        <div className="h-64 w-full">
            <ResponsiveContainer>
                {kind === 'line' ? (
                    <LineChart data={data}>{common}{series.map((s) => <Line key={s.key} dataKey={s.key} name={s.name ?? s.key} stroke={col(s.color)} strokeWidth={2} dot={false} />)}</LineChart>
                ) : (
                    <BarChart data={data}>{common}{series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name ?? s.key} fill={col(s.color)} stackId={stack ? 'a' : undefined} radius={stack ? 0 : [3, 3, 0, 0]} />)}</BarChart>
                )}
            </ResponsiveContainer>
        </div>
    );
}
