// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import todoReport from './scripts/todo-report.mjs';

// [TODO] Replace with your real domain once you buy it.
// Until then, Cloudflare Pages serves the site at <project>.pages.dev.
const SITE = process.env.SITE_URL ?? 'https://naty-portfolio.pages.dev';

export default defineConfig({
  site: SITE,
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/admin') && !page.includes('/styleguide'),
    }),
    todoReport(),
  ],
  markdown: {
    shikiConfig: {
      // Light theme keeps reading pages calm; code blocks get an ink border in CSS.
      theme: 'github-light',
      wrap: false,
    },
  },
  image: {
    responsiveStyles: true,
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
