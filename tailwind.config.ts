import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        electro: {
          bg: '#0c0f17',
          card: '#151b28',
          cardBorder: '#222b3e',
          accent: '#00f0aa',
          accentGlow: 'rgba(0, 240, 170, 0.25)',
          blue: '#00b4d8',
          warn: '#ffb703',
          danger: '#ff4d4f',
          textMuted: '#8e9aa8',
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 8s linear infinite',
      }
    },
  },
  plugins: [],
};
export default config;
