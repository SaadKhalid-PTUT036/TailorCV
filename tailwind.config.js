/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F183D',
          50: '#e8eaf4',
          100: '#c5caeb',
          200: '#9fa9df',
          300: '#7788d3',
          400: '#4f66c7',
          500: '#3550b8',
          600: '#2a40a0',
          700: '#1f3188',
          800: '#152370',
          900: '#0F183D',
        },
        pink: {
          DEFAULT: '#FF3088',
          50: '#fff0f7',
          100: '#ffd6eb',
          200: '#ffadd7',
          300: '#ff7bbf',
          400: '#ff52a8',
          500: '#FF3088',
          600: '#e02070',
          700: '#c01060',
          800: '#a00050',
          900: '#800040',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
