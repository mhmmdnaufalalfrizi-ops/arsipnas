/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#17283D',
        'dark-blue': '#233D59',
        'sec-blue': '#34516F',
        canvas: '#F3F5F7',
        gold: '#C5A46D',
        ink: '#26374B',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
