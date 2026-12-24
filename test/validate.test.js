import test from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../worker/validate.js';
const ok = { correo: ' Ana@Example.COM ', consentimiento: 'si' };
test('normalises the email', () => assert.equal(parse(ok).email, 'ana@example.com'));
test('rejects malformed and overlong emails', () => { for (const correo of ['', 'a', 'a@b', 'a b@c.com', 'a@b..com', 'a@-b.com', `${'a'.repeat(250)}@b.com`, 7]) assert.equal(parse({ ...ok, correo }).error, 'correo', String(correo)); });
test('requires consent', () => assert.equal(parse({ correo: 'a@b.com' }).error, 'consentimiento'));
test('honeypot wins over everything', () => assert.equal(parse({ web: 'x' }).trap, true));
test('business fields only on business enquiries', () => {
  assert.equal(parse({ ...ok, empresa: 'X' }).entry.empresa, undefined);
  assert.equal(parse({ ...ok, tipo: 'negocio', empresa: ' X\n', mensaje: 'm'.repeat(2000) }).entry.empresa, 'X');
  assert.equal(parse({ ...ok, tipo: 'negocio', mensaje: 'm'.repeat(2000) }).entry.mensaje.length, 1000);
});
test('keeps known languages and the chat contact, in any script', () => {
  const zh = parse({ ...ok, idioma: 'zh', tipo: 'negocio', empresa: '上海食品', contacto: 'wx_123' }).entry;
  assert.deepEqual([zh.idioma, zh.empresa, zh.contacto], ['zh', '上海食品', 'wx_123']);
  assert.equal(parse({ ...ok, idioma: 'ar' }).entry.idioma, 'ar');
  assert.equal(parse({ ...ok, idioma: 'us' }).entry.idioma, 'us');
  assert.equal(parse({ ...ok, idioma: '../x' }).entry.idioma, 'en');
});
test('notes the ad campaign when there is one', () => { assert.equal(parse({ ...ok, campana: 'google / cpc / uae' }).entry.campana, 'google / cpc / uae'); assert.equal('campana' in parse({ ...ok, campana: '' }).entry, false); });
