import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';

/** A brand card with inline edit, archive and restore. Port of components/BrandRow.tsx. */
export function BrandRow({ b }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({ name: b.name, description: b.description ?? '' });
    const err = Object.values(form.errors)[0];

    return (
        <div className={`rounded-lg border border-line bg-card p-4 ${b.status === 'ARCHIVED' ? 'opacity-60' : ''}`}>
            {editing ? (
                <form onSubmit={(e) => { e.preventDefault(); form.post(`/brands/${b.id}`, { preserveScroll: true, onSuccess: () => setEditing(false) }); }} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
                    <input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required autoFocus className="input" aria-label="Brand name" />
                    <input value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} className="input" aria-label="Description" />
                    <button className="btn" disabled={form.processing}>{form.processing ? 'Saving…' : 'Save'}</button>
                    <button type="button" onClick={() => { form.reset(); setEditing(false); }} className="rounded-md border border-line px-4 py-2.5 text-sm text-mute transition hover:text-gold2">Cancel</button>
                    {err && <p role="alert" className="text-sm text-red-300 sm:col-span-4">{err}</p>}
                </form>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="font-medium">{b.name}{b.status === 'ARCHIVED' && <span className="ml-2 text-xs text-mute">Archived</span>}</p>
                        {b.description && <p className="text-sm text-mute">{b.description}</p>}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-mute">
                        <Link href={`/products?brand=${b.id}#results`} className="hover:text-gold2">{b.products} products</Link>
                        <button type="button" onClick={() => setEditing(true)} className="rounded-md border border-line px-3 py-1.5 transition hover:border-gold hover:text-gold2">Edit</button>
                        <button type="button" className="transition hover:text-gold2" onClick={() => router.post(`/brands/${b.id}/toggle`, {}, { preserveScroll: true })}>
                            {b.status === 'ACTIVE' ? 'Archive' : 'Restore'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
