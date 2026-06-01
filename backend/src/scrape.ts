// URL scraper — fetches article content for link dumps
import * as cheerio from 'cheerio';

export interface ScrapedArticle {
  url: string;
  title: string;
  description: string;
  favicon: string;
  bodyText: string;      // cleaned readable text for AI
  siteName: string;
}

/**
 * Fetch a URL and extract meaningful content.
 * Returns null if the fetch fails (timeout, 4xx, 5xx, non-HTML).
 */
export async function scrapeUrl(url: string): Promise<ScrapedArticle | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; PostDumpBot/1.0; +https://postdump.app)',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });
  } catch (err) {
    clearTimeout(timeout);
    console.error('[scrape] fetch error:', url, (err as Error).message);
    return null;
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    console.error('[scrape] HTTP', response.status, url);
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
    console.error('[scrape] non-HTML content type:', contentType);
    return null;
  }

  const html = await response.text();
  const $ = cheerio.load(html);

  // Remove non-content elements
  $('script, style, nav, footer, header, aside, noscript, iframe, svg').remove();

  // Extract metadata
  const title =
    $('meta[property="og:title"]').attr('content') ||
    $('meta[name="twitter:title"]').attr('content') ||
    $('title').text() ||
    '';

  const description =
    $('meta[property="og:description"]').attr('content') ||
    $('meta[name="description"]').attr('content') ||
    '';

  const favicon =
    $('link[rel="icon"]').attr('href') ||
    $('link[rel="shortcut icon"]').attr('href') ||
    '/favicon.ico';

  const siteName =
    $('meta[property="og:site_name"]').attr('content') || new URL(url).hostname;

  // Extract body text — preference for article/main content
  const contentSelectors = [
    'article',
    '[role="main"]',
    'main',
    '.post-content',
    '.article-content',
    '.entry-content',
    '#content',
    'body',
  ];

  let bodyText = '';
  for (const sel of contentSelectors) {
    const el = $(sel);
    if (el.length > 0) {
      bodyText = el.text();
      break;
    }
  }

  // Clean text: collapse whitespace, trim
  bodyText = bodyText.replace(/\s+/g, ' ').trim();

  // Truncate to ~3000 chars — enough context for AI, not the whole page
  if (bodyText.length > 3000) {
    bodyText = bodyText.slice(0, 3000) + '…';
  }

  // Resolve relative favicon URL
  let faviconUrl = favicon;
  try {
    if (faviconUrl && !faviconUrl.startsWith('http')) {
      faviconUrl = new URL(faviconUrl, url).href;
    }
  } catch {
    faviconUrl = '';
  }

  return {
    url,
    title: title.trim(),
    description: description.trim(),
    favicon: faviconUrl,
    bodyText,
    siteName,
  };
}
