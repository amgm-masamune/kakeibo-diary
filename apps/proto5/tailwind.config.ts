import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        washi: {
          DEFAULT: '#F4EEE2',
          deep: '#EBE3D2',
          light: '#FAF6EC',
        },
        sumi: {
          DEFAULT: '#1A1714',
          soft: '#3D362F',
          mute: '#6B6358',
          faint: '#A89E8E',
        },
        shu: {
          DEFAULT: '#C8392E',
          deep: '#A82C22',
          ink: '#7A2018',
          wash: '#E8B4AE',
        },
        kincha: {
          DEFAULT: '#A87C3D',
          deep: '#86612D',
          light: '#D4B27F',
        },
        moegi: {
          DEFAULT: '#6B7F4E',
          deep: '#4E5E38',
        },
        aizome: {
          DEFAULT: '#2E4A6B',
          deep: '#1F3450',
        },
      },
      fontFamily: {
        serif: ['"Noto Serif JP"', 'ui-serif', 'Georgia', 'serif'],
        sans: ['"Noto Sans JP"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        wider2: '0.18em',
        wider3: '0.28em',
      },
      animation: {
        'ink-bloom': 'inkBloom 1.6s cubic-bezier(0.22, 0.61, 0.36, 1)',
        'fade-up': 'fadeUp 0.6s cubic-bezier(0.22, 0.61, 0.36, 1) both',
        'stamp': 'stamp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'breath': 'breath 4s ease-in-out infinite',
        'pulse-slow': 'pulseSlow 2.4s ease-in-out infinite',
      },
      keyframes: {
        inkBloom: {
          '0%': { opacity: '0', transform: 'scale(0.7)' },
          '60%': { opacity: '0.6' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        stamp: {
          '0%': { opacity: '0', transform: 'scale(1.6) rotate(-4deg)' },
          '70%': { opacity: '1', transform: 'scale(0.95) rotate(-2deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-2deg)' },
        },
        breath: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '0.85' },
        },
        pulseSlow: {
          '0%, 100%': { opacity: '0.7' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
