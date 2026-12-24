import { DurableObject } from 'cloudflare:workers';
import { LANGS, parse } from './validate.js';

const WINDOW_MS = 30_000;

// One object per visitor: allows a single accepted attempt every 30 seconds.
export class Limiter extends DurableObject {
  async take() {
    const now = Date.now(); const last = await this.ctx.storage.get('t');
    if (last && now - last < WINDOW_MS) return false;
    await this.ctx.storage.put('t', now); await this.ctx.storage.setAlarm(now + 60_000);
    return true;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

const digest = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/espera') return env.ASSETS.fetch(request);

    const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...extra } });
    if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, { allow: 'POST' });
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json({ ok: false, error: 'origin' }, 403);
    if (Number(request.headers.get('content-length') ?? 0) > 8192) return json({ ok: false, error: 'size' }, 413);

    const isJson = (request.headers.get('content-type') ?? '').includes('application/json');
    let raw;
    try { raw = isJson ? await request.json() : Object.fromEntries(await request.formData()); } catch { return json({ ok: false, error: 'body' }, 400); }

    const home = raw?.idioma !== 'en' && LANGS.includes(raw?.idioma) ? `/${raw.idioma}/` : '/';
    // Without JavaScript the form posts normally and comes back to the page.
    const reply = (body, status) => (isJson ? json(body, status) : new Response(null, { status: 303, headers: { location: `${home}#${body.ok ? 'done' : 'list'}` } }));

    const r = parse(raw);
    if (r.trap) return reply({ ok: true }, 200);
    if (r.error) return reply({ ok: false, error: r.error }, 400);

    try {
      const id = await digest(request.headers.get('cf-connecting-ip') ?? 'local');
      if (!(await env.LIMITER.get(env.LIMITER.idFromName(id)).take())) return reply({ ok: false, error: 'wait' }, 429);
      const before = await env.OLEAF_ESPERA.get(r.email, 'json');
      // Re-submitting keeps the first date and never downgrades a business enquiry.
      const entry = { ...before, ...r.entry, fecha: before?.fecha ?? r.entry.fecha, tipo: before?.tipo === 'negocio' ? 'negocio' : r.entry.tipo };
      await env.OLEAF_ESPERA.put(r.email, JSON.stringify(entry));
      return reply({ ok: true }, 200);
    } catch (e) { console.error('espera', e?.message); return reply({ ok: false, error: 'store' }, 500); }
  },
};
