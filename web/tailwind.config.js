/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rush: {
          bg: '#0b0c10',
          panel: '#15171c',
          edge: '#24272e',
          accent: '#7c5cff'
        }
      }
    }
  },
  plugins: []
};
