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
        sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: '#0a0f0a',
        card: '#111a11',
        accent: '#00FF7F',
        subtext: '#888888',
        success: '#00FF7F',
      },
      boxShadow: {
        glow: '0 0 40px rgba(0, 255, 127, 0.2)',
        'glow-sm': '0 0 20px rgba(0, 255, 127, 0.15)',
        'glow-lg': '0 0 60px rgba(0, 255, 127, 0.3)',
      },
    },
  },
  plugins: [],
};

export default config;
