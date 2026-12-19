/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        counter: '#FAF8F5',
        porcelain: '#FFFFFF',
        espresso: {
          DEFAULT: '#241715',
          muted: '#6B5B55',
          soft: '#9C8D86',
        },
        line: '#E6DFD7',
        lira: {
          red: '#C82829',
          'red-dark': '#A61E1F',
          'red-soft': '#FCEAEA',
          mustard: '#D99B00',
          'mustard-soft': '#FDF5DD',
          mint: '#1E6B4B',
          'mint-soft': '#E7F4EE',
        },
      },
    },
  },
  plugins: [],
};
