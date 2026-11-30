import { Logo } from '../Components/Logo';
import { AuthForm } from '../Components/AuthForm';

export default function ChangePassword() {
    return (
        <main className="flex min-h-screen items-center justify-center p-6">
            <div className="w-full max-w-sm rounded-lg border border-line bg-card p-8">
                <Logo size="sm" />
                <h1 className="mt-6 font-serif text-2xl">Set a new password</h1>
                <p className="mb-6 mt-1 text-sm text-mute">Replace your temporary password before continuing.</p>
                <AuthForm action="/change-password" label="Save password" fields={[
                    { name: 'current', label: 'Temporary password', type: 'password', autoComplete: 'current-password' },
                    { name: 'next', label: 'New password (10+ characters)', type: 'password', autoComplete: 'new-password' },
                    { name: 'confirm', label: 'Confirm new password', type: 'password', autoComplete: 'new-password' },
                ]} />
            </div>
        </main>
    );
}
