import { Link, router } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';

/** Audit log, filterable by action. Port of (owner)/audit. */
export default function AuditIndex({ rows, count, page, per, actions, filter }) {
    return (
        <OwnerLayout>
            <div className="space-y-6">
                <h1 className="font-serif text-4xl">Audit log</h1>
                <form onSubmit={(e) => { e.preventDefault(); router.get('/audit', { action: new FormData(e.target).get('action') || undefined }, { preserveState: true }); }} className="flex gap-3">
                    <select name="action" defaultValue={filter ?? ''} className="input max-w-xs">
                        <option value="">All actions</option>
                        {actions.map((a) => <option key={a}>{a}</option>)}
                    </select>
                    <button className="btn">Filter</button>
                </form>
                {rows.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-line p-8 text-center text-mute">No activity recorded.</p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full text-sm">
                            <thead className="bg-card text-left text-mute"><tr>{['When', 'User', 'Action', 'Entity', 'Details'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="border-t border-line align-top">
                                        <td className="whitespace-nowrap p-3 text-mute">{r.createdAt}</td>
                                        <td className="p-3">{r.userName ?? '—'}</td>
                                        <td className="p-3">{r.action}</td>
                                        <td className="p-3 text-mute">{r.entity}{r.entityId ? ` ${String(r.entityId).slice(0, 8)}` : ''}</td>
                                        <td className="p-3 text-xs text-mute">{r.metadata}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="flex gap-4 text-sm text-mute">
                    <span>{count} entries</span>
                    {page > 1 && <Link href="/audit" data={{ action: filter, page: page - 1 }}>Previous</Link>}
                    {page * per < count && <Link href="/audit" data={{ action: filter, page: page + 1 }}>Next</Link>}
                </div>
            </div>
        </OwnerLayout>
    );
}
