/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        page: v('page'),
        surface: v('surface'),
        'surface-alt': v('surface-alt'),
        sidebar: v('sidebar'),
        line: v('line'),
        brand: {
          DEFAULT: v('brand'),
          600: v('brand-600'),
          500: v('brand-500'),
          100: v('brand-100'),
          50: v('brand-50'),
        },
        link: v('link'),
        gold: '#e0ac3a',
        ink: v('ink'),
      },
      boxShadow: {
        card: '0 1px 2px rgb(var(--shadow) / .04), 0 4px 16px rgb(var(--shadow) / .04)',
        lift: '0 10px 30px rgb(var(--shadow) / .14)',
        login: '0 24px 60px rgb(var(--shadow) / .18)',
      },
    },
  },
  plugins: [],
}
