/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'space-black': '#0B0C10',
        'space-blue': '#1F2833',
        'space-purple': '#4527A0',
        'space-cyan': '#00E5FF',
        'space-white': '#FFFFFF',
        'space-teal': '#1DE9B6',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        space: ['Space Grotesk', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
