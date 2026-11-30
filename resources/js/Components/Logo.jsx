import { useState } from 'react';

/* Replace /public/images/aboud-logo.png to change the logo everywhere. Text fallback if the image is missing. */
export function Logo({ size = 'md' }) {
    const [broken, setBroken] = useState(false);
    const h = { sm: 28, md: 36, lg: 56 }[size];
    if (!broken) {
        return (
            <span className="inline-flex max-w-full">
                <img src="/images/aboud-logo.png" alt="Aboud Perfumes" style={{ height: h, width: 'auto', maxWidth: '100%', objectFit: 'contain' }} onError={() => setBroken(true)} />
            </span>
        );
    }
    return (
        <div className="font-serif leading-none text-gold2" style={{ fontSize: h * 0.6 }}>
            <span className="tracking-[0.28em]">ABOUD</span>
            <span className="block tracking-[0.5em] text-mute" style={{ fontSize: h * 0.28 }}>PERFUMES</span>
        </div>
    );
}
