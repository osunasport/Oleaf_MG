import test from 'node:test';
import assert from 'node:assert/strict';
import { keyFor, parse, visitor } from '../worker/validate.js';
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
test('refuses addresses that could run as a command', () => { for (const correo of ['a`id`@b.com', '$x@b.com', '{a}@b.com', 'a|b@c.com', "a'b@c.com", '-rf@b.com', '=a@b.com', '.a@b.com']) assert.equal(parse({ ...ok, correo }).error, 'correo', correo); assert.equal(parse({ ...ok, correo: 'a.b+c_d-e@b.com' }).email, 'a.b+c_d-e@b.com'); });
test('two enquiries from one address never share a key', () => { const r = parse(ok, new Date(0)); assert.notEqual(keyFor(r), keyFor(r)); assert.ok(keyFor(r).startsWith('ana@example.com/')); });
test('counts an IPv6 /64 as one visitor', () => { assert.equal(visitor('2001:db8:0:1::5'), visitor('2001:0db8:0000:0001:aaaa:bbbb:cccc:dddd')); assert.notEqual(visitor('2001:db8:0:1::5'), visitor('2001:db8:0:2::5')); assert.equal(visitor('::1'), '0:0:0:0'); assert.equal(visitor('1.2.3.4'), '1.2.3.4'); });
