// src/lib/seo/indexNow.ts
/**
 * Non-blocking IndexNow publisher for instant Bing, DuckDuckGo, Yahoo, and
 * AI search engine discovery whenever parts are added/updated in /portal/inventory.
 */

const DEFAULT_INDEXNOW_KEY = 'uap-indexnow-9f4c2a8e7b1d4e6f';

export async function notifyIndexNow(paths: string[]): Promise<boolean> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.usausedautopart.com').replace(/\/+$/, '');
  const key = (process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY).trim();

  if (!key || !paths.length) return false;

  let host = 'www.usausedautopart.com';
  try {
    host = new URL(siteUrl).host;
  } catch {
    // keep default host
  }

  const urlList = Array.from(
    new Set(
      paths
        .filter(Boolean)
        .map((p) => (p.startsWith('http') ? p : `${siteUrl}${p.startsWith('/') ? p : `/${p}`}`))
    )
  );

  if (urlList.length === 0) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      signal: controller.signal,
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${siteUrl}/${key}.txt`,
        urlList,
      }),
    });

    if (!res.ok) {
      console.warn('[IndexNow] Ping returned HTTP', res.status);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[IndexNow] Ping skipped:', err instanceof Error ? err.message : err);
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
