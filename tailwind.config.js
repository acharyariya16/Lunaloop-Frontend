/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                luna: {
                    base: '#0F172A',      // Deepest Midnight Blue (Background)
                    surface: '#1E293B',   // Lighter Blue/Grey (Cards)
                    primary: '#8B5CF6',   // Violet (Action Buttons)
                    secondary: '#A78BFA', // Soft Purple (Accents)
                    glow: '#C084FC',      // Neon Glow
                    text: '#F8FAFC',      // Moon White (Text)
                    muted: '#94A3B8',     // Grey text
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'], // Professional Clean Font
            },
            boxShadow: {
                'glow': '0 0 20px rgba(139, 92, 246, 0.5)', // Glowing effect for the moon
            }
        },
    },
    plugins: [],
}