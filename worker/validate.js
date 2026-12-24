export const LANGS = ['en', 'us', 'es', 'ar', 'zh'];
const text = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max) : '');
const EMAIL = /^[^\s@<>"(),;:\\[\]]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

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
