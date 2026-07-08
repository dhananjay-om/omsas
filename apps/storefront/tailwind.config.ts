import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary, #111111)',
        accent: 'var(--color-accent, #3b82f6)',
        'store-bg': 'var(--color-background, #ffffff)',
        'store-text': 'var(--color-text, #111111)',
        'store-muted': 'var(--color-muted, #6b7280)',
      },
      fontFamily: {
        heading: ['var(--font-heading, Inter)', 'sans-serif'],
        body: ['var(--font-body, Inter)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
export default config;
