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

// GET /dossier/:id : page d'aperçu pour les réseaux sociaux. Les robots ne lisent
// pas le hash (#/hero/70) : cette URL porte les balises Open Graph du héros puis
// renvoie le visiteur vers la fiche de l'application.
const ALIGN_FR = { good: 'Héros', bad: 'Vilain', neutral: 'Neutre' };

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

let ogIndexPromise = null;

async function handleDossier(request, env, rawId) {
  const id = Number(rawId);
  const url = new URL(request.url);
  const target = Number.isInteger(id) ? `/#/hero/${id}` : '/#/';
  let hero = null;
  if (Number.isInteger(id)) {
    try {
      if (!ogIndexPromise) {
        ogIndexPromise = env.ASSETS.fetch(new Request(new URL('/og-index.json', url))).then(r => (r.ok ? r.json() : {}));
      }
      hero = (await ogIndexPromise)[id] || null;
    } catch {
      ogIndexPromise = null;
    }
  }

  const title = hero ? `${hero.n} · Dossier N.E.X.U.S. #${String(id).padStart(4, '0')}` : 'N.E.X.U.S. · Base de données des super-héros';
  const power = hero ? hero.s.reduce((sum, v) => sum + v, 0) : 0;
  const description = hero
    ? [hero.f && hero.f !== '-' && hero.f !== hero.n ? hero.f : '', hero.p, ALIGN_FR[hero.a] || '', power ? `puissance ${power}/600` : '']
        .filter(Boolean).join(' · ')
    : 'Répertoire de 731 super-héros et vilains.';
  const image = hero && hero.i ? new URL(`/api/image?url=${encodeURIComponent(hero.i)}`, url).toString() : new URL('/icons/icon-512.png', url).toString();

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="theme-color" content="#04090e">
<meta property="og:site_name" content="N.E.X.U.S.">
<meta property="og:type" content="profile">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:image" content="${escapeHtml(image)}">
<meta property="og:url" content="${escapeHtml(url.toString())}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta http-equiv="refresh" content="0;url=${escapeHtml(target)}">
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body style="background:#04090e;color:#d8ecd0;font-family:monospace">
<p><a href="${escapeHtml(target)}" style="color:#7ccc5a">Ouvrir le dossier ${escapeHtml(hero ? hero.n : '')}</a></p>
</body>
</html>`;

  return new Response(html, {
    status: hero || !Number.isInteger(id) ? 200 : 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const dossierMatch = url.pathname.match(/^\/dossier\/([^/]+)\/?$/);
    if (dossierMatch) {
      return handleDossier(request, env, dossierMatch[1]);
    }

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
        // Les portraits absents le restent : le refus est mis en cache pour ne pas réinterroger l'amont
        const missing = new Response('Image unavailable', {
          status: upstreamResponse.status,
          headers: { 'Cache-Control': 'public, max-age=3600' },
        });
        if (useCache && upstreamResponse.status === 404) {
          ctx.waitUntil(caches.default.put(request, missing.clone()).catch(() => {}));
        }
        return missing;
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
