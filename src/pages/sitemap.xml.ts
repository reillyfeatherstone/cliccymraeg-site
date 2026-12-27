import type { APIRoute } from 'astro';

const pageModules = import.meta.glob('./**/*.astro');

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() ?? 'https://cliccymraeg.reillyfeatherstone.com').replace(/\/$/, '');

  const urls = Object.keys(pageModules)
    .filter((file) => !file.endsWith('/404.astro'))
    .map((file) => {
      const route = file
        .replace(/^\./, '')
        .replace(/\/index\.astro$/, '/')
        .replace(/\.astro$/, '/');
      return `${baseUrl}${route}`;
    })
    .sort();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((loc) => `  <url>\n    <loc>${loc}</loc>\n  </url>`).join('\n')}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
