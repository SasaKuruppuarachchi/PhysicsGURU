import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Run `pnpm icons` after changing branding/logo.png; the PNGs (moved to public/icons) are committed.
// public/icons/logo-128.webp (home header) is made by hand from the same image.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#000000' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#000000' } },
  },
  images: ['branding/logo.png'],
});
