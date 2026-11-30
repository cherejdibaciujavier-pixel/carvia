/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#050507',
        app: '#090A0D',
        surface: '#111318',
        carbon: '#0B0B0F',
        graphite: '#121218',
        glass: 'rgba(17, 19, 24, 0.82)',
        hairline: 'rgba(255, 255, 255, 0.06)',
        telemetry: {
          cyan: '#38BDF8',
          emerald: '#10B981',
          amber: '#F59E0B',
          crimson: '#EF4444',
        },
        silver: '#9CA3B0',
        muted: '#7C8494',
        porcelain: '#ECEEF2',
        slate: {
          300: '#B8BEC9',
          400: '#A7AEBB',
          500: '#7C8494',
          600: '#697180',
          700: '#4D5460',
          800: '#343A44',
          900: '#22262D',
        },
      },
      fontFamily: {
        sans: [
          '"Proxima Nova"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"Inter"',
          'sans-serif',
        ],
        display: [
          '"Proxima Nova"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"Inter"',
          'sans-serif',
        ],
        mono: [
          '"Proxima Nova"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Display"',
          '"Inter"',
          'sans-serif',
        ],
      },
      boxShadow: {
        cockpit: '0 24px 64px -38px rgba(0, 0, 0, 0.85)',
        'cyan-glow': '0 0 40px -12px rgba(56, 189, 248, 0.55)',
        inset: 'inset 0 1px 0 0 rgba(255,255,255,0.06)',
      },
      backgroundImage: {
        'grid-fine':
          'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
        'carbon-weave':
          'repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0 2px, transparent 2px 4px)',
        'cyan-fade': 'linear-gradient(120deg, rgba(56,189,248,0.18), rgba(16,185,129,0.08) 45%, transparent 70%)',
      },
      backgroundSize: {
        'grid-fine': '44px 44px',
      },
      keyframes: {
        'pulse-ring': {
          '0%': { transform: 'scale(0.85)', opacity: '0.7' },
          '70%': { transform: 'scale(1.6)', opacity: '0' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'shimmer 2.6s linear infinite',
        'float-slow': 'float-slow 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
