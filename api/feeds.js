/**
 * Vercel Serverless Proxy for NOAA CPC Climate Feeds
 *
 * Proxies /feeds/oni and /feeds/advisory in production so browser requests
 * remain same-origin and avoid CORS failures, while enforcing timeouts,
 * HTTP status checks, format validation, and edge caching.
 */

export const FEEDS = {
  oni: {
    url: 'https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt',
    contentType: 'text/plain; charset=utf-8',
    validate: (text) => text.includes('SEAS') && text.includes('ANOM'),
  },
  advisory: {
    url: 'https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml',
    contentType: 'text/html; charset=utf-8',
    validate: (text) => /ENSO Alert System Status:/i.test(text),
  },
};

const UPSTREAM_TIMEOUT_MS = 9000;

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const feedName = (req.query?.name || parsedUrl.searchParams.get('name') || '').trim().toLowerCase();

  if (!Object.hasOwn(FEEDS, feedName)) {
    return sendJson(res, 404, { error: 'Unknown climate feed.' });
  }

  const feed = FEEDS[feedName];

  try {
    const upstream = await fetch(feed.url, {
      method: 'GET',
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: {
        'User-Agent': 'ElNinoIndiaRiskMonitor/1.0',
        Accept: feedName === 'oni' ? 'text/plain,*/*' : 'text/html,*/*',
      },
    });

    if (!upstream.ok) {
      const status = upstream.status === 429 ? 503 : 502;
      const message =
        upstream.status === 429
          ? 'Upstream climate provider rate limit; retry later.'
          : `Upstream climate provider unavailable (HTTP ${upstream.status}).`;
      return sendJson(res, status, { error: message });
    }

    const text = await upstream.text();
    if (!text || !text.trim() || !feed.validate(text)) {
      return sendJson(res, 502, {
        error: 'Upstream climate feed returned an empty or unexpected format.',
      });
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', feed.contentType);
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=1800');
    return res.end(req.method === 'HEAD' ? '' : text);
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return sendJson(res, 504, { error: 'Upstream climate feed timed out.' });
    }
    return sendJson(res, 502, { error: 'Failed to reach upstream climate provider.' });
  }
}
