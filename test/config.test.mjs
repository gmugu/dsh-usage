import test from 'node:test';
import assert from 'node:assert/strict';
import { Config } from '../index.js';

test('Config exposes volatile email and notification fields with safe defaults', () => {
  const value = Config({});
  for (const field of [
    'smtpHost', 'smtpPort', 'smtpSecurity', 'smtpUsername', 'smtpFrom', 'smtpTo',
    'zhipuNotifyEnabled', 'zhipuNotifyThresholdPct', 'qwenNotifyEnabled', 'qwenNotifyThresholdPct',
    'momaNotifyEnabled', 'momaNotifyThresholdPct', 'deepseekNotifyEnabled', 'deepseekNotifyThreshold',
    'deepseekNotifyCurrency',
  ]) {
    assert.equal(typeof value[field]?.get, 'function', `${field} should be volatile`);
  }
  assert.equal(value.smtpPort.get(), 465);
  assert.equal(value.smtpSecurity.get(), 'tls');
  assert.equal(value.zhipuNotifyEnabled.get(), false);
  assert.equal(value.zhipuNotifyThresholdPct.get(), 20);
  assert.equal(value.deepseekNotifyThreshold.get(), 10);
  assert.equal(value.deepseekNotifyCurrency.get(), 'CNY');
  assert.throws(() => Config({ smtpPort: 0 }), /smtpPort/);
  assert.throws(() => Config({ zhipuNotifyThresholdPct: 101 }), /zhipuNotifyThresholdPct/);
});
