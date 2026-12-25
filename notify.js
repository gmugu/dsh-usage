/**
 * Host-only notification state machine and mail composition.
 *
 * This module deliberately has no DSH or SMTP dependency: quota state,
 * threshold crossings, and message text are pure enough to exercise in tests.
 * The host owns credentials, persistence, and the actual SMTP transport.
 */

const QUOTA_DEFAULT_THRESHOLD = 20;
const BALANCE_DEFAULT_THRESHOLD = 10;
const PROVIDER_LABELS = Object.freeze({
  zhipu: '智谱 Code Plan',
  qwen: '千问 Token Plan',
  moma: '移动云 Token Plan',
  deepseek: 'DeepSeek',
});
const NOTIFICATION_PROVIDERS = Object.freeze(['zhipu', 'qwen', 'moma', 'deepseek']);

const numberFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const percentFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const timeFormatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

function finiteNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function clampQuotaThreshold(value, fallback = QUOTA_DEFAULT_THRESHOLD) {
  const number = finiteNumber(value);
  if (number == null) return fallback;
  return Math.max(0, Math.min(100, number));
}

function clampBalanceThreshold(value, fallback = BALANCE_DEFAULT_THRESHOLD) {
  const number = finiteNumber(value);
  if (number == null) return fallback;
  return Math.max(0, number);
}

function normalizeQuotaTarget(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const threshold = finiteNumber(raw.threshold);
  if (threshold == null) return null;
  return {
    threshold: clampQuotaThreshold(threshold),
    below: raw.below === true,
    exhausted: raw.exhausted === true,
  };
}

function normalizeBalanceTarget(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const threshold = finiteNumber(raw.threshold);
  if (threshold == null) return null;
  return {
    threshold: clampBalanceThreshold(threshold),
    below: raw.below === true,
  };
}

export function emptyNotificationState() {
  return {
    version: 1,
    zhipu: { windows: {} },
    qwen: null,
    moma: { instances: {} },
    deepseek: { currencies: {} },
  };
}

/** Keep only known, well-formed alert flags when loading a state file. */
export function normalizeNotificationState(raw) {
  const state = emptyNotificationState();
  if (!raw || typeof raw !== 'object') return state;

  if (raw.zhipu && typeof raw.zhipu.windows === 'object' && raw.zhipu.windows) {
    for (const [kind, value] of Object.entries(raw.zhipu.windows)) {
      if (!kind) continue;
      const target = normalizeQuotaTarget(value);
      if (target) state.zhipu.windows[kind] = target;
    }
  }
  state.qwen = normalizeQuotaTarget(raw.qwen);
  if (raw.moma && typeof raw.moma.instances === 'object' && raw.moma.instances) {
    for (const [instanceId, value] of Object.entries(raw.moma.instances)) {
      if (!instanceId) continue;
      const target = normalizeQuotaTarget(value);
      if (target) state.moma.instances[instanceId] = target;
    }
  }
  if (raw.deepseek && typeof raw.deepseek.currencies === 'object' && raw.deepseek.currencies) {
    for (const [currency, value] of Object.entries(raw.deepseek.currencies)) {
      if (!currency) continue;
      const target = normalizeBalanceTarget(value);
      if (target) state.deepseek.currencies[currency] = target;
    }
  }
  return state;
}

/** Clear one provider while leaving the others intact. Returns true on mutation. */
export function clearProviderNotificationState(state, provider) {
  if (!state) return false;
  if (provider === 'zhipu') {
    if (Object.keys(state.zhipu.windows).length === 0) return false;
    state.zhipu.windows = {};
    return true;
  }
  if (provider === 'qwen') {
    if (state.qwen == null) return false;
    state.qwen = null;
    return true;
  }
  if (provider === 'moma') {
    if (Object.keys(state.moma.instances).length === 0) return false;
    state.moma.instances = {};
    return true;
  }
  if (provider === 'deepseek') {
    if (Object.keys(state.deepseek.currencies).length === 0) return false;
    state.deepseek.currencies = {};
    return true;
  }
  return false;
}

function normalizePreviousQuota(previous) {
  return normalizeQuotaTarget(previous) || { threshold: null, below: false, exhausted: false };
}

function normalizePreviousBalance(previous) {
  return normalizeBalanceTarget(previous) || { threshold: null, below: false };
}

/**
 * Evaluate one quota target.
 *
 * `previous` is the last persisted flag set for this target; `sample` is
 * `{ pct, exhausted }`. The returned state is the *base* state (recovery and
 * threshold changes applied), with the alert flag left false. The caller
 * commits the flag only after the email transport accepts the message.
 */
export function evaluateQuotaTarget(previous, sample, threshold) {
  const currentThreshold = clampQuotaThreshold(threshold);
  const prev = normalizePreviousQuota(previous);
  const pct = finiteNumber(sample?.pct);
  const exhausted = sample?.exhausted === true || (pct != null && pct <= 0);
  if (pct == null && !exhausted) {
    return { state: prev, alert: null, skipped: true };
  }

  const next = {
    threshold: currentThreshold,
    below: prev.below,
    exhausted: prev.exhausted,
  };
  if (prev.threshold !== currentThreshold) next.below = false;

  if (exhausted) {
    return {
      state: next,
      alert: next.exhausted ? null : 'exhausted',
      skipped: false,
    };
  }

  next.exhausted = false;
  if (pct > currentThreshold) next.below = false;
  const alert = currentThreshold > 0 && pct <= currentThreshold && !next.below
    ? 'threshold'
    : null;
  return { state: next, alert, skipped: false };
}

export function commitQuotaAlert(state, alert) {
  if (!state || !alert) return state;
  if (alert === 'threshold') return { ...state, below: true };
  if (alert === 'exhausted') {
    return {
      ...state,
      exhausted: true,
      below: state.threshold > 0 ? true : state.below,
    };
  }
  return state;
}

export function evaluateBalanceTarget(previous, total, threshold) {
  const currentThreshold = clampBalanceThreshold(threshold);
  const prev = normalizePreviousBalance(previous);
  const amount = finiteNumber(total);
  if (amount == null) {
    return { state: prev, alert: null, skipped: true };
  }

  const next = {
    threshold: currentThreshold,
    below: prev.below,
  };
  if (prev.threshold !== currentThreshold) next.below = false;
  if (amount > currentThreshold) next.below = false;
  const alert = amount <= currentThreshold && !next.below ? 'balance' : null;
  return { state: next, alert, skipped: false };
}

export function commitBalanceAlert(state) {
  return state ? { ...state, below: true } : state;
}

function formatNumber(value) {
  const number = finiteNumber(value);
  return number == null ? '—' : numberFormatter.format(number);
}

function formatPercent(value) {
  const number = finiteNumber(value);
  return number == null ? '—' : percentFormatter.format(number);
}

export function formatMailTime(timestamp = Date.now()) {
  return timeFormatter.format(new Date(timestamp));
}

export function composeQuotaAlertEmail({
  providerName,
  targetName = '',
  type,
  pct,
  threshold,
  remaining,
  total,
  now = Date.now(),
}) {
  const label = targetName ? `${providerName} ${targetName}` : providerName;
  const exhausted = type === 'exhausted';
  const currentPct = exhausted ? 0 : pct;
  const subject = exhausted
    ? `[DSH 用量] ${label} 额度已耗尽`
    : `[DSH 用量] ${label} 剩余 ${formatPercent(currentPct)}%`;
  const lines = [
    exhausted
      ? `${label} 的额度已耗尽。`
      : `${label} 的剩余额度已不高于通知阈值。`,
    `当前剩余：${formatPercent(currentPct)}%`,
    `通知阈值：${formatPercent(threshold)}%`,
  ];
  if (remaining != null || total != null) {
    const values = [];
    if (remaining != null) values.push(formatNumber(remaining));
    if (total != null) values.push(formatNumber(total));
    lines.push(`剩余额度：${values.join(' / ')}`);
  }
  lines.push(`时间：${formatMailTime(now)}`);
  lines.push('');
  lines.push('此邮件由 DSH 用量统计自动发送。');
  return { subject, text: lines.join('\n') };
}

export function composeBalanceAlertEmail({
  providerName = PROVIDER_LABELS.deepseek,
  currency,
  amount,
  threshold,
  now = Date.now(),
}) {
  const money = (value) => `${formatNumber(value)} ${currency}`;
  return {
    subject: `[DSH 用量] ${providerName} 余额达到通知阈值（${money(threshold)}）`,
    text: [
      `${providerName} 账户余额已达到通知阈值。`,
      `当前余额：${money(amount)}`,
      `通知阈值：${money(threshold)}`,
      `时间：${formatMailTime(now)}`,
      '',
      '此邮件由 DSH 用量统计自动发送。',
    ].join('\n'),
  };
}

export function composeTestEmail(now = Date.now()) {
  return {
    subject: '[DSH 用量] 测试邮件',
    text: [
      '这是一封来自 DSH 用量统计的测试邮件。',
      '如果你收到这封邮件，说明当前保存的 SMTP 配置可用于发送通知。',
      `时间：${formatMailTime(now)}`,
      '',
      '此邮件由 DSH 用量统计自动发送。',
    ].join('\n'),
  };
}

function quotaTargetName(window) {
  if (window?.kind === 'week') return '每周窗口';
  if (window?.kind === 'hours') {
    const hours = finiteNumber(window.hours);
    return `${hours == null ? 5 : hours} 小时窗口`;
  }
  return '额度窗口';
}

function sameQuotaTarget(left, right) {
  return Boolean(left && right)
    && left.threshold === right.threshold
    && left.below === right.below
    && left.exhausted === right.exhausted;
}

function sameBalanceTarget(left, right) {
  return Boolean(left && right)
    && left.threshold === right.threshold
    && left.below === right.below;
}

/**
 * Evaluate fresh provider snapshots and send alert emails.
 *
 * The caller supplies:
 *   - notifyState: mutable state object (load/normalize before calling);
 *   - freshProviders: providers whose data came from a successful refresh;
 *   - snapshot: provider-specific data copies;
 *   - config: the live plugin Config (flat field reads);
 *   - smtpReady: whether saved SMTP settings validate for background mail;
 *   - sendEmail({subject, text}): resolves to accepted-recipient count;
 *   - now: optional timestamp for deterministic tests.
 *
 * State flags are committed only after sendEmail reports at least one accepted
 * recipient. A failed send leaves the pending flag false for the next refresh.
 */
export async function evaluateAndSendNotifications({
  notifyState,
  freshProviders = [],
  snapshot = {},
  config = {},
  smtpReady = false,
  sendEmail,
  now = Date.now(),
}) {
  const state = notifyState;
  const fresh = freshProviders instanceof Set ? freshProviders : new Set(freshProviders || []);
  const result = { changed: false, sent: 0, failures: [] };
  if (!state) return result;

  const providerEnabled = (provider) => config[`${provider}Enabled`] !== false;
  const notifyEnabled = (provider) => config[`${provider}NotifyEnabled`] === true;

  for (const provider of NOTIFICATION_PROVIDERS) {
    if (!providerEnabled(provider) || !notifyEnabled(provider)) {
      if (clearProviderNotificationState(state, provider)) result.changed = true;
    }
  }

  if (!smtpReady || typeof sendEmail !== 'function') return result;

  const quotaThresholds = {
    zhipu: clampQuotaThreshold(config.zhipuNotifyThresholdPct),
    qwen: clampQuotaThreshold(config.qwenNotifyThresholdPct),
    moma: clampQuotaThreshold(config.momaNotifyThresholdPct),
  };
  const balanceThreshold = clampBalanceThreshold(config.deepseekNotifyThreshold);
  const balanceCurrency = String(config.deepseekNotifyCurrency ?? 'CNY').trim().toUpperCase() || 'CNY';
  const deliveryTime = Number.isFinite(Number(now)) ? Number(now) : Date.now();

  async function deliver(meta, message) {
    try {
      const accepted = await sendEmail(message);
      const count = Array.isArray(accepted) ? accepted.length : Number(accepted);
      if (Number.isFinite(count) && count > 0) {
        result.sent += 1;
        return true;
      }
      result.failures.push({ ...meta, error: 'no accepted recipients' });
      return false;
    } catch (error) {
      result.failures.push({ ...meta, error: String(error?.message || error) });
      return false;
    }
  }

  async function processQuotaTarget({
    provider,
    targetName = '',
    previous,
    sample,
    threshold,
    remaining,
    total,
    assign,
  }) {
    const evaluated = evaluateQuotaTarget(previous, sample, threshold);
    if (evaluated.skipped) return;
    let finalState = evaluated.state;
    if (evaluated.alert) {
      const message = composeQuotaAlertEmail({
        providerName: PROVIDER_LABELS[provider],
        targetName,
        type: evaluated.alert,
        pct: sample.pct,
        threshold,
        remaining,
        total,
        now: deliveryTime,
      });
      const delivered = await deliver(
        { provider, target: targetName || null, alert: evaluated.alert },
        message,
      );
      if (delivered) finalState = commitQuotaAlert(finalState, evaluated.alert);
    }
    if (assign(finalState)) result.changed = true;
  }

  async function processBalanceTarget(previous, amount, currency, assign) {
    const evaluated = evaluateBalanceTarget(previous, amount, balanceThreshold);
    if (evaluated.skipped) return;
    let finalState = evaluated.state;
    if (evaluated.alert) {
      const message = composeBalanceAlertEmail({
        currency,
        amount,
        threshold: balanceThreshold,
        now: deliveryTime,
      });
      const delivered = await deliver(
        { provider: 'deepseek', target: currency, alert: evaluated.alert },
        message,
      );
      if (delivered) finalState = commitBalanceAlert(finalState);
    }
    if (assign(finalState)) result.changed = true;
  }

  if (fresh.has('zhipu') && providerEnabled('zhipu') && notifyEnabled('zhipu')) {
    const windows = Array.isArray(snapshot.zhipu?.windows) ? snapshot.zhipu.windows : [];
    const seen = new Set();
    for (const window of windows) {
      const kind = typeof window?.kind === 'string' ? window.kind : '';
      if (!kind) continue;
      seen.add(kind);
      const pct = finiteNumber(window.remainingPct);
      const remaining = finiteNumber(window.remainingCredits);
      const exhausted = (pct != null && pct <= 0) || (remaining != null && remaining <= 0);
      if (pct == null && !exhausted) continue;
      await processQuotaTarget({
        provider: 'zhipu',
        targetName: quotaTargetName(window),
        previous: state.zhipu.windows[kind] || null,
        sample: { pct: pct ?? 0, exhausted },
        threshold: quotaThresholds.zhipu,
        remaining,
        total: finiteNumber(window.totalCredits),
        assign: (next) => {
          if (sameQuotaTarget(state.zhipu.windows[kind] || null, next)) return false;
          state.zhipu.windows[kind] = next;
          return true;
        },
      });
    }
    for (const kind of Object.keys(state.zhipu.windows)) {
      if (!seen.has(kind)) {
        delete state.zhipu.windows[kind];
        result.changed = true;
      }
    }
  }

  if (fresh.has('qwen') && providerEnabled('qwen') && notifyEnabled('qwen')) {
    const qwen = snapshot.qwen;
    const pct = finiteNumber(qwen?.remainingPct);
    const remaining = finiteNumber(qwen?.credits?.remaining);
    const total = finiteNumber(qwen?.credits?.total);
    const exhausted = (pct != null && pct <= 0) || (remaining != null && remaining <= 0);
    if (pct != null || exhausted) {
      await processQuotaTarget({
        provider: 'qwen',
        previous: state.qwen,
        sample: { pct: pct ?? 0, exhausted },
        threshold: quotaThresholds.qwen,
        remaining,
        total,
        assign: (next) => {
          if (sameQuotaTarget(state.qwen, next)) return false;
          state.qwen = next;
          return true;
        },
      });
    }
  }

  if (fresh.has('moma') && providerEnabled('moma') && notifyEnabled('moma')) {
    const instances = Array.isArray(snapshot.moma?.instances) ? snapshot.moma.instances : [];
    const seen = new Set();
    for (const instance of instances) {
      const instanceId = instance?.instanceId == null ? '' : String(instance.instanceId);
      if (!instanceId) continue;
      seen.add(instanceId);
      const pct = finiteNumber(instance.remainingPct);
      const remaining = finiteNumber(instance.remain);
      const exhausted = (pct != null && pct <= 0) || (remaining != null && remaining <= 0);
      if (pct == null && !exhausted) continue;
      await processQuotaTarget({
        provider: 'moma',
        targetName: `实例 ${instanceId.slice(-8)}`,
        previous: state.moma.instances[instanceId] || null,
        sample: { pct: pct ?? 0, exhausted },
        threshold: quotaThresholds.moma,
        remaining,
        total: finiteNumber(instance.total),
        assign: (next) => {
          if (sameQuotaTarget(state.moma.instances[instanceId] || null, next)) return false;
          state.moma.instances[instanceId] = next;
          return true;
        },
      });
    }
    for (const instanceId of Object.keys(state.moma.instances)) {
      if (!seen.has(instanceId)) {
        delete state.moma.instances[instanceId];
        result.changed = true;
      }
    }
  }

  if (fresh.has('deepseek') && providerEnabled('deepseek') && notifyEnabled('deepseek')) {
    const balances = Array.isArray(snapshot.deepseek?.balances) ? snapshot.deepseek.balances : [];
    const selected = balances.filter((balance) => (
      String(balance?.currency ?? '').trim().toUpperCase() === balanceCurrency
    ));
    const amounts = selected.map((balance) => finiteNumber(balance.total)).filter((value) => value != null);
    if (amounts.length > 0) {
      const amount = amounts.reduce((sum, value) => sum + value, 0);
      await processBalanceTarget(state.deepseek.currencies[balanceCurrency] || null, amount, balanceCurrency, (next) => {
        if (sameBalanceTarget(state.deepseek.currencies[balanceCurrency] || null, next)) return false;
        state.deepseek.currencies[balanceCurrency] = next;
        return true;
      });
    }
    for (const currency of Object.keys(state.deepseek.currencies)) {
      if (currency !== balanceCurrency) {
        delete state.deepseek.currencies[currency];
        result.changed = true;
      }
    }
  }

  return result;
}
