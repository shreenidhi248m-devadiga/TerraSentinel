/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./auth.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#123B2A',
        emerald: '#2F8F63',
        canvas: '#F7F8F5',
        ink: '#17231D'
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        auth: '0 24px 60px rgba(18, 59, 42, 0.10)'
      }
    }
  },
  plugins: []
};
