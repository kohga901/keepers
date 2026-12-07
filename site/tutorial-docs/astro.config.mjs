import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import redirects from './redirects.json' with { type: 'json' };

export default defineConfig({
  site: 'https://capstone.keepers.fashion',
  base: '/tutorial',
  trailingSlash: 'always',
  redirects,
  integrations: [starlight({
    title: 'Keepers',
    description: 'Learn to discover, save, and shop for clothes with Keepers.',
    favicon: '/favicon.png',
    lastUpdated: false,
    credits: false,
    tableOfContents: false,
    customCss: ['./src/styles/custom.css'],
    components: {
      Header: './src/components/Header.astro',
      MobileMenuToggle: './src/components/MobileMenuToggle.astro',
      Footer: './src/components/Footer.astro',
      ThemeProvider: './src/components/ThemeProvider.astro',
      ThemeSelect: './src/components/Empty.astro',
    },
    head: [
      { tag: 'meta', attrs: { name: 'theme-color', content: '#f2ebdd' } },
      { tag: 'link', attrs: { rel: 'stylesheet', href: '/motion.css?v=1' } },
      { tag: 'script', attrs: { src: '/background.js?v=6', defer: true } },
    ],
    sidebar: [
      { label: 'Start here', items: [
        { label: 'Overview', slug: '' },
        { label: 'Getting started', slug: 'getting-started' },
        { label: 'Interactive walkthroughs', slug: 'walkthroughs' },
      ] },
      { label: 'Save & shop', items: [
        { label: 'Saved items & shopping', slug: 'saved-items' },
        { label: 'Price alerts', slug: 'price-alerts' },
      ] },
      { label: 'Your style', items: [
        { label: 'Style map', slug: 'your-style' },
        { label: 'Style Wraps', slug: 'style-wraps' },
      ] },
      { label: 'Account & help', items: [
        { label: 'Settings & requests', slug: 'settings' },
        { label: 'Common questions', slug: 'help' },
      ] },
    ],
  })],
});
