import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAndSendNotifications,
  evaluateBalanceTarget,
  evaluateQuotaTarget,
  commitQuotaAlert,
  commitBalanceAlert,
  emptyNotificationState,
  normalizeNotificationState,
  composeQuotaAlertEmail,
  composeBalanceAlertEmail,
} from '../notify.js';

const NOW = Date.UTC(2026, 0, 2, 3, 4, 5);

function baseConfig(overrides = {}) {
  return {
    zhipuEnabled: true,
    zhipuNotifyEnabled: true,
    zhipuNotifyThresholdPct: 20,
    qwenEnabled: true,
    qwenNotifyEnabled: false,
    qwenNotifyThresholdPct: 20,
    momaEnabled: true,
    momaNotifyEnabled: false,
    momaNotifyThresholdPct: 20,
    deepseekEnabled: true,
    deepseekNotifyEnabled: false,
    deepseekNotifyThreshold: 10,
    deepseekNotifyCurrency: 'CNY',
    ...overrides,
  };
}

function zhipuSnapshot(pct) {
  return {
    zhipu: {
      windows: [{
        kind: 'hours',
        hours: 5,
        remainingPct: pct,
        remainingCredits: 1000,
        totalCredits: 5000,
      }],
    },
  };
}

async function runZhipu({ state, pct, config = baseConfig(), smtpReady = true, sendEmail }) {
  return evaluateAndSendNotifications({
    notifyState: state,
    freshProviders: new Set(['zhipu']),
    snapshot: zhipuSnapshot(pct),
    config,
    smtpReady,
    sendEmail,
    now: NOW,
  });
}

test('quota target only alerts on a crossing and re-arms after recovery', () => {
  const first = evaluateQuotaTarget(null, { pct: 19, exhausted: false }, 20);
  assert.equal(first.alert, 'threshold');
  assert.equal(first.state.below, false);

  const committed = commitQuotaAlert(first.state, first.alert);
  assert.equal(committed.below, true);

  const stillLow = evaluateQuotaTarget(committed, { pct: 18, exhausted: false }, 20);
  assert.equal(stillLow.alert, null);

  const recovered = evaluateQuotaTarget(stillLow.state, { pct: 25, exhausted: false }, 20);
  assert.equal(recovered.alert, null);
  assert.equal(recovered.state.below, false);

  const again = evaluateQuotaTarget(recovered.state, { pct: 20, exhausted: false }, 20);
  assert.equal(again.alert, 'threshold');
});

test('a quota target does not duplicate exhaustion and threshold alerts', () => {
  const jump = evaluateQuotaTarget(null, { pct: 0, exhausted: true }, 20);
  assert.equal(jump.alert, 'exhausted');
  const committed = commitQuotaAlert(jump.state, jump.alert);
  assert.equal(committed.exhausted, true);
  assert.equal(committed.below, true);

  const stillExhausted = evaluateQuotaTarget(committed, { pct: 0, exhausted: true }, 20);
  assert.equal(stillExhausted.alert, null);

  const recovered = evaluateQuotaTarget(stillExhausted.state, { pct: 30, exhausted: false }, 20);
  assert.equal(recovered.state.exhausted, false);
  assert.equal(recovered.state.below, false);
});

test('threshold changes re-arm the threshold and 0 means exhaustion-only', () => {
  const old = evaluateQuotaTarget({ threshold: 20, below: true, exhausted: false }, { pct: 15, exhausted: false }, 10);
  assert.equal(old.alert, null);
  assert.equal(old.state.threshold, 10);
  assert.equal(old.state.below, false);

  const raised = evaluateQuotaTarget(old.state, { pct: 15, exhausted: false }, 30);
  assert.equal(raised.alert, 'threshold');

  const zero = evaluateQuotaTarget(null, { pct: 15, exhausted: false }, 0);
  assert.equal(zero.alert, null);
  assert.equal(zero.state.below, false);

  const zeroExhausted = evaluateQuotaTarget(zero.state, { pct: 0, exhausted: true }, 0);
  assert.equal(zeroExhausted.alert, 'exhausted');
});

test('balance target alerts at or below the amount and re-arms on top-up', () => {
  const first = evaluateBalanceTarget(null, 8.5, 10);
  assert.equal(first.alert, 'balance');
  const committed = commitBalanceAlert(first.state);
  assert.equal(committed.below, true);
  assert.equal(evaluateBalanceTarget(committed, 7, 10).alert, null);
  const recovered = evaluateBalanceTarget(committed, 12, 10);
  assert.equal(recovered.state.below, false);
  assert.equal(recovered.alert, null);
});

test('the orchestrator sends one mail per crossing and stores the flag', async () => {
  const state = emptyNotificationState();
  const messages = [];
  const sendEmail = async (message) => { messages.push(message); return 1; };

  const first = await runZhipu({ state, pct: 19, sendEmail });
  assert.equal(first.sent, 1);
  assert.equal(messages.length, 1);
  assert.match(messages[0].subject, /智谱 Code Plan 5 小时窗口/);
  assert.match(messages[0].subject, /19%/);
  assert.equal(state.zhipu.windows.hours.below, true);

  const second = await runZhipu({ state, pct: 18, sendEmail });
  assert.equal(second.sent, 0);
  assert.equal(messages.length, 1);

  await runZhipu({ state, pct: 30, sendEmail });
  assert.equal(state.zhipu.windows.hours.below, false);
  const third = await runZhipu({ state, pct: 20, sendEmail });
  assert.equal(third.sent, 1);
  assert.equal(messages.length, 2);
});

test('a failed delivery leaves the pending flag for retry', async () => {
  const state = emptyNotificationState();
  let attempts = 0;
  const sendEmail = async () => { attempts += 1; return attempts === 1 ? 0 : 1; };

  const failed = await runZhipu({ state, pct: 10, sendEmail });
  assert.equal(failed.sent, 0);
  assert.equal(failed.failures.length, 1);
  assert.equal(state.zhipu.windows.hours.below, false);

  const retried = await runZhipu({ state, pct: 10, sendEmail });
  assert.equal(retried.sent, 1);
  assert.equal(attempts, 2);
  assert.equal(state.zhipu.windows.hours.below, true);
});

test('incomplete SMTP preserves the pending threshold state', async () => {
  const state = emptyNotificationState();
  state.zhipu.windows.hours = { threshold: 20, below: true, exhausted: false };
  const notReady = await runZhipu({ state, pct: 10, smtpReady: false, sendEmail: async () => 1 });
  assert.equal(notReady.sent, 0);
  assert.equal(state.zhipu.windows.hours.below, true);
});

test('turning off a plan clears its state without touching other providers', async () => {
  const state = emptyNotificationState();
  state.zhipu.windows.hours = { threshold: 20, below: true, exhausted: false };
  state.moma.instances.abc = { threshold: 20, below: true, exhausted: false };
  const result = await runZhipu({
    state,
    pct: 10,
    config: baseConfig({ zhipuNotifyEnabled: false, momaNotifyEnabled: true }),
    sendEmail: async () => 1,
  });
  assert.equal(result.sent, 0);
  assert.equal(state.zhipu.windows.hours, undefined);
  assert.ok(state.moma.instances.abc);
});

test('exhaustion takes precedence when a target jumps to zero', async () => {
  const state = emptyNotificationState();
  const messages = [];
  const sendEmail = async (message) => { messages.push(message); return 1; };

  await runZhipu({ state, pct: 0, sendEmail });
  assert.equal(messages.length, 1);
  assert.match(messages[0].subject, /已耗尽/);
  assert.equal(state.zhipu.windows.hours.exhausted, true);
  assert.equal(state.zhipu.windows.hours.below, true);
});

test('multiple instances send separate messages and DeepSeek uses the selected currency', async () => {
  const state = emptyNotificationState();
  const messages = [];
  const sendEmail = async (message) => { messages.push(message); return 1; };
  const moma = await evaluateAndSendNotifications({
    notifyState: state,
    freshProviders: new Set(['moma']),
    snapshot: {
      moma: {
        instances: [
          { instanceId: 'instance-a', remainingPct: 10, remain: 10, total: 100 },
          { instanceId: 'instance-b', remainingPct: 5, remain: 5, total: 100 },
        ],
      },
    },
    config: baseConfig({ momaNotifyEnabled: true }),
    smtpReady: true,
    sendEmail,
    now: NOW,
  });
  assert.equal(moma.sent, 2);
  assert.equal(Object.keys(state.moma.instances).length, 2);
  assert.ok(Object.keys(state.moma.instances).every((key) => key.startsWith('instance-')));

  const deepseek = await evaluateAndSendNotifications({
    notifyState: state,
    freshProviders: new Set(['deepseek']),
    snapshot: {
      deepseek: {
        balances: [
          { currency: 'CNY', total: '100' },
          { currency: 'USD', total: '2' },
        ],
      },
    },
    config: baseConfig({ deepseekNotifyEnabled: true, deepseekNotifyCurrency: 'usd', deepseekNotifyThreshold: 5 }),
    smtpReady: true,
    sendEmail,
    now: NOW,
  });
  assert.equal(deepseek.sent, 1);
  assert.match(messages.at(-1).subject, /USD/);
  assert.ok(state.deepseek.currencies.USD);
  assert.equal(state.deepseek.currencies.CNY, undefined);
});

test('email content has no secrets and exposes only the event facts', () => {
  const quota = composeQuotaAlertEmail({
    providerName: '智谱 Code Plan',
    targetName: '5 小时窗口',
    type: 'threshold',
    pct: 19,
    threshold: 20,
    remaining: 950,
    total: 5000,
    now: NOW,
  });
  assert.match(quota.subject, /剩余 19%/);
  assert.match(quota.text, /950 \/ 5,000/);
  assert.match(quota.text, /20%/);

  const balance = composeBalanceAlertEmail({ currency: 'CNY', amount: 8.5, threshold: 10, now: NOW });
  assert.match(balance.subject, /10 CNY/);
  assert.match(balance.text, /8.5 CNY/);
});

test('normalization rejects malformed state records', () => {
  const state = normalizeNotificationState({
    zhipu: { windows: { hours: { threshold: 'bad' }, week: { threshold: 20, below: true } } },
    qwen: { threshold: 20, below: true },
    moma: { instances: { bad: { threshold: 'nope' }, ok: { threshold: 25, exhausted: true } } },
    deepseek: { currencies: { USD: { threshold: -1, below: true } } },
  });
  assert.equal(state.zhipu.windows.hours, undefined);
  assert.equal(state.zhipu.windows.week.below, true);
  assert.equal(state.qwen.below, true);
  assert.equal(state.moma.instances.bad, undefined);
  assert.equal(state.moma.instances.ok.exhausted, true);
  assert.equal(state.deepseek.currencies.USD.threshold, 0);
});
