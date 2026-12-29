import test from 'node:test';
import assert from 'node:assert/strict';
import {
  constants,
  createPrivateKey,
  generateKeyPairSync,
  privateDecrypt,
} from 'node:crypto';
import { createMomaEnvelopeDek } from '../index.js';

test('createMomaEnvelopeDek encrypts a fresh 32-byte AES key with RSA PKCS#1 v1.5', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'der' },
    privateKeyEncoding: { type: 'pkcs8', format: 'der' },
  });

  const dek = createMomaEnvelopeDek(publicKey.toString('base64'));
  assert.match(dek, /^[A-Za-z0-9+/]+=*$/);

  const wrapped = privateDecrypt({
    key: createPrivateKey({ key: privateKey, format: 'der', type: 'pkcs8' }),
    padding: constants.RSA_PKCS1_PADDING,
  }, Buffer.from(dek, 'base64'));
  const aesKey = Buffer.from(wrapped.toString('utf8'), 'base64');
  assert.equal(aesKey.length, 32);
});

test('createMomaEnvelopeDek rejects an empty public key', () => {
  assert.throws(() => createMomaEnvelopeDek(''), /公钥/);
});
