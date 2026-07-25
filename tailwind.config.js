/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        customBg: '#F8FAFC',
        customCard: '#FFFFFF',
        primary: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
        },
        success: '#10B981',
        danger: '#EF4444',
        customText: '#111827',
        customBorder: '#E5E7EB',
      },
      fontFamily: {
        sans: ['Inter', 'Outfit', 'sans-serif'],
      },
      boxShadow: {
        'premium': '0 2px 12px -1px rgba(17, 24, 39, 0.04), 0 1px 4px -1px rgba(17, 24, 39, 0.02)',
        'premium-lg': '0 10px 30px -4px rgba(17, 24, 39, 0.06), 0 4px 12px -2px rgba(17, 24, 39, 0.03)',
      }
    },
  },
  plugins: [],
}

