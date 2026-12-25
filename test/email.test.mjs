import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTransportOptions,
  isValidMailAddress,
  parseRecipients,
  readSmtpConfig,
  sanitizeMailError,
  sendSmtpMail,
  validateSmtpConfig,
} from '../email.js';

const VALID = {
  host: 'smtp.example.com',
  port: 465,
  security: 'tls',
  username: 'sender@example.com',
  from: 'DSH usage <sender@example.com>',
  to: 'one@example.com, two@example.com',
};

test('SMTP config reads persisted fields and defaults', () => {
  const config = readSmtpConfig({
    smtpHost: ' smtp.example.com ',
    smtpPort: 587,
    smtpSecurity: 'STARTTLS',
    smtpUsername: ' user@example.com ',
    smtpFrom: ' user@example.com ',
    smtpTo: 'one@example.com;two@example.com',
  });
  assert.deepEqual(config, {
    host: 'smtp.example.com',
    port: 587,
    security: 'starttls',
    username: 'user@example.com',
    from: 'user@example.com',
    to: 'one@example.com;two@example.com',
  });
  assert.equal(readSmtpConfig({}).port, 465);
  assert.equal(readSmtpConfig({}).security, 'tls');
});

test('recipient parsing and address validation', () => {
  assert.deepEqual(parseRecipients('a@example.com, b@example.com;c@example.com'), [
    'a@example.com', 'b@example.com', 'c@example.com',
  ]);
  assert.equal(isValidMailAddress('a@example.com'), true);
  assert.equal(isValidMailAddress('Name <a@example.com>'), true);
  assert.equal(isValidMailAddress('not-an-address'), false);
});

test('SMTP configuration validation', () => {
  assert.equal(validateSmtpConfig(VALID, 'secret'), null);
  assert.match(validateSmtpConfig({ ...VALID, host: '' }, 'secret'), /主机/);
  assert.match(validateSmtpConfig({ ...VALID, port: 0 }, 'secret'), /端口/);
  assert.match(validateSmtpConfig({ ...VALID, security: 'ssl' }, 'secret'), /加密/);
  assert.match(validateSmtpConfig({ ...VALID, to: 'bad' }, 'secret'), /收件人/);
  assert.match(validateSmtpConfig(VALID, ''), /密码/);
  assert.match(validateSmtpConfig({ ...VALID, username: '' }, 'secret'), /用户名/);
  assert.equal(validateSmtpConfig({ ...VALID, username: '', from: 'noreply@example.com' }, ''), null);
});

test('transport options honor TLS modes and keep certificate verification', () => {
  const tls = buildTransportOptions({ ...VALID, security: 'tls' }, 'secret');
  assert.equal(tls.secure, true);
  assert.equal(tls.requireTLS, undefined);
  assert.equal(tls.tls.rejectUnauthorized, true);
  assert.deepEqual(tls.auth, { user: VALID.username, pass: 'secret' });

  const starttls = buildTransportOptions({ ...VALID, security: 'starttls' }, 'secret');
  assert.equal(starttls.secure, false);
  assert.equal(starttls.requireTLS, true);

  const none = buildTransportOptions({ ...VALID, security: 'none' }, 'secret');
  assert.equal(none.secure, false);
  assert.equal(none.ignoreTLS, true);

  const noAuth = buildTransportOptions({ ...VALID, username: '', security: 'tls' }, 'secret');
  assert.equal(noAuth.auth, undefined);
});

test('smtp error sanitization removes secrets and line breaks', () => {
  const text = sanitizeMailError(new Error('auth failed for secret\nwith details'), ['secret']);
  assert.equal(text, 'auth failed for [redacted] with details');
});

test('sendSmtpMail passes the parsed envelope and counts recipients', async () => {
  let transportOptions = null;
  let message = null;
  let closed = false;
  const createTransport = (options) => {
    transportOptions = options;
    return {
      async sendMail(value) {
        message = value;
        return { accepted: ['one@example.com', 'two@example.com'], rejected: [], messageId: 'id-1' };
      },
      close() { closed = true; },
    };
  };

  const result = await sendSmtpMail({
    smtp: VALID,
    password: 'secret',
    subject: 'Subject',
    text: 'Body',
    createTransport,
  });

  assert.equal(transportOptions.host, VALID.host);
  assert.equal(transportOptions.auth.pass, 'secret');
  assert.equal(message.from, VALID.from);
  assert.deepEqual(message.to, ['one@example.com', 'two@example.com']);
  assert.equal(message.subject, 'Subject');
  assert.equal(message.text, 'Body');
  assert.equal(result.accepted, 2);
  assert.equal(result.rejected, 0);
  assert.equal(closed, true);
});

test('sendSmtpMail rejects invalid saved configuration before connecting', async () => {
  let called = false;
  await assert.rejects(
    sendSmtpMail({
      smtp: { ...VALID, host: '' },
      password: 'secret',
      subject: 'Subject',
      text: 'Body',
      createTransport() { called = true; return {}; },
    }),
    /主机/,
  );
  assert.equal(called, false);
});
