import { ThemeToggle } from '../Components/ThemeToggle';
import { Logo } from '../Components/Logo';
import { AuthForm } from '../Components/AuthForm';

export default function Login() {
    return (
        <main className="relative grid min-h-screen lg:grid-cols-2">
            <div className="absolute right-4 top-4 z-10"><ThemeToggle /></div>
            <section className="hidden flex-col justify-between border-r border-line bg-side p-14 lg:flex">
                <Logo size="lg" />
                <p className="max-w-sm font-serif text-4xl leading-tight">Every bottle counted. Every sale accounted for.</p>
                <p className="text-sm text-mute">Inventory and sales for the shop floor and the website.</p>
            </section>
            <section className="flex items-center justify-center p-6">
                <div className="w-full max-w-sm">
                    <div className="mb-10 lg:hidden"><Logo /></div>
                    <h1 className="font-serif text-3xl">Sign in</h1>
                    <p className="mb-8 mt-1 text-sm text-mute">Use the account provided by the owner.</p>
                    <AuthForm action="/login" label="Sign in" fields={[
                        { name: 'username', label: 'Username', autoComplete: 'username' },
                        { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
                    ]} />
                </div>
            </section>
        </main>
    );
}
