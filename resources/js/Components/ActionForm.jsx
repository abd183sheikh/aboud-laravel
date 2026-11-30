import { useForm, usePage } from '@inertiajs/react';
import { Field } from './Field';

/** Posts fields to a route and shows the server's validation message or the success flash. */
export function ActionForm({ action, method = 'post', label, initial = {}, fields, className = 'grid gap-4 sm:grid-cols-2', onSuccess, children }) {
    const form = useForm(initial);
    const flash = usePage().props.flash ?? {};
    const submit = (e) => {
        e.preventDefault();
        form.submit(method, action, { preserveScroll: true, onSuccess: () => { if (onSuccess) onSuccess(); } });
    };
    return (
        <form onSubmit={submit} className={className}>
            {fields(form)}
            {children}
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <button className="btn" disabled={form.processing}>{form.processing ? 'Saving…' : label}</button>
                {form.hasErrors && <p role="alert" className="text-sm text-red-300">{Object.values(form.errors)[0]}</p>}
                {!form.hasErrors && flash.ok && <p role="status" className="text-sm text-emerald-400">{flash.ok}</p>}
            </div>
        </form>
    );
}
