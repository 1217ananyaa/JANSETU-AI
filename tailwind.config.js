/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Manrope', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        devanagari: ['Noto Sans Devanagari', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#10233F',
          blue: '#2563EB',
          indigo: '#4F46E5',
          teal: '#0D9488',
        },
        surface: {
          light: '#F5F7FA',
          cardLight: '#FFFFFF',
          dark: '#080F1E',
          sidebarDark: '#0D1728',
          cardDark: '#111D30',
        },
      },
    },
  },
  plugins: [],
};
