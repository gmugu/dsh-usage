/** Host half: fetch DeepSeek balance + Zhipu/Qwen/China Mobile token-plan quotas, serve one JSON endpoint. */
import { execFile, spawn } from 'node:child_process';
import {
  constants,
  createHash,
  createHmac,
  createPublicKey,
  publicEncrypt,
  randomBytes,
  randomUUID,
} from 'node:crypto';
import { readFile, access, writeFile, rename, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import z from '@deepseek-ai/schemastery';
import {
  composeTestEmail,
  emptyNotificationState,
  evaluateAndSendNotifications,
  normalizeNotificationState,
} from './notify.js';
import {
  readSmtpConfig,
  sanitizeMailError,
  sendSmtpMail,
  validateSmtpConfig,
} from './email.js';

export const inject = ['webServer', 'credentials'];

// DSH 0.3 exposes volatile fields through settings forms; older schemastery builds
// simply keep the plain value so the panel still loads there.
const volatileField = (schema) => (typeof schema?.volatile === 'function' ? schema.volatile() : schema);

export const Config = z.object({
  zhipuEnabled: volatileField(z.boolean().default(true).description('启用智谱 Code Plan 额度（需配置智谱凭据）')),
  zhipuType: volatileField(z.number().default(2).description('套餐类型：1=个人，2=团队')),
  zhipuOrganization: volatileField(z.string().default('').description('bigmodel-organization 请求头，如 org-xxxx')),
  zhipuProject: volatileField(z.string().default('').description('bigmodel-project 请求头，如 proj-xxxx')),
  zhipuEndpoint: volatileField(z.string().default('https://open.bigmodel.cn').description('智谱站点地址')),
  deepseekEnabled: volatileField(z.boolean().default(true).description('启用 DeepSeek 余额（需配置 DeepSeek 凭据）')),
  qwenEnabled: volatileField(z.boolean().default(true).description('启用千问 Token Plan 用量（数据来自官方千问 CLI 的登录态）')),
  momaEnabled: volatileField(z.boolean().default(true).description('启用移动云 Token Plan 额度（需配置移动云 AK/SK）')),
  refreshMinutes: volatileField(z.number().default(5).description('后台刷新间隔（分钟）')),
  warnRemainingPct: volatileField(z.number().default(20).description('剩余百分比低于该值时进度条转警示色')),
  smtpHost: volatileField(z.string().default('').description('SMTP 服务器地址')),
  smtpPort: volatileField(z.number().min(1).max(65535).default(465).description('SMTP 端口')),
  smtpSecurity: volatileField(z.string().default('tls').description('SMTP 加密方式：tls、starttls 或 none')),
  smtpUsername: volatileField(z.string().default('').description('SMTP 用户名（可留空表示不认证）')),
  smtpFrom: volatileField(z.string().default('').description('发件地址，如 名称 <name@example.com>')),
  smtpTo: volatileField(z.string().default('').description('收件地址，多个地址用逗号或分号分隔')),
  zhipuNotifyEnabled: volatileField(z.boolean().default(false).description('智谱套餐邮件通知')),
  zhipuNotifyThresholdPct: volatileField(z.number().min(0).max(100).default(20).description('智谱通知阈值（剩余百分比）')),
  qwenNotifyEnabled: volatileField(z.boolean().default(false).description('千问套餐邮件通知')),
  qwenNotifyThresholdPct: volatileField(z.number().min(0).max(100).default(20).description('千问通知阈值（剩余百分比）')),
  momaNotifyEnabled: volatileField(z.boolean().default(false).description('移动云套餐邮件通知')),
  momaNotifyThresholdPct: volatileField(z.number().min(0).max(100).default(20).description('移动云通知阈值（剩余百分比）')),
  deepseekNotifyEnabled: volatileField(z.boolean().default(false).description('DeepSeek 余额邮件通知')),
  deepseekNotifyThreshold: volatileField(z.number().min(0).default(10).description('DeepSeek 余额通知阈值')),
  deepseekNotifyCurrency: volatileField(z.string().default('CNY').description('DeepSeek 余额通知币种')),
});

const ZHIPU_WINDOW_KINDS = { 3: 'hours', 6: 'week' };
const QWEN_CLI_PACKAGE = '@qianwenai/qianwen-cli';
const MOMA_ENDPOINT = 'https://ecloud.10086.cn';
const SETTINGS_NAMESPACE = 'dsh-usage';
const ZHIPU_ACCESS_KEY_REF = 'ZAI_CODING_CN_API_KEY';
const DEEPSEEK_ACCESS_KEY_REF = 'DEEPSEEK_API_KEY';
const QWEN_TOKEN_PLAN_KEY_REF = 'QWEN_TOKEN_PLAN_CN_API_KEY';
const MOMA_ACCESS_KEY_REF = 'MOMA_ACCESS_KEY';
const MOMA_SECRET_KEY_REF = 'MOMA_SECRET_KEY';
const USAGE_SMTP_PASSWORD_REF = 'USAGE_SMTP_PASSWORD';
const PI_AI_MODEL_PACKAGE = '@deepseek-ai/dsh-llm-pi-ai';
const DEEPSEEK_MODEL_PACKAGE = '@deepseek-ai/dsh-llm-deepseek-api-key';
const PROVIDER_FIXED_REFS = Object.freeze({
  zhipu: ZHIPU_ACCESS_KEY_REF,
  deepseek: DEEPSEEK_ACCESS_KEY_REF,
  qwen: QWEN_TOKEN_PLAN_KEY_REF,
});
// pi-ai profile `apiKeyEnv` names are normally explicit. When a profile omits
// one, these are the catalog environment names it would discover natively.
const PI_AI_DEFAULT_KEY_REFS = Object.freeze({
  'zai-coding-cn': ['ZAI_CODING_CN_API_KEY'],
  zai: ['ZAI_API_KEY'],
  deepseek: ['DEEPSEEK_API_KEY'],
  'qwen-token-plan-cn': ['QWEN_TOKEN_PLAN_TEAM_CN_API_KEY', 'QWEN_TOKEN_PLAN_CN_API_KEY'],
  'qwen-token-plan-individual-cn': ['QWEN_TOKEN_PLAN_INDIVIDUAL_CN_API_KEY', 'QWEN_TOKEN_PLAN_CN_API_KEY'],
  'qwen-token-plan': ['QWEN_TOKEN_PLAN_TEAM_API_KEY', 'QWEN_TOKEN_PLAN_API_KEY'],
  'qwen-token-plan-individual': ['QWEN_TOKEN_PLAN_INDIVIDUAL_API_KEY', 'QWEN_TOKEN_PLAN_API_KEY'],
});
const MODEL_SETTINGS_NAMESPACES = new Set([
  'llm-pi-ai', 'llm-deepseek', 'llm-deepseek-api-key',
  PI_AI_MODEL_PACKAGE, DEEPSEEK_MODEL_PACKAGE, 'models',
]);
const CLI_TIMEOUT_MS = 15000;
const CLI_MAX_BUFFER = 1024 * 1024;

function emptyState() {
  return {
    zhipu: null,
    deepseek: null,
    qwen: null,
    moma: null,
    fetchedAt: null,
  };
}

function momaPercentEncode(value) {
  return encodeURIComponent(String(value)).replace(/[!'()*]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase());
}

function momaSignedUrl(method, path, params, accessKey, secretKey) {
  const timestamp = new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const all = {
    AccessKey: accessKey,
    SignatureMethod: 'HmacSHA1',
    SignatureNonce: randomUUID().replace(/-/g, ''),
    SignatureVersion: 'V2.0',
    Timestamp: timestamp,
    ...(params || {}),
  };
  const canonical = Object.keys(all).sort()
    .map((key) => `${momaPercentEncode(key)}=${momaPercentEncode(all[key])}`).join('&');
  const stringToSign = `${method.toUpperCase()}\n${momaPercentEncode(path)}\n${createHash('sha256').update(canonical).digest('hex')}`;
  all.Signature = createHmac('sha1', `BC_SIGNATURE&${secretKey}`).update(stringToSign).digest('hex');
  const query = Object.keys(all).sort()
    .map((key) => `${momaPercentEncode(key)}=${momaPercentEncode(all[key])}`).join('&');
  return `${MOMA_ENDPOINT}${path}?${query}`;
}

/** Build the envelope-encrypted DEK used by the MoMA ApiKey list endpoint. */
export function createMomaEnvelopeDek(publicKeyBase64) {
  if (typeof publicKeyBase64 !== 'string' || !publicKeyBase64.trim()) {
    throw new Error('信封加密公钥格式异常');
  }
  const der = Buffer.from(publicKeyBase64, 'base64');
  let publicKey;
  try {
    publicKey = createPublicKey({ key: der, format: 'der', type: 'spki' });
  } catch {
    publicKey = createPublicKey({ key: der, format: 'der', type: 'pkcs1' });
  }
  const aesKeyBase64 = randomBytes(32).toString('base64');
  return publicEncrypt(
    { key: publicKey, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(aesKeyBase64, 'utf8'),
  ).toString('base64');
}

function parseMomaTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value < 1e12 ? value * 1000 : value;
  if (typeof value === 'string' && value.trim()) {
    const text = value.trim().replace(' ', 'T');
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return Date.parse(`${text}T00:00:00+08:00`);
    const hasZone = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(text);
    const parsed = Date.parse(hasZone ? text : `${text}+08:00`);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function finiteNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function apply(ctx, rawConfig) {
  const config = new Proxy(rawConfig || {}, {
    get(target, prop) {
      const value = target[prop];
      return value && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value;
    },
  });
  const state = emptyState();
  let inflight = null;
  let queuedInflight = null;
  let lastAttempt = 0;
  let qwenCliEntry = undefined;
  let lastEmailTestAt = 0;

  const notificationStatePath = join(
    process.env.DSH_HOME ?? join(homedir(), '.dsh'),
    'storages',
    'dsh-usage-notify.json',
  );
  let notificationState = emptyNotificationState();
  let notificationQueue = Promise.resolve();
  let notificationWrite = Promise.resolve();
  const notificationStateReady = (async () => {
    try {
      const raw = JSON.parse(await readFile(notificationStatePath, 'utf8'));
      notificationState = normalizeNotificationState(raw);
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        console.warn(`[dsh-usage] cannot read notification state: ${String(error?.message || error)}`);
      }
    }
  })();

  /** Atomic, serialized persistence for the small non-secret alert flag file. */
  function saveNotificationState() {
    const payload = JSON.stringify(notificationState);
    notificationWrite = notificationWrite.then(async () => {
      await mkdir(join(notificationStatePath, '..'), { recursive: true });
      const temporary = `${notificationStatePath}.${process.pid}.tmp`;
      await writeFile(temporary, payload, 'utf8');
      await rename(temporary, notificationStatePath);
    }).catch((error) => {
      console.warn(`[dsh-usage] cannot save notification state: ${String(error?.message || error)}`);
    });
    return notificationWrite;
  }

  async function readEmailContext() {
    const smtp = readSmtpConfig(config);
    const password = await resolveCredentialValue(USAGE_SMTP_PASSWORD_REF);
    const problem = validateSmtpConfig(smtp, password);
    return { smtp, password, problem };
  }

  function notificationSnapshot(freshProviders) {
    const snapshot = {};
    if (freshProviders.has('zhipu') && state.zhipu) {
      snapshot.zhipu = {
        windows: (state.zhipu.windows || []).map((window) => ({
          kind: window.kind,
          hours: window.hours,
          remainingPct: window.remainingPct,
          remainingCredits: window.remainingCredits,
          totalCredits: window.totalCredits,
        })),
      };
    }
    if (freshProviders.has('qwen') && state.qwen) {
      snapshot.qwen = {
        remainingPct: state.qwen.remainingPct,
        credits: state.qwen.credits ? { ...state.qwen.credits } : null,
      };
    }
    if (freshProviders.has('moma') && state.moma) {
      snapshot.moma = {
        instances: (state.moma.instances || []).map((instance) => ({
          instanceId: instance.instanceId,
          remain: instance.remain,
          total: instance.total,
          remainingPct: instance.remainingPct,
        })),
      };
    }
    if (freshProviders.has('deepseek') && state.deepseek) {
      snapshot.deepseek = {
        balances: (state.deepseek.balances || []).map((balance) => ({ ...balance })),
      };
    }
    return snapshot;
  }

  function scheduleNotificationCheck(freshProviders, snapshot) {
    notificationQueue = notificationQueue.then(async () => {
      await notificationStateReady;
      const notificationsRequested = config.zhipuNotifyEnabled === true
        || config.qwenNotifyEnabled === true
        || config.momaNotifyEnabled === true
        || config.deepseekNotifyEnabled === true;
      let emailContext = null;
      if (notificationsRequested) emailContext = await readEmailContext();
      const sendEmail = emailContext && !emailContext.problem
        ? async ({ subject, text }) => {
            const sent = await sendSmtpMail({
              smtp: emailContext.smtp,
              password: emailContext.password,
              subject,
              text,
            });
            return sent.accepted;
          }
        : undefined;
      const outcome = await evaluateAndSendNotifications({
        notifyState: notificationState,
        freshProviders,
        snapshot,
        config,
        smtpReady: Boolean(emailContext && !emailContext.problem),
        sendEmail,
      });
      if (outcome.changed) await saveNotificationState();
      for (const failure of outcome.failures) {
        const subject = failure.target ? `${failure.provider} ${failure.target}` : failure.provider;
        console.warn(`[dsh-usage] email notification failed for ${subject}: ${sanitizeMailError(failure.error, [emailContext?.password])}`);
      }
    }).catch((error) => {
      console.warn(`[dsh-usage] notification check failed: ${String(error?.message || error)}`);
    });
  }

  async function fetchJson(url, headers) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, { headers, signal: controller.signal });
      const text = await res.text();
      let body = null;
      try { body = text ? JSON.parse(text) : null; } catch { body = null; }
      if (!res.ok) {
        const detail = body && (body.error?.message || body.message) ? `：${body.error?.message || body.message}` : '';
        throw new Error(`HTTP ${res.status}${detail}`);
      }
      return body;
    } finally {
      clearTimeout(timer);
    }
  }

  async function resolveCredentialValue(refName) {
    const name = typeof refName === 'string' ? refName.trim() : '';
    if (!name) return null;
    try {
      const resolved = await ctx.credentials.resolve(name);
      const value = resolved?.value;
      return typeof value === 'string' && value.trim() ? value.trim() : null;
    } catch {
      return null;
    }
  }

  function optionalService(name) {
    try {
      return typeof ctx.get === 'function' ? ctx.get(name) : undefined;
    } catch {
      return undefined;
    }
  }

  function hostOf(value) {
    try {
      return new URL(String(value)).hostname.toLowerCase();
    } catch {
      return '';
    }
  }

  function readModelSettings() {
    let descriptors = [];
    try {
      const settings = optionalService('settings');
      descriptors = settings?.describe?.({ redactSecrets: true }) || [];
    } catch {
      descriptors = [];
    }
    let providers = {};
    let deepseekRef = null;
    for (const descriptor of descriptors) {
      const ns = String(descriptor?.ns || '');
      const value = descriptor?.value;
      if (ns === 'llm-pi-ai' && value && typeof value.providers === 'object' && !Array.isArray(value.providers)) {
        providers = value.providers;
      }
      if ((ns === 'llm-deepseek' || ns === 'llm-deepseek-api-key')
        && typeof value?.apiKeyEnv === 'string' && !deepseekRef) {
        deepseekRef = value.apiKeyEnv.trim() || null;
      }
    }
    return { providers, deepseekRef };
  }

  function addModelCandidate(list, seen, ref, provider) {
    const value = typeof ref === 'string' ? ref.trim() : '';
    if (!value) return;
    const id = `${provider}\u0000${value}`;
    if (seen.has(id)) return;
    seen.add(id);
    list.push({ ref: value, provider });
  }

  function addRouteCandidates(list, seen, providers, route, allowDefault) {
    const profile = providers[route];
    if (!profile || typeof profile !== 'object') return;
    const explicit = typeof profile.apiKeyEnv === 'string' ? profile.apiKeyEnv.trim() : '';
    if (explicit) {
      addModelCandidate(list, seen, explicit, route);
      return;
    }
    if (allowDefault) {
      for (const ref of PI_AI_DEFAULT_KEY_REFS[route] || []) {
        addModelCandidate(list, seen, ref, route);
      }
    }
  }

  function modelKeyCandidates(kind, modelSettings) {
    const providers = modelSettings?.providers || {};
    const list = [];
    const seen = new Set();
    if (kind === 'zhipu') {
      const endpointHost = hostOf(config.zhipuEndpoint || 'https://open.bigmodel.cn');
      const preferred = endpointHost === 'api.z.ai' || endpointHost.endsWith('.z.ai') ? 'zai' : 'zai-coding-cn';
      const order = preferred === 'zai' ? ['zai', 'zai-coding-cn'] : ['zai-coding-cn', 'zai'];
      for (const route of order) addRouteCandidates(list, seen, providers, route, true);
      for (const [route, profile] of Object.entries(providers)) {
        if (order.includes(route) || !profile || typeof profile !== 'object') continue;
        const host = hostOf(profile.baseURL);
        const matchesHost = host === 'open.bigmodel.cn' || host.endsWith('.bigmodel.cn')
          || host === 'api.z.ai' || host.endsWith('.z.ai');
        if (!matchesHost) continue;
        const explicit = typeof profile.apiKeyEnv === 'string' ? profile.apiKeyEnv.trim() : '';
        if (explicit) addModelCandidate(list, seen, explicit, route);
      }
      return list;
    }
    if (kind === 'deepseek') {
      if (modelSettings?.deepseekRef) {
        addModelCandidate(list, seen, modelSettings.deepseekRef, 'deepseek-official');
      }
      addRouteCandidates(list, seen, providers, 'deepseek', true);
      for (const [route, profile] of Object.entries(providers)) {
        if (route === 'deepseek' || !profile || typeof profile !== 'object') continue;
        const host = hostOf(profile.baseURL);
        if (!(host === 'api.deepseek.com' || host.endsWith('.deepseek.com'))) continue;
        const explicit = typeof profile.apiKeyEnv === 'string' ? profile.apiKeyEnv.trim() : '';
        if (explicit) addModelCandidate(list, seen, explicit, route);
      }
      return list;
    }
    if (kind === 'qwen') {
      const order = ['qwen-token-plan-cn', 'qwen-token-plan-individual-cn'];
      for (const route of order) addRouteCandidates(list, seen, providers, route, true);
      for (const [route, profile] of Object.entries(providers)) {
        if (order.includes(route) || !profile || typeof profile !== 'object') continue;
        const host = hostOf(profile.baseURL);
        const routeMatch = /^qwen-token-plan(?:-|$)/i.test(route);
        const hostMatch = host === 'token-plan.maas.qianwenaiapi.com' || host === 'token-plan.maas.qwencloudapi.com';
        if (!routeMatch && !hostMatch) continue;
        const explicit = typeof profile.apiKeyEnv === 'string' ? profile.apiKeyEnv.trim() : '';
        if (explicit) {
          addModelCandidate(list, seen, explicit, route);
        } else {
          for (const ref of PI_AI_DEFAULT_KEY_REFS[route] || []) {
            addModelCandidate(list, seen, ref, route);
          }
        }
      }
      return list;
    }
    return list;
  }

  async function resolveProviderCredential(kind, modelSettings) {
    const fixedRef = PROVIDER_FIXED_REFS[kind];
    const model = modelSettings || readModelSettings();
    const candidates = modelKeyCandidates(kind, model);
    if (fixedRef) {
      const fixedKey = await resolveCredentialValue(fixedRef);
      if (fixedKey) {
        const shared = candidates.find((candidate) => candidate.ref === fixedRef);
        return {
          key: fixedKey,
          source: shared ? 'model' : 'plugin',
          ref: fixedRef,
          modelProvider: shared ? shared.provider : null,
        };
      }
    }
    for (const candidate of candidates) {
      if (candidate.ref === fixedRef) continue;
      const key = await resolveCredentialValue(candidate.ref);
      if (key) {
        return { key, source: 'model', ref: candidate.ref, modelProvider: candidate.provider };
      }
    }
    return { key: null, source: null, ref: null, modelProvider: null };
  }

  async function collectProviderCredentialStatus() {
    const kinds = ['zhipu', 'deepseek', 'qwen'];
    const modelSettings = readModelSettings();
    const entries = await Promise.all(kinds.map(async (kind) => {
      try {
        const resolved = await resolveProviderCredential(kind, modelSettings);
        return [kind, {
          configured: Boolean(resolved.key),
          source: resolved.source,
          modelProvider: resolved.modelProvider,
        }];
      } catch {
        return [kind, { configured: false, source: null, modelProvider: null }];
      }
    }));
    return Object.fromEntries(entries);
  }

  async function refreshZhipu() {
    if (!config.zhipuEnabled) { state.zhipu = null; return false; }
    const { key } = await resolveProviderCredential('zhipu');
    if (!key) { state.zhipu = null; return false; }
    if (!state.zhipu) state.zhipu = { configured: true, windows: [], error: null };
    state.zhipu.configured = true;
    const headers = { Authorization: key, 'User-Agent': 'Mozilla/5.0 (DSH usage plugin)' };
    const zhipuType = Number(config.zhipuType) === 1 ? 1 : 2;
    if (zhipuType === 2) {
      if (config.zhipuOrganization) headers['bigmodel-organization'] = config.zhipuOrganization;
      if (config.zhipuProject) headers['bigmodel-project'] = config.zhipuProject;
    }
    const endpoint = String(config.zhipuEndpoint || 'https://open.bigmodel.cn').replace(/\/$/, '');
    const url = `${endpoint}/api/monitor/usage/quota/limit?type=${zhipuType}`;
    const body = await fetchJson(url, headers);
    if (body && body.success === false) {
      throw new Error(typeof body.message === 'string' ? body.message : '接口返回失败');
    }
    const limits = body?.data?.limits;
    if (!Array.isArray(limits) || limits.length === 0) {
      throw new Error('未返回额度数据：请检查套餐类型 type 与组织/项目 ID 是否正确');
    }
    const windows = [];
    for (const item of limits) {
      const kind = ZHIPU_WINDOW_KINDS[item.unit];
      if (!kind) continue;
      const usedPct = typeof item.percentage === 'number' ? item.percentage : null;
      windows.push({
        kind,
        hours: item.unit === 3 ? item.number : undefined,
        usedPct,
        remainingPct: usedPct == null ? null : Math.max(0, Math.min(100, 100 - usedPct)),
        resetAt: typeof item.nextResetTime === 'number' ? item.nextResetTime : null,
        remainingCredits: typeof item.remaining === 'number' ? item.remaining : null,
        totalCredits: typeof item.usage === 'number' ? item.usage : null,
      });
    }
    windows.sort((a, b) => (a.kind === 'hours' ? -1 : 1) - (b.kind === 'hours' ? -1 : 1));
    state.zhipu.windows = windows;
    state.zhipu.error = null;
    return true;
  }

  async function refreshDeepSeek() {
    if (!config.deepseekEnabled) { state.deepseek = null; return false; }
    const { key } = await resolveProviderCredential('deepseek');
    if (!key) { state.deepseek = null; return false; }
    if (!state.deepseek) state.deepseek = { configured: true, balances: [], error: null };
    state.deepseek.configured = true;
    const body = await fetchJson('https://api.deepseek.com/user/balance', {
      Authorization: `Bearer ${key}`,
    });
    if (!body || body.is_available === false) {
      throw new Error('账户不可用或响应异常');
    }
    const balances = Array.isArray(body.balance_infos)
      ? body.balance_infos.map((info) => ({
          currency: info.currency,
          total: info.total_balance,
          granted: info.granted_balance,
          toppedUp: info.topped_up_balance,
        })).filter((b) => b.total != null)
      : [];
    state.deepseek.balances = balances;
    state.deepseek.error = null;
    return true;
  }

  async function fetchMoma(path, params, accessKey, secretKey, options = {}) {
    const method = options.method || 'GET';
    const url = momaSignedUrl(method, path, params, accessKey, secretKey);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const headers = { accept: 'application/json' };
      const init = {
        method,
        headers,
        signal: controller.signal,
      };
      if (options.body !== undefined) {
        headers['content-type'] = 'application/json';
        init.body = JSON.stringify(options.body);
      }
      const res = await fetch(url, init);
      const text = await res.text();
      let body = null;
      try { body = text ? JSON.parse(text) : null; } catch {}
      if (!body || typeof body !== 'object') throw new Error('接口返回格式异常');
      if (!res.ok || body.state !== 'OK') {
        const detail = body.errorMessage || body.message || body.errorCode;
        throw new Error(detail ? String(detail) : `HTTP ${res.status}`);
      }
      return body.body;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * The public Token Plan usage endpoints only read Mobile Cloud's aggregate
   * snapshot. Opening the MoMA console refreshes that snapshot; the OpenAPI
   * ApiKey list operation has the same side effect and is callable with AK/SK.
   */
  async function triggerMomaUsageRefresh(instanceIds, accessKey, secretKey) {
    const publicKeyBody = await fetchMoma(
      '/api/openapi-maas/model/apikey-v2/envelope-public-key',
      {},
      accessKey,
      secretKey,
    );
    if (typeof publicKeyBody !== 'string' || !publicKeyBody.trim()) {
      throw new Error('信封加密公钥格式异常');
    }
    const dek = createMomaEnvelopeDek(publicKeyBody);
    let firstError = null;
    for (const instanceId of instanceIds) {
      try {
        await fetchMoma(
          '/api/openapi-maas/model/token-plan/team/apikey/list',
          {},
          accessKey,
          secretKey,
          {
            method: 'POST',
            body: {
              instanceId,
              status: null,
              name: '',
              pageNum: 1,
              pageSize: 50,
              includeDeleted: false,
              dek,
            },
          },
        );
      } catch (error) {
        if (!firstError) firstError = error;
      }
    }
    if (firstError) throw firstError;
  }

  /** Mobile Cloud MoMA team Token Plan: instance totals/expiry plus per-API-key usage. */
  async function refreshMoma() {
    if (!config.momaEnabled) { state.moma = null; return false; }
    const [accessKey, secretKey] = await Promise.all([
      resolveCredentialValue(MOMA_ACCESS_KEY_REF),
      resolveCredentialValue(MOMA_SECRET_KEY_REF),
    ]);
    if (!accessKey || !secretKey) { state.moma = null; return false; }
    if (!state.moma) state.moma = { configured: true, instances: [], error: null };
    state.moma.configured = true;

    // Read once to learn the instance ids, then make Mobile Cloud recompute the
    // aggregate before reading the usage that is returned to the card.
    const initialUsage = await fetchMoma(
      '/api/openapi-maas/model/token-plan/team/instance/usage',
      {},
      accessKey,
      secretKey,
    );
    const instanceIds = [...new Set((Array.isArray(initialUsage) ? initialUsage : [])
      .map((row) => (row && row.instanceId != null ? String(row.instanceId) : null))
      .filter(Boolean))];
    let triggerError = null;
    if (instanceIds.length > 0) {
      try {
        await triggerMomaUsageRefresh(instanceIds, accessKey, secretKey);
      } catch (error) {
        triggerError = error;
      }
    }

    const [usageResult, keyResult] = await Promise.allSettled([
      fetchMoma('/api/openapi-maas/model/token-plan/team/instance/usage', {}, accessKey, secretKey),
      fetchMoma('/api/openapi-maas/model/token-plan/team/apikey/usage', {}, accessKey, secretKey),
    ]);
    if (usageResult.status === 'rejected') throw usageResult.reason;
    const usageBody = usageResult.value;
    const keyError = keyResult.status === 'rejected' ? keyResult.reason : null;
    const keyBody = keyResult.status === 'fulfilled' ? keyResult.value : [];
    const usageRows = Array.isArray(usageBody) ? usageBody : [];
    const keyRows = Array.isArray(keyBody) ? keyBody : [];

    const keysByInstance = new Map();
    for (const row of keyRows) {
      if (!row || typeof row !== 'object') continue;
      const rowInstanceId = row.instanceId == null ? '' : String(row.instanceId);
      if (!rowInstanceId) continue;
      let keys = keysByInstance.get(rowInstanceId);
      if (!keys) { keys = []; keysByInstance.set(rowInstanceId, keys); }
      const maxTokens = finiteNumber(row.maxTokens);
      const usedTokens = finiteNumber(row.usedTokens);
      const remainTokens = finiteNumber(row.remainTokens);
      let remainingPct = null;
      if (maxTokens != null && maxTokens > 0) {
        const remaining = remainTokens != null ? remainTokens
          : usedTokens != null ? maxTokens - usedTokens : null;
        if (remaining != null) {
          remainingPct = Math.max(0, Math.min(100, (remaining / maxTokens) * 100));
        }
      }
      keys.push({
        id: row.apikeyId == null ? '' : String(row.apikeyId),
        name: row.apikeyName == null ? '' : String(row.apikeyName),
        mode: row.mode == null ? '' : String(row.mode),
        status: row.status == null ? '' : String(row.status),
        usedTokens,
        maxTokens,
        remainingPct,
      });
    }
    for (const keys of keysByInstance.values()) {
      keys.sort((a, b) => (b.usedTokens ?? 0) - (a.usedTokens ?? 0) || a.name.localeCompare(b.name));
    }

    const instances = [];
    const seenInstances = new Set();
    for (const row of usageRows) {
      if (!row || typeof row !== 'object') continue;
      const rowInstanceId = row.instanceId == null ? '' : String(row.instanceId);
      if (!rowInstanceId) continue;
      seenInstances.add(rowInstanceId);
      const total = finiteNumber(row.totalAmount);
      const used = finiteNumber(row.usedAmount);
      let remain = finiteNumber(row.remainAmount);
      if (remain == null && total != null && used != null) remain = total - used;
      const remainingPct = total != null && total > 0 && remain != null
        ? Math.max(0, Math.min(100, (remain / total) * 100))
        : null;
      instances.push({
        instanceId: rowInstanceId,
        mode: row.mode == null ? '' : String(row.mode),
        total,
        used,
        remain,
        remainingPct,
        expireAt: parseMomaTime(row.expireTime),
        keys: keysByInstance.get(rowInstanceId) || [],
      });
    }
    for (const [rowInstanceId, keys] of keysByInstance) {
      if (seenInstances.has(rowInstanceId)) continue;
      instances.push({
        instanceId: rowInstanceId,
        mode: keys[0]?.mode ?? '',
        total: null,
        used: null,
        remain: null,
        remainingPct: null,
        expireAt: null,
        keys,
      });
    }
    state.moma.instances = instances;
    state.moma.error = keyError || triggerError
      ? [
          keyError ? String(keyError?.message || keyError) : '',
          triggerError ? `汇总刷新触发失败: ${String(triggerError?.message || triggerError)}` : '',
        ].filter(Boolean).join(' · ')
      : null;
    return true;
  }

  /** Locate the qianwen CLI package's Node entry under an absolute PATH directory (no .cmd/.ps1 shims). */
  async function findQwenCli() {
    if (qwenCliEntry !== undefined) return qwenCliEntry;
    qwenCliEntry = null;
    const isWin = process.platform === 'win32';
    const isAbsolute = (p) => isWin ? /^[a-zA-Z]:[\\/]/.test(p) : p.startsWith('/');
    for (const dir of (process.env.PATH || '').split(isWin ? ';' : ':')) {
      const cleaned = dir?.trim().replace(/"/g, '');
      if (!cleaned || !isAbsolute(cleaned)) continue;
      // Windows npm layout: <prefix>/node_modules + shims in <prefix>; POSIX: <prefix>/lib/node_modules + bins in <prefix>/bin.
      const candidates = isWin
        ? [join(cleaned, 'node_modules')]
        : [join(cleaned, 'node_modules'), join(cleaned, '..', 'lib', 'node_modules')];
      for (const modulesDir of candidates) {
        const pkgDir = join(modulesDir, ...QWEN_CLI_PACKAGE.split('/'));
        const manifest = join(pkgDir, 'package.json');
        try {
          await access(manifest);
          const pkg = JSON.parse(await readFile(manifest, 'utf8'));
          const bin = typeof pkg.bin === 'string' ? pkg.bin
            : pkg.bin && typeof pkg.bin === 'object' ? (pkg.bin.qianwen ?? pkg.bin[QWEN_CLI_PACKAGE] ?? Object.values(pkg.bin)[0])
            : null;
          if (typeof bin !== 'string') continue;
          const entry = isAbsolute(bin) ? bin : join(pkgDir, bin.replace(/^\.\//, ''));
          await access(entry);
          qwenCliEntry = entry;
          break;
        } catch {}
      }
      if (qwenCliEntry) break;
    }
    return qwenCliEntry;
  }

  function execNode(entry, args) {
    return new Promise((resolve) => {
      execFile(process.execPath, [entry, ...args], {
        timeout: CLI_TIMEOUT_MS,
        maxBuffer: CLI_MAX_BUFFER,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      }, (error, stdout, stderr) => {
        resolve({ error, stdout: String(stdout ?? ''), stderr: String(stderr ?? '') });
      });
    });
  }

  function pickNumber(source, keys) {
    for (const key of keys) {
      const value = source?.[key];
      if (typeof value === 'number' && Number.isFinite(value)) return value;
    }
    return null;
  }

  function normalizeEpoch(value) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value < 1e12 ? value * 1000 : value;
    }
    if (typeof value === 'string' && value) {
      const parsed = Date.parse(value);
      if (Number.isFinite(parsed)) return parsed;
    }
    return null;
  }

  async function refreshQwen() {
    if (!config.qwenEnabled) { state.qwen = null; return false; }
    const { key: credential } = await resolveProviderCredential('qwen');
    if (!credential) { state.qwen = null; return false; }
    if (!state.qwen) state.qwen = { error: null };
    const entry = await findQwenCli();
    if (!entry) {
      state.qwen = { ...state.qwen, error: 'cli-missing', credits: null, expiresAt: null };
      return false;
    }
    const { error, stdout, stderr } = await execNode(entry, ['usage', 'summary', '--format', 'json']);
    let body = null;
    for (const text of [stdout, stderr]) {
      if (!text) continue;
      try { const parsed = JSON.parse(text); if (parsed && typeof parsed === 'object') { body = parsed; break; } } catch {}
    }
    if (body?.error?.code === 'AUTH_REQUIRED' || body?.error?.code === 'EAUTH' || body?.error?.code === 'TOKEN_EXPIRED') {
      state.qwen = { ...state.qwen, error: 'auth', credits: null, expiresAt: null, seats: [] };
      return false;
    }
    if (!body || !body?.token_plan) {
      state.qwen = { ...state.qwen, error: 'query-failed', credits: null, expiresAt: null, seats: [] };
      return false;
    }
    const plan = body?.token_plan ?? body?.tokenPlan ?? null;
    const total = pickNumber(plan, ['totalCredits', 'total_credits', 'total', 'credits']);
    const remaining = pickNumber(plan, ['remainingCredits', 'remaining_credits', 'remaining']);
    const addOn = pickNumber(plan, ['addonCredits', 'addon_credits', 'addOn', 'addon', 'extraCredits', 'extra_credits']);
    let usedRatio = pickNumber(plan, ['usedPct', 'used_pct', 'usedPercentage', 'used_percentage', 'percentage', 'usedRatio', 'used_ratio']);
    if (usedRatio != null && usedRatio <= 1) usedRatio *= 100;
    let remainingPct = null;
    if (total != null && remaining != null && total > 0) {
      remainingPct = Math.max(0, Math.min(100, (remaining / total) * 100));
    } else if (usedRatio != null) {
      remainingPct = Math.max(0, Math.min(100, 100 - usedRatio));
    }
    const expiresAt = normalizeEpoch(plan?.resetDate ?? plan?.reset_date ?? plan?.endTime ?? plan?.end_time)
      ?? normalizeEpoch(body?.subscription?.endTime);
    let seats = [];
    try { seats = await refreshQwenSeats(entry); } catch { seats = []; }
    state.qwen = {
      error: null,
      credits: total != null || remaining != null ? { total, remaining, addOn } : null,
      remainingPct,
      expiresAt,
      seats,
    };
    return true;
  }

  /** Per-seat credits of a team Token Plan: `subscription tokenplan seats`. */
  async function refreshQwenSeats(entry) {
    const { stdout, stderr } = await execNode(entry, ['subscription', 'tokenplan', 'seats', '--format', 'json']);
    let body = null;
    for (const text of [stdout, stderr]) {
      if (!text) continue;
      try { const parsed = JSON.parse(text); if (parsed && typeof parsed === 'object') { body = parsed; break; } } catch {}
    }
    if (!Array.isArray(body?.items)) return [];
    const seats = [];
    for (const item of body.items) {
      if (item?.status !== 'NORMAL' || !item?.memberId) continue;
      const seatTotal = Number(item?.cycle?.totalValue);
      const seatRemaining = Number(item?.cycle?.surplusValue);
      if (!Number.isFinite(seatTotal) || seatTotal <= 0) continue;
      seats.push({
        seat: String(item.memberId).slice(-6),
        total: seatTotal,
        remaining: Number.isFinite(seatRemaining) ? seatRemaining : null,
        expiresAt: normalizeEpoch(item?.cycle?.endTime),
      });
    }
    return seats;
  }

  async function performRefresh() {
    const freshProviders = new Set();
    const tasks = [];
    const track = (provider, promise, onError) => {
      tasks.push(promise.then((fresh) => {
        if (fresh) freshProviders.add(provider);
      }, (error) => {
        onError(error);
      }));
    };
    track('zhipu', refreshZhipu(), (error) => {
      if (state.zhipu) state.zhipu.error = String(error?.message || error);
    });
    track('deepseek', refreshDeepSeek(), (error) => {
      if (state.deepseek) state.deepseek.error = String(error?.message || error);
    });
    track('qwen', refreshQwen(), () => {
      if (state.qwen && typeof state.qwen.error === 'string') state.qwen.error = 'query-failed';
    });
    track('moma', refreshMoma(), (error) => {
      if (state.moma) state.moma.error = String(error?.message || error);
    });
    await Promise.all(tasks);
    state.fetchedAt = Date.now();
    scheduleNotificationCheck(freshProviders, notificationSnapshot(freshProviders));
  }

  function startRefresh() {
    lastAttempt = Date.now();
    inflight = performRefresh().finally(() => {
      inflight = null;
    });
    return inflight;
  }

  function refresh(force = false) {
    const now = Date.now();
    if (!force && inflight) return inflight;
    if (!force && now - lastAttempt < 60000) return null;
    if (inflight) {
      if (!queuedInflight) {
        queuedInflight = inflight.catch(() => {}).then(() => {
          queuedInflight = null;
          return startRefresh();
        });
      }
      return queuedInflight;
    }
    return startRefresh();
  }

  ctx.effect(() => {
    let timer = null;
    let disposed = false;
    const schedule = () => {
      if (disposed) return;
      if (timer) clearTimeout(timer);
      const minutes = Math.max(1, Number(config.refreshMinutes) || 5);
      timer = setTimeout(() => {
        timer = null;
        void refresh(true).finally(schedule);
      }, minutes * 60000);
    };
    const off = ctx.on('settings/document-updated', (namespace) => {
      if (String(namespace) === SETTINGS_NAMESPACE) schedule();
    });
    schedule();
    void refresh(true);
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      if (typeof off === 'function') off();
    };
  }, 'dsh-usage: refresh timer');

  ctx.effect(() => {
    let timer = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        void refresh(true);
      }, 300);
    };
    const offReference = ctx.on('credentials/reference-updated', scheduleRefresh);
    const offRecord = ctx.on('credentials/record-updated', scheduleRefresh);
    const offSettings = ctx.on('settings/document-updated', (namespace) => {
      const name = String(namespace || '');
      if (MODEL_SETTINGS_NAMESPACES.has(name) || name.startsWith('llm-')) scheduleRefresh();
    });
    return () => {
      if (timer) clearTimeout(timer);
      if (typeof offReference === 'function') offReference();
      if (typeof offRecord === 'function') offRecord();
      if (typeof offSettings === 'function') offSettings();
    };
  }, 'dsh-usage: credential refresh');

  /** Qwen CLI device-flow login driven from the popup: init → user authorizes in browser → background poll completes. */
  let qwenLogin = null;
  let qwenLoginChild = null;

  async function startQwenLogin() {
    if (qwenLogin?.status === 'pending' && Date.now() < qwenLogin.expiresAt - 5000) return qwenLogin;
    if (qwenLoginChild) { try { qwenLoginChild.kill(); } catch {} qwenLoginChild = null; }
    const entry = await findQwenCli();
    if (!entry) {
      qwenLogin = { status: 'failed', message: 'cli-missing', url: null, expiresAt: 0 };
      return qwenLogin;
    }
    const { stdout: initOut, stderr: initErr } = await execNode(entry, ['auth', 'login', '--init-only', '--format', 'json']);
    let body = null;
    for (const text of [initOut, initErr]) {
      if (!text) continue;
      try { const parsed = JSON.parse(text); if (parsed && typeof parsed === 'object') { body = parsed; break; } } catch {}
    }
    const events = Array.isArray(body?.events) ? body.events : [];
    const already = events.find((e) => e?.event === 'already_authenticated');
    if (already) {
      qwenLogin = { status: 'ok', url: null, expiresAt: 0 };
      void refresh(true);
      return qwenLogin;
    }
    const code = events.find((e) => e?.event === 'device_code' && typeof e.verification_url === 'string');
    if (!code) {
      qwenLogin = { status: 'failed', message: 'init-failed', url: null, expiresAt: 0 };
      return qwenLogin;
    }
    const ttlSeconds = Number(code.expires_in_seconds) > 0 ? Number(code.expires_in_seconds) : 300;
    qwenLogin = {
      status: 'pending',
      url: code.verification_url,
      startedAt: Date.now(),
      expiresAt: Date.now() + ttlSeconds * 1000,
    };
    const child = spawn(process.execPath,
      [entry, 'auth', 'login', '--complete', '--timeout', String(Math.max(60, ttlSeconds - 10)), '--format', 'json'],
      { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    qwenLoginChild = child;
    child.on('error', () => { qwenLoginChild = null; });
    child.on('exit', (exitCode) => {
      qwenLoginChild = null;
      if (!qwenLogin || qwenLogin.status !== 'pending') return;
      if (exitCode === 0) {
        qwenLogin = { status: 'ok', url: null, expiresAt: 0 };
        void refresh(true);
      } else if (Date.now() >= qwenLogin.expiresAt) {
        qwenLogin = { status: 'expired', url: null, expiresAt: 0 };
      } else {
        qwenLogin = { status: 'failed', message: 'complete-failed', url: null, expiresAt: 0 };
      }
    });
    return qwenLogin;
  }

  ctx.effect(() => {
    const disposeRoute = ctx.webServer.register({
      kind: 'exact',
      path: '/dsh-usage/qwen-login',
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          res.writeHead(405, { 'content-type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ error: 'method-not-allowed' }));
          return;
        }
        try { await startQwenLogin(); } catch (error) {
          qwenLogin = { status: 'failed', message: String(error?.message || error), url: null, expiresAt: 0 };
        }
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        res.end(JSON.stringify(qwenLogin ?? { status: 'failed', message: 'unknown' }));
      },
    });
    const disposeChild = () => { if (qwenLoginChild) { try { qwenLoginChild.kill(); } catch {} } };
    return () => { disposeRoute(); disposeChild(); };
  }, 'dsh-usage: qwen login route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-usage/provider-credentials',
    handler: async (req, res) => {
      const status = await collectProviderCredentialStatus();
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify(status));
    },
  }), 'dsh-usage: provider credentials route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-usage/email-test',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST', 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'method-not-allowed' }));
        return;
      }
      const now = Date.now();
      if (now - lastEmailTestAt < 30000) {
        res.writeHead(429, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        res.end(JSON.stringify({ ok: false, error: '请稍后再试发送测试邮件' }));
        return;
      }
      const emailContext = await readEmailContext();
      if (emailContext.problem) {
        res.writeHead(400, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        res.end(JSON.stringify({ ok: false, error: emailContext.problem }));
        return;
      }
      lastEmailTestAt = now;
      try {
        const message = composeTestEmail();
        const sent = await sendSmtpMail({
          smtp: emailContext.smtp,
          password: emailContext.password,
          subject: message.subject,
          text: message.text,
        });
        if (sent.accepted > 0) {
          res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
          res.end(JSON.stringify({ ok: true, accepted: sent.accepted, rejected: sent.rejected }));
        } else {
          res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
          res.end(JSON.stringify({ ok: false, error: 'SMTP 服务器没有接受任何收件人' }));
        }
      } catch (error) {
        res.writeHead(502, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
        res.end(JSON.stringify({ ok: false, error: sanitizeMailError(error, [emailContext.password]) }));
      }
    },
  }), 'dsh-usage: email test route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-usage/quota',
    handler: async (req, res) => {
      try {
        const url = new URL(req.url, 'http://localhost');
        if (url.searchParams.get('refresh') === '1') await refresh(true);
        else if (!state.fetchedAt) await refresh(true);
      } catch {}
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      res.end(JSON.stringify({
        zhipu: state.zhipu ? { ...state.zhipu } : null,
        deepseek: state.deepseek ? { ...state.deepseek } : null,
        qwen: state.qwen ? { ...state.qwen } : null,
        moma: state.moma ? { ...state.moma } : null,
        qwenLogin,
        fetchedAt: state.fetchedAt,
        thresholds: { warnRemainingPct: config.warnRemainingPct },
      }));
    },
  }), 'dsh-usage: quota route');

}
