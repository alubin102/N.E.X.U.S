// Les portraits ne changent jamais d'URL : ils sont gardés 30 jours par le navigateur
// et par le cache Cloudflare.
const IMAGE_TTL = 2592000;
// Les fiches de l'API bougent rarement : un jour de cache suffit.
const HERO_TTL = 86400;
const HERO_API = 'https://www.superheroapi.com/api.php';

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
  });
}

// GET /api/hero/:id : relais vers SuperHero API. La clé reste côté serveur
// (secret Wrangler SUPERHERO_API_KEY) et n'apparaît jamais dans le bundle.
async function handleHero(request, env, ctx, rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1 || id > 9999) {
    return json({ response: 'error', error: 'invalid id' }, 400);
  }
  if (!env.SUPERHERO_API_KEY) {
    return json({ response: 'error', error: 'api key not configured' }, 503);
  }

  const useCache = request.method === 'GET' && typeof caches !== 'undefined';
  const cacheKey = new Request(new URL(`/api/hero/${id}`, request.url).toString());
  if (useCache) {
    try {
      const cached = await caches.default.match(cacheKey);
      if (cached) return cached;
    } catch {
      // cache indisponible : on continue vers l'amont
    }
  }

  let upstream;
  try {
    upstream = await fetch(`${HERO_API}/${env.SUPERHERO_API_KEY}/${id}`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    return json({ response: 'error', error: 'upstream unreachable' }, 502);
  }
  if (!upstream.ok) {
    return json({ response: 'error', error: 'upstream error' }, upstream.status >= 500 ? 502 : upstream.status);
  }

  let body;
  try {
    body = await upstream.json();
  } catch {
    return json({ response: 'error', error: 'invalid upstream payload' }, 502);
  }

  if (body?.response !== 'success') {
    return json({ response: 'error', error: 'character with given id not found' }, 404);
  }

  const response = json(body, 200, { 'Cache-Control': `public, max-age=${HERO_TTL}` });
  if (useCache) {
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()).catch(() => {}));
  }
  return response;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const heroMatch = url.pathname.match(/^\/api\/hero\/([^/]+)$/);
    if (heroMatch) {
      return handleHero(request, env, ctx, heroMatch[1]);
    }

    if (url.pathname === '/api/image') {
      const imageUrl = url.searchParams.get('url');

      if (!imageUrl) {
        return new Response('Missing image URL', { status: 400 });
      }

      let upstreamUrl;
      try {
        upstreamUrl = new URL(imageUrl);
      } catch {
        return new Response('Invalid image URL', { status: 400 });
      }

      if (
        upstreamUrl.protocol !== 'https:' ||
        upstreamUrl.hostname !== 'www.superherodb.com'
      ) {
        return new Response('Image host is not allowed', { status: 403 });
      }

      // Cache edge : une image déjà servie repart sans nouvel appel à superherodb
      const useCache = request.method === 'GET' && typeof caches !== 'undefined';
      if (useCache) {
        try {
          const cached = await caches.default.match(request);
          if (cached) return cached;
        } catch {
          // cache indisponible : on continue vers l'amont
        }
      }

      let upstreamResponse;
      try {
        upstreamResponse = await fetch(upstreamUrl, {
          cf: { cacheEverything: true, cacheTtl: IMAGE_TTL },
        });
      } catch {
        return new Response('Unable to fetch image', { status: 502 });
      }

      if (!upstreamResponse.ok) {
        return new Response('Image unavailable', { status: upstreamResponse.status });
      }

      const contentType = upstreamResponse.headers.get('Content-Type') || '';
      if (!contentType.startsWith('image/')) {
        // Réponse inattendue : comportement d'origine, sans mise en cache longue
        const headers = new Headers(upstreamResponse.headers);
        headers.set('Cache-Control', 'public, max-age=86400');
        headers.set('Cross-Origin-Resource-Policy', 'same-origin');

        return new Response(upstreamResponse.body, {
          status: upstreamResponse.status,
          headers,
        });
      }

      // On ne renvoie que les en-têtes utiles : ceux de l'amont (cookies, Vary, ...)
      // empêcheraient la mise en cache.
      const headers = new Headers();
      headers.set('Content-Type', contentType);
      for (const name of ['Content-Length', 'ETag', 'Last-Modified']) {
        const value = upstreamResponse.headers.get(name);
        if (value) headers.set(name, value);
      }
      headers.set('Cache-Control', `public, max-age=${IMAGE_TTL}, immutable`);
      headers.set('Cross-Origin-Resource-Policy', 'same-origin');

      const response = new Response(upstreamResponse.body, {
        status: upstreamResponse.status,
        headers,
      });

      if (useCache && upstreamResponse.status === 200) {
        // la mise en cache est un bonus, jamais bloquante
        ctx.waitUntil(caches.default.put(request, response.clone()).catch(() => {}));
      }

      return response;
    }

    return env.ASSETS.fetch(request);
  },
};
