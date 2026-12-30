/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0a0d14',
          900: '#0e1219',
          850: '#12161f',
          800: '#171c27',
          700: '#232a3a',
          600: '#2e3750',
          500: '#3d4863',
        },
        brand: {
          200: '#a5d5ff',
          300: '#70baff',
          400: '#3d9aff',
          500: '#1a7fff',
          600: '#0b62e6',
          700: '#0a4fb4',
          900: '#0e3770',
        },
        accent: {
          400: '#34d399',
        },
        success: {
          400: '#4ade80',
          500: '#22c55e',
        },
        warning: {
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
        },
        danger: {
          400: '#f87171',
          500: '#ef4444',
          600: '#dc2626',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [
    function ({ addVariant }) {
      addVariant('light-theme', '.light-theme &');
    },
  ],
};
