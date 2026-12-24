import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import planetscaleLight from './src/themes/planetscale-light.json' with { type: 'json' };
import planetscaleDark from './src/themes/planetscale-dark.json' with { type: 'json' };

export default defineConfig({
  site: 'https://pure-skills.vercel.app',
  output: 'static',
  integrations: [sitemap()],
  markdown: {
    shikiConfig: {
      themes: {
        light: planetscaleLight,
        dark: planetscaleDark,
      },
      wrap: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
