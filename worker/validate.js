export const LANGS = ['en', 'us', 'es', 'ar', 'zh'];
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');
// Plain characters only: these addresses end up in terminals and spreadsheets.
const EMAIL = /^[a-z0-9_%+][a-z0-9._%+-]{0,63}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

// One IPv6 customer usually owns a whole /64, so the limiter counts that block as one visitor.
export function visitor(ip) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [a, b] = ip.toLowerCase().split('::'); const head = a ? a.split(':') : []; const tail = b ? b.split(':') : [];
  const all = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
  return all.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

// Every enquiry gets its own key, so nobody can change what someone else left by typing their address.
export const keyFor = ({ email, entry }) => `${email}/${entry.fecha}-${crypto.randomUUID().slice(0, 8)}`;

export function parse(raw, now = new Date()) {
  if (!raw || typeof raw !== 'object') return { error: 'body' };
  if (text(raw.web, 10)) return { trap: true };
  const email = typeof raw.correo === 'string' ? raw.correo.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) return { error: 'correo' };
  if (raw.consentimiento !== 'si') return { error: 'consentimiento' };
  const entry = { fecha: now.toISOString(), idioma: LANGS.includes(raw.idioma) ? raw.idioma : 'en', tipo: raw.tipo === 'negocio' ? 'negocio' : 'casa' };
  const campana = text(raw.campana, 120); if (campana) entry.campana = campana;
  if (entry.tipo === 'negocio') for (const [k, max] of [['empresa', 120], ['pais', 80], ['contacto', 60], ['mensaje', 1000]]) { const v = text(raw[k], max); if (v) entry[k] = v; }
  return { email, entry };
}
