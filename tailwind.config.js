/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // Defter paleti: kâğıt, kurşunkalem, tükenmez mavi, kırmızı kalem, fosforlu sarı.
      colors: {
        paper: '#fcfbf7',
        sheet: '#ffffff',
        grid: '#d6e2f2',
        margin: '#ec8b82',
        pencil: { DEFAULT: '#262a33', soft: '#5f6673', faint: '#9aa0ab' },
        ink: { DEFAULT: '#2747c9', dark: '#1c3596', light: '#e6ebfb' },
        redpen: { DEFAULT: '#cf3a2b', light: '#fbe6e3' },
        marker: { DEFAULT: '#ffe347', dark: '#e8c600' },
      },
      fontFamily: {
        hand: ['Kalam', 'Comic Sans MS', 'cursive'],
        sans: ['"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
