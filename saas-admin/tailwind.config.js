/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#12100C',
        cream: '#EFE3C0',
        gold: '#D4A84B',
        danger: '#E04040',
        success: '#5CBF60',
      },
      fontFamily: {
        hebrew: ['"Frank Ruhl Libre"', 'Georgia', 'serif'],
        'hebrew-display': ['"Noto Serif Hebrew"', 'serif'],
        body: ['"EB Garamond"', 'Georgia', 'serif'],
        display: ['"Cormorant Garamond"', 'serif'],
      },
    },
  },
  plugins: [],
}
