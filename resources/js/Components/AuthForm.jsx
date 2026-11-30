import { useForm } from '@inertiajs/react';
import { Field } from './Field';

export function AuthForm({ action, label, fields }) {
    const form = useForm(Object.fromEntries(fields.map((f) => [f.name, ''])));
    const submit = (e) => { e.preventDefault(); form.post(action, { onFinish: () => form.setData(Object.fromEntries(fields.map((f) => [f.name, ''])) ) }); };
    const firstError = Object.values(form.errors)[0];
    return (
        <form onSubmit={submit} className="space-y-4">
            {fields.map((f) => (
                <Field key={f.name} label={f.label}>
                    <input name={f.name} type={f.type ?? 'text'} autoComplete={f.autoComplete} required value={form.data[f.name]}
                        onChange={(e) => form.setData(f.name, e.target.value)} className="input mt-1.5 text-ink" />
                </Field>
            ))}
            {firstError && <p role="alert" className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-sm text-red-300">{firstError}</p>}
            <button className="btn w-full" disabled={form.processing}>{form.processing ? 'Please wait…' : label}</button>
        </form>
    );
}
