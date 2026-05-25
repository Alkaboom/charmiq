import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-geist-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: 'var(--app-bg)',
        card: 'var(--card-bg)',
        foreground: 'var(--theme-text)',
        accent: '#00FF7F',
        subtext: 'var(--theme-subtext)',
        success: '#00FF7F',
        violet: '#7C3AED',
      },
      boxShadow: {
        glow: '0 0 40px rgba(0, 255, 127, 0.2)',
        'glow-sm': '0 0 20px rgba(0, 255, 127, 0.15)',
        'glow-lg': '0 0 60px rgba(0, 255, 127, 0.3)',
        'glow-violet': '0 0 30px rgba(124, 58, 237, 0.25)',
        'glow-violet-sm': '0 0 16px rgba(124, 58, 237, 0.15)',
        card: '0 4px 24px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
};

export default config;
