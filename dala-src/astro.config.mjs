// Trang tĩnh, dựng ra ../dala (GitHub Pages: https://sfportal.github.io/bvi-dieu-hanh/dala/)
import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://sfportal.github.io',
  base: '/bvi-dieu-hanh/dala',
  outDir: '../dala',
  build: { assets: 'assets' },
  trailingSlash: 'ignore',
});
