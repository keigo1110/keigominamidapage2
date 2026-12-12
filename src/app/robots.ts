import type { MetadataRoute } from 'next'

const BASE_URL = 'https://keigominamida.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/', '/private/'],
      },
      ...['Googlebot', 'Bingbot'].map((userAgent) => ({
        userAgent,
        // Let search engines render the public assets without allowing all of /_next/.
        allow: ['/', '/_next/static/', '/_next/image'],
        disallow: ['/api/', '/_next/', '/private/'],
      })),
      ...[
        'GPTBot',
        'ChatGPT-User',
        'OAI-SearchBot',
        'ClaudeBot',
        'Claude-User',
        'Claude-SearchBot',
        'anthropic-ai',
        'PerplexityBot',
        'Perplexity-User',
        'Google-Extended',
        'Applebot-Extended',
        'Amazonbot',
      ].map((userAgent) => ({
        userAgent,
        allow: '/',
        disallow: ['/api/', '/_next/', '/private/'],
      })),
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  }
}
