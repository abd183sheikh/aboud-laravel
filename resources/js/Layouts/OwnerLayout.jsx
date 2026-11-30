import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { LayoutDashboard, ShoppingCart, Droplets, Boxes, Package, ReceiptText, Undo2, BarChart3, Trophy, Bell, Users, Settings, ScrollText, LogOut, Menu, X } from 'lucide-react';
import { Logo } from '../Components/Logo';
import { SignOutButton } from '../Components/SignOutButton';
import { ThemeToggle } from '../Components/ThemeToggle';
import { NotificationBell } from '../Components/NotificationBell';

const NAV = [
    ['/dashboard', 'Dashboard', LayoutDashboard], ['/sales/new', 'New sale', ShoppingCart], ['/sales/attar', 'Attar sale', Droplets],
    ['/inventory', 'Inventory', Boxes], ['/products', 'Brands & products', Package], ['/sales', 'Sales history', ReceiptText],
    ['/returns', 'Returns', Undo2], ['/reports', 'Analytics', BarChart3], ['/top-selling', 'Top selling', Trophy],
    ['/notifications', 'Alerts', Bell], ['/staff', 'Staff', Users], ['/settings', 'Settings', Settings], ['/audit', 'Audit log', ScrollText],
];

/** Owner shell: sidebar on large screens, slide-out menu on small ones. Matches app/(owner)/layout.tsx and AppNav.tsx. */
export default function OwnerLayout({ children }) {
    const { url, props } = usePage();
    const alerts = props.alerts;
    const path = url.split('?')[0];
    const name = props.auth?.user?.name ?? '';
    const [open, setOpen] = useState(false);
    useEffect(() => { setOpen(false); }, [path]);
    const cur = NAV.filter(([h]) => path === h || path.startsWith(h + '/')).sort((a, b) => b[0].length - a[0].length)[0]?.[0];

    const links = (onNav) => NAV.map(([href, label, Icon]) => (
        <Link key={href} href={href} onClick={onNav} aria-current={cur === href ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${cur === href ? 'bg-card text-gold2' : 'text-mute hover:bg-card hover:text-gold2'}`}>
            <Icon size={17} />{label}
        </Link>
    ));
    const out = (
        <>
            <p className="mb-2 text-xs text-mute">{name}</p>
            <SignOutButton className="flex items-center gap-2 text-sm text-mute hover:text-gold2"><LogOut size={15} />Sign out</SignOutButton>
        </>
    );

    return (
        <div className="min-h-screen lg:flex">
            <aside className="relative z-30 border-b border-line bg-side lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
                <div className="flex items-center justify-between p-4 lg:p-5">
                    <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="rounded-md p-2 text-mute transition hover:text-gold2 lg:hidden"><Menu size={24} /></button>
                        <Logo size="sm" />
                    </div>
                    <div className="flex items-center gap-1"><NotificationBell initial={alerts} owner /><ThemeToggle /></div>
                </div>
                <nav className="hidden flex-col gap-1 px-3 pb-3 lg:flex">{links()}</nav>
                <div className="absolute bottom-5 left-5 hidden lg:block">{out}</div>
            </aside>
            {open && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
                    <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-line bg-side p-4">
                        <div className="mb-4 flex items-center justify-between">
                            <Logo size="sm" />
                            <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded-md p-2 text-mute transition hover:text-gold2"><X size={22} /></button>
                        </div>
                        <nav className="flex flex-col gap-1">{links(() => setOpen(false))}</nav>
                        <div className="mt-auto border-t border-line pt-4">{out}</div>
                    </div>
                </div>
            )}
            <main className="min-w-0 flex-1 p-5 lg:p-10">{children}</main>
        </div>
    );
}

