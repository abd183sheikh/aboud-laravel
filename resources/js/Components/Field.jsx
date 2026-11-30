export const Field = ({ label, error, children }) => (
    <label className="block text-sm text-mute">
        {label}
        <div className="mt-1.5 text-ink">{children}</div>
        {error && <span className="mt-1 block text-xs text-red-300">{error}</span>}
    </label>
);
