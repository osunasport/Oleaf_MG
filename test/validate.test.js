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
