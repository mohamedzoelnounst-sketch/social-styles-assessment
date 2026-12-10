import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#000000',
        surface: '#0d0f0e',
        raised: '#151817',
        line: '#252a27',
        muted: '#8c958f',
        paper: '#eceeed',
        accent: { DEFAULT: '#3ddc97', dim: '#1f6b4a' },
        warn: '#f5b942',
        danger: '#ff6b6b',
        q: { analytical: '#5aa9ff', driving: '#3ddc97', amiable: '#f5b942', expressive: '#c58bff' },
      },
      fontFamily: {
        sans: ['var(--font-latin)', 'var(--font-arabic)', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        pop: { '0%': { opacity: '0', transform: 'scale(.6)' }, '60%': { opacity: '1' }, '100%': { opacity: '1', transform: 'scale(1)' } },
      },
      animation: { pop: 'pop .7s cubic-bezier(.2,.8,.2,1) both' },
    },
  },
  plugins: [],
};
export default config;
