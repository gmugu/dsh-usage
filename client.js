window.__ModuleLoader__.load({
  id: 'dsh-usage',
  factory(require) {
    const React = require('react');
    // The frame renders `shell.overlay` inside `.overlayLayer { z-index: 20 }`, a stacking context
    // that also caps every child: on a narrow viewport the sidebar drawer (z-index 70/80) paints
    // above it no matter what z-index the dialog asks for. Portal the modal to <body> to escape.
    let ReactDOM = null;
    try { ReactDOM = require('react-dom'); } catch {}
    const h = React.createElement;

    const NS = 'dsh-usage';
    const PANEL_ID = 'dsh-usage';
    const SETTINGS_CONFIG_NAMESPACE = 'dsh-usage';
    const ZHIPU_ACCESS_KEY_REF = 'ZAI_CODING_CN_API_KEY';
    const DEEPSEEK_ACCESS_KEY_REF = 'DEEPSEEK_API_KEY';
    const QWEN_TOKEN_PLAN_KEY_REF = 'QWEN_TOKEN_PLAN_CN_API_KEY';
    const MOMA_ACCESS_KEY_REF = 'MOMA_ACCESS_KEY';
    const MOMA_SECRET_KEY_REF = 'MOMA_SECRET_KEY';
    const USAGE_SMTP_PASSWORD_REF = 'USAGE_SMTP_PASSWORD';
    const CREDENTIAL_REFS = Object.freeze([
      ZHIPU_ACCESS_KEY_REF, DEEPSEEK_ACCESS_KEY_REF, QWEN_TOKEN_PLAN_KEY_REF,
      MOMA_ACCESS_KEY_REF, MOMA_SECRET_KEY_REF, USAGE_SMTP_PASSWORD_REF,
    ]);
    const PROVIDER_BY_REF = Object.freeze({
      [ZHIPU_ACCESS_KEY_REF]: 'zhipu',
      [DEEPSEEK_ACCESS_KEY_REF]: 'deepseek',
      [QWEN_TOKEN_PLAN_KEY_REF]: 'qwen',
    });
    const DEFAULT_SETTINGS = Object.freeze({
      zhipuEnabled: true,
      zhipuType: 2,
      zhipuOrganization: '',
      zhipuProject: '',
      zhipuEndpoint: 'https://open.bigmodel.cn',
      deepseekEnabled: true,
      qwenEnabled: true,
      momaEnabled: true,
      refreshMinutes: 5,
      warnRemainingPct: 20,
      zhipuNotifyEnabled: false,
      zhipuNotifyThresholdPct: 20,
      deepseekNotifyEnabled: false,
      deepseekNotifyThreshold: 10,
      deepseekNotifyCurrency: 'CNY',
      qwenNotifyEnabled: false,
      qwenNotifyThresholdPct: 20,
      momaNotifyEnabled: false,
      momaNotifyThresholdPct: 20,
      smtpHost: '',
      smtpPort: 465,
      smtpSecurity: 'tls',
      smtpUsername: '',
      smtpFrom: '',
      smtpTo: '',
    });
    const ZHIPU_CONFIG_FIELDS = Object.freeze([
      'zhipuEnabled', 'zhipuType', 'zhipuOrganization', 'zhipuProject', 'zhipuEndpoint',
      'zhipuNotifyEnabled', 'zhipuNotifyThresholdPct',
    ]);
    const DEEPSEEK_CONFIG_FIELDS = Object.freeze([
      'deepseekEnabled', 'deepseekNotifyEnabled', 'deepseekNotifyThreshold', 'deepseekNotifyCurrency',
    ]);
    const QWEN_CONFIG_FIELDS = Object.freeze(['qwenEnabled', 'qwenNotifyEnabled', 'qwenNotifyThresholdPct']);
    const MOMA_CONFIG_FIELDS = Object.freeze(['momaEnabled', 'momaNotifyEnabled', 'momaNotifyThresholdPct']);
    const GENERAL_CONFIG_FIELDS = Object.freeze(['refreshMinutes', 'warnRemainingPct']);
    const EMAIL_CONFIG_FIELDS = Object.freeze([
      'smtpHost', 'smtpPort', 'smtpSecurity', 'smtpUsername', 'smtpFrom', 'smtpTo',
    ]);
    const SMTP_SECURITY_VALUES = Object.freeze(['tls', 'starttls', 'none']);
    function isModelSettingsNamespace(namespace) {
      const name = String(namespace || '');
      return name === 'models' || name.startsWith('llm-');
    }
    const CONFIG_FIELD_LABELS = Object.freeze({
      zhipuType: 'settingsZhipuTypeLabel',
      zhipuEndpoint: 'settingsZhipuEndpointLabel',
      refreshMinutes: 'settingsRefreshLabel',
      warnRemainingPct: 'settingsWarnLabel',
      zhipuNotifyThresholdPct: 'settingsQuotaNotifyThresholdLabel',
      qwenNotifyThresholdPct: 'settingsQuotaNotifyThresholdLabel',
      momaNotifyThresholdPct: 'settingsQuotaNotifyThresholdLabel',
      deepseekNotifyThreshold: 'settingsDeepseekNotifyThresholdLabel',
      deepseekNotifyCurrency: 'settingsDeepseekNotifyCurrencyLabel',
      smtpHost: 'settingsSmtpHostLabel',
      smtpPort: 'settingsSmtpPortLabel',
      smtpSecurity: 'settingsSmtpSecurityLabel',
      smtpUsername: 'settingsSmtpUsernameLabel',
      smtpFrom: 'settingsSmtpFromLabel',
      smtpTo: 'settingsSmtpToLabel',
    });
    function parseMailbox(value) {
      const text = String(value ?? '').trim();
      if (!text) return null;
      const angle = text.match(/<([^<>]+)>\s*$/);
      const address = (angle ? angle[1] : text).trim();
      return /^[^\s@<>]+@[^\s@<>]+$/.test(address) ? address : null;
    }
    function parseMailboxList(value) {
      return String(value ?? '').split(/[,;]+/).map((part) => part.trim()).filter(Boolean);
    }

    const zh = {
      panel: '用量统计',
      title: '用量统计',
      refresh: '刷新',
      refreshedJustNow: '刚刚更新',
      minutesAgoSuffix: ' 分钟前更新',
      loadFailed: '加载失败',
      retry: '重试',
      zhipu: '智谱 Code Plan',
      zhipuHoursPrefix: '',
      zhipuHoursSuffix: ' 小时剩余',
      zhipuWeek: '每周剩余',
      zhipuNotConfigured: '未配置：请在插件设置中填写 API Key 与组织/项目 ID',
      zhipuCreditsPrefix: '剩余 ',
      deepseek: 'DeepSeek 余额',
      deepseekNotConfigured: '未检测到已配置的 DeepSeek 凭据',
      granted: '赠送',
      toppedUp: '充值',
      resetAt: '重置',
      noData: '暂无数据',
      close: '关闭',
      settings: '设置',
      qwen: '千问 Token Plan',
      qwenCreditsPrefix: '剩余 ',
      qwenExpires: '订阅到期',
      qwenAddOn: '加量包剩余',
      qwenCliMissing: '未找到千问 CLI：npm install -g @qianwenai/qianwen-cli 并运行 qianwen login',
      qwenLogin: '千问 CLI 未登录：运行 qianwen login',
      qwenQueryFailed: '查询失败，稍后自动重试',
      qwenSeat: '席位',
      qwenOverallLabel: '总积分剩余',
      qwenLoginBtn: '登录',
      qwenWaiting: '等待浏览器授权，完成后此处自动更新',
      qwenOpenAuth: '打开授权页面',
      qwenLoginExpired: '登录会话已过期，请重新点击登录',
      qwenLoginFailed: '发起登录失败，请稍后重试',
      moma: '移动云 Token Plan',
      momaOverallLabel: '套餐剩余',
      momaRemainingLabel: '剩余',
      momaUsedLabel: '已用',
      momaExpires: '订阅到期',
      momaPlan: '套餐',
      momaApiKeys: 'API Key 用量',
      momaNoKeys: '暂无 API Key',
      momaUnnamed: '未命名',
      momaInactive: '已停用',
      momaTotalLabel: '总额',
      momaQueryFailed: '查询失败，稍后自动重试',
      momaCredentialsInvalid: '移动云凭据无效，请更新 AK/SK',
      momaMainAccountRequired: '需要主账号才能查询，请使用主账号的 AK/SK',
      momaUnitMt: 'MT',
      momaUnitTokens: 'Token',
      settingsDesc: '在这里配置各供应商的 API Key、套餐参数、邮件通知与刷新设置。',
      settingsGeneral: '通用',
      settingsRefreshLabel: '后台刷新间隔（分钟）',
      settingsWarnLabel: '进度条低额度变色阈值（%）',
      settingsZhipuToggleLabel: '启用智谱 Code Plan',
      settingsZhipuTypeLabel: '套餐类型',
      settingsZhipuTypePersonal: '个人',
      settingsZhipuTypeTeam: '团队',
      settingsZhipuOrganizationLabel: '组织 ID',
      settingsZhipuProjectLabel: '项目 ID',
      settingsZhipuEndpointLabel: '站点地址',
      settingsZhipuOrganizationPlaceholder: '如 org-xxxx',
      settingsZhipuProjectPlaceholder: '如 proj-xxxx',
      settingsZhipuApiKeyLabel: '智谱 API Key',
      settingsDeepSeekApiKeyLabel: 'DeepSeek API Key',
      settingsZhipuKeyPlaceholder: '输入智谱 API Key',
      settingsZhipuHint: '团队套餐需要组织 ID 与项目 ID（可从智谱 Coding Plan 页面请求头获取，见 README）。',
      settingsQuotaNotifyLabel: '额度邮件通知',
      settingsQuotaNotifyThresholdLabel: '通知阈值（剩余 %，0 仅耗尽）',
      settingsDeepseekNotifyLabel: 'DeepSeek 余额邮件通知',
      settingsDeepseekNotifyThresholdLabel: '余额通知阈值',
      settingsDeepseekNotifyCurrencyLabel: '余额币种',
      settingsEmailTitle: '邮件通知',
      settingsSmtpHostLabel: 'SMTP 主机',
      settingsSmtpHostPlaceholder: '如 smtp.qq.com',
      settingsSmtpPortLabel: 'SMTP 端口',
      settingsSmtpSecurityLabel: 'SMTP 加密方式',
      settingsSmtpSecurityTls: 'TLS/SSL（通常 465）',
      settingsSmtpSecurityStarttls: 'STARTTLS（通常 587）',
      settingsSmtpSecurityNone: '无加密（通常 25）',
      settingsSmtpUsernameLabel: 'SMTP 用户名',
      settingsSmtpUsernamePlaceholder: '通常为邮箱地址；不认证中继可留空',
      settingsSmtpUsernameRequired: '已配置 SMTP 密码，请同时填写 SMTP 用户名（不认证中继请清除密码）。',
      settingsSmtpPasswordLabel: 'SMTP 密码/授权码',
      settingsSmtpPasswordPlaceholder: '输入 SMTP 密码或授权码',
      settingsSmtpFromLabel: '发件人',
      settingsSmtpFromPlaceholder: '如 DSH 用量 <name@example.com>',
      settingsSmtpToLabel: '收件人（多个地址用逗号或分号分隔）',
      settingsSmtpToPlaceholder: '如 name@example.com',
      settingsEmailHint: '测试邮件使用已保存的配置；各套餐的通知开关位于对应套餐卡片内，阈值 0 表示只通知耗尽。',
      settingsEmailTest: '发送测试邮件',
      settingsEmailTesting: '发送中…',
      settingsEmailTestSent: '测试邮件已发送',
      settingsEmailTestFailed: '测试邮件发送失败',
      settingsEmailSaveFirst: '请先保存配置和凭据，再发送测试邮件',
      settingsEmailPlanWarning: '有套餐已开启邮件通知，但 SMTP 配置不完整，暂时不会发送邮件。',
      settingsDeepSeekToggleLabel: '启用 DeepSeek 余额',
      settingsDeepSeekKeyPlaceholder: '输入 DeepSeek API Key',
      settingsQwenToggleLabel: '启用千问 Token Plan',
      settingsMomaToggleLabel: '启用移动云 Token Plan',
      settingsQwenCredentialLabel: '千问凭据',
      settingsQwenCredentialPlaceholder: '输入千问模型 API Key',
      settingsQwenHint: '用量数据来自官方千问 CLI 登录态；实际查询需在用量面板登录千问 CLI（qianwen login）。',
      settingsSave: '保存',
      settingsSaving: '保存中…',
      settingsSaved: '已保存',
      settingsSaveFailed: '保存失败',
      settingsPartial: '部分完成，请检查状态后重试',
      settingsNoChanges: '没有需要保存的修改',
      settingsInvalidValue: '请检查“{field}”的值',
      settingsClear: '清除本机凭据',
      settingsClearing: '清除中…',
      settingsCleared: '已清除本机凭据',
      settingsClearFailed: '清除失败',
      settingsCredentialLoadFailed: '读取凭据状态失败',
      settingsConfigured: '已配置',
      settingsConfiguredEnv: '已配置（含环境变量来源）',
      settingsNotConfigured: '未配置',
      settingsLoading: '读取凭据状态…',
      settingsKeepConfigured: '已配置，留空保持不变',
      settingsNeedBoth: '请同时填写 AccessKey ID 和 AccessKey Secret',
      settingsLoadingConfig: '读取配置…',
      settingsConfigUnavailable: '配置表单不可用',
      settingsSaveFor: '保存{provider}',
      settingsClearFor: '清除{provider}的本机凭据',
      settingsUsingModelKey: '使用模型配置的 Key',
      settingsUsingModelKeyDetail: '使用模型配置的 Key（{provider}）',
      settingsModelKeyPlaceholder: '使用模型配置的 Key，可留空',
      momaAccessKeyLabel: 'AccessKey ID',
      momaAccessKeyPlaceholder: '输入移动云 AccessKey ID',
      momaSecretKeyLabel: 'AccessKey Secret',
      momaSecretKeyPlaceholder: '输入移动云 AccessKey Secret',
      momaSettingsHint: '在移动云控制台创建 AccessKey ID / Secret 后填写。保存后会自动查询账号下全部团队版实例。移动云部分团队版接口要求主账号；如果提示权限不足，请使用主账号 AK/SK。',
    };
    const en = {
      panel: 'Usage',
      title: 'Usage',
      refresh: 'Refresh',
      refreshedJustNow: 'Updated just now',
      minutesAgoSuffix: 'm ago',
      loadFailed: 'Load failed',
      retry: 'Retry',
      zhipu: 'GLM Code Plan',
      zhipuHoursPrefix: '',
      zhipuHoursSuffix: 'h remaining',
      zhipuWeek: 'Weekly remaining',
      zhipuNotConfigured: 'Not configured: set the API key and organization/project ID in plugin settings',
      zhipuCreditsPrefix: 'credits left: ',
      deepseek: 'DeepSeek balance',
      deepseekNotConfigured: 'No configured DeepSeek credential found',
      granted: 'granted',
      toppedUp: 'topped up',
      resetAt: 'resets',
      noData: 'No data yet',
      close: 'Close',
      settings: 'Settings',
      qwen: 'Qwen Token Plan',
      qwenCreditsPrefix: 'credits left: ',
      qwenExpires: 'expires',
      qwenAddOn: 'add-on remaining',
      qwenCliMissing: 'Qwen CLI not found: npm install -g @qianwenai/qianwen-cli, then qianwen login',
      qwenLogin: 'Qwen CLI not logged in: run qianwen login',
      qwenQueryFailed: 'Query failed; will retry',
      qwenSeat: 'Seat',
      qwenOverallLabel: 'Total credits remaining',
      qwenLoginBtn: 'Log in',
      qwenWaiting: 'Waiting for browser authorization; this updates automatically',
      qwenOpenAuth: 'Open authorization page',
      qwenLoginExpired: 'Login session expired; click log in again',
      qwenLoginFailed: 'Failed to start login; try again later',
      moma: 'China Mobile Token Plan',
      momaOverallLabel: 'Plan remaining',
      momaRemainingLabel: 'remaining',
      momaUsedLabel: 'used',
      momaExpires: 'Subscription expires',
      momaPlan: 'Plan',
      momaApiKeys: 'API Key usage',
      momaNoKeys: 'No API keys',
      momaUnnamed: 'Unnamed',
      momaInactive: 'inactive',
      momaTotalLabel: 'total',
      momaQueryFailed: 'Query failed; will retry',
      momaCredentialsInvalid: 'Invalid China Mobile credentials; update the AK/SK',
      momaMainAccountRequired: 'Main-account access required; use the main account AK/SK',
      momaUnitMt: 'MT',
      momaUnitTokens: 'tokens',
      settingsDesc: 'Configure provider API keys, plan parameters, email notifications, and refresh settings here.',
      settingsGeneral: 'General',
      settingsRefreshLabel: 'Background refresh interval (minutes)',
      settingsWarnLabel: 'Progress-bar low-quota warning threshold (%)',
      settingsZhipuToggleLabel: 'Enable GLM Code Plan',
      settingsZhipuTypeLabel: 'Plan type',
      settingsZhipuTypePersonal: 'Personal',
      settingsZhipuTypeTeam: 'Team',
      settingsZhipuOrganizationLabel: 'Organization ID',
      settingsZhipuProjectLabel: 'Project ID',
      settingsZhipuEndpointLabel: 'Endpoint',
      settingsZhipuOrganizationPlaceholder: 'e.g. org-xxxx',
      settingsZhipuProjectPlaceholder: 'e.g. proj-xxxx',
      settingsZhipuApiKeyLabel: 'GLM API Key',
      settingsDeepSeekApiKeyLabel: 'DeepSeek API Key',
      settingsZhipuKeyPlaceholder: 'Enter the GLM API Key',
      settingsZhipuHint: 'Team plans require the organization and project IDs (copy them from the Coding Plan request headers; see the README).',
      settingsQuotaNotifyLabel: 'Email me about quota',
      settingsQuotaNotifyThresholdLabel: 'Notify threshold (remaining %; 0 = exhausted only)',
      settingsDeepseekNotifyLabel: 'Email me about DeepSeek balance',
      settingsDeepseekNotifyThresholdLabel: 'Balance notify threshold',
      settingsDeepseekNotifyCurrencyLabel: 'Balance currency',
      settingsEmailTitle: 'Email notifications',
      settingsSmtpHostLabel: 'SMTP host',
      settingsSmtpHostPlaceholder: 'e.g. smtp.qq.com',
      settingsSmtpPortLabel: 'SMTP port',
      settingsSmtpSecurityLabel: 'SMTP security',
      settingsSmtpSecurityTls: 'TLS/SSL (usually 465)',
      settingsSmtpSecurityStarttls: 'STARTTLS (usually 587)',
      settingsSmtpSecurityNone: 'No encryption (usually 25)',
      settingsSmtpUsernameLabel: 'SMTP username',
      settingsSmtpUsernamePlaceholder: 'Usually the email address; leave blank for an unauthenticated relay',
      settingsSmtpUsernameRequired: 'An SMTP password is configured; also enter an SMTP username (clear the password for an unauthenticated relay).',
      settingsSmtpPasswordLabel: 'SMTP password / app password',
      settingsSmtpPasswordPlaceholder: 'Enter the SMTP password or app password',
      settingsSmtpFromLabel: 'From',
      settingsSmtpFromPlaceholder: 'e.g. DSH usage <name@example.com>',
      settingsSmtpToLabel: 'To (separate multiple addresses with commas or semicolons)',
      settingsSmtpToPlaceholder: 'e.g. name@example.com',
      settingsEmailHint: 'Test messages use saved settings; each plan’s notification switch is inside its card, and threshold 0 means notify only when exhausted.',
      settingsEmailTest: 'Send test email',
      settingsEmailTesting: 'Sending…',
      settingsEmailTestSent: 'Test email sent',
      settingsEmailTestFailed: 'Test email failed',
      settingsEmailSaveFirst: 'Save the configuration and credentials before sending a test email',
      settingsEmailPlanWarning: 'Some plans have email notifications enabled, but SMTP is incomplete, so no mail will be sent yet.',
      settingsDeepSeekToggleLabel: 'Enable DeepSeek balance',
      settingsDeepSeekKeyPlaceholder: 'Enter the DeepSeek API key',
      settingsQwenToggleLabel: 'Enable Qwen Token Plan',
      settingsMomaToggleLabel: 'Enable China Mobile Token Plan',
      settingsQwenCredentialLabel: 'Qwen credential',
      settingsQwenCredentialPlaceholder: 'Enter the Qwen model API key',
      settingsQwenHint: 'Usage comes from the official Qwen CLI login; run a Qwen CLI login (qianwen login) from the usage panel first.',
      settingsSave: 'Save',
      settingsSaving: 'Saving…',
      settingsSaved: 'Saved',
      settingsSaveFailed: 'Save failed',
      settingsPartial: 'Partially completed; check the status and try again',
      settingsNoChanges: 'No changes to save',
      settingsInvalidValue: 'Check the value of “{field}”',
      settingsClear: 'Clear stored credentials',
      settingsClearing: 'Clearing…',
      settingsCleared: 'Cleared stored credentials',
      settingsClearFailed: 'Clear failed',
      settingsCredentialLoadFailed: 'Could not read credential status',
      settingsConfigured: 'Configured',
      settingsConfiguredEnv: 'Configured (environment source included)',
      settingsNotConfigured: 'Not configured',
      settingsLoading: 'Reading credential status…',
      settingsKeepConfigured: 'Configured; leave blank to keep',
      settingsNeedBoth: 'Enter both AccessKey ID and AccessKey Secret',
      settingsLoadingConfig: 'Loading configuration…',
      settingsConfigUnavailable: 'Configuration form is unavailable',
      settingsSaveFor: 'Save {provider}',
      settingsClearFor: 'Clear {provider} stored credentials',
      settingsUsingModelKey: 'Using the model-configured key',
      settingsUsingModelKeyDetail: 'Using the model-configured key ({provider})',
      settingsModelKeyPlaceholder: 'Model-configured key in use; leave blank',
      momaAccessKeyLabel: 'AccessKey ID',
      momaAccessKeyPlaceholder: 'Enter the China Mobile AccessKey ID',
      momaSecretKeyLabel: 'AccessKey Secret',
      momaSecretKeyPlaceholder: 'Enter the China Mobile AccessKey Secret',
      momaSettingsHint: 'Create an AccessKey ID and Secret in the China Mobile console, then enter them here. All team instances on the account are queried automatically. Some China Mobile team endpoints require a main-account AK/SK; use one if permission is denied.',
    };

    const CSS = `
.dshu-entry { box-sizing: border-box; border-radius: var(--dsw-radius-md); cursor: pointer; width: auto; min-width: 0;
  height: 30px; color: var(--dsw-alias-label-secondary); background: 0 0; border: none; flex: 1; align-items: center;
  gap: 7px; margin: 0; padding: 0 8px; font-family: inherit; font-size: 12px; line-height: 18px; display: flex; overflow: hidden; }
.dshu-entry:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dshu-entry-label { white-space: nowrap; overflow: hidden; }
.dshu-overlay { z-index: 1000000; justify-content: center; align-items: center; display: flex; position: fixed; inset: 0; }
.dshu-mask { position: absolute; inset: 0; background: var(--dsw-alias-bg-mask-1, var(--dsw-alias-bg-base)); backdrop-filter: var(--dsw-mask-blur); opacity: 0.9; }
/* Opaque panel: the menu-fill token is a translucent surface (e.g. #f8f9faf0), so paint the raised
   layer over the base colour instead of reusing it. */
.dshu-dialog { position: relative; z-index: 1; width: min(92vw, 620px); max-height: 90vh; overflow: auto; box-sizing: border-box;
  background-color: var(--dsw-alias-bg-base);
  background-image: linear-gradient(var(--dsw-alias-bg-layer-1), var(--dsw-alias-bg-layer-1));
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 14px; padding: 18px 18px 20px; }
.dshu-header { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.dshu-title { font-size: 15px; font-weight: 600; color: var(--dsw-alias-label-primary); margin: 0; }
.dshu-updated { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dshu-refresh { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: var(--dsw-radius-md, 8px); padding: 6px 12px;
  font-size: 13px; cursor: pointer; min-height: 32px; font-family: inherit; }
.dshu-refresh:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dshu-refresh:disabled { opacity: 0.6; cursor: default; }
.dshu-refresh.push { margin-left: auto; }
.dshu-close { border: 0; background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;
  border-radius: var(--dsw-radius-md, 8px); width: 32px; height: 32px; flex: none; display: inline-flex; align-items: center; justify-content: center; padding: 0; }
.dshu-close:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dshu-launcher { align-items: center; gap: 6px; width: 100%; display: flex; }
.dshu-launcher.rail { flex-direction: column; gap: 10px; }
.dshu-launcher .dshu-entry { height: 42px; font-size: 14px; line-height: 22px; padding: 0 10px 0 8px; gap: 8px; }
.dshu-launcher.rail .dshu-entry { height: 36px; width: 36px; padding: 0; justify-content: center; }
.dshu-entry.dshu-usage-mini { flex: none; width: 32px; height: 32px; padding: 0; justify-content: center; color: var(--dsw-alias-label-secondary); }
.dshu-entry.dshu-usage-mini:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dshu-masonry { display: flex; align-items: flex-start; gap: 12px; }
.dshu-masonry-measuring { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; align-items: start; }
.dshu-masonry-column { display: flex; flex: 1 1 0; flex-direction: column; gap: 12px; min-width: 0; }
.dshu-masonry-item { min-width: 0; }
.dshu-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 16px; min-width: 0; }
.dshu-card-name { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--dsw-alias-label-secondary); margin-bottom: 10px; }
.dshu-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--dshu-level, var(--dsw-alias-state-idle-primary)); flex: none; }
.dshu-windows { display: flex; flex-direction: column; gap: 14px; }
.dshu-window-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.dshu-window-label { font-size: 13px; color: var(--dsw-alias-label-secondary); }
.dshu-pct { font-size: 24px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dshu-reset { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-left: auto; }
.dshu-bar { height: 6px; border-radius: 3px; background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2)); overflow: hidden; margin-top: 8px; }
.dshu-bar-fill { height: 100%; border-radius: 3px; background: var(--dshu-level, var(--dsw-alias-state-idle-primary)); transition: width .3s ease; }
.dshu-credits { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-top: 6px; }
.dshu-seat-pct { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dshu-seat-credits { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-left: auto; }
.dshu-balance { font-size: 22px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.dshu-balance-sub { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-top: 4px; }
.dshu-moma-plans { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dshu-plan { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.dshu-plan + .dshu-plan { padding-top: 12px; border-top: 1px solid var(--dsw-alias-border-l1); }
.dshu-plan-label { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-bottom: -6px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dshu-moma-keys { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.dshu-moma-keys-title { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dshu-moma-no-keys { font-size: 12px; }
.dshu-moma-key { display: flex; flex-direction: column; min-width: 0; }
.dshu-moma-key-head { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.dshu-moma-key-name { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; min-width: 0; }
.dshu-moma-key-used { font-size: 12px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  margin-left: auto; white-space: nowrap; }
.dshu-settings { display: flex; flex-direction: column; gap: 16px; padding: 8px 0; max-width: 680px; }
.dshu-settings-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dshu-settings-desc { margin: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary); }
.dshu-settings .dshu-card { padding: 12px 16px; border: 0.5px solid
  var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-xl, 12px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); }
.dshu-settings-status { display: flex; align-items: center; gap: 6px; font-size: 12px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); margin-bottom: 4px; }
.dshu-settings-status.error { color: var(--dsw-alias-state-error-primary); }
.dshu-settings-retry { border: 0; background: transparent; color: var(--dsw-alias-state-business-primary);
  cursor: pointer; font-family: inherit; font-size: 12px; padding: 0; }
.dshu-settings-retry:hover { text-decoration: underline; }
.dshu-settings-field { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; }
.dshu-settings-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dshu-input { width: 100%; height: 32px; box-sizing: border-box; border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md, 8px); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); padding: 0 8px; font-family: inherit; font-size: 14px; line-height: 22px; }
.dshu-input::placeholder { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dshu-input:focus { border-color: var(--dsw-alias-state-business-primary); outline: none; }
.dshu-input:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid
  var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dshu-input:disabled { opacity: 0.6; }
.dshu-select { padding-right: 26px; }
@media (pointer: coarse) { .dshu-input { font-size: 16px; } }
.dshu-settings-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
.dshu-settings .dshu-refresh { font-size: 14px; min-height: 36px; padding: 0 14px; }
.dshu-settings .dshu-settings-save { background: var(--dsw-alias-button-primary-fill);
  color: var(--dsw-alias-label-primary-foreground); border-color: transparent; }
.dshu-settings .dshu-settings-save:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.dshu-settings .dshu-refresh:focus-visible, .dshu-settings-retry:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid
    var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dshu-settings-card-name { margin: 0 0 10px; font-size: 14px; line-height: 22px; font-weight: 500;
  color: var(--dsw-alias-label-primary); }
.dshu-settings-card-heading { margin: 0; }
.dshu-settings-card-body { margin-top: 10px; }
.dshu-settings-card-body[hidden] { display: none; }
.dshu-settings-disclosure { display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
  margin: 0; padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit;
  font: inherit; text-align: left; cursor: pointer; }
.dshu-settings-disclosure:hover { color: var(--dsw-alias-label-primary); }
.dshu-settings-disclosure:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid
  var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dshu-settings-chevron { margin-left: auto; font-size: 12px; line-height: 1; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  transition: transform .15s ease; }
.dshu-settings-disclosure[aria-expanded="true"] .dshu-settings-chevron { transform: rotate(90deg); }
.dshu-settings-message { margin-top: 10px; font-size: 12px; line-height: 1.5; word-break: break-word; }
.dshu-settings-message.error { color: var(--dsw-alias-state-error-primary); }
.dshu-settings-message.ok { color: var(--dsw-alias-state-success-primary); }
.dshu-settings-message.info { color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dshu-settings-toggle { display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin-top: 12px; font-size: 13px; color: var(--dsw-alias-label-primary); }
.dshu-settings-toggle input[type="checkbox"] { width: 16px; height: 16px; flex: none;
  accent-color: var(--dsw-alias-state-business-primary); }
.dshu-settings-hint { margin: 14px 0 0; font-size: 12px; line-height: 18px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dshu-muted { font-size: 13px; color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary)); }
.dshu-error { font-size: 12px; color: var(--dsw-alias-state-error-primary); margin-top: 8px; word-break: break-all; }
@media (max-width: 640px) {
  .dshu-dialog { width: 96vw; max-height: 92vh; }
  .dshu-pct { font-size: 22px; }
}
`;

    const popupStore = {
      open: false,
      listeners: new Set(),
      set(v) { this.open = v; this.listeners.forEach((f) => f()); },
    };
    function usePopupOpen() {
      const [open, setOpen] = React.useState(popupStore.open);
      React.useEffect(() => {
        const f = () => setOpen(popupStore.open);
        popupStore.listeners.add(f);
        return () => { popupStore.listeners.delete(f); };
      }, []);
      return open;
    }

    function levelVar(remainingPct, warnPct) {
      if (remainingPct == null) return undefined;
      if (remainingPct < warnPct) return 'var(--dsw-alias-state-error-primary)';
      if (remainingPct < 50) return 'var(--dsw-alias-state-warn-primary)';
      return 'var(--dsw-alias-state-success-primary)';
    }

    function UsageIcon(props) {
      const size = props?.size ?? 18;
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('path', { d: 'M21 12a9 9 0 1 0-9 9' }),
      h('path', { d: 'M12 12l5-3' }),
      h('circle', { cx: 12, cy: 12, r: 1.4, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M17 21a9 9 0 0 0 4-4' }),
      h('path', { d: 'M21 17.5v3.5h-3.5' }));
    }

    function SettingsUsageIcon({ size }) {
      return UsageIcon({ size: size ?? 16 });
    }

    function RefreshIcon({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }),
      h('path', { d: 'M21 3v6h-6' }));
    }

    function Bar({ remainingPct, warnPct }) {
      const pct = remainingPct == null ? 0 : Math.max(0, Math.min(100, remainingPct));
      return h('div', { className: 'dshu-bar', style: { '--dshu-level': levelVar(remainingPct, warnPct) } },
        h('div', { className: 'dshu-fill dshu-bar-fill', style: { width: pct + '%' } }));
    }

    function activeLocaleTag() {
      try {
        return localeHandle?.service?.getSnapshot?.().active || undefined;
      } catch {
        return undefined;
      }
    }

    function formatCompact(value, localeTag) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return null;
      const tag = localeTag || activeLocaleTag();
      try {
        return new Intl.NumberFormat(tag || undefined, {
          notation: 'compact', maximumFractionDigits: 2,
        }).format(value);
      } catch {
        return new Intl.NumberFormat(undefined, {
          notation: 'compact', maximumFractionDigits: 2,
        }).format(value);
      }
    }

    function formatReset(ms, localeTag) {
      if (!ms) return null;
      const tag = localeTag || activeLocaleTag();
      try {
        return new Intl.DateTimeFormat(tag || undefined, {
          month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
        }).format(new Date(ms));
      } catch {
        return new Date(ms).toLocaleString();
      }
    }

    function formatExpiry(ms, localeTag) {
      if (!ms) return null;
      const tag = localeTag || activeLocaleTag();
      const date = new Date(ms);
      try {
        return new Intl.DateTimeFormat(tag || undefined, {
          month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
        }).format(date);
      } catch {
        return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      }
    }

    function sameMasonryLayout(left, right) {
      if (!left || !right || left.length !== right.length) return false;
      for (let column = 0; column < left.length; column += 1) {
        if (left[column].length !== right[column].length) return false;
        for (let row = 0; row < left[column].length; row += 1) {
          if (left[column][row] !== right[column][row]) return false;
        }
      }
      return true;
    }

    function distributeMasonry(heights, columnCount, gap) {
      const count = heights.length;
      if (count === 0) return [];
      if (columnCount <= 1 || count === 1) {
        return [Array.from({ length: count }, (_, index) => index)];
      }
      // The usage dialog is at most two columns. Trying every partition is
      // tiny (four cards = eight masks) and minimizes the tallest column,
      // which is what actually decides whether the dialog needs to scroll.
      if (columnCount === 2 && count <= 12) {
        let best = null;
        const assignments = 1 << (count - 1);
        for (let mask = 0; mask < assignments; mask += 1) {
          const columns = [[0], []];
          const totals = [heights[0], 0];
          for (let index = 1; index < count; index += 1) {
            const target = mask & (1 << (index - 1)) ? 0 : 1;
            totals[target] += heights[index] + (columns[target].length > 0 ? gap : 0);
            columns[target].push(index);
          }
          if (columns[1].length === 0) continue;
          const maxHeight = Math.max(totals[0], totals[1]);
          const difference = Math.abs(totals[0] - totals[1]);
          const firstSecond = columns[1][0];
          if (!best
            || maxHeight < best.maxHeight - 1e-6
            || (Math.abs(maxHeight - best.maxHeight) <= 1e-6 && difference < best.difference - 1e-6)
            || (Math.abs(maxHeight - best.maxHeight) <= 1e-6
              && Math.abs(difference - best.difference) <= 1e-6
              && firstSecond < best.firstSecond)) {
            best = { columns, maxHeight, difference, firstSecond };
          }
        }
        if (best) return best.columns;
      }
      const columns = Array.from({ length: columnCount }, () => []);
      const totals = new Array(columnCount).fill(0);
      const order = heights.map((_, index) => index)
        .sort((left, right) => heights[right] - heights[left]);
      for (const index of order) {
        let target = 0;
        for (let column = 1; column < columnCount; column += 1) {
          if (totals[column] < totals[target]) target = column;
        }
        totals[target] += heights[index] + (columns[target].length > 0 ? gap : 0);
        columns[target].push(index);
      }
      for (const column of columns) column.sort((left, right) => left - right);
      return columns;
    }

    function masonryWidth(container) {
      const dialog = container.closest?.('.dshu-dialog');
      if (dialog) {
        try {
          const style = window.getComputedStyle(dialog);
          const width = dialog.offsetWidth
            - (Number.parseFloat(style.paddingLeft) || 0)
            - (Number.parseFloat(style.paddingRight) || 0)
            - (Number.parseFloat(style.borderLeftWidth) || 0)
            - (Number.parseFloat(style.borderRightWidth) || 0);
          if (width > 0) return width;
        } catch {}
      }
      return container.getBoundingClientRect().width;
    }

    function MasonryCards({ items }) {
      const containerRef = React.useRef(null);
      const itemRefs = React.useRef(new Map());
      const layoutRef = React.useRef(null);
      const [layout, setLayout] = React.useState(null);

      React.useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container || !items.length) return undefined;
        const gap = 12;
        const measure = () => {
          // Use the dialog's content width, not the scroll container's current
          // client width: a transient vertical scrollbar while the first grid
          // is measured must not collapse the final two-column masonry.
          const width = masonryWidth(container);
          const columnCount = Math.max(1, Math.min(items.length,
            Math.floor((width + gap) / (280 + gap))));
          const heights = items.map((_, index) => {
            const node = itemRefs.current.get(index);
            return node ? node.getBoundingClientRect().height : 0;
          });
          if (heights.every((height) => height <= 0)) return;
          const columns = distributeMasonry(heights, columnCount, gap);
          if (!sameMasonryLayout(layoutRef.current, columns)) {
            layoutRef.current = columns;
            setLayout(columns);
          }
        };
        measure();
        let observer = null;
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(measure);
          observer.observe(container);
          for (const node of itemRefs.current.values()) observer.observe(node);
        }
        return () => {
          if (observer) observer.disconnect();
        };
      });

      const itemNodes = items.map((item, index) => h('div', {
        key: index,
        className: 'dshu-masonry-item',
        ref: (node) => {
          if (node) itemRefs.current.set(index, node);
          else itemRefs.current.delete(index);
        },
      }, item));

      const layoutComplete = layout
        && layout.reduce((count, column) => count + column.length, 0) === items.length;
      if (!layoutComplete) {
        return h('div', { ref: containerRef, className: 'dshu-masonry-measuring' }, itemNodes);
      }
      return h('div', { ref: containerRef, className: 'dshu-masonry' },
        layout.map((indices, column) => h('div', {
          key: column,
          className: 'dshu-masonry-column',
        }, indices.map((index) => itemNodes[index]))));
    }

    function UsagePage({ onClose }) {
      const [data, setData] = React.useState(null);
      const [loading, setLoading] = React.useState(true);
      const [error, setError] = React.useState(null);
      const [tick, setTick] = React.useState(0);

      const load = React.useCallback(async (force) => {
        setLoading(true);
        try {
          const res = await fetch('/dsh-usage/quota' + (force ? '?refresh=1' : ''), { cache: 'no-store' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          setData(await res.json());
          setError(null);
        } catch (e) {
          setError(String(e?.message || e));
        } finally {
          setLoading(false);
        }
      }, []);

      React.useEffect(() => { void load(false); }, [load]);

      const qwenLogin = data?.qwenLogin;

      // Poll only while a login session is actually in flight (bounded by its 5-minute window).
      React.useEffect(() => {
        if (qwenLogin?.status !== 'pending') return undefined;
        const timer = setInterval(() => { void load(false); }, 4000);
        return () => clearInterval(timer);
      }, [qwenLogin?.status, load]);

      // When the host reports a settled login result, force one data refresh, then stop.
      React.useEffect(() => {
        if (qwenLogin?.status === 'ok' || qwenLogin?.status === 'expired' || qwenLogin?.status === 'failed') {
          void load(true);
        }
      }, [qwenLogin?.status, load]);

      const startQwenLogin = React.useCallback(async () => {
        // Open synchronously inside the click gesture so browsers allow it, then navigate once the URL arrives.
        // Sever the opener reference so the authorization page can never navigate this tab.
        const popup = window.open('', '_blank');
        if (popup) { try { popup.opener = null; } catch {} }
        try {
          const res = await fetch('/dsh-usage/qwen-login', { method: 'POST', cache: 'no-store' });
          const info = await res.json();
          if (popup && typeof info?.url === 'string' && info.url) {
            popup.location = info.url;
          } else if (popup) {
            popup.close();
          }
        } catch {
          if (popup) popup.close();
        }
        void load(false);
      }, [load]);

      const t = ctxLocale().t;

      const updated = data?.fetchedAt ? Date.now() - data.fetchedAt : null;
      const updatedText = updated == null ? null
        : updated < 90000 ? t('refreshedJustNow')
        : Math.round(updated / 60000) + t('minutesAgoSuffix');
      const warnPct = data?.thresholds?.warnRemainingPct ?? 20;

      const zhipu = data?.zhipu;
      const deepseek = data?.deepseek;
      const qwen = data?.qwen;
      const moma = data?.moma;
      const momaErrorText = (() => {
        if (!moma?.error) return null;
        const raw = String(moma.error);
        if (/主账号|main.?account/i.test(raw)) return t('momaMainAccountRequired');
        if (/AccessKey|Signature/i.test(raw)) return t('momaCredentialsInvalid');
        if (/fetch failed|network|timeout|abort/i.test(raw)) return t('momaQueryFailed');
        const localeTag = activeLocaleTag();
        if ((!localeTag || !String(localeTag).toLowerCase().startsWith('zh')) && /[\u3400-\u9fff]/.test(raw)) {
          return t('momaQueryFailed');
        }
        return raw;
      })();
      const minRemaining = zhipu?.windows?.length
        ? Math.min(...zhipu.windows.map((w) => w.remainingPct ?? 100)) : null;

      const cards = [];

      if (zhipu) cards.push(h('div', {
        key: 'zhipu', className: 'dshu-card', style: { '--dshu-level': levelVar(minRemaining, warnPct) },
      },
        h('div', { className: 'dshu-card-name' }, h('span', { className: 'dshu-dot' }), t('zhipu')),
        zhipu.windows?.length
          ? h('div', { className: 'dshu-windows' },
              zhipu.windows.map((w, i) => h('div', { key: w.kind + i },
                h('div', { className: 'dshu-window-head' },
                  h('span', { className: 'dshu-window-label' },
                    w.kind === 'hours' ? t('zhipuHoursPrefix') + (w.hours || 5) + t('zhipuHoursSuffix') : t('zhipuWeek')),
                  h('span', { className: 'dshu-pct' },
                    w.remainingPct == null ? t('noData') : Math.round(w.remainingPct) + '%'),
                  w.resetAt && h('span', { className: 'dshu-reset' }, `${t('resetAt')} ${formatReset(w.resetAt)}`)),
                h(Bar, { remainingPct: w.remainingPct, warnPct }),
                w.remainingCredits != null && w.totalCredits != null
                  && h('div', { className: 'dshu-credits' }, `${t('zhipuCreditsPrefix')}${w.remainingCredits} / ${w.totalCredits}`))),
              zhipu.error && h('div', { className: 'dshu-error' }, zhipu.error))
          : h('div', null,
              h('div', { className: 'dshu-muted' }, t('noData')),
              zhipu.error && h('div', { className: 'dshu-error' }, zhipu.error))));

      if (qwen) {
        const qwenErrorText = qwen.error === 'cli-missing' ? t('qwenCliMissing')
          : qwen.error === 'auth' ? t('qwenLogin')
          : qwen.error === 'query-failed' ? t('qwenQueryFailed')
          : qwen.error ? String(qwen.error) : null;
        let qwenBody;
        if (qwen.error === 'auth') {
          const pending = qwenLogin?.status === 'pending';
          const sessionOver = qwenLogin?.status === 'expired' || qwenLogin?.status === 'failed';
          qwenBody = h('div', null,
            h('div', { className: 'dshu-muted' },
              pending ? t('qwenWaiting')
              : qwenLogin?.status === 'expired' ? t('qwenLoginExpired')
              : sessionOver ? t('qwenLoginFailed')
              : t('qwenLogin')),
            pending && qwenLogin?.url
              ? h('a', {
                  className: 'dshu-refresh', href: qwenLogin.url, target: '_blank', rel: 'noreferrer',
                  style: { marginTop: 10, textDecoration: 'none', display: 'inline-flex' },
                }, t('qwenOpenAuth'))
              : h('button', {
                  className: 'dshu-refresh', type: 'button', style: { marginTop: 10 },
                  onClick: () => { void startQwenLogin(); },
                }, t('qwenLoginBtn')));
        } else if (qwenErrorText) {
          qwenBody = h('div', { className: 'dshu-muted' }, qwenErrorText);
        } else {
          qwenBody = h('div', { className: 'dshu-windows' },
            h('div', null,
              h('div', { className: 'dshu-window-head' },
                h('span', { className: 'dshu-window-label' }, t('qwenOverallLabel')),
                h('span', { className: 'dshu-pct' },
                  qwen.remainingPct == null ? t('noData') : Math.round(qwen.remainingPct) + '%'),
                qwen.expiresAt && h('span', { className: 'dshu-reset' }, `${t('qwenExpires')} ${formatReset(qwen.expiresAt)}`)),
              h(Bar, { remainingPct: qwen.remainingPct, warnPct }),
              h('div', { className: 'dshu-credits' },
                qwen.credits && qwen.credits.remaining != null
                  ? `${t('qwenCreditsPrefix')}${qwen.credits.total != null ? `${Math.round(qwen.credits.remaining)} / ${Math.round(qwen.credits.total)}` : Math.round(qwen.credits.remaining)}` : null,
                qwen.credits?.addOn != null ? ` · ${t('qwenAddOn')} ${Math.round(qwen.credits.addOn)}` : null)),
            qwen.seats?.length ? qwen.seats.map((s) => {
              const seatPct = s.remaining != null && s.total > 0 ? (s.remaining / s.total) * 100 : null;
              return h('div', { key: s.seat },
                h('div', { className: 'dshu-window-head' },
                  h('span', { className: 'dshu-window-label' }, `${t('qwenSeat')} ${s.seat}`),
                  h('span', { className: 'dshu-seat-pct' },
                    seatPct == null ? t('noData') : Math.round(seatPct) + '%'),
                  h('span', { className: 'dshu-seat-credits' },
                    s.remaining != null ? `${Math.round(s.remaining)} / ${Math.round(s.total)}` : null)),
                h(Bar, { remainingPct: seatPct, warnPct }));
            }) : null);
        }
        cards.push(h('div', {
          key: 'qwen', className: 'dshu-card',
          style: { '--dshu-level': qwenErrorText
            ? 'var(--dsw-alias-state-error-primary)' : levelVar(qwen.remainingPct, warnPct) },
        },
          h('div', { className: 'dshu-card-name' }, h('span', { className: 'dshu-dot' }), t('qwen')),
          qwenBody));
      }

      if (moma) {
        const momaInstances = Array.isArray(moma.instances) ? moma.instances : [];
        const momaPercentages = momaInstances
          .map((inst) => inst.remainingPct)
          .filter((pct) => pct != null);
        const momaMinRemaining = momaPercentages.length ? Math.min(...momaPercentages) : null;
        const multiplePlans = momaInstances.length > 1;
        const unitFor = (mode) => (
          String(mode || '').toUpperCase() === 'MT' ? t('momaUnitMt') : t('momaUnitTokens')
        );

        const keyRow = (key, index, fallbackMode) => {
          const inactive = String(key.status || '').toUpperCase() === 'INACTIVE';
          const unit = unitFor(key.mode || fallbackMode);
          const usedText = key.usedTokens == null ? null
            : key.maxTokens != null
              ? `${t('momaUsedLabel')} ${formatCompact(key.usedTokens)} / ${formatCompact(key.maxTokens)} ${unit}`
              : `${t('momaUsedLabel')} ${formatCompact(key.usedTokens)} ${unit}`;
          return h('div', {
            key: key.id || `${key.name || 'key'}-${index}`,
            className: 'dshu-moma-key',
          },
            h('div', { className: 'dshu-moma-key-head' },
              h('span', { className: 'dshu-moma-key-name', title: key.name || undefined },
                key.name || t('momaUnnamed'),
                inactive && ` · ${t('momaInactive')}`),
              usedText && h('span', { className: 'dshu-moma-key-used' }, usedText)),
            key.remainingPct != null && h(Bar, { remainingPct: key.remainingPct, warnPct }));
        };

        const momaBody = momaInstances.length
          ? h('div', { className: 'dshu-moma-plans' },
              momaInstances.map((inst, index) => {
                const keys = Array.isArray(inst.keys) ? inst.keys : [];
                const unit = unitFor(inst.mode);
                const hasSummary = inst.total != null || inst.remain != null || inst.expireAt != null;
                const creditParts = [];
                if (inst.remain != null) {
                  creditParts.push(inst.total != null
                    ? `${t('momaRemainingLabel')} ${formatCompact(inst.remain)} / ${formatCompact(inst.total)} ${unit}`
                    : `${t('momaRemainingLabel')} ${formatCompact(inst.remain)} ${unit}`);
                } else if (inst.total != null) {
                  creditParts.push(`${t('momaTotalLabel')} ${formatCompact(inst.total)} ${unit}`);
                }
                return h('div', {
                  key: inst.instanceId || `plan-${index}`,
                  className: 'dshu-plan',
                },
                  multiplePlans && h('div', {
                    className: 'dshu-plan-label', title: inst.instanceId || undefined,
                  }, `${t('momaPlan')} ${inst.instanceId ? inst.instanceId.slice(-8) : ''}`),
                  hasSummary && h('div', null,
                    h('div', { className: 'dshu-window-head' },
                      h('span', { className: 'dshu-window-label' }, t('momaOverallLabel')),
                      h('span', { className: 'dshu-pct' },
                        inst.remainingPct == null ? t('noData') : Math.round(inst.remainingPct) + '%'),
                      inst.expireAt && h('span', { className: 'dshu-reset' },
                        `${t('momaExpires')} ${formatExpiry(inst.expireAt)}`)),
                    h(Bar, { remainingPct: inst.remainingPct, warnPct }),
                    creditParts.length > 0 && h('div', { className: 'dshu-credits' },
                      creditParts.join(' · '))),
                  h('div', { className: 'dshu-moma-keys' },
                    h('div', { className: 'dshu-moma-keys-title' }, t('momaApiKeys')),
                    keys.length > 0
                      ? keys.map((key, keyIndex) => keyRow(key, keyIndex, inst.mode))
                      : !momaErrorText && h('div', { className: 'dshu-muted dshu-moma-no-keys' }, t('momaNoKeys'))));
              }))
          : h('div', { className: 'dshu-muted' }, t('noData'));

        cards.push(h('div', {
          key: 'moma', className: 'dshu-card',
          style: { '--dshu-level': momaErrorText
            ? 'var(--dsw-alias-state-error-primary)' : levelVar(momaMinRemaining, warnPct) },
        },
          h('div', { className: 'dshu-card-name' }, h('span', { className: 'dshu-dot' }), t('moma')),
          momaBody,
          momaErrorText && h('div', { className: 'dshu-error' }, momaErrorText)));
      }

      if (deepseek) cards.push(h('div', { key: 'deepseek', className: 'dshu-card' },
        h('div', { className: 'dshu-card-name' },
          h('span', { className: 'dshu-dot', style: { '--dshu-level': deepseek.error && !deepseek.balances?.length
            ? 'var(--dsw-alias-state-error-primary)'
            : deepseek.balances?.length ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-idle-primary)' } }),
          t('deepseek')),
        deepseek.balances?.length
          ? h('div', null,
              deepseek.balances.map((b) => h('div', { key: b.currency, style: { marginBottom: 8 } },
                h('div', { className: 'dshu-balance' }, `${b.total} ${b.currency}`),
                (b.granted != null || b.toppedUp != null) && h('div', { className: 'dshu-balance-sub' },
                  [b.granted != null ? `${t('granted')} ${b.granted}` : null,
                   b.toppedUp != null ? `${t('toppedUp')} ${b.toppedUp}` : null].filter(Boolean).join(' · ')))))
          : h('div', null,
              h('div', { className: 'dshu-muted' }, t('noData')),
              deepseek.error && h('div', { className: 'dshu-error' }, deepseek.error)),
        deepseek.error && deepseek.balances?.length && h('div', { className: 'dshu-error' }, deepseek.error)));

      return h('div', { className: 'dshu-dialog-body' },
        h('style', null, CSS),
        h('div', { className: 'dshu-header' },
          h('h2', { className: 'dshu-title' }, t('title')),
          updatedText && h('span', { className: 'dshu-updated', key: tick }, updatedText),
          h('button', {
            className: 'dshu-refresh push', type: 'button', disabled: loading,
            onClick: () => { void load(true); },
          }, RefreshIcon({ size: 14 }), t('refresh')),
          onClose && h('button', {
            className: 'dshu-close', type: 'button', 'aria-label': t('close'),
            onClick: onClose,
          }, CloseIcon())),
        error && data == null
          ? h('div', { className: 'dshu-card' },
              h('div', { className: 'dshu-muted' }, `${t('loadFailed')}: ${error}`),
              h('button', { className: 'dshu-refresh', type: 'button', style: { marginTop: 10 }, onClick: () => { void load(true); } }, t('retry')))
          : cards.length
            ? h(MasonryCards, { items: cards })
            : h('div', { className: 'dshu-card' },
                h('div', { className: 'dshu-muted' }, t('noData'))));
    }

    function useConfigFormSnapshot(form) {
      const [snapshot, setSnapshot] = React.useState(() => form.getSnapshot());
      React.useEffect(() => {
        setSnapshot(form.getSnapshot());
        return form.subscribe(() => setSnapshot(form.getSnapshot()));
      }, [form]);
      return snapshot;
    }

    function SettingsTextField({
      label, value, onChange, type = 'text', placeholder, disabled = false, min, max, step,
    }) {
      return h('label', { className: 'dshu-settings-field' },
        h('span', { className: 'dshu-settings-label' }, label),
        h('input', {
          className: 'dshu-input',
          type,
          value: value ?? '',
          placeholder,
          disabled,
          min,
          max,
          step,
          autoComplete: type === 'password' ? 'new-password' : 'off',
          spellCheck: false,
          onChange,
        }));
    }

    function SettingsSelectField({ label, value, options, onChange, disabled = false }) {
      return h('label', { className: 'dshu-settings-field' },
        h('span', { className: 'dshu-settings-label' }, label),
        h('select', {
          className: 'dshu-input dshu-select',
          value: String(value ?? ''),
          disabled,
          onChange,
        }, options.map((option) => h('option', { key: option.value, value: option.value }, option.label))));
    }

    function SettingsToggleField({ label, checked, onChange, disabled = false }) {
      return h('label', { className: 'dshu-settings-toggle' },
        h('span', null, label),
        h('input', {
          type: 'checkbox',
          checked: Boolean(checked),
          disabled,
          onChange,
        }));
    }

    function UsageSettingsPage(props) {
      const t = typeof props?.t === 'function' ? props.t : ctxLocale().t;
      const {
        configForm, describeCredentials, describeProviderCredentials, testEmail,
        setCredentials, unsetCredentials, subscribeCredentials, subscribeModelSettings, refreshUsage,
      } = props || {};

      const configSnapshot = useConfigFormSnapshot(configForm);
      const [draft, setDraft] = React.useState(null);
      const [credStatus, setCredStatus] = React.useState({
        loading: true, refs: {}, error: null, effective: null,
      });
      const [credDrafts, setCredDrafts] = React.useState({});
      const [busy, setBusy] = React.useState({});
      const [messages, setMessages] = React.useState({});
      const [openCards, setOpenCards] = React.useState({});
      const mounted = React.useRef(true);
      const credRequestSeq = React.useRef(0);

      React.useEffect(() => {
        if (configSnapshot.status === 'ready' && configSnapshot.value && draft === null) {
          setDraft({ ...DEFAULT_SETTINGS, ...configSnapshot.value });
        }
      }, [configSnapshot, draft]);

      const refreshCredentials = React.useCallback(async () => {
        const seq = ++credRequestSeq.current;
        try {
          const [described, effective] = await Promise.all([
            describeCredentials(CREDENTIAL_REFS),
            typeof describeProviderCredentials === 'function'
              ? describeProviderCredentials()
              : Promise.resolve({ ok: false, error: 'unsupported' }),
          ]);
          if (!mounted.current || seq !== credRequestSeq.current) return;
          const effectiveValue = effective.ok ? (effective.value || null) : null;
          if (!described.ok) {
            setCredStatus((prev) => ({
              loading: false,
              refs: {},
              error: described.error,
              effective: effectiveValue ?? prev.effective ?? null,
            }));
            return;
          }
          setCredStatus({
            loading: false,
            refs: described.value || {},
            error: null,
            effective: effectiveValue,
          });
        } catch (error) {
          if (!mounted.current || seq !== credRequestSeq.current) return;
          setCredStatus((prev) => ({
            loading: false,
            refs: {},
            error: String(error?.message || error),
            effective: prev.effective ?? null,
          }));
        }
      }, [describeCredentials, describeProviderCredentials]);

      React.useEffect(() => {
        mounted.current = true;
        void refreshCredentials();
        const off = subscribeCredentials?.(() => { void refreshCredentials(); });
        const offSettings = subscribeModelSettings?.(() => { void refreshCredentials(); });
        return () => {
          mounted.current = false;
          if (typeof off === 'function') off();
          if (typeof offSettings === 'function') offSettings();
        };
      }, [refreshCredentials, subscribeCredentials, subscribeModelSettings]);

      const updateConfig = (field, value) => {
        setDraft((prev) => ({ ...prev, [field]: value }));
      };
      const updateCredential = (ref, value) => {
        setCredDrafts((prev) => ({ ...prev, [ref]: value }));
      };
      const setCardBusy = (card, value) => {
        setBusy((prev) => ({ ...prev, [card]: value }));
      };
      const setCardMessage = (card, message) => {
        setMessages((prev) => ({ ...prev, [card]: message }));
      };
      const toggleCard = (cardId) => {
        setOpenCards((prev) => ({ ...prev, [cardId]: !prev[cardId] }));
      };

      const groupState = (refs) => {
        const infos = refs.map((ref) => credStatus.refs?.[ref]);
        return {
          configured: infos.length > 0 && infos.every((info) => info?.configured),
          anyEnvironment: infos.some((info) => info?.configured && info.source !== 'file'),
          hasStored: infos.some((info) => info?.source === 'file'),
        };
      };
      const effectiveFor = (kind) => credStatus.effective?.[kind] || null;
      const credentialStatusText = (refs) => {
        if (credStatus.loading) return t('settingsLoading');
        if (credStatus.error) return '';
        const kind = refs.length === 1 ? PROVIDER_BY_REF[refs[0]] : null;
        const effective = kind ? effectiveFor(kind) : null;
        if (effective?.configured && effective.source === 'model') {
          return effective.modelProvider
            ? t('settingsUsingModelKeyDetail', { provider: effective.modelProvider })
            : t('settingsUsingModelKey');
        }
        const state = groupState(refs);
        if (!state.configured) return t('settingsNotConfigured');
        return state.anyEnvironment ? t('settingsConfiguredEnv') : t('settingsConfigured');
      };
      const credentialPlaceholder = (ref, fallbackKey) => {
        if (credStatus.refs?.[ref]?.configured) return t('settingsKeepConfigured');
        const kind = PROVIDER_BY_REF[ref];
        const effective = kind ? effectiveFor(kind) : null;
        if (effective?.configured && effective.source === 'model') return t('settingsModelKeyPlaceholder');
        return t(fallbackKey);
      };

      const fieldLabel = (field) => {
        if (field === USAGE_SMTP_PASSWORD_REF) return t('settingsSmtpPasswordLabel');
        const key = CONFIG_FIELD_LABELS[field];
        return key ? t(key) : field;
      };
      const smtpPasswordConfigured = () => Boolean(credStatus.refs?.[USAGE_SMTP_PASSWORD_REF]?.configured)
        || Boolean(String(credDrafts[USAGE_SMTP_PASSWORD_REF] ?? '').trim());
      const smtpPasswordReady = () => credStatus.loading || smtpPasswordConfigured();
      const smtpProblem = () => {
        if (!draft) return 'smtpHost';
        if (!String(draft.smtpHost ?? '').trim()) return 'smtpHost';
        const port = Number(draft.smtpPort);
        if (draft.smtpPort === '' || draft.smtpPort == null || !Number.isInteger(port) || port < 1 || port > 65535) return 'smtpPort';
        if (!SMTP_SECURITY_VALUES.includes(draft.smtpSecurity)) return 'smtpSecurity';
        if (!parseMailbox(draft.smtpFrom)) return 'smtpFrom';
        const to = parseMailboxList(draft.smtpTo);
        if (to.length === 0 || to.some((address) => !parseMailbox(address))) return 'smtpTo';
        const username = String(draft.smtpUsername ?? '').trim();
        if (!credStatus.loading && smtpPasswordConfigured() && !username) return 'smtpUsername';
        if (username && !smtpPasswordReady()) return USAGE_SMTP_PASSWORD_REF;
        return null;
      };
      const anyPlanNotificationsOn = Boolean(draft && (
        draft.zhipuNotifyEnabled || draft.qwenNotifyEnabled
        || draft.momaNotifyEnabled || draft.deepseekNotifyEnabled
      ));
      const validateConfigFields = (fields) => {
        for (const field of fields) {
          const value = draft?.[field];
          if (field === 'zhipuType') {
            const number = Number(value);
            if (value === '' || value == null || (number !== 1 && number !== 2)) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'refreshMinutes') {
            const number = Number(value);
            if (value === '' || value == null || !Number.isFinite(number) || number < 1) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'warnRemainingPct'
            || field === 'zhipuNotifyThresholdPct'
            || field === 'qwenNotifyThresholdPct'
            || field === 'momaNotifyThresholdPct') {
            const number = Number(value);
            if (value === '' || value == null || !Number.isFinite(number) || number < 0 || number > 100) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'deepseekNotifyThreshold') {
            const number = Number(value);
            if (value === '' || value == null || !Number.isFinite(number) || number < 0) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'deepseekNotifyCurrency') {
            if (draft?.deepseekNotifyEnabled && !String(value ?? '').trim()) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'zhipuEndpoint') {
            if (!String(value ?? '').trim()) return t('settingsInvalidValue', { field: fieldLabel(field) });
          } else if (field === 'smtpHost') {
            if (anyPlanNotificationsOn && !String(value ?? '').trim()) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'smtpPort') {
            const number = Number(value);
            if (value === '' || value == null || !Number.isInteger(number) || number < 1 || number > 65535) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'smtpSecurity') {
            if (!SMTP_SECURITY_VALUES.includes(value)) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'smtpFrom') {
            const text = String(value ?? '').trim();
            if ((anyPlanNotificationsOn && !text) || (text && !parseMailbox(text))) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          } else if (field === 'smtpTo') {
            const list = parseMailboxList(value);
            if ((anyPlanNotificationsOn && list.length === 0)
              || list.some((address) => !parseMailbox(address))) {
              return t('settingsInvalidValue', { field: fieldLabel(field) });
            }
          }
        }
        if (fields.includes('smtpUsername') && !credStatus.loading && smtpPasswordConfigured()
          && !String(draft?.smtpUsername ?? '').trim()) {
          return t('settingsSmtpUsernameRequired');
        }
        if (fields.includes('smtpHost') && anyPlanNotificationsOn) {
          const problem = smtpProblem();
          if (problem) return t('settingsInvalidValue', { field: fieldLabel(problem) });
        }
        return null;
      };
      const normalizeConfigValue = (field, value) => {
        if (field === 'zhipuType' || field === 'refreshMinutes' || field === 'warnRemainingPct'
          || field === 'zhipuNotifyThresholdPct' || field === 'qwenNotifyThresholdPct'
          || field === 'momaNotifyThresholdPct' || field === 'deepseekNotifyThreshold'
          || field === 'smtpPort') return Number(value);
        if (field === 'zhipuEndpoint' || field === 'smtpHost' || field === 'smtpUsername'
          || field === 'smtpFrom' || field === 'smtpTo') return String(value ?? '').trim();
        if (field === 'deepseekNotifyCurrency') return String(value ?? '').trim().toUpperCase();
        if (field === 'smtpSecurity') return String(value ?? '').trim().toLowerCase();
        return value;
      };
      const emailDirty = Boolean(draft && configSnapshot.value && (
        EMAIL_CONFIG_FIELDS.some((field) => {
          const saved = configSnapshot.value?.[field] ?? DEFAULT_SETTINGS[field];
          return !Object.is(normalizeConfigValue(field, draft[field]), saved);
        })
        || Boolean(String(credDrafts[USAGE_SMTP_PASSWORD_REF] ?? '').trim())
      ));

      const saveCard = async (card, configFields, credentialRefs, options = {}) => {
        if (!draft || configSnapshot.status !== 'ready') {
          setCardMessage(card, { kind: 'error', text: t('settingsConfigUnavailable') });
          return;
        }
        const invalid = validateConfigFields(configFields);
        if (invalid) {
          setCardMessage(card, { kind: 'error', text: invalid });
          return;
        }
        const configOps = [];
        for (const field of configFields) {
          const next = normalizeConfigValue(field, draft[field]);
          const current = configSnapshot.value?.[field];
          if (!Object.is(next, current)) configOps.push({ op: 'set', path: [field], value: next });
        }
        const credentialChanges = [];
        for (const ref of credentialRefs) {
          const value = String(credDrafts[ref] ?? '').trim();
          if (value) credentialChanges.push({ ref, value });
        }
        if (options.requireAllCredentials && credentialChanges.length > 0) {
          const missing = credentialRefs.some((ref) => (
            !String(credDrafts[ref] ?? '').trim() && !credStatus.refs?.[ref]?.configured
          ));
          if (missing) {
            setCardMessage(card, { kind: 'error', text: t('settingsNeedBoth') });
            return;
          }
        }
        if (configOps.length === 0 && credentialChanges.length === 0) {
          setCardMessage(card, { kind: 'info', text: t('settingsNoChanges') });
          return;
        }
        setCardBusy(card, 'save');
        setCardMessage(card, null);
        let configSaved = false;
        let credentialsSaved = false;
        try {
          if (configOps.length > 0) {
            const accepted = await configForm.mutate(configOps);
            if (!accepted) {
              setCardMessage(card, { kind: 'error', text: t('settingsSaveFailed') });
              return;
            }
            configSaved = true;
          }
          if (credentialChanges.length > 0) {
            const result = await setCredentials(credentialChanges);
            if (!mounted.current) return;
            if (!result.ok) {
              await refreshCredentials();
              if (!mounted.current) return;
              setCardMessage(card, {
                kind: 'error',
                text: `${result.partial ? t('settingsPartial') : t('settingsSaveFailed')}: ${String(result.error)}`,
              });
              if (configSaved) refreshUsage?.();
              return;
            }
            credentialsSaved = true;
            setCredDrafts((prev) => {
              const next = { ...prev };
              for (const change of credentialChanges) delete next[change.ref];
              return next;
            });
          }
          setCardMessage(card, { kind: 'ok', text: t('settingsSaved') });
          await refreshCredentials();
          if (configSaved && !credentialsSaved) refreshUsage?.();
        } catch (error) {
          if (mounted.current) {
            setCardMessage(card, {
              kind: 'error',
              text: `${t('settingsSaveFailed')}: ${String(error?.message || error)}`,
            });
            if (configSaved) refreshUsage?.();
          }
        } finally {
          if (mounted.current) setCardBusy(card, null);
        }
      };

      const clearCard = async (card, refs) => {
        setCardBusy(card, 'clear');
        setCardMessage(card, null);
        try {
          const result = await unsetCredentials(refs);
          if (!mounted.current) return;
          if (!result.ok) {
            await refreshCredentials();
            if (!mounted.current) return;
            setCardMessage(card, {
              kind: 'error',
              text: `${result.partial ? t('settingsPartial') : t('settingsClearFailed')}: ${String(result.error)}`,
            });
            return;
          }
          setCredDrafts((prev) => {
            const next = { ...prev };
            for (const ref of refs) delete next[ref];
            return next;
          });
          setCardMessage(card, { kind: 'ok', text: t('settingsCleared') });
          await refreshCredentials();
        } catch (error) {
          await refreshCredentials();
          if (mounted.current) {
            setCardMessage(card, {
              kind: 'error',
              text: `${t('settingsClearFailed')}: ${String(error?.message || error)}`,
            });
          }
        } finally {
          if (mounted.current) setCardBusy(card, null);
        }
      };

      const sendTestEmail = async () => {
        if (emailDirty) {
          setCardMessage('email', { kind: 'info', text: t('settingsEmailSaveFirst') });
          return;
        }
        if (typeof testEmail !== 'function') {
          setCardMessage('email', { kind: 'error', text: t('settingsEmailTestFailed') });
          return;
        }
        setCardBusy('email', 'test');
        setCardMessage('email', null);
        try {
          const result = await testEmail();
          if (!mounted.current) return;
          if (result?.ok) {
            setCardMessage('email', { kind: 'ok', text: t('settingsEmailTestSent') });
          } else {
            setCardMessage('email', {
              kind: 'error',
              text: `${t('settingsEmailTestFailed')}: ${String(result?.error || 'unknown')}`,
            });
          }
        } catch (error) {
          if (mounted.current) {
            setCardMessage('email', {
              kind: 'error',
              text: `${t('settingsEmailTestFailed')}: ${String(error?.message || error)}`,
            });
          }
        } finally {
          if (mounted.current) setCardBusy('email', null);
        }
      };

      if (configSnapshot.status !== 'ready' || !draft) {
        return h('div', { className: 'dshu-settings' },
          h('style', null, CSS),
          h('h2', { className: 'dshu-settings-title' }, t('title')),
          h('p', { className: 'dshu-settings-desc' }, t('settingsDesc')),
          h('div', { className: 'dshu-card' },
            h('div', { className: 'dshu-muted' },
              configSnapshot.status === 'unavailable' ? t('settingsConfigUnavailable') : t('settingsLoadingConfig'))));
      }

      const card = (cardId, title, dotLevel, fields, configFields, credentialRefs, options = {}, hint) => {
        const group = groupState(credentialRefs);
        const busyState = busy[cardId];
        const message = messages[cardId];
        const titleId = `dshu-settings-${cardId}-title`;
        const bodyId = `${titleId}-body`;
        const collapsible = options.collapsible === true;
        const expanded = collapsible && Boolean(options.open);
        const headerProps = {
          id: titleId,
          className: 'dshu-card-name dshu-settings-card-name dshu-settings-card-heading',
        };
        const headerDot = dotLevel
          && h('span', { key: 'dot', className: 'dshu-dot', style: { '--dshu-level': dotLevel }, 'aria-hidden': 'true' });
        const header = collapsible
          ? h('h3', headerProps,
              h('button', {
                className: 'dshu-settings-disclosure',
                type: 'button',
                'aria-expanded': expanded,
                'aria-controls': bodyId,
                onClick: options.onToggle,
              }, headerDot, title, h('span', { className: 'dshu-settings-chevron', 'aria-hidden': 'true' }, '▸')))
          : h('h3', headerProps, headerDot, title);
        const body = h('div', {
          id: bodyId,
          className: 'dshu-settings-card-body',
          hidden: collapsible && !expanded,
        },
          h('form', {
            onSubmit: (event) => {
              event.preventDefault();
              if (busyState == null) void saveCard(cardId, configFields, credentialRefs, options);
            },
          },
            fields,
            h('div', { className: 'dshu-settings-actions' },
              h('button', {
                className: 'dshu-refresh dshu-settings-save',
                type: 'submit',
                disabled: busyState != null,
                'aria-label': t('settingsSaveFor', { provider: title }),
                'aria-busy': busyState === 'save' ? 'true' : undefined,
              }, busyState === 'save' ? t('settingsSaving') : t('settingsSave')),
              options.clearable && h('button', {
                className: 'dshu-refresh',
                type: 'button',
                disabled: busyState != null || !group.hasStored,
                'aria-label': t('settingsClearFor', { provider: title }),
                onClick: () => { void clearCard(cardId, credentialRefs); },
              }, busyState === 'clear' ? t('settingsClearing') : t('settingsClear')),
              ...(Array.isArray(options.extraActions) ? options.extraActions : []))),
          message && h('div', {
            className: 'dshu-settings-message ' + (message.kind === 'error' ? 'error' : message.kind === 'info' ? 'info' : 'ok'),
            role: message.kind === 'error' ? 'alert' : 'status',
          }, message.text),
          hint && h('p', { className: 'dshu-settings-hint' }, hint));
        return h('section', { key: cardId, className: 'dshu-card', 'aria-labelledby': titleId }, header, body);
      };

      const credentialRow = (ref, placeholderKey, disabled) => h(SettingsTextField, {
        key: ref,
        label: ref === ZHIPU_ACCESS_KEY_REF ? t('settingsZhipuApiKeyLabel')
          : ref === DEEPSEEK_ACCESS_KEY_REF ? t('settingsDeepSeekApiKeyLabel')
          : ref === QWEN_TOKEN_PLAN_KEY_REF ? t('settingsQwenCredentialLabel')
          : ref === MOMA_ACCESS_KEY_REF ? t('momaAccessKeyLabel')
          : ref === MOMA_SECRET_KEY_REF ? t('momaSecretKeyLabel') : t('settingsSmtpPasswordLabel'),
        type: 'password',
        value: credDrafts[ref] ?? '',
        placeholder: credentialPlaceholder(ref, placeholderKey),
        disabled,
        onChange: (event) => updateCredential(ref, event.target.value),
      });

      const credentialStatus = (refs) => {
        const text = credentialStatusText(refs);
        return text ? h('div', {
          key: 'credential-status',
          className: 'dshu-settings-status',
          'aria-live': 'polite',
        }, text) : null;
      };

      const providerDot = (enabled, refs) => {
        const kind = refs.length === 1 ? PROVIDER_BY_REF[refs[0]] : null;
        const effective = kind ? effectiveFor(kind) : null;
        const configured = effective?.configured
          ? true
          : (effective?.source ? false : groupState(refs).configured);
        return enabled && configured
          ? 'var(--dsw-alias-state-success-primary)'
          : 'var(--dsw-alias-state-idle-primary)';
      };

      const zhipuFields = [
        h(SettingsToggleField, {
          key: 'zhipuEnabled',
          label: t('settingsZhipuToggleLabel'),
          checked: draft.zhipuEnabled,
          disabled: busy.zhipu != null,
          onChange: (event) => updateConfig('zhipuEnabled', event.target.checked),
        }),
        credentialRow(ZHIPU_ACCESS_KEY_REF, 'settingsZhipuKeyPlaceholder', busy.zhipu != null),
        credentialStatus([ZHIPU_ACCESS_KEY_REF]),
        h(SettingsSelectField, {
          key: 'zhipuType',
          label: t('settingsZhipuTypeLabel'),
          value: draft.zhipuType,
          disabled: busy.zhipu != null,
          options: [
            { value: '1', label: t('settingsZhipuTypePersonal') },
            { value: '2', label: t('settingsZhipuTypeTeam') },
          ],
          onChange: (event) => updateConfig('zhipuType', Number(event.target.value)),
        }),
        ...(Number(draft.zhipuType) === 2 ? [
          h(SettingsTextField, {
            key: 'zhipuOrganization',
            label: t('settingsZhipuOrganizationLabel'),
            value: draft.zhipuOrganization,
            placeholder: t('settingsZhipuOrganizationPlaceholder'),
            disabled: busy.zhipu != null,
            onChange: (event) => updateConfig('zhipuOrganization', event.target.value),
          }),
          h(SettingsTextField, {
            key: 'zhipuProject',
            label: t('settingsZhipuProjectLabel'),
            value: draft.zhipuProject,
            placeholder: t('settingsZhipuProjectPlaceholder'),
            disabled: busy.zhipu != null,
            onChange: (event) => updateConfig('zhipuProject', event.target.value),
          }),
        ] : []),
        h(SettingsTextField, {
          key: 'zhipuEndpoint',
          label: t('settingsZhipuEndpointLabel'),
          value: draft.zhipuEndpoint,
          disabled: busy.zhipu != null,
          onChange: (event) => updateConfig('zhipuEndpoint', event.target.value),
        }),
        h(SettingsToggleField, {
          key: 'zhipuNotifyEnabled',
          label: t('settingsQuotaNotifyLabel'),
          checked: draft.zhipuNotifyEnabled,
          disabled: busy.zhipu != null,
          onChange: (event) => updateConfig('zhipuNotifyEnabled', event.target.checked),
        }),
        h(SettingsTextField, {
          key: 'zhipuNotifyThresholdPct',
          label: t('settingsQuotaNotifyThresholdLabel'),
          type: 'number',
          value: draft.zhipuNotifyThresholdPct,
          min: 0,
          max: 100,
          step: 1,
          disabled: busy.zhipu != null,
          onChange: (event) => updateConfig('zhipuNotifyThresholdPct', event.target.value === '' ? '' : Number(event.target.value)),
        }),
      ];

      const deepseekFields = [
        h(SettingsToggleField, {
          key: 'deepseekEnabled',
          label: t('settingsDeepSeekToggleLabel'),
          checked: draft.deepseekEnabled,
          disabled: busy.deepseek != null,
          onChange: (event) => updateConfig('deepseekEnabled', event.target.checked),
        }),
        credentialRow(DEEPSEEK_ACCESS_KEY_REF, 'settingsDeepSeekKeyPlaceholder', busy.deepseek != null),
        credentialStatus([DEEPSEEK_ACCESS_KEY_REF]),
        h(SettingsToggleField, {
          key: 'deepseekNotifyEnabled',
          label: t('settingsDeepseekNotifyLabel'),
          checked: draft.deepseekNotifyEnabled,
          disabled: busy.deepseek != null,
          onChange: (event) => updateConfig('deepseekNotifyEnabled', event.target.checked),
        }),
        h(SettingsTextField, {
          key: 'deepseekNotifyThreshold',
          label: t('settingsDeepseekNotifyThresholdLabel'),
          type: 'number',
          value: draft.deepseekNotifyThreshold,
          min: 0,
          step: 1,
          disabled: busy.deepseek != null,
          onChange: (event) => updateConfig('deepseekNotifyThreshold', event.target.value === '' ? '' : Number(event.target.value)),
        }),
        h(SettingsTextField, {
          key: 'deepseekNotifyCurrency',
          label: t('settingsDeepseekNotifyCurrencyLabel'),
          value: draft.deepseekNotifyCurrency,
          disabled: busy.deepseek != null,
          onChange: (event) => updateConfig('deepseekNotifyCurrency', event.target.value),
        }),
      ];

      const qwenFields = [
        h(SettingsToggleField, {
          key: 'qwenEnabled',
          label: t('settingsQwenToggleLabel'),
          checked: draft.qwenEnabled,
          disabled: busy.qwen != null,
          onChange: (event) => updateConfig('qwenEnabled', event.target.checked),
        }),
        credentialRow(QWEN_TOKEN_PLAN_KEY_REF, 'settingsQwenCredentialPlaceholder', busy.qwen != null),
        credentialStatus([QWEN_TOKEN_PLAN_KEY_REF]),
        h(SettingsToggleField, {
          key: 'qwenNotifyEnabled',
          label: t('settingsQuotaNotifyLabel'),
          checked: draft.qwenNotifyEnabled,
          disabled: busy.qwen != null,
          onChange: (event) => updateConfig('qwenNotifyEnabled', event.target.checked),
        }),
        h(SettingsTextField, {
          key: 'qwenNotifyThresholdPct',
          label: t('settingsQuotaNotifyThresholdLabel'),
          type: 'number',
          value: draft.qwenNotifyThresholdPct,
          min: 0,
          max: 100,
          step: 1,
          disabled: busy.qwen != null,
          onChange: (event) => updateConfig('qwenNotifyThresholdPct', event.target.value === '' ? '' : Number(event.target.value)),
        }),
      ];

      const momaFields = [
        h(SettingsToggleField, {
          key: 'momaEnabled',
          label: t('settingsMomaToggleLabel'),
          checked: draft.momaEnabled,
          disabled: busy.moma != null,
          onChange: (event) => updateConfig('momaEnabled', event.target.checked),
        }),
        credentialRow(MOMA_ACCESS_KEY_REF, 'momaAccessKeyPlaceholder', busy.moma != null),
        credentialRow(MOMA_SECRET_KEY_REF, 'momaSecretKeyPlaceholder', busy.moma != null),
        credentialStatus([MOMA_ACCESS_KEY_REF, MOMA_SECRET_KEY_REF]),
        h(SettingsToggleField, {
          key: 'momaNotifyEnabled',
          label: t('settingsQuotaNotifyLabel'),
          checked: draft.momaNotifyEnabled,
          disabled: busy.moma != null,
          onChange: (event) => updateConfig('momaNotifyEnabled', event.target.checked),
        }),
        h(SettingsTextField, {
          key: 'momaNotifyThresholdPct',
          label: t('settingsQuotaNotifyThresholdLabel'),
          type: 'number',
          value: draft.momaNotifyThresholdPct,
          min: 0,
          max: 100,
          step: 1,
          disabled: busy.moma != null,
          onChange: (event) => updateConfig('momaNotifyThresholdPct', event.target.value === '' ? '' : Number(event.target.value)),
        }),
      ];

      const emailFields = [
        anyPlanNotificationsOn && smtpProblem()
          && h('div', {
            key: 'email-plan-warning',
            className: 'dshu-settings-message info',
            role: 'status',
          }, t('settingsEmailPlanWarning')),
        h(SettingsTextField, {
          key: 'smtpHost',
          label: t('settingsSmtpHostLabel'),
          value: draft.smtpHost,
          placeholder: t('settingsSmtpHostPlaceholder'),
          disabled: busy.email != null,
          onChange: (event) => updateConfig('smtpHost', event.target.value),
        }),
        h(SettingsTextField, {
          key: 'smtpPort',
          label: t('settingsSmtpPortLabel'),
          type: 'number',
          value: draft.smtpPort,
          min: 1,
          max: 65535,
          step: 1,
          disabled: busy.email != null,
          onChange: (event) => updateConfig('smtpPort', event.target.value === '' ? '' : Number(event.target.value)),
        }),
        h(SettingsSelectField, {
          key: 'smtpSecurity',
          label: t('settingsSmtpSecurityLabel'),
          value: draft.smtpSecurity,
          disabled: busy.email != null,
          options: [
            { value: 'tls', label: t('settingsSmtpSecurityTls') },
            { value: 'starttls', label: t('settingsSmtpSecurityStarttls') },
            { value: 'none', label: t('settingsSmtpSecurityNone') },
          ],
          onChange: (event) => updateConfig('smtpSecurity', event.target.value),
        }),
        h(SettingsTextField, {
          key: 'smtpUsername',
          label: t('settingsSmtpUsernameLabel'),
          value: draft.smtpUsername,
          placeholder: t('settingsSmtpUsernamePlaceholder'),
          disabled: busy.email != null,
          onChange: (event) => updateConfig('smtpUsername', event.target.value),
        }),
        credentialRow(USAGE_SMTP_PASSWORD_REF, 'settingsSmtpPasswordPlaceholder', busy.email != null),
        credentialStatus([USAGE_SMTP_PASSWORD_REF]),
        h(SettingsTextField, {
          key: 'smtpFrom',
          label: t('settingsSmtpFromLabel'),
          value: draft.smtpFrom,
          placeholder: t('settingsSmtpFromPlaceholder'),
          disabled: busy.email != null,
          onChange: (event) => updateConfig('smtpFrom', event.target.value),
        }),
        h(SettingsTextField, {
          key: 'smtpTo',
          label: t('settingsSmtpToLabel'),
          value: draft.smtpTo,
          placeholder: t('settingsSmtpToPlaceholder'),
          disabled: busy.email != null,
          onChange: (event) => updateConfig('smtpTo', event.target.value),
        }),
      ];

      const emailTestButton = h('button', {
        key: 'email-test',
        className: 'dshu-refresh',
        type: 'button',
        disabled: busy.email != null || emailDirty || typeof testEmail !== 'function',
        'aria-busy': busy.email === 'test' ? 'true' : undefined,
        onClick: () => { void sendTestEmail(); },
      }, busy.email === 'test' ? t('settingsEmailTesting') : t('settingsEmailTest'));

      const generalFields = [
        h(SettingsTextField, {
          key: 'refreshMinutes',
          label: t('settingsRefreshLabel'),
          type: 'number',
          value: draft.refreshMinutes,
          min: 1,
          step: 1,
          disabled: busy.general != null,
          onChange: (event) => updateConfig('refreshMinutes', event.target.value === '' ? '' : Number(event.target.value)),
        }),
        h(SettingsTextField, {
          key: 'warnRemainingPct',
          label: t('settingsWarnLabel'),
          type: 'number',
          value: draft.warnRemainingPct,
          min: 0,
          max: 100,
          step: 1,
          disabled: busy.general != null,
          onChange: (event) => updateConfig('warnRemainingPct', event.target.value === '' ? '' : Number(event.target.value)),
        }),
      ];

      return h('div', { className: 'dshu-settings' },
        h('style', null, CSS),
        h('h2', { className: 'dshu-settings-title' }, t('title')),
        h('p', { className: 'dshu-settings-desc' }, t('settingsDesc')),
        credStatus.error && h('div', { className: 'dshu-settings-message error', role: 'alert' },
          `${t('settingsCredentialLoadFailed')}: ${credStatus.error}`,
          h('button', {
            className: 'dshu-settings-retry',
            type: 'button',
            onClick: () => { void refreshCredentials(); },
          }, t('retry'))),
        card('zhipu', t('zhipu'), providerDot(draft.zhipuEnabled, [ZHIPU_ACCESS_KEY_REF]),
          zhipuFields, ZHIPU_CONFIG_FIELDS, [ZHIPU_ACCESS_KEY_REF], {
            collapsible: true,
            open: Boolean(openCards.zhipu),
            onToggle: () => toggleCard('zhipu'),
          }, t('settingsZhipuHint')),
        card('deepseek', t('deepseek'), providerDot(draft.deepseekEnabled, [DEEPSEEK_ACCESS_KEY_REF]),
          deepseekFields, DEEPSEEK_CONFIG_FIELDS, [DEEPSEEK_ACCESS_KEY_REF], {
            collapsible: true,
            open: Boolean(openCards.deepseek),
            onToggle: () => toggleCard('deepseek'),
          }, null),
        card('qwen', t('qwen'), providerDot(draft.qwenEnabled, [QWEN_TOKEN_PLAN_KEY_REF]),
          qwenFields, QWEN_CONFIG_FIELDS, [QWEN_TOKEN_PLAN_KEY_REF], {
            collapsible: true,
            open: Boolean(openCards.qwen),
            onToggle: () => toggleCard('qwen'),
          }, t('settingsQwenHint')),
        card('moma', t('moma'), draft.momaEnabled
          && groupState([MOMA_ACCESS_KEY_REF, MOMA_SECRET_KEY_REF]).configured
          ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-state-idle-primary)',
          momaFields, MOMA_CONFIG_FIELDS, [MOMA_ACCESS_KEY_REF, MOMA_SECRET_KEY_REF],
          {
            requireAllCredentials: true,
            clearable: true,
            collapsible: true,
            open: Boolean(openCards.moma),
            onToggle: () => toggleCard('moma'),
          }, t('momaSettingsHint')),
        card('email', t('settingsEmailTitle'), null,
          emailFields, EMAIL_CONFIG_FIELDS, [USAGE_SMTP_PASSWORD_REF],
          { clearable: true, extraActions: [emailTestButton] }, t('settingsEmailHint')),
        card('general', t('settingsGeneral'), null,
          generalFields, GENERAL_CONFIG_FIELDS, [], {}, null));
    }

    let localeHandle = null;
    function ctxLocale() {
      return localeHandle;
    }

    function GearIcon({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block', flex: 'none' },
      },
      h('circle', { cx: 12, cy: 12, r: 3 }),
      h('path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z' }));
    }

    function LauncherRow(props) {
      const wide = props?.wide !== false;
      const openSettings = props?.openSettings;
      const usageButton = h('button', {
        className: 'dshu-entry dshu-usage-mini',
        type: 'button',
        'aria-label': localeHandle.t('panel'),
        'aria-haspopup': 'dialog',
        onClick: () => popupStore.set(true),
      }, UsageIcon({ size: wide ? 16 : 18 }));
      const settingsButton = h('button', {
        className: 'dshu-entry',
        type: 'button',
        'aria-label': localeHandle.t('settings'),
        onClick: () => { if (typeof openSettings === 'function') openSettings(); },
      },
      GearIcon({ size: wide ? 16 : 18 }),
      wide && h('span', { className: 'dshu-entry-label' }, localeHandle.t('settings')));
      return h('div', { className: 'dshu-launcher' + (wide ? '' : ' rail') },
        h('style', null, CSS),
        wide ? [settingsButton, usageButton] : [usageButton, settingsButton]);
    }

    function CloseIcon() {
      return h('svg', {
        width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M6 6l12 12' }), h('path', { d: 'M18 6L6 18' }));
    }

    function UsagePopup() {
      const open = usePopupOpen();
      React.useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') popupStore.set(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, [open]);
      if (!open) return null;
      const overlay = h('div', { className: 'dshu-overlay' },
        h('div', { className: 'dshu-mask', onClick: () => popupStore.set(false) }),
        h('div', { className: 'dshu-dialog', role: 'dialog', 'aria-label': localeHandle.t('panel') },
          h(UsagePage, { onClose: () => popupStore.set(false) })));
      return ReactDOM && typeof ReactDOM.createPortal === 'function'
        ? ReactDOM.createPortal(overlay, document.body)
        : overlay;
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-usage: dictionaries');
        localeHandle = { t: ctx.locale.bind(NS), service: ctx.locale };
        ctx.slots.inject('settings.launcher', () => ctx.slots.register({
          name: 'settings.launcher',
          // DSH ≥ 0.2.1: the shipped settings-account package also registers this
          // single slot at the default priority 0; a same-priority registration
          // throws and kills this client half. Lower value renders (shadows).
          priority: -10,
          locale: NS,
        }, LauncherRow));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: PANEL_ID + '-popup',
          order: 50,
          locale: NS,
          label: () => localeHandle.t('panel'),
        }, UsagePopup));
        ctx.inject(['remote', 'remote.credentials', 'configForms', 'slots'], (scope) => {
          const configForm = scope.configForms.get(SETTINGS_CONFIG_NAMESPACE);
          const settingsOperations = {
            configForm,
            async describeCredentials(refs) {
              try {
                const response = await scope.remote.credentials.describe(refs);
                return response.ok
                  ? { ok: true, value: response.value }
                  : { ok: false, error: response.error.message };
              } catch (error) {
                return { ok: false, error: String(error?.message || error) };
              }
            },
            async describeProviderCredentials() {
              try {
                const response = await fetch('/dsh-usage/provider-credentials', { cache: 'no-store' });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return { ok: true, value: await response.json() };
              } catch (error) {
                return { ok: false, error: String(error?.message || error) };
              }
            },
            async testEmail() {
              try {
                const response = await fetch('/dsh-usage/email-test', { method: 'POST', cache: 'no-store' });
                let body = null;
                try { body = await response.json(); } catch {}
                if (!response.ok || body?.ok !== true) {
                  throw new Error(String(body?.error || `HTTP ${response.status}`));
                }
                return { ok: true, value: body };
              } catch (error) {
                return { ok: false, error: String(error?.message || error) };
              }
            },
            async setCredentials(changes) {
              let wrote = false;
              try {
                for (const change of changes) {
                  const result = await scope.remote.credentials.set(change.ref, change.value);
                  if (!result.ok) return { ok: false, error: result.error.message, partial: wrote };
                  wrote = true;
                }
                return { ok: true };
              } catch (error) {
                return { ok: false, error: String(error?.message || error), partial: wrote };
              }
            },
            async unsetCredentials(refs) {
              let cleared = false;
              try {
                for (const ref of refs) {
                  const result = await scope.remote.credentials.unset(ref);
                  if (!result.ok) return { ok: false, error: result.error.message, partial: cleared };
                  cleared = true;
                }
                return { ok: true };
              } catch (error) {
                return { ok: false, error: String(error?.message || error), partial: cleared };
              }
            },
            subscribeCredentials(listener) {
              try {
                const disposers = [
                  scope.remote.$on('credentials/reference-updated', () => { listener(); }),
                  scope.remote.$on('credentials/record-updated', () => { listener(); }),
                ];
                return () => {
                  for (const dispose of disposers) {
                    if (typeof dispose === 'function') dispose();
                  }
                };
              } catch {
                return () => {};
              }
            },
            subscribeModelSettings(listener) {
              try {
                return scope.remote.$on('settings/document-updated', (namespace) => {
                  if (isModelSettingsNamespace(namespace)) listener();
                });
              } catch {
                return () => {};
              }
            },
            refreshUsage() {
              void fetch('/dsh-usage/quota?refresh=1', { cache: 'no-store' }).catch(() => {});
            },
          };
          scope.slots.inject('settings.section', () => scope.slots.register({
            name: 'settings.section',
            id: 'dsh-usage',
            order: 100,
            label: () => localeHandle.t('panel'),
            locale: NS,
            inject: () => settingsOperations,
          }, UsageSettingsPage));
          scope.slots.inject('settings.section.icon', () => scope.slots.register({
            name: 'settings.section.icon',
            id: 'dsh-usage',
          }, SettingsUsageIcon));
        });
      },
    };
  },
});
