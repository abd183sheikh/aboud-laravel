import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Menu, LogOut, X } from 'lucide-react';
import { Logo } from '../Components/Logo';
import { SignOutButton } from '../Components/SignOutButton';
import { ThemeToggle } from '../Components/ThemeToggle';
import { NotificationBell } from '../Components/NotificationBell';

/** Salesperson shell: top bar with links. Matches app/(sales)/layout.tsx and StaffNav. */
export default function StaffLayout({ children, canAdd }) {
    const { url, props } = usePage();
    const alerts = props.alerts;
    const path = url.split('?')[0];
    const [open, setOpen] = useState(false);
    useEffect(() => { setOpen(false); }, [path]);
    const items = [['/new-sale', 'New sale'], ['/new-attar', 'Attar sale'], ['/new-return', 'Returns'], ...(canAdd ? [['/stock/add', 'Add stock']] : [])];
    const on = (h) => path === h || path.startsWith(h + '/');

    return (
        <div className="min-h-screen">
            <header className="flex items-center gap-6 border-b border-line bg-side px-4 py-3 lg:px-5 lg:py-4">
                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-md p-2 text-mute transition hover:text-gold2 lg:hidden"><Menu size={24} /></button>
                    <Logo size="sm" />
                </div>
                <nav className="hidden flex-1 gap-5 text-sm lg:flex">
                    {items.map(([h, l]) => <Link key={h} href={h} className={on(h) ? 'text-gold2' : 'text-mute transition hover:text-gold2'}>{l}</Link>)}
                </nav>
                <div className="flex-1 lg:hidden" />
                <NotificationBell initial={alerts} owner={false} />
                <ThemeToggle />
                <SignOutButton className="hidden text-sm text-mute hover:text-gold2 lg:block">Sign out</SignOutButton>
            </header>
            {open && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
                    <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-side p-4">
                        <div className="mb-4 flex items-center justify-between">
                            <Logo size="sm" />
                            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-md p-2 text-mute transition hover:text-gold2"><X size={22} /></button>
                        </div>
                        <nav className="flex flex-col gap-1">
                            {items.map(([h, l]) => <Link key={h} href={h} className={`rounded-md px-3 py-2.5 text-sm transition ${on(h) ? 'bg-card text-gold2' : 'text-mute hover:bg-card hover:text-gold2'}`}>{l}</Link>)}
                        </nav>
                        <div className="mt-auto border-t border-line pt-4">
                            <SignOutButton className="flex items-center gap-2 text-sm text-mute hover:text-gold2"><LogOut size={15} />Sign out</SignOutButton>
                        </div>
                    </div>
                </div>
            )}
            <main className="mx-auto max-w-6xl p-5 lg:p-10">{children}</main>
        </div>
    );
}
