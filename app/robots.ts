import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Signed-in pages use noindex instead of being listed here:
// a blocked page can't be crawled, so its noindex would never be seen.
export default function robots(): MetadataRoute.Robots {
    return {
        rules: { userAgent: '*', allow: '/', disallow: '/api/' },
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
