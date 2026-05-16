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
        primary: {
          DEFAULT: '#5C6BC0',
          dark: '#3949AB',
          light: '#9FA8DA',
          50: '#E8EAF6',
        },
        secondary: {
          DEFAULT: '#26C6DA',
          dark: '#00ACC1',
        },
        'app-bg': '#ECEFF1',
        surface: '#FFFFFF',
      },
      boxShadow: {
        'md-1': '0 1px 3px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.24)',
        'md-2': '0 3px 6px rgba(0,0,0,0.16), 0 3px 6px rgba(0,0,0,0.23)',
        'md-3': '0 10px 20px rgba(0,0,0,0.19), 0 6px 6px rgba(0,0,0,0.23)',
        'fab': '0 6px 10px rgba(92,107,192,0.45), 0 2px 4px rgba(92,107,192,0.3)',
      },
    },
  },
  plugins: [],
};

export default config;
