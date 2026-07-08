const preset = require('@omsaas/config/tailwind-preset');

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [preset],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#EA580C',
          'orange-lt': '#F97316',
          'orange-pale': '#FFF7ED',
          sidebar: '#111827',
          'sidebar-mid': '#1F2937',
        },
      },
    },
  },
};
