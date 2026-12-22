import { DurableObject } from 'cloudflare:workers';
import { assets } from './assets.generated.js';

// Applet requires a Durable Object binding; the site itself is stateless.
export class AppletState extends DurableObject {}

export default {
  fetch(request) {
    const { method } = request;
    if (method !== 'GET' && method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    const { pathname } = new URL(request.url);
    const path = pathname === '/' ? '/index.html' : pathname;
    if (!Object.hasOwn(assets, path)) {
      return new Response(method === 'HEAD' ? null : 'Not found', { status: 404 });
    }

    const { data, type, size } = assets[path];
    return new Response(method === 'HEAD' ? null : Uint8Array.fromBase64(data), {
      headers: {
        'Content-Type': type,
        'Content-Length': String(size),
        'Cache-Control': path.startsWith('/assets/') ? 'private, max-age=31536000, immutable' : 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
