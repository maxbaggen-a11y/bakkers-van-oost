/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#F5EFE6',
        coffee: '#3B2A20',
        terracotta: '#C76B4A',
      },
      fontFamily: {
        headings: ['"Playfair Display"', 'serif'],
        body: ['Lora', 'serif'],
      },
    },
  },
  plugins: [],
}
