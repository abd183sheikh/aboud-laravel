import { useForm } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { Field } from '../../Components/Field';

/** Staff list and salesperson password reset. Port of (owner)/staff. */
export default function StaffIndex({ users }) {
    const reset = useForm({ next: '', confirm: '' });
    const err = Object.values(reset.errors)[0];
    return (
        <OwnerLayout>
            <div className="max-w-3xl space-y-8">
                <h1 className="font-serif text-4xl">Staff</h1>
                <div className="overflow-x-auto rounded-lg border border-line">
                    <table className="w-full text-sm">
                        <thead className="bg-card text-left text-mute"><tr>{['Name', 'Username', 'Role', 'Password change due', 'Created'].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr></thead>
                        <tbody>
                            {users.map((u) => (
                                <tr key={u.id} className="border-t border-line">
                                    <td className="p-3">{u.name}</td>
                                    <td className="p-3 text-mute">{u.username}</td>
                                    <td className="p-3">{u.role === 'OWNER' ? 'Owner' : 'Salesperson'}</td>
                                    <td className="p-3">{u.mustChangePassword ? 'Yes' : 'No'}</td>
                                    <td className="p-3 text-mute">{u.createdAt}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <section className="rounded-lg border border-line bg-card p-6">
                    <h2 className="font-serif text-xl">Reset salesperson password</h2>
                    <p className="mb-4 mt-1 text-sm text-mute">Give them the temporary password in person. They must replace it when they next sign in.</p>
                    <form onSubmit={(e) => { e.preventDefault(); reset.post('/staff/reset', { preserveScroll: true, onSuccess: () => reset.reset() }); }} className="grid gap-4 sm:grid-cols-2">
                        <Field label="Temporary password (10+ characters)"><input type="password" autoComplete="new-password" required value={reset.data.next} onChange={(e) => reset.setData('next', e.target.value)} className="input" /></Field>
                        <Field label="Confirm"><input type="password" autoComplete="new-password" required value={reset.data.confirm} onChange={(e) => reset.setData('confirm', e.target.value)} className="input" /></Field>
                        <div className="flex items-center gap-4 sm:col-span-2">
                            <button className="btn" disabled={reset.processing}>Reset password</button>
                            {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
                        </div>
                    </form>
                </section>
            </div>
        </OwnerLayout>
    );
}
