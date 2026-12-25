import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../index.js';

/**
 * A deliberately tiny plaintext SMTP sink: enough for nodemailer's default
 * command sequence, so the host-to-transport path is exercised without an
 * external mail server. STARTTLS and AUTH are intentionally not offered.
 */
function startSmtpServer() {
  const messages = [];
  const waiters = [];
  const server = net.createServer((socket) => {
    socket.setEncoding('utf8');
    socket.write('220 localhost ESMTP\r\n');
    let buffer = '';
    let inData = false;
    let data = '';
    socket.on('data', (chunk) => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 2);
        if (inData) {
          if (line === '.') {
            inData = false;
            messages.push(data);
            for (const waiter of waiters.splice(0)) waiter(data);
            data = '';
            socket.write('250 2.0.0 queued\r\n');
          } else {
            data += line + '\r\n';
          }
          continue;
        }
        if (/^(EHLO|HELO)\b/i.test(line)) socket.write('250 localhost\r\n');
        else if (/^MAIL FROM\b/i.test(line)) socket.write('250 2.1.0 OK\r\n');
        else if (/^RCPT TO\b/i.test(line)) socket.write('250 2.1.5 OK\r\n');
        else if (/^DATA\b/i.test(line)) {
          inData = true;
          data = '';
          socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
        } else if (/^QUIT\b/i.test(line)) {
          socket.write('221 2.0.0 Bye\r\n');
          socket.end();
        } else {
          socket.write('250 OK\r\n');
        }
      }
    });
    socket.on('error', () => {});
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({
        server,
        port: server.address().port,
        messages,
        waitForMessage() {
          if (messages.length > 0) return Promise.resolve(messages[0]);
          return new Promise((messageResolve, messageReject) => {
            const timer = setTimeout(() => messageReject(new Error('timed out waiting for SMTP message')), 5000);
            waiters.push((message) => {
              clearTimeout(timer);
              messageResolve(message);
            });
          });
        },
        close() {
          return new Promise((closeResolve) => server.close(() => closeResolve()));
        },
      });
    });
  });
}

function installFetch() {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const text = String(url);
    if (text.startsWith('https://api.deepseek.com/user/balance')) {
      return {
        ok: true,
        status: 200,
        async text() {
          return JSON.stringify({
            is_available: true,
            balance_infos: [{ currency: 'CNY', total_balance: '8.50', granted_balance: '0.00', topped_up_balance: '8.50' }],
          });
        },
      };
    }
    throw new Error(`unexpected fetch in notification host test: ${text}`);
  };
  return () => { globalThis.fetch = original; };
}

test('host loads, persists a threshold state, and sends one SMTP message', async () => {
  const smtp = await startSmtpServer();
  const restoreFetch = installFetch();
  const home = await mkdtemp(join(tmpdir(), 'dsh-usage-notify-'));
  const oldHome = process.env.DSH_HOME;
  process.env.DSH_HOME = home;

  const effects = [];
  const routes = new Map();
  let disposed = false;
  const ctx = {
    credentials: {
      async resolve(ref) {
        return ref === 'DEEPSEEK_API_KEY' ? { value: 'ds-test-key' } : null;
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route.handler);
        return () => { routes.delete(route.path); };
      },
    },
    effect(callback) {
      const dispose = callback();
      if (typeof dispose === 'function') effects.push(dispose);
      return () => { if (typeof dispose === 'function') dispose(); };
    },
    on() {
      return () => {};
    },
    get() {
      return undefined;
    },
  };

  try {
    apply(ctx, {
      zhipuEnabled: false,
      qwenEnabled: false,
      momaEnabled: false,
      deepseekEnabled: true,
      refreshMinutes: 5,
      smtpHost: '127.0.0.1',
      smtpPort: smtp.port,
      smtpSecurity: 'none',
      smtpUsername: '',
      smtpFrom: 'DSH usage <usage@example.com>',
      smtpTo: 'dest@example.com',
      deepseekNotifyEnabled: true,
      deepseekNotifyThreshold: 10,
      deepseekNotifyCurrency: 'CNY',
    });

    const message = await smtp.waitForMessage();
    assert.match(message, /^Subject:/m);
    assert.match(message, /To: dest@example\.com/i);
    assert.ok(routes.has('/dsh-usage/email-test'));
    assert.ok(routes.has('/dsh-usage/quota'));

    // The host marks the target only after SMTP accepts the message.
    let state = null;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      try {
        state = JSON.parse(await readFile(join(home, 'storages', 'dsh-usage-notify.json'), 'utf8'));
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    }
    assert.ok(state, 'notification state file should be written');
    assert.equal(state.deepseek.currencies.CNY.below, true);

    // A second refresh with the same low balance must not send another mail.
    const handler = routes.get('/dsh-usage/quota');
    const res = {
      writeHead() {},
      end() {},
    };
    await handler({ url: '/dsh-usage/quota?refresh=1', method: 'GET' }, res);
    await new Promise((resolve) => setTimeout(resolve, 150));
    assert.equal(smtp.messages.length, 1);

    // The test route uses saved configuration and reports SMTP acceptance.
    let body = null;
    const testHandler = routes.get('/dsh-usage/email-test');
    await testHandler({ method: 'POST' }, {
      writeHead() {},
      end(value) { body = value; },
    });
    assert.equal(smtp.messages.length, 2);
    assert.equal(JSON.parse(body).ok, true);
  } finally {
    disposed = true;
    for (const dispose of effects.reverse()) {
      try { dispose(); } catch {}
    }
    restoreFetch();
    if (oldHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = oldHome;
    await smtp.close();
    await rm(home, { recursive: true, force: true });
    assert.equal(disposed, true);
  }
});
