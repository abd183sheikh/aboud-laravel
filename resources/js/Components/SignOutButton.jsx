import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';

export function SignOutButton({ className, children }) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        if (!open) return;
        const k = (e) => e.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', k);
        return () => window.removeEventListener('keydown', k);
    }, [open]);
    return (
        <>
            <button type="button" className={className} onClick={() => setOpen(true)}>{children}</button>
            {open && (
                <div role="dialog" aria-modal="true" aria-labelledby="so-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
                    <div className="w-full max-w-sm rounded-lg border border-line bg-card p-6" onClick={(e) => e.stopPropagation()}>
                        <h2 id="so-title" className="font-serif text-2xl">Sign out?</h2>
                        <p className="mt-2 text-sm text-mute">Are you sure you want to sign out? You’ll need your password to get back in.</p>
                        <div className="mt-6 flex gap-3">
                            <button className="btn flex-1" onClick={() => router.post('/logout')}>Yes, sign out</button>
                            <button autoFocus type="button" className="flex-1 rounded-md border border-line text-sm text-mute transition hover:text-gold2" onClick={() => setOpen(false)}>Stay signed in</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
