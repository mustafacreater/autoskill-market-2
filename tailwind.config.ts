import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f4f6fb',
          100: '#e8edf7',
          200: '#c6d3ec',
          300: '#9db3de',
          400: '#6f8dcd',
          500: '#4c6fbc',
          600: '#3a57a1',
          700: '#2f4683',
          800: '#253765',
          900: '#1a2748',
          950: '#0d1526',
        },
        electric: {
          50: '#eff8ff',
          100: '#dbedff',
          200: '#bfe1ff',
          300: '#93d0ff',
          400: '#60b5ff',
          500: '#3b96ff',
          600: '#1f77f6',
          700: '#155eeb',
          800: '#184cf1',
          900: '#1a41c9',
          950: '#152a7e',
        },
        success: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
        },
        warning: {
          50: '#fffbeb',
          100: '#fef3c7',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        error: {
          50: '#fef2f2',
          100: '#fee2e2',
          500: '#ef4444',
          600: '#dc2626',
          700: '#b91c1c',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      maxWidth: {
        '7.5xl': '84rem',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.3s ease-out both',
      },
    },
  },
  plugins: [],
} satisfies Config;
