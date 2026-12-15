import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Run `pnpm icons` after changing public/icons/logo.svg; the PNGs are committed.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0f7c80' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0f7c80' } },
  },
  images: ['public/icons/logo.svg'],
});
