const c = (n) => `rgb(var(--c-${n}) / <alpha-value>)`; // same theme variables as the Next.js app
export default {
    content: ['./resources/**/*.{js,jsx,blade.php}'],
    theme: {
        extend: {
            colors: { bg: c('bg'), side: c('side'), card: c('card'), gold: c('gold'), gold2: c('gold2'), ink: c('ink'), mute: c('mute'), line: c('line') },
            fontFamily: { serif: ['Cormorant Garamond', 'Georgia', 'serif'], sans: ['Inter', 'system-ui', 'sans-serif'] },
        },
    },
    plugins: [],
};
