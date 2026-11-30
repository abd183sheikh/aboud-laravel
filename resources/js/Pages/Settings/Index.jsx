import { useForm } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import { Field } from '../../Components/Field';

const Card = ({ t, d, children }) => (
    <section className="rounded-lg border border-line bg-card p-6">
        <h2 className="font-serif text-xl">{t}</h2>
        {d && <p className="mb-4 mt-1 text-sm text-mute">{d}</p>}
        <div className={d ? '' : 'mt-4'}>{children}</div>
    </section>
);

/** Business settings, salesperson inventory access, and the owner's own password. Port of (owner)/settings. */
export default function SettingsIndex({ settings }) {
    const biz = useForm({ businessName: settings.businessName, currency: settings.currency, defaultLowStock: settings.defaultLowStock });
    const perm = useForm({ enabled: settings.salesCanAddInventory, hours: '' });
    const pw = useForm({ current: '', next: '', confirm: '' });
    const bizErr = Object.values(biz.errors)[0];
    return (
        <OwnerLayout>
            <div className="max-w-3xl space-y-6">
                <h1 className="font-serif text-4xl">Settings</h1>
                <Card t="Business" d="The low-stock default applies to new products. Existing products keep their own threshold.">
                    <form onSubmit={(e) => { e.preventDefault(); biz.post('/settings', { preserveScroll: true }); }} className="grid gap-4 sm:grid-cols-2">
                        <Field label="Business name"><input value={biz.data.businessName} onChange={(e) => biz.setData('businessName', e.target.value)} className="input" /></Field>
                        <Field label="Currency code"><input value={biz.data.currency} maxLength={3} onChange={(e) => biz.setData('currency', e.target.value)} className="input" /></Field>
                        <Field label="Default low-stock threshold"><input type="number" min={0} value={biz.data.defaultLowStock} onChange={(e) => biz.setData('defaultLowStock', e.target.value)} className="input" /></Field>
                        <div className="flex items-center gap-4 sm:col-span-2">
                            <button className="btn" disabled={biz.processing}>Save settings</button>
                            {bizErr && <p role="alert" className="text-sm text-red-300">{bizErr}</p>}
                            {biz.wasSuccessful && !bizErr && <p role="status" className="text-sm text-emerald-400">Settings saved.</p>}
                        </div>
                    </form>
                </Card>
                <Card t="Salesperson inventory access" d="Off by default. When on, the salesperson can add stock. Every addition is logged under their name.">
                    <form onSubmit={(e) => { e.preventDefault(); perm.post('/inventory/permission', { preserveScroll: true }); }} className="flex flex-wrap items-center gap-4 text-sm">
                        <label className="flex items-center gap-2"><input type="checkbox" checked={!!perm.data.enabled} onChange={(e) => perm.setData('enabled', e.target.checked)} className="accent-[#C8A45D]" />Allow salesperson to add inventory</label>
                        <label className="flex items-center gap-2 text-mute">Turn off after <input type="number" min={0} placeholder="hours" value={perm.data.hours} onChange={(e) => perm.setData('hours', e.target.value)} className="input w-24" /></label>
                        <button className="btn">Save</button>
                    </form>
                </Card>
                <Card t="Salesperson password" d="Only you can change it. They must choose a new password at their next login.">
                    <a href="/staff" className="text-gold2 hover:underline">Reset salesperson password →</a>
                </Card>
                <Card t="Change your password">
                    <form onSubmit={(e) => { e.preventDefault(); pw.post('/change-password', { preserveScroll: true, onFinish: () => pw.reset() }); }} className="space-y-4">
                        <Field label="Current password"><input type="password" autoComplete="current-password" required value={pw.data.current} onChange={(e) => pw.setData('current', e.target.value)} className="input" /></Field>
                        <Field label="New password (10+ characters)"><input type="password" autoComplete="new-password" required value={pw.data.next} onChange={(e) => pw.setData('next', e.target.value)} className="input" /></Field>
                        <Field label="Confirm new password"><input type="password" autoComplete="new-password" required value={pw.data.confirm} onChange={(e) => pw.setData('confirm', e.target.value)} className="input" /></Field>
                        <div className="flex items-center gap-4">
                            <button className="btn" disabled={pw.processing}>Change password</button>
                            {Object.values(pw.errors)[0] && <p role="alert" className="text-sm text-red-300">{Object.values(pw.errors)[0]}</p>}
                        </div>
                    </form>
                </Card>
            </div>
        </OwnerLayout>
    );
}
