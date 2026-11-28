/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'] },
      colors: {
        marca: { 50: '#eef4fa', 100: '#d9e6f3', 200: '#b5cde6', 500: '#2f6fae', 600: '#225a92', 700: '#17406b', 800: '#123456', 900: '#0d2742' },
        ia: { 50: '#f5f2ff', 100: '#ebe5ff', 600: '#5b3cc4', 700: '#4a2fa3' },
      },
      boxShadow: { cartao: '0 1px 2px rgba(16,24,40,.05), 0 1px 3px rgba(16,24,40,.06)' },
    },
  },
  plugins: [],
};
