/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#050505',
          surface: '#0b0b0e',
          card: '#121217',
          cardHover: '#181822',
          border: 'rgba(255, 255, 255, 0.08)',
          borderHover: 'rgba(255, 255, 255, 0.18)',
        },
        brand: {
          pink: '#FF4DA6',
          violet: '#A855F7',
          pinkGlow: 'rgba(255, 77, 166, 0.4)',
          violetGlow: 'rgba(168, 85, 247, 0.4)',
        },
        game: {
          truthOrDare: '#FF4DA6',
          neverHaveIEver: '#A855F7',
          wouldYouRather: '#06B6D4',
          hotTakes: '#F97316',
          dareRoulette: '#EF4444',
          redFlag: '#EF4444',
          greenFlag: '#10B981',
          truthOrSip: '#F59E0B',
          pointAndDrink: '#EC4899',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Bricolage Grotesque', 'DM Sans', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      spacing: {
        '18': '4.5rem',
      },
      scale: {
        '102': '1.02',
      },
      boxShadow: {
        'neon-pink': '0 10px 28px -8px rgba(255, 77, 166, 0.5)',
        'neon-violet': '0 10px 28px -8px rgba(168, 85, 247, 0.5)',
        'neon-cyan': '0 10px 28px -8px rgba(6, 182, 212, 0.5)',
        'neon-amber': '0 10px 28px -8px rgba(245, 158, 11, 0.5)',
        'neon-red': '0 10px 28px -8px rgba(239, 68, 68, 0.5)',
        'neon-green': '0 10px 28px -8px rgba(16, 185, 129, 0.5)',
        'neon-rose': '0 10px 28px -8px rgba(244, 63, 94, 0.5)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scale-in': 'scaleIn 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
